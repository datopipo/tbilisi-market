import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Commerce } from './store';
import { ownerHash } from './auth';

const derive = promisify(scrypt);
export async function passwordHash(password: string, salt = randomBytes(16).toString('hex')) {
  const digest = await derive(password, salt, 64) as Buffer;
  return salt + ':' + digest.toString('hex');
}
export async function matches(password: string, stored?: string) {
  const expected = stored ?? '0'.repeat(32) + ':' + '0'.repeat(128);
  const actual = await passwordHash(password, expected.split(':')[0]);
  return timingSafeEqual(Buffer.from(expected), Buffer.from(actual)) && Boolean(stored);
}
export function accountId(db: Commerce, token: string) {
  const session = db.customerSessions?.[ownerHash(token)];
  return session && session.expires > Date.now() ? session.user : null;
}
export function orderOwner(db: Commerce, token: string) {
  const user = accountId(db,token);
  return user ? 'account:'+user : ownerHash(token);
}
