export const roomDefinitions = [
 {id:'community',name:'The stoep',label:'Community chat',icon:'sofa-outline',theme:'stoep',tag:'EVERYONE’S WELCOME',description:'A quick hello, a useful heads-up, a neighbour who knows.',topic:'Neighbourhood questions and everyday catch-ups. Urgent security matters go to the gate, not this chat.'},
 {id:'men',audience:'Men',name:'Men’s conference',label:'Men’s conference',icon:'account-group-outline',theme:'gents',tag:'GENTS, PULL UP A CHAIR',description:'Life, football, fatherhood. And the occasional braai debate.',topic:'A respectful space to connect, share advice and organise activities. No harassment or personal attacks.'},
 {id:'ladies',audience:'Women',name:'Ladies’ lounge',label:'Ladies’ lounge',icon:'flower-tulip-outline',theme:'ladies',tag:'THERE’S ROOM FOR YOU',description:'Good company, shared advice and plans worth making.',topic:'Share useful advice, local opportunities and plans. Ask before sharing anyone’s personal information.'},
 {id:'youth',name:'Youth corner',label:'Youth corner',icon:'basketball',theme:'youth',tag:'OUR NEXT CHAPTER',description:'Study buddies, sport, skills and ideas for what’s next.',topic:'Keep this room family-friendly. No private messaging, meet-up addresses, phone numbers or personal photos. Report anything uncomfortable.'}
]
export function chatSeed(){
 const at=(hour,minute)=>new Date(new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'})+'T'+hour+':'+minute+':00+02:00').toISOString();
 return {
 community:[{id:'c1',uid:'sample-thabo',senderName:'Thabo Morake',body:'Howzit neighbours 👋 Anyone know a reliable plumber around here? Kitchen tap won’t stop dripping.',createdAt:at('08','10'),status:'Visible'},{id:'c2',uid:'sample-nomsa',senderName:'Nyeleti Baloyi',body:'Check the local market, Thabo. There’s a handyman under Repairs & trades.',createdAt:at('08','14'),status:'Visible'},{id:'c3',uid:'sample-thabo',senderName:'Thabo Morake',body:'Found him. Thanks! Nice having everything in one place.',createdAt:at('08','17'),status:'Visible'}],
 men:[{id:'m1',uid:'sample-sipho',senderName:'Tiyani Chauke',body:'Gents, who’s keen for a Saturday morning walk? 07:00 by the main gate. All fitness levels welcome.',createdAt:at('07','35'),status:'Visible'},{id:'m2',uid:'sample-thabo',senderName:'Thabo Morake',body:'I’m in. But we’re walking, neh? No surprise marathon 😂',createdAt:at('07','42'),status:'Visible'},{id:'m3',uid:'sample-sipho',senderName:'Tiyani Chauke',body:'Walking only! We can plan the next community braai on the way.',createdAt:at('07','45'),status:'Visible'}],
 ladies:[{id:'l1',uid:'sample-lerato',senderName:'Refilwe Modise',body:'Morning ladies 🌻 Anyone joining the community market day? Thinking of sharing a stall for our home-made things.',createdAt:at('08','00'),status:'Visible'},{id:'l2',uid:'sample-nthabi',senderName:'Tsakani Hlungwani',body:'Yes please! I can bring cupcakes. Let’s ask the organisers about a shared table.',createdAt:at('08','08'),status:'Visible'},{id:'l3',uid:'sample-lerato',senderName:'Refilwe Modise',body:'Love that. I’ll bring the plants. Saturday is sorted.',createdAt:at('08','12'),status:'Visible'}],
 youth:[{id:'y1',uid:'sample-neo',senderName:'Karabo Mokwena',body:'Anyone keen for a study session before five-a-side this weekend? Maths first, goals after ⚽',createdAt:at('08','20'),status:'Visible'},{id:'y2',uid:'sample-naledi',senderName:'Naledi Motsumi',body:'Count me in for the maths part 😅 Which topics?',createdAt:at('08','23'),status:'Visible'},{id:'y3',uid:'sample-neo',senderName:'Karabo Mokwena',body:'Algebra and functions. We can arrange it through the community centre.',createdAt:at('08','25'),status:'Visible'}]
 }
}
export function validateChatBody(value){const body=String(value||'').trim();if(!body)throw Error('Write a message first.');if(body.length>600)throw Error('Keep it to 600 characters so everyone can follow along.');return body;}
export function mayChat(role){return ['Resident','Admin'].includes(role)}

// ---- Chat helpers (shared by the demo and the live app) ----
export const EDIT_WINDOW_MS=15*60*1000;
export const chatMillis=value=>value?.toMillis?value.toMillis():value?.seconds?value.seconds*1000:new Date(value||0).getTime();
const zone='Africa/Johannesburg';
export const chatDayKey=ms=>new Date(ms).toLocaleDateString('en-CA',{timeZone:zone});
export function chatDayLabel(ms,now=Date.now()){
 const key=chatDayKey(ms);if(key===chatDayKey(now))return 'Today';
 if(key===chatDayKey(now-864e5))return 'Yesterday';
 return new Date(ms).toLocaleDateString('en-ZA',{timeZone:zone,weekday:'short',day:'numeric',month:'short'});
}
export function chatSnippet(body,max=80){const text=String(body||'').replace(/\s+/g,' ').trim();return text.length>max?text.slice(0,max-1)+'…':text}
export function canEditMessage(m,uid,now=Date.now()){return !!m&&m.uid===uid&&m.status!=='Removed'&&!m.pending&&now-chatMillis(m.createdAt)<=EDIT_WINDOW_MS}
export function replyReference(m){return {id:m.id,senderName:m.senderName,snippet:chatSnippet(m.body,90)}}
// Turns messages into a WhatsApp-style timeline: day separators, an unread divider and grouped bubbles.
export function chatTimeline(messages,{uid,now=Date.now(),readMillis=0,unread=0}={}){
 const items=[];let lastDay='',prev=null,unreadPlaced=!unread;
 const sorted=[...messages].sort((a,b)=>chatMillis(a.createdAt)-chatMillis(b.createdAt));
 const firstUnread=unread?sorted.length-Math.min(unread,sorted.length):-1;
 sorted.forEach((m,index)=>{
  const at=chatMillis(m.createdAt),day=chatDayKey(at);
  if(day!==lastDay){items.push({type:'day',key:'d'+day,label:chatDayLabel(at,now)});lastDay=day;prev=null}
  if(!unreadPlaced&&index===firstUnread&&m.uid!==uid){items.push({type:'unread',key:'unread',count:sorted.length-index});unreadPlaced=true;prev=null}
  const grouped=prev&&prev.uid===m.uid&&at-chatMillis(prev.createdAt)<5*60*1000;
  items.push({type:'msg',key:m.id,message:m,mine:m.uid===uid,first:!grouped,last:true});
  if(grouped){const before=items[items.length-2];if(before&&before.type==='msg')before.last=false}
  prev=m;
 });
 return items;
}
export const unreadFor=(stats,readCount)=>Math.max(0,Number(stats?.messageCount||0)-Number(readCount||0));
export function chatPreview(stats,uid){
 if(!stats)return {text:'Tap to open the conversation',time:0,own:false};const last=stats.lastMessage;if(!last)return {text:'No messages yet. Say hello.',time:0,own:false};
 const body=last.body==='Message removed'?'This message was deleted':last.body;return {text:(last.uid===uid?'You: ':last.senderName.split(' ')[0]+': ')+body,time:chatMillis(stats.lastAt),own:last.uid===uid};
}
export function chatRelative(ms,now=Date.now()){
 if(!ms)return '';const key=chatDayKey(ms);
 if(key===chatDayKey(now))return new Date(ms).toLocaleTimeString('en-ZA',{timeZone:zone,hour:'2-digit',minute:'2-digit'});
 if(key===chatDayKey(now-864e5))return 'Yesterday';
 return new Date(ms).toLocaleDateString('en-ZA',{timeZone:zone,day:'numeric',month:'short'});
}
// Sample statistics for the demo. In the live app these live in roomStats/{room}.
export function roomStatsSeed(chat=chatSeed()){
 const members={community:64,men:23,ladies:31,youth:18};const out={};
 for(const [id,list] of Object.entries(chat)){const last=list.at(-1);out[id]={memberCount:members[id]||12,messageCount:list.length+({community:212,men:96,ladies:143,youth:58}[id]||0),lastMessage:last?{uid:last.uid,senderName:last.senderName,body:chatSnippet(last.body)}:null,lastAt:last?last.createdAt:null}}
 return out;
}
