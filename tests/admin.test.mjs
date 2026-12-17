import test from 'node:test';import assert from 'node:assert/strict';
import {externalPage,reviewChecks,approvedHousehold,businessPatch} from '../services/admin.js';
const applicant={uid:'applicant-1',house:'123',street:'Mopane Street',extension:'4',name:'Nyeleti Baloyi',dob:'1998-04-12',status:'Pending'};
test('approval requires both explicit checks; rejection requires an applicant-facing reason',()=>{
 for(const f of [{status:'Approved'},{status:'Approved',identityVerified:true},{status:'Declined',reason:' '}])assert.throws(()=>reviewChecks(applicant,f));
 assert.doesNotThrow(()=>reviewChecks(applicant,{status:'Approved',identityVerified:true,addressVerified:true}));
 assert.throws(()=>reviewChecks({...applicant,status:'Approved'},{status:'Approved',identityVerified:true,addressVerified:true}));
});
test('household approval links the auth UID, preserves other residents and vehicles, and rejects conflicts',()=>{
 const old={street:'Mopane Street',extension:'4',residents:[{uid:'existing',name:'Kagiso Mokwena'}],vehicles:[{plate:'SAMPLE GP'}],activeNames:['Kagiso Mokwena']};
 const next=approvedHousehold(applicant,old);assert.equal(next.residents.at(-1).uid,'applicant-1');assert.equal(next.residents.length,2);assert.deepEqual(next.vehicles,old.vehicles);assert.equal(old.residents.length,1);
 assert.throws(()=>approvedHousehold(applicant,{...old,extension:'5'}));assert.throws(()=>approvedHousehold(applicant,next));
});
test('new households carry the verified full address and member identity',()=>{
 const h=approvedHousehold(applicant,null);assert.equal(h.number,'123');assert.equal(h.extension,'4');assert.deepEqual(h.activeNames,['Nyeleti Baloyi']);assert.equal(h.residents[0].dob,applicant.dob);
});
test('external business links reject script, insecure, credential-bearing and non-public targets',()=>{
 for(const url of ['javascript:alert(1)','http://example.com','https://user:pass@example.com','https://localhost','https://127.0.0.1']){
  assert.throws(()=>externalPage(url));
 }
 assert.equal(externalPage('https://example.com/app?q=local'),'https://example.com/app?q=local');
});
test('business moderation requires a valid URL, positive integer cents and a known status',()=>{
 const b={seller:'Sample business',title:'Service',description:'A local service.',externalUrl:'https://example.com',price:1500,status:'Published'};
 assert.equal(businessPatch(b).externalUrl,'https://example.com/');assert.throws(()=>businessPatch({...b,externalUrl:''}));assert.throws(()=>businessPatch({...b,price:NaN}));assert.throws(()=>businessPatch({...b,status:'Unknown'}));
 assert.equal(businessPatch({...b,status:'Archived'}).status,'Archived');
});
