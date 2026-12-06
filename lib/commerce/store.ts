import { blobStore } from "@/lib/blobs";
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Order } from "@/lib/orders";
import type { OrderStatus } from "@/lib/marketplace";
import type { PreparedShipment } from "@/lib/fulfillment/shipment";
import type { ShopSettings } from "@/components/market/useMarket";
import { withTimeout } from "@/lib/with-timeout";
export type StoredOrder = { order: Order; owner: string; requestId: string; fingerprint: string };
export type Commerce = {
  /** hash is empty for accounts that only sign in with Google; google holds Google's account id. */
  customers?: Record<string,{id:string;email:string;hash:string;google?:string}>;
  customerSessions?: Record<string,{user:string;expires:number}>;
  orders: StoredOrder[];
  progress?: Record<string,{stage:string;attempts:number;refundDue?:number}>;
  bookings?: Record<string,{reference:string;pickup:string;lineIds:string[];bookedAt:number;
    /** Set when the courier was booked through QuickShipper rather than entered by hand. */
    quickshipper?:{orderId:number;status:string;trackingUrl:string;fee:number;providerName:string;checkedAt:number}}>;
  /** QuickShipper booking requests that have been sent but not settled, keyed by shipment id. */
  courierRequests?: Record<string,{state:"sending"|"unknown";at:number;message?:string}>;
  /** Coordinates the operator confirmed for a pickup address, so the next booking is prefilled. */
  pickupCoords?: Record<string,{latitude:number;longitude:number}>;
  dispatchRefs?: Record<string, string>;
  pickupByOrder?: Record<string, string>;
  pickupLocations?: Record<string, string[]>;
  statuses: Record<string, OrderStatus>;
  shipments: Record<string, PreparedShipment>;
  shops: Record<string, Partial<ShopSettings>>;
  events: { orderId: string; status: OrderStatus; at: number; actor: string }[];
};
/**
 * Order storage could not be reached or did not answer in time. Routes answer 503 for this,
 * never 409: the request may simply be retried. After a failed write the change may or may
 * not have been saved, so callers that create data must be idempotent (checkout uses requestId).
 */
export class StorageUnavailable extends Error {
  constructor(readonly operation: 'read' | 'write', cause?: unknown) {
    super(`Order storage ${operation} failed`, { cause });
    this.name = 'StorageUnavailable';
  }
}
export const isStorageError = (e: unknown): e is StorageUnavailable => e instanceof StorageUnavailable;
const empty = (): Commerce => ({ orders: [], statuses: {}, shipments: {}, shops: {}, events: [] });
const file = path.join(process.env.COMMERCE_LOCAL_DATA_DIR || path.join(process.cwd(), '.local-data'), 'commerce.json');
const local = () => (process.env.NODE_ENV === 'development' || process.env.TM_LOCAL_STAGING === '1') && !process.env.NETLIFY;
const blobs = () => blobStore('tbilisi-commerce');
export async function readCommerce() {
  if (local()) {
    try { const raw = await readFile(file, 'utf8'); return { data: JSON.parse(raw) as Commerce, revision: createHash('sha256').update(raw).digest('hex') }; }
    catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; return { data: empty(), revision: 'new' }; }
  }
  let result;
  try { result = await withTimeout(blobs().getWithMetadata('state', { type: 'json' }), 12000, 'Order storage read'); }
  catch (e) { throw new StorageUnavailable('read', e); }
  return { data: (result?.data ?? empty()) as Commerce, revision: result?.etag ?? 'new' };
}
let queue: Promise<unknown> = Promise.resolve();
async function save(data: Commerce, revision: string) {
  if (local()) {
    const task = queue.then(async () => {
      if ((await readCommerce()).revision !== revision) return false;
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file + '.tmp', JSON.stringify(data), { mode: 0o600 });
      await rename(file + '.tmp', file); return true;
    });
    queue = task.catch(() => undefined); return task;
  }
  try { return (await withTimeout(blobs().setJSON('state', data, revision === 'new' ? { onlyIfNew: true } : { onlyIfMatch: revision }), 12000, 'Order storage write')).modified; }
  catch (e) { throw new StorageUnavailable('write', e); }
}
/** Kept on every save: the whole state is one document read by every request, so it must not grow without bound. */
const MAX_EVENTS = 5000;
function housekeeping(data: Commerce, now = Date.now()) {
  if (data.events.length > MAX_EVENTS) data.events.splice(0, data.events.length - MAX_EVENTS);
  for (const [key, session] of Object.entries(data.customerSessions ?? {})) if (session.expires <= now) delete data.customerSessions![key];
}
export async function transact<T>(fn: (data: Commerce) => T): Promise<T> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { data, revision } = await readCommerce();
    const result = fn(data);
    housekeeping(data);
    if (await save(data, revision)) return result;
  }
  throw new Error('Orders changed concurrently. Please retry.');
}
