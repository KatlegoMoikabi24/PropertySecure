import test from 'node:test'
import assert from 'node:assert/strict'
import {inboxFeed,inboxUnread,inboxGroups,inboxAgo,inboxArrivals,inboxPayload,gateInboxMessage,reportInboxMessage,approvalInboxMessage,inboxSeed} from '../services/inbox.js'

const now=Date.parse('2026-12-16T12:00:00Z')
const iso=ms=>new Date(now-ms).toISOString()

test('payload is clipped to the limits the rules enforce',()=>{
  const p=inboxPayload('gate',{title:'x'.repeat(300),body:'y'.repeat(900),route:'#/'+'z'.repeat(200),houseId:'37937'})
  assert.equal(p.title.length,100);assert.equal(p.body.length,300);assert.equal(p.route.length,60);assert.equal(p.houseId,'37937')
  assert.equal(inboxPayload('nope',{title:'t'}).kind,'message')
})

test('gate message names the visitor, reason and house',()=>{
  const m=gateInboxMessage({visitorName:'Thabo',purpose:'Delivery',houseId:'12'})
  assert.equal(m.kind,'gate');assert.match(m.body,/Thabo/);assert.match(m.body,/Delivery/);assert.equal(m.houseId,'12')
  assert.match(gateInboxMessage({}).body,/A visitor/)
})

test('report and approval messages read plainly',()=>{
  assert.match(reportInboxMessage({title:'Street light'},'resolved').title,/resolved/)
  const r=reportInboxMessage({title:'Street light'},'reply','On the repair list');assert.match(r.body,/repair list/);assert.match(r.body,/Street light/)
  assert.match(approvalInboxMessage('Approved','Membership').title,/Welcome/)
  assert.match(approvalInboxMessage('Declined','vehicle','Plate unreadable').body,/Plate unreadable/)
  assert.equal(approvalInboxMessage('Declined','Membership').route,'')
})

test('feed merges personal items and notices, newest first, with unread flags',()=>{
  const items=[{id:'a',kind:'gate',title:'Gate',at:iso(60e3),read:false},{id:'b',kind:'report',title:'Old',at:iso(48*3600e3),read:true}]
  const notices=[{id:'n1',title:'Meeting',category:'Meeting',date:'2026-12-20',createdAt:iso(3600e3)},{id:'n2',title:'Older notice',createdAt:iso(72*3600e3)}]
  const rows=inboxFeed({items,notices,seenAt:now-2*3600e3})
  assert.deepEqual(rows.map(r=>r.key),['p:a','n:n1','p:b','n:n2'])
  assert.equal(rows.find(r=>r.key==='n:n1').unread,true)
  assert.equal(rows.find(r=>r.key==='n:n2').unread,false)
  assert.equal(inboxUnread(rows),2)
})

test('notices without a posted time are never flagged unread',()=>{
  const rows=inboxFeed({notices:[{id:'x',title:'Seeded notice',date:'2026-11-21'}],seenAt:0})
  assert.equal(inboxUnread(rows),0)
})

test('groups split into Today, Yesterday and Earlier',()=>{
  const day=(h)=>({t:now-h*3600e3,key:'k'+h})
  const g=inboxGroups([day(1),day(20),day(80)],now)
  assert.deepEqual(g.map(x=>x.label),['Today','Yesterday','Earlier'])
  assert.equal(inboxGroups([],now).length,0)
})

test('relative times',()=>{
  assert.equal(inboxAgo(now-10e3,now),'Just now');assert.equal(inboxAgo(now-5*60e3,now),'5 min ago')
  assert.equal(inboxAgo(now-3*3600e3,now),'3 h ago');assert.equal(inboxAgo(now-30*3600e3,now),'Yesterday')
})

test('arrivals only report new unread items after the first load',()=>{
  const rows=[{id:'1',read:false},{id:'2',read:true},{id:'3',read:false}]
  assert.deepEqual(inboxArrivals(null,rows),[])
  assert.deepEqual(inboxArrivals(new Set(['1']),rows).map(r=>r.id),['3'])
})

test('demo seed has something for every role',()=>{
  const roles=new Set(inboxSeed(now).map(i=>i.forRole))
  for(const r of ['Resident','Security','Admin'])assert.ok(roles.has(r),r)
})
