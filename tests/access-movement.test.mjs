import test from 'node:test';import assert from 'node:assert/strict';
import {verifyMovement,villageSeed} from '../services/village.js';
const now=Date.parse('2026-11-14T12:00:00Z');
test('scan in requires an unexpired active pass and rejects replay',()=>{
 const pass={status:'Active',expiresAt:new Date(now+300000).toISOString()};
 assert.equal(verifyMovement(pass,'in',now).ok,true);
 for(const status of ['Inside','Completed','Cancelled','Used'])assert.equal(verifyMovement({...pass,status},'in',now).ok,false);
 for(const expiresAt of ['invalid',new Date(now).toISOString(),new Date(now-1).toISOString()])assert.equal(verifyMovement({...pass,expiresAt},'in',now).ok,false);
});
test('exit requires an open admission; expiry never prevents recording a departure',()=>{
 assert.equal(verifyMovement({status:'Inside',expiresAt:new Date(now-86400000).toISOString()},'out',now).ok,true);
 for(const status of ['Active','Completed','Cancelled'])assert.equal(verifyMovement({status},'out',now).ok,false);
 assert.equal(verifyMovement(null,'out',now).ok,false);assert.equal(verifyMovement({status:'Inside'},'sideways',now).ok,false);
});
test('entire visitor journey has a single admission and a single departure',()=>{
 const pass={status:'Active',expiresAt:new Date(now+1000).toISOString()};assert.equal(verifyMovement(pass,'out',now).ok,false);
 assert.equal(verifyMovement(pass,'in',now).ok,true);pass.status='Inside';
 assert.equal(verifyMovement(pass,'in',now).ok,false);assert.equal(verifyMovement(pass,'out',now+5000).ok,true);pass.status='Completed';
 assert.equal(verifyMovement(pass,'out',now+5000).ok,false);assert.equal(verifyMovement(pass,'in',now).ok,false);
});
test('contribution and camera entitlement cannot affect the gate decision',()=>{
 for(const contribution of ['Received','Pending','Unconfirmed'])for(const cctvAccess of [true,false])assert.equal(verifyMovement({status:'Active',expiresAt:new Date(now+1000).toISOString(),contribution,cctvAccess},'in',now).ok,true);
});
test('fresh demo sessions have isolated helper offers and saved places',()=>{const a=villageSeed(),b=villageSeed();a.neighbourHelp[0].offers.push('me');a.places[0].saved=true;assert.deepEqual(b.neighbourHelp[0].offers,[]);assert.equal(b.places[0].saved,false)});
