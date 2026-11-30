/** Provider-neutral preparation data. No carrier request is made by this module. */
export type PickupDetails = {
  pickupAddress: string;
  pickupContact: string;
  phone: string;
  pickupHours: string;
};
export type Parcel = { count: number; weightKg: number; notes: string };
export type PreparedShipment = {
  provider: "quickshipper";
  status: "awaiting_integration";
  preparedAt: number;
  pickup: PickupDetails;
  parcel: Parcel;
};
export function preparationErrors(pickup: PickupDetails, parcel: Parcel): string[] {
  const errors: string[] = [];
  if (pickup.pickupAddress.trim().length < 5) errors.push("pickupAddress");
  if (pickup.pickupContact.trim().length < 2) errors.push("pickupContact");
  if (!/^9955\d{8}$/.test(pickup.phone.replace(/\D/g, ""))) errors.push("phone");
  if (!/^\d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2}$/.test(pickup.pickupHours)) errors.push("pickupHours");
  if (!Number.isSafeInteger(parcel.count) || parcel.count < 1 || parcel.count > 100) errors.push("count");
  if (!Number.isFinite(parcel.weightKg) || parcel.weightKg <= 0 || parcel.weightKg > 1000) errors.push("weightKg");
  if (parcel.notes.length > 500) errors.push("notes");
  return errors;
}
