import {NextRequest,NextResponse} from "next/server";
import {authenticated,sameOrigin} from "@/lib/admin/auth";
import {sandboxOffers,validQuote} from "@/lib/quickshipper/sandbox";
export async function POST(req:NextRequest){
  const reply=(data:unknown,status:number)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
  if(!authenticated(req))return reply({error:"Admin sign-in required."},401);
  if(!sameOrigin(req))return reply({error:"Invalid origin."},403);
  const raw=await req.text();
  if(raw.length>4096)return reply({error:"Request too large."},413);
  let q;try{q=JSON.parse(raw);}catch{return reply({error:"Invalid quote request."},400);}
  if(!validQuote(q))return reply({error:"Check both addresses, coordinates and parcel measurements."},400);
  try{return reply({offers:await sandboxOffers(q)},200);}
  catch(e){return reply({error:e instanceof Error?e.message:"QuickShipper unavailable."},503);}
}
