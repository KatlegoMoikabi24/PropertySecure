import test from 'node:test'; import assert from 'node:assert/strict';
import { financeSummary,verifyDemoPass,permissions } from '../services/domain.js';
test('ledger excludes unapproved funds and retains integer cents',()=>assert.deepEqual(financeSummary([{type:'Income',amountCents:12050,status:'Published'},{type:'Expense',amountCents:2000,status:'Published'},{type:'Income',amountCents:99999,status:'Draft'}]),{income:12050,expenses:2000,balance:10050,pending:99999}));
test('cancelled, replayed, expired and missing passes fail closed',()=>{for(const p of [null,{status:'Cancelled'},{status:'Used'},{status:'Active',expiresAt:'2020-01-01'}])assert.equal(verifyDemoPass(p).ok,false);assert.equal(verifyDemoPass({status:'Active',expiresAt:'2099-01-01'}).ok,true)});
test('household contributions never determine gate access',()=>{for(const contribution of ['Received','Pending','Unconfirmed'])assert.equal(verifyDemoPass({status:'Active',expiresAt:'2099-01-01',contribution}).ok,true)});
test('visitor and security roles exclude private finance',()=>{assert(!permissions.Visitor.includes('finance'));assert(!permissions.Security.includes('finance'));assert(permissions.Admin.includes('admin'))});
