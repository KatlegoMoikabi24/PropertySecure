import test from 'node:test';import assert from 'node:assert/strict';
import {parseRoute,buildRoute,routeTabs} from '../services/router.js';
import {chatSeed,chatTimeline,canEditMessage,EDIT_WINDOW_MS,chatPreview,chatSnippet,roomStatsSeed,unreadFor,replyReference,chatDayLabel} from '../services/chat.js';
test('hash routes round-trip pages, tabs and chat rooms',()=>{
 for(const r of [{page:'overview'},{page:'chat'},{page:'chat',room:'community'},{page:'admin',tab:'Members'},{page:'village',tab:'Help'},{page:'community',tab:'Rules & guidelines'}]){
  const parsed=parseRoute(buildRoute(r));assert.equal(parsed.page,r.page);assert.equal(parsed.tab,r.tab||'');assert.equal(parsed.room,r.room||'')}
});
test('legacy and invalid hashes are handled safely',()=>{
 assert.equal(parseRoute('#overview').page,'overview');assert.equal(parseRoute(''),null);assert.equal(parseRoute('#/nope'),null);assert.equal(parseRoute('#/chat/../../x').room,'');assert.equal(parseRoute('#/admin/Hacker').tab,'');
 assert.equal(buildRoute({page:'bogus'}),'#/overview');assert(routeTabs.admin.includes('Members'));
});
test('timeline groups bubbles, adds day separators and an unread divider',()=>{
 const base=Date.parse('2026-12-16T08:00:00Z');
 const m=(id,uid,min,extra={})=>({id,uid,senderName:uid,body:id,createdAt:new Date(base+min*60000).toISOString(),status:'Visible',...extra});
 const items=chatTimeline([m('a','x',0),m('b','x',1),m('c','y',2),m('d','x',-1500)],{uid:'y',now:base,unread:1});
 assert.equal(items.filter(i=>i.type==='day').length,2);
 const msgs=items.filter(i=>i.type==='msg');assert.equal(msgs.length,4);
 const b=msgs.find(i=>i.key==='b'),a=msgs.find(i=>i.key==='a');assert(a.first&&!a.last);assert(!b.first&&b.last);
 assert.equal(msgs.find(i=>i.key==='c').mine,true);
});
test('messages can be edited only by the owner, for 15 minutes, before deletion',()=>{
 const now=Date.now(),m={id:'1',uid:'me',status:'Visible',createdAt:new Date(now-60000).toISOString()};
 assert(canEditMessage(m,'me',now));assert(!canEditMessage(m,'other',now));
 assert(!canEditMessage({...m,createdAt:new Date(now-EDIT_WINDOW_MS-1000).toISOString()},'me',now));
 assert(!canEditMessage({...m,status:'Removed'},'me',now));assert(!canEditMessage({...m,pending:true},'me',now));
});
test('room statistics and previews are safe for missing data',()=>{
 const stats=roomStatsSeed(chatSeed());for(const id of ['community','men','ladies','youth']){assert(stats[id].memberCount>0);assert(stats[id].messageCount>=chatSeed()[id].length)}
 assert.equal(chatPreview(undefined,'me').text,'Tap to open the conversation');assert.match(chatPreview({messageCount:0,lastMessage:null},'me').text,/No messages/);
 const p=chatPreview({lastMessage:{uid:'me',senderName:'Me',body:'Message removed'},lastAt:new Date().toISOString()},'me');assert.equal(p.text,'You: This message was deleted');
 assert.equal(unreadFor({messageCount:10},4),6);assert.equal(unreadFor({messageCount:3},9),0);
 assert.equal(chatSnippet('x'.repeat(200),50).length,50);
 assert.deepEqual(Object.keys(replyReference({id:'1',senderName:'A',body:'hi'})),['id','senderName','snippet']);
 assert.equal(chatDayLabel(Date.now()),'Today');
});
