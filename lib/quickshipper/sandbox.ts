// Server-side Delivery API client. Only QuickShipper's sandbox hosts are used.
export type Point = { street: string; latitude: number; longitude: number };
export type QuoteRequest = { from: Point; to: Point; weight: number; width: number; height: number; length: number; cash: boolean };
export type Offer = { provider: string; providerId: number; feeId: string; speed: string; amount: number; currency: string };
type Fetcher = typeof fetch;
const AUTH_URL = "https://test-auth.quickshipper.ge/connect/token";
const API = "https://delivery-test.quickshipper.ge/v1/";
const options = { cache: "no-store", redirect: "error" } as const;

export function validQuote(value: unknown): value is QuoteRequest {
  if (!value || typeof value !== "object") return false;
  const q = value as QuoteRequest;
  const point = (p: Point) => p && typeof p.street === "string" && p.street.trim().length >= 3 && p.street.length <= 300 && Number.isFinite(p.latitude) && Math.abs(p.latitude)<=90 && Number.isFinite(p.longitude) && Math.abs(p.longitude)<=180;
  return Boolean(point(q.from) && point(q.to) && [q.weight,q.width,q.height,q.length].every(n=>Number.isFinite(n)&&n>0) && q.weight<=1000 && [q.width,q.height,q.length].every(n=>n<=400) && typeof q.cash==="boolean");
}

async function accessToken(fetcher: Fetcher): Promise<string> {
  const username = process.env.QUICKSHIPPER_TEST_USERNAME;
  const password = process.env.QUICKSHIPPER_TEST_PASSWORD;
  if (!username || !password) throw new Error("Configure QUICKSHIPPER_TEST_USERNAME and QUICKSHIPPER_TEST_PASSWORD on staging.");
  const auth = await fetcher(AUTH_URL, {
    ...options, method:"POST", signal:AbortSignal.timeout(10000),
    headers:{Authorization:"Basic "+Buffer.from("DeliveryApiClient:DeliveryApiSecret").toString("base64")},
    body:new URLSearchParams({grant_type:"password",scope:"DeliveryApi",username,password})
  });
  if (!auth.ok) throw new Error("QuickShipper sandbox sign-in failed.");
  const {access_token} = await auth.json();
  if(typeof access_token!=="string" || !access_token) throw new Error("QuickShipper did not return an access token.");
  return access_token;
}

export async function sandboxOffers(q: QuoteRequest, fetcher: Fetcher = fetch): Promise<Offer[]> {
  const access_token = await accessToken(fetcher);
  const url = new URL(API + "Order/fees");
  for(const [prefix,point] of [["From",q.from],["To",q.to]] as const) {
    url.searchParams.set(prefix+"StreetName",point.street.trim());
    url.searchParams.set(prefix+"CityName","Tbilisi");
    url.searchParams.set(prefix+"Latitude",String(point.latitude));
    url.searchParams.set(prefix+"Longitude",String(point.longitude));
  }
  url.searchParams.set("CartWeight",String(q.weight));
  for(const key of ["width","height","length"] as const) url.searchParams.set("parcels[0]."+key,String(q[key]));
  const res = await fetcher(url,{...options,signal:AbortSignal.timeout(15000),headers:{Authorization:"Bearer "+access_token}});
  if(!res.ok) throw new Error("QuickShipper could not quote this route.");
  const data=await res.json();
  if(data.success!==true || !Array.isArray(data.fees)) throw new Error("QuickShipper did not return a successful fee response.");
  const offers: Offer[]=[];
  for(const provider of data.fees) {
    if(provider?.isActive!==true || (q.cash && provider.hasCashOnDelivery!==true) || !Array.isArray(provider.prices)) continue;
    for(const price of provider.prices) if(price && Number.isFinite(price.amount) && price.amount>=0 && price.currency && price.id) {
      offers.push({provider:provider.providerName,providerId:provider.providerId,feeId:price.id,speed:price.deliverySpeedName??"",amount:price.amount,currency:price.currency});
    }
  }
  return offers;
}

// ------------------------------------------------------------------ booking

export type Stop = { address: string; comment: string; name: string; phone: string; latitude: number; longitude: number };
export type CreateRequest = {
  /** Our shipment id; sent as integrationOrderId so the booking can be found again. */
  shipmentId: string;
  pickup: Stop; dropOff: Stop;
  providerId: number; feeId: string;
  parcel: { weight: number; width: number; height: number; length: number };
  goodsValue: number;
  /** Amount the courier collects from the customer for the goods; 0 for prepaid orders. */
  cashDue: number;
  comment: string;
};
export type Booked = { orderId: number; status: string; trackingUrl: string; fee: number; providerName: string };
/**
 * "rejected": QuickShipper answered and refused, so nothing was booked and it is safe to try again.
 * "unknown": no clear answer (timeout, network, server error); a courier may have been booked.
 */
export class BookingError extends Error {
  constructor(message: string, readonly outcome: "rejected" | "unknown") { super(message); }
}

/** Georgian mobile as QuickShipper expects it: prefix "+995" and nine digits. */
export function splitPhone(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^995/, "");
  return /^5\d{8}$/.test(digits) ? { phonePrefix: "+995", phone: digits } : null;
}

function stop(s: Stop) {
  const p = splitPhone(s.phone);
  if (!p) throw new BookingError("Phone numbers must be Georgian mobiles (+995 5XX XXX XXX).", "rejected");
  return { address: s.address, addressComment: s.comment || null, name: s.name, ...p, city: "Tbilisi", country: "Georgia", latitude: s.latitude, longitude: s.longitude };
}

export function orderBody(r: CreateRequest) {
  return {
    pickUpInfo: stop(r.pickup),
    dropOffInfo: stop(r.dropOff),
    provider: { providerId: r.providerId, providerFeeId: r.feeId },
    parcels: [{ width: r.parcel.width, height: r.parcel.height, length: r.parcel.length }],
    cartWeight: r.parcel.weight,
    cartAmount: r.goodsValue,
    integrationOrderId: r.shipmentId,
    comment: r.comment || null,
    autoAssign: true,
    // The sandbox schema does not name the paymentMethod values; 0 is assumed to be cash. Confirm with QuickShipper.
    ...(r.cashDue > 0 ? { cashOnDelivery: { parcelPrice: r.cashDue, deliveryPrice: 0, paymentMethod: 0 } } : {}),
  };
}

export async function createSandboxOrder(r: CreateRequest, fetcher: Fetcher = fetch): Promise<Booked> {
  const token = await accessToken(fetcher).catch((e: Error) => { throw new BookingError(e.message, "rejected"); });
  const body = JSON.stringify(orderBody(r));
  let res: Response;
  try {
    res = await fetcher(API + "Order", { ...options, method: "POST", signal: AbortSignal.timeout(20000), headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body });
  } catch {
    throw new BookingError("QuickShipper did not answer in time. The courier may or may not be booked.", "unknown");
  }
  let data: Record<string, unknown> | null = null;
  try { data = await res.json(); } catch { /* handled below */ }
  // 408 (request timeout) and 5xx mean QuickShipper may or may not have created the order.
  if (res.status >= 500 || res.status === 408 || !data) throw new BookingError("QuickShipper returned an unclear answer. The courier may or may not be booked.", "unknown");
  if (!res.ok || data.success !== true) {
    const msg = typeof data.userMessage === "string" && data.userMessage ? data.userMessage : "QuickShipper refused the booking.";
    throw new BookingError(msg, "rejected");
  }
  if (!Number.isSafeInteger(data.orderId) || Number(data.orderId) <= 0) throw new BookingError("QuickShipper accepted the request but returned no order number.", "unknown");
  return {
    orderId: Number(data.orderId), status: typeof data.orderStatus === "string" ? data.orderStatus : "",
    trackingUrl: safeUrl(data.trackingUrl), fee: Number.isFinite(data.deliveryFee) ? Number(data.deliveryFee) : 0,
    providerName: typeof data.providerName === "string" ? data.providerName : "",
  };
}

/** Looks up a booking made for one of our shipments. Returns null if QuickShipper lists none. */
export async function findSandboxOrder(shipmentId: string, fetcher: Fetcher = fetch): Promise<Booked | null> {
  const token = await accessToken(fetcher);
  const url = new URL(API + "Order/list");
  url.searchParams.set("IntegrationOrderId", shipmentId);
  url.searchParams.set("Limit", "10");
  url.searchParams.set("Page", "1");
  const res = await fetcher(url, { ...options, signal: AbortSignal.timeout(15000), headers: { Authorization: "Bearer " + token } });
  if (!res.ok) throw new Error("QuickShipper order list is unavailable.");
  const data = await res.json();
  if (data?.success !== true || !Array.isArray(data.items)) throw new Error("QuickShipper order list is unavailable.");
  // Only accept an exact match on our id; the list filter alone is not trusted.
  const matches = data.items.filter((i: Record<string, unknown>) => i && i.externalOrderId === shipmentId && Number.isSafeInteger(i.id));
  if (matches.length > 1) throw new Error("QuickShipper lists more than one booking for this shipment. Check the dashboard.");
  if (!matches.length) return null;
  const m = matches[0];
  return { orderId: m.id, status: typeof m.status === "string" ? m.status : "", trackingUrl: safeUrl(m.trackingUrl), fee: 0, providerName: "" };
}

export async function sandboxOrderStatus(orderId: number, fetcher: Fetcher = fetch): Promise<{ status: string; trackingUrl: string }> {
  const token = await accessToken(fetcher);
  const url = new URL(API + "Order");
  url.searchParams.set("OrderId", String(orderId));
  const res = await fetcher(url, { ...options, signal: AbortSignal.timeout(15000), headers: { Authorization: "Bearer " + token } });
  if (!res.ok) throw new Error("QuickShipper status is unavailable.");
  const data = await res.json();
  if (data?.success !== true || !data.order) throw new Error("QuickShipper status is unavailable.");
  return { status: typeof data.order.status === "string" ? data.order.status : "", trackingUrl: safeUrl(data.order.trackingUrl) };
}

/** Only http(s) links are kept, so a tracking URL can be shown to customers safely. */
function safeUrl(v: unknown) {
  if (typeof v !== "string") return "";
  try { const u = new URL(v); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : ""; } catch { return ""; }
}
