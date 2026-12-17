// Hash routing so a refresh, the back button and a shared link return people to the same screen.
// Examples: #/chat  #/chat/community  #/admin/Members  #/village/Help
export const routeTabs={
 admin:['Overview','System','Members','Businesses','Groups','Draws','Application'],
 village:['Discover','Help','Places','Issues'],
 community:['Noticeboard','Meetings','WhatsApp groups','Polls','Rules & guidelines'],
 rewards:['Play','Upcoming','Winners']
};
export const routePages=['overview','chat','community','village','market','access','home','gate','cctv','map','finance','support','fitness','education','rewards','admin'];
export function parseRoute(hash){
 const raw=String(hash||'').replace(/^#\/?/,'').split('?')[0];
 if(!raw)return null;
 let parts;try{parts=raw.split('/').filter(Boolean).map(decodeURIComponent)}catch{return null}
 const [page,second]=parts;
 if(!routePages.includes(page))return null;
 const route={page,tab:'',room:''};
 if(page==='chat'&&second&&/^[A-Za-z0-9_-]{1,80}$/.test(second))route.room=second;
 else if(routeTabs[page]&&routeTabs[page].includes(second))route.tab=second;
 return route;
}
export function buildRoute({page,tab='',room=''}){
 if(!routePages.includes(page))return '#/overview';
 if(page==='chat')return room?'#/chat/'+encodeURIComponent(room):'#/chat';
 if(routeTabs[page]&&routeTabs[page].includes(tab))return '#/'+page+'/'+encodeURIComponent(tab);
 return '#/'+page;
}
