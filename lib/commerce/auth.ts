import { createHmac, randomBytes } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { equal } from '@/lib/admin/auth';
import { SELLERS } from '@/lib/marketplace';
export const CUSTOMER_COOKIE = 'tm_customer';
export const SELLER_COOKIE = 'tm_seller';
export function credentials(): Record<string, string> {
  try {
    const raw = JSON.parse(process.env.SELLER_PASSWORDS_JSON ?? '{}');
    return Object.fromEntries(Object.entries(raw).filter(([id, value]) => SELLERS.some(s => s.id === id && s.status === 'active') && typeof value === 'string' && value.length >= 20)) as Record<string, string>;
  } catch { return {}; }
}
export const enabled = () => process.env.COMMERCE_MODE === 'sandbox' && (process.env.COMMERCE_SESSION_SECRET?.length ?? 0) >= 32 && Object.keys(credentials()).length > 0;
const sign = (v: string) => createHmac('sha256', process.env.COMMERCE_SESSION_SECRET!).update(v).digest('hex');
export function sellerSession(id: string) { const value = `${id}.${Date.now() + 8 * 3600000}`; return `${value}.${sign(value)}`; }
export function sellerIdentity(req: NextRequest) {
  if (!enabled()) return null;
  const [id, expires, signature] = (req.cookies.get(SELLER_COOKIE)?.value ?? '').split('.');
  return id && credentials()[id] && /^\d+$/.test(expires ?? '') && Number(expires) > Date.now() && signature && equal(signature, sign(`${id}.${expires}`)) ? id : null;
}
export function customerIdentity(req: NextRequest) {
  const token = req.cookies.get(CUSTOMER_COOKIE)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}
export const newCustomer = () => randomBytes(32).toString('hex');
export const ownerHash = (token: string) => createHmac('sha256', process.env.COMMERCE_SESSION_SECRET!).update(token).digest('hex');
