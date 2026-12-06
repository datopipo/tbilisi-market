import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { sameOrigin } from '@/lib/admin/auth';
import { customerIdentity, CUSTOMER_COOKIE, newCustomer, ownerHash, enabled } from '@/lib/commerce/auth';
import { accountId, matches, passwordHash } from '@/lib/commerce/accounts';
import { googleConfigured } from '@/lib/commerce/google';
import { isStorageError, readCommerce, transact } from '@/lib/commerce/store';
import { clearFailures, clientIp, recordFailure, retryAfter } from '@/lib/rate-limit';

export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
function rotated(req:NextRequest,token:string,email:string|null){
  const res=json({email});
  res.cookies.set(CUSTOMER_COOKIE,token,{httpOnly:true,secure:req.nextUrl.protocol==='https:',sameSite:'strict',path:'/api/commerce',maxAge:30*86400});
  return res;
}
const unavailable=()=>json({error:'Account service is temporarily unavailable. Please try again.'},503);
/** Storage failures become 503 (retry later); anything else is a real bug and is rethrown. */
async function guarded(handler:()=>Promise<NextResponse>){
  try{return await handler();}catch(e){if(isStorageError(e))return unavailable();throw e;}
}
export async function GET(req:NextRequest){return guarded(()=>getAccount(req));}
export async function POST(req:NextRequest){return guarded(()=>postAccount(req));}
export async function DELETE(req:NextRequest){return guarded(()=>deleteAccount(req));}
async function getAccount(req:NextRequest){
  if(!enabled()) return json({error:'Accounts are unavailable.'},503);
  const google=googleConfigured();
  const token=customerIdentity(req);
  if(!token) return json({email:null,google});
  const {data}=await readCommerce();
  const id=accountId(data,token);
  return json({email:id?data.customers?.[id]?.email:null,google});
}
async function postAccount(req:NextRequest){
  if(!sameOrigin(req)) return json({error:'Invalid origin.'},403);
  if(!enabled()) return json({error:'Accounts are unavailable.'},503);
  const limitKeys=['customer:'+clientIp(req)];
  const wait=retryAfter(limitKeys);
  if(wait){const res=json({error:'Too many attempts. Try again later. / ძალიან ბევრი მცდელობა.'},429);res.headers.set('Retry-After',String(wait));return res;}
  const raw=await req.text();
  if(raw.length>2048)return json({error:'Request too large.'},413);
  let b;try{b=JSON.parse(raw);}catch{return json({error:'Invalid request.'},400);}
  const email=typeof b?.email==='string'?b.email.trim().toLowerCase():'';
  if(!['register','login'].includes(b?.action)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||typeof b.password!=='string'||b.password.length>256||b.password.length<(b.action==='register'?12:1))return json({error:'Check your email and password. Registration requires at least 12 characters.'},400);
  const old=customerIdentity(req),token=newCustomer();
  const {data}=await readCommerce();
  const find=(db:typeof data)=>Object.values(db.customers??{}).find(u=>u.email===email);
  const user=find(data);
  if(b.action==='login' && !await matches(b.password,user?.hash)){recordFailure(limitKeys);return json({error:'Incorrect email or password.'},401);}
  if(b.action==='login')clearFailures(limitKeys);
  const hash=b.action==='register'?await passwordHash(b.password):null;
  const saved=await transact(db=>{
    const existing=find(db);
    if(hash && existing)return false;
    const id=hash?randomUUID():existing?.id;
    if(!id)return false;
    db.customers??={};db.customerSessions??={};
    if(hash)db.customers[id]={id,email,hash};
    if(old){
      const guest=ownerHash(old);
      if(!db.customerSessions[guest]) for(const o of db.orders) if(o.owner===guest)o.owner='account:'+id;
      delete db.customerSessions[guest];
    }
    db.customerSessions[ownerHash(token)]={user:id,expires:Date.now()+30*86400000};
    return true;
  });
  return saved?rotated(req,token,email):json({error:'Account could not be created. Try signing in.'},409);
}
async function deleteAccount(req:NextRequest){
  if(!sameOrigin(req)||!enabled())return json({error:'Unavailable.'},403);
  const old=customerIdentity(req);
  if(old)await transact(db=>{if(db.customerSessions)delete db.customerSessions[ownerHash(old)];});
  return rotated(req,newCustomer(),null);
}
