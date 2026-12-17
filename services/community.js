export const genderOptions=['Male','Female','Other','Prefer not to say'];
export function checkedGender(value){if(!genderOptions.includes(value))throw Error('Please choose a gender option.');return value;}
export function roomAudience(room){return room.id==='men'?'Men':room.id==='ladies'?'Women':room.audience||'Everyone';}
export function mayViewGroup(room,profile){return ['Resident','Admin'].includes(profile?.role)&&(profile?.role==='Admin'||roomAudience(room)==='Everyone'||(roomAudience(room)==='Men'&&profile?.gender==='Male')||(roomAudience(room)==='Women'&&profile?.gender==='Female'));}
export function postDetails(value){
 const title=String(value.title||'').trim(),topic=String(value.topic||'').trim(),body=String(value.body||'').trim(),status=value.status||'Published';
 if(title.length<3||title.length>120)throw Error('Use a title of 3–120 characters.');
 if(topic.length<2||topic.length>40)throw Error('Use a topic of 2–40 characters.');
 if(body.length<10||body.length>4000)throw Error('Write a post of 10–4,000 characters.');
 if(!['Published','Archived'].includes(status))throw Error('Choose Published or Archived.');
 let link=String(value.link||'').trim();if(link){let u;try{u=new URL(link)}catch{throw Error('Add a complete HTTPS resource link.')}if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.includes('.')||u.hostname==='localhost'||/^\d+(\.\d+){3}$/.test(u.hostname)||link.length>500)throw Error('Use a public HTTPS resource link.');link=u.href;}
 return {title,topic,body,link,status};
}
export function rewardDetails(value){
 const title=String(value.title||'').trim(),prize=String(value.prize||'').trim(),details=String(value.details||'').trim(),date=String(value.date||''),status=value.status||'Upcoming',winners=String(value.winners||'').trim();
 if(title.length<3||title.length>100||prize.length<3||prize.length>160)throw Error('Add a short reward title and prize description.');
 if(details.length<10||details.length>2000)throw Error('Explain eligibility and how to participate (10–2,000 characters).');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)throw Error('Choose a valid announcement date.');
 if(!['Upcoming','Winners','Archived'].includes(status))throw Error('Choose a valid reward status.');
 if(winners.length>400)throw Error('Keep winner names under 400 characters.');
 if(status==='Winners'&&(!winners||value.winnerConsent!==true))throw Error('Add the winners’ display names and confirm permission to publish them.');
 if(status==='Upcoming'&&winners)throw Error('Publish winner names only when announcing winners.');
 return {title,prize,details,date,status,winners,winnerConsent:value.winnerConsent===true};
}
export function communitySeed(){return{fitnessPosts:[{id:'sample-walk',title:'A little movement, together.',topic:'Walking',body:'Start with a comfortable walk and build a routine with your neighbours. Pick a pace that suits you, bring water and choose a safe, familiar route.\n\nHave an idea for a village walking club? Request a group in Village chats.',link:'',status:'Published',createdAt:'2026-11-16T06:00:00.000Z'}],educationPosts:[{id:'sample-study',title:'Make room for your next chapter.',topic:'Study skills',body:'Choose one topic, set aside a short study session and write down what you want to understand. Take a break, then test yourself without looking at your notes.\n\nThis centre will carry administrator-checked study resources, skills opportunities and community learning updates.',link:'',status:'Published',createdAt:'2026-11-16T06:00:00.000Z'}],rewards:[{id:'sample-reward',title:'Celebrate a helpful neighbour',prize:'A local thank-you hamper',details:'DEMO EXAMPLE ONLY — no real prize is offered. In the live app, administrators publish the sponsor, eligibility, participation steps and announcement date here.',date:'2026-12-01',status:'Upcoming',winners:'',winnerConsent:false,createdAt:'2026-11-16T06:00:00.000Z'}]};}
