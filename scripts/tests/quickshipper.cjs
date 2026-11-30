const assert=require('node:assert/strict');
const path=require('node:path');
const {load,root}=require('./load-domain.cjs');
const {sandboxOffers,validQuote}=load(path.join(root,'lib/quickshipper/sandbox.ts'));
const q={from:{street:'Pickup',latitude:41.7,longitude:44.7},to:{street:'Dropoff',latitude:41.71,longitude:44.72},weight:1,width:2,height:3,length:4,cash:true};
(async()=>{
 assert.ok(validQuote(q));
 assert.equal(validQuote({...q,to:{...q.to,latitude:181}}),false);
 process.env.QUICKSHIPPER_TEST_USERNAME='test';process.env.QUICKSHIPPER_TEST_PASSWORD='fixture';
 let calls=0;
 const result=await sandboxOffers(q,async(url,options)=>{
 calls++;
 if(calls===1){assert.equal(options.body.get('scope'),'DeliveryApi');assert.equal(options.body.get('grant_type'),'password');return Response.json({access_token:'test-token'});}
 assert.equal(url.hostname,'delivery-test.quickshipper.ge');assert.equal(url.searchParams.get('CartWeight'),'1');assert.equal(url.searchParams.get('parcels[0].height'),'3');assert.equal(options.headers.Authorization,'Bearer test-token');
 const provider={isActive:true,hasCashOnDelivery:true,serviceFee:2,providerName:'Test',providerId:2,prices:[{amount:6,currency:'GEL',id:'q1'}]};
 return Response.json({success:true,fees:[provider,{...provider,isActive:false},{...provider,hasCashOnDelivery:false}]});
 });
 assert.equal(result.length,1);assert.equal(result[0].amount,6);assert.equal(calls,2);
 console.log('QuickShipper sandbox quote contract checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
