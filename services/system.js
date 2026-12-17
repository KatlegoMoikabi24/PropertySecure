// Administrator "System view": one searchable, filterable, exportable table over everything the portal can see.
const sysMs=v=>v?.toMillis?v.toMillis():v?.seconds?v.seconds*1000:v?new Date(v).getTime()||0:0;
const sysZone='Africa/Johannesburg';
export const systemDateTime=v=>{const t=sysMs(v);return t?new Date(t).toLocaleString('en-ZA',{timeZone:sysZone,day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):''};
export const systemDatasets=[
 {id:'activity',label:'Activity log',icon:'history',hint:'Every admin action and gate scan, newest first.',statusLabel:'Type',dateLabel:'When',columns:[['when','When'],['kind','Type'],['actor','Who'],['message','What happened']]},
 {id:'members',label:'Residents',icon:'account-group-outline',hint:'Everyone loaded in the directory. Use Load more on People & access for the rest.',statusLabel:'Status',dateLabel:'',columns:[['name','Name'],['house','House'],['extension','Ext.'],['role','Role'],['plan','Plan'],['subscription','Subscription'],['status','Account'],['gender','Gender']]},
 {id:'requests',label:'Requests',icon:'inbox-outline',hint:'Membership, vehicle and household requests.',statusLabel:'Status',dateLabel:'',columns:[['name','Name'],['house','House'],['kind','Type'],['status','Status'],['extension','Ext.'],['email','Email']]},
 {id:'reports',label:'Reports',icon:'flag-outline',hint:'Concerns, care requests, enquiries and chat reports.',statusLabel:'Status',dateLabel:'Reported',columns:[['when','Reported'],['category','Category'],['title','Title'],['from','From'],['status','Status'],['body','Details']]},
 {id:'alerts',label:'Panic alerts',icon:'alert-circle-outline',hint:'Security alerts raised by residents.',statusLabel:'Status',dateLabel:'Raised',columns:[['when','Raised'],['title','Type'],['status','Status'],['body','Message'],['location','Location']]},
 {id:'businesses',label:'Businesses',icon:'storefront-outline',hint:'Directory listings and moderation status.',statusLabel:'Status',dateLabel:'',columns:[['seller','Business'],['title','Listing'],['category','Category'],['status','Status'],['price','Price']]},
 {id:'draws',label:'Prize draws',icon:'trophy-outline',hint:'Every prize draw: how many entries, who entered and who won.',statusLabel:'Status',dateLabel:'Opened',columns:[['when','Opened'],['prize','Prize'],['status','Status'],['spins','Wheel spins'],['entries','Entries'],['entrants','Neighbours'],['winner','Winner'],['ticket','Winning ticket']]},
 {id:'entries',label:'Draw entries',icon:'ticket-outline',hint:'Who is in the open draw, how they earned their tickets and their chance.',statusLabel:'How they earn',dateLabel:'',columns:[['name','Neighbour'],['house','House'],['tickets','Tickets'],['chance','Chance'],['spin','From spins'],['share','From shares'],['referral','From referrals'],['bonus','Welcome bonus']]},
 {id:'chats',label:'Chat groups',icon:'forum-outline',hint:'Group chats with members joined and messages sent.',statusLabel:'Status',dateLabel:'Last message',columns:[['name','Group'],['audience','Audience'],['status','Status'],['members','Members joined'],['messages','Messages'],['when','Last message']]}
];
const sysSubscription=(m,now)=>{if(m.subscriptionStatus==='Suspended')return 'Suspended';if(!m.subscriptionUntil)return m.subscriptionStatus||'Inactive';return sysMs(m.subscriptionUntil)<now?'Expired':(m.subscriptionStatus||'Active')};
export function buildDataset(id,ctx){
 const {data={},members=[],gateLogs=[],groups=[],stats={},now=Date.now(),nameOf=()=>'',draws=[],entries=[]}=ctx;
 const who=a=>nameOf(a)||(String(a||'').length>20?String(a).slice(0,8)+'…':a||'System');
 if(id==='activity')return [...(data.audit||[]).map(a=>({id:'a'+a.id,raw:a,personId:a.actor||'',at:sysMs(a.at||a.createdAt),when:systemDateTime(a.at||a.createdAt),kind:String(a.kind||'admin'),status:String(a.kind||'admin'),actor:who(a.actor),message:a.message||''})),...gateLogs.map(g=>({id:'g'+g.id,raw:g,personId:g.actor||'',at:sysMs(g.at||g.createdAt),when:systemDateTime(g.at||g.createdAt),kind:'gate',status:'gate',actor:who(g.actor),message:g.message||''}))].sort((a,b)=>b.at-a.at);
 if(id==='members')return members.map(m=>{const sub=sysSubscription(m,now);return {id:m.id,raw:m,personId:m.id,at:0,name:m.displayName||'',house:m.householdId||'',extension:m.extension||'',role:m.role||'Resident',plan:m.plan||'Basic',subscription:sub,status:m.approved?'Approved':'Not approved',gender:m.gender||'',search:m.id}});
 if(id==='requests')return (data.requests||[]).map(r=>({id:r.id,raw:r,personId:r.ownerId||r.uid||'',at:sysMs(r.createdAt||r.at),name:r.name||'',house:r.house||'',kind:r.kind||'Membership',status:r.status||'Pending',extension:r.extension||'',email:r.email||''}));
 if(id==='reports')return (data.reports||[]).map(r=>({id:r.id,raw:r,personId:r.ownerId||'',at:sysMs(r.at||r.createdAt),when:systemDateTime(r.at||r.createdAt),category:r.category||'General',title:r.title||'',from:nameOf(r.ownerId)||r.senderName||'',status:r.status||'Open',body:r.body||''})).sort((a,b)=>b.at-a.at);
 if(id==='alerts')return (data.panicAlerts||[]).map(r=>({id:r.id,raw:r,personId:r.ownerId||r.uid||r.userId||'',at:sysMs(r.at||r.createdAt),when:systemDateTime(r.at||r.createdAt),title:r.title||'Alert',status:r.status||'Open',body:r.body||'',location:typeof r.location==='string'?r.location:r.location?.label||''})).sort((a,b)=>b.at-a.at);
 if(id==='businesses')return (data.listings||[]).map(l=>({id:l.id,raw:l,personId:l.ownerId||'',at:sysMs(l.createdAt),seller:l.seller||'',title:l.title||'',category:l.category||'',status:l.status||'Published',price:l.amount!=null?'R'+Number(l.amount).toLocaleString('en-ZA'):l.price!=null?'R'+Number(l.price).toLocaleString('en-ZA'):''}));
 if(id==='draws')return draws.map(d=>({id:d.id,raw:d,at:sysMs(d.createdAt),when:systemDateTime(d.createdAt),prize:(d.emoji?d.emoji+' ':'')+(d.prize||''),status:d.status||'Open',spins:(d.spinEveryDays||1)<=1?'Every day':'Every '+d.spinEveryDays+' days',entries:d.totalEntries||0,entrants:d.entrants||0,winner:d.winnerName?d.winnerName+(d.winnerHouse?' · house '+d.winnerHouse:''):'',ticket:d.method==='wheel'?'Won on the wheel':d.winningTicket?d.winningTicket+' of '+(d.totalEntries||0):'',personId:d.winnerUid||''}));
 if(id==='entries'){const open=draws.find(d=>d.status==='Open'),total=open?.totalEntries||0;return [...entries].sort((a,b)=>(b.count||0)-(a.count||0)).map(e=>({id:e.uid||e.id,raw:e,at:0,name:e.name||'',house:e.house||'',tickets:e.count||0,chance:total?((e.count||0)/total*100).toFixed(1)+'%':'',spin:e.spin||0,share:e.share||0,referral:e.referral||0,bonus:e.bonus||0,status:(e.referral||0)>0?'Invites friends':(e.share||0)>0?'Shares':'Spins only',personId:e.uid||e.id}))}
 if(id==='chats')return groups.map(g=>{const st=stats[g.id]||{};return {id:g.id,raw:g,personId:'',at:sysMs(st.lastAt),when:systemDateTime(st.lastAt),name:g.name,audience:g.audience||'Everyone',status:g.status||'Active',members:st.memberCount??'',messages:st.messageCount??''}});
 return [];
}
export function filterRows(rows,{q='',status='All',from='',to=''}={}){
 const needle=q.trim().toLowerCase(),f=from?new Date(from+'T00:00:00+02:00').getTime():0,t=to?new Date(to+'T23:59:59+02:00').getTime():0;
 return rows.filter(r=>(status==='All'||String(r.status).toLowerCase()===status.toLowerCase())&&(!f||(r.at&&r.at>=f))&&(!t||(r.at&&r.at<=t))&&(!needle||Object.values(r).some(v=>typeof v==='string'&&v.toLowerCase().includes(needle))));
}
export const statusOptions=rows=>['All',...[...new Set(rows.map(r=>String(r.status||'')).filter(Boolean))].sort()];
const safeCell=v=>{let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return /[",\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t};
export function toCsv(columns,rows){return '﻿'+[columns.map(c=>safeCell(c[1])).join(','),...rows.map(r=>columns.map(c=>safeCell(r[c[0]])).join(','))].join('\r\n')}
export function systemKpis({data={},members=[],counts=null,stats={},groups=[],kitty=0,now=Date.now(),draws=[],entries=[]}={}){
 const openDraw=draws.find(d=>d.status==='Open'),drawn=draws.filter(d=>d.status==='Drawn'),refEntries=entries.reduce((t,e)=>t+(e.referral||0),0),invites=entries.filter(e=>(e.referral||0)>0).length;
 const n=(live,local)=>live!=null?live:local;
 const subs=members.filter(m=>sysSubscription(m,now)==='Expired').length;
 const rooms=groups.filter(g=>g.status==='Active');
 const joined=Math.max(0,stats.community?.memberCount||0,...Object.values(stats).map(s=>s.memberCount||0));
 const msgs=Object.values(stats).reduce((t,s)=>t+(s.messageCount||0),0);
 const pending=n(counts?.requestsPending,(data.requests||[]).filter(r=>r.status==='Pending').length);
 const open=n(counts?.reportsOpen,(data.reports||[]).filter(r=>r.status!=='Resolved').length);
 const alerts=n(counts?.alertsOpen,(data.panicAlerts||[]).filter(a=>a.status==='Open').length);
 const mTotal=n(counts?.members,members.length),mApproved=n(counts?.approved,members.filter(m=>m.approved).length);
 const lp=n(counts?.listingsPublished,(data.listings||[]).filter(l=>!l.status||l.status==='Published').length),lq=n(counts?.listingsPending,(data.listings||[]).filter(l=>l.status==='Pending').length);
 return [
  {id:'members',label:'Residents',value:mTotal,sub:mApproved+' approved',icon:'account-group-outline',tone:'t0'},
  {id:'requests',label:'Awaiting approval',value:pending,sub:'membership & household',icon:'inbox-outline',tone:pending?'warn':'t2',status:'Pending'},
  {id:'alerts',label:'Open panic alerts',value:alerts,sub:'needs a response',icon:'alert-circle-outline',tone:alerts?'bad':'t2',status:'Open'},
  {id:'reports',label:'Open reports',value:open,sub:'concerns & chat reports',icon:'flag-outline',tone:open?'warn':'t2',status:'Open'},
  {id:'businesses',label:'Businesses live',value:lp,sub:lq+' awaiting review',icon:'storefront-outline',tone:'t1'},
  {id:'chats',label:'Chat groups',value:rooms.length,sub:(joined?joined+' neighbours · ':'')+msgs+' messages',icon:'forum-outline',tone:'t3'},
  {id:'members',label:'Expired subscriptions',value:subs,sub:'among loaded residents',icon:'history',tone:subs?'warn':'t2',status:'All',q:'Expired'},
  {id:'draws',label:openDraw?'Entries in the open draw':'Prize draw',value:openDraw?openDraw.totalEntries||0:'None open',sub:openDraw?(openDraw.entrants||0)+' neighbours · '+(openDraw.prize||''):'open one in Prize draws',icon:'trophy-outline',tone:openDraw?'t1':'warn',status:'Open'},
  {id:'draws',label:'Winners drawn',value:drawn.length,sub:drawn[0]?'latest: '+(drawn[0].winnerName||'—'):'no winners yet',icon:'gift-outline',tone:'t3',status:'Drawn'},
  {id:'entries',label:'Invite entries earned',value:refEntries,sub:invites?invites+' neighbours invited friends':'from referrals in the open draw',icon:'account-plus-outline',tone:'t2'},
  {id:'activity',label:'Audit entries',value:n(counts?.auditAll,(data.audit||[]).length),sub:'admin actions recorded',icon:'file-document-outline',tone:'t4'}
 ];
}
