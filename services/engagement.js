export function whatsappUrl(value){
 let u;try{u=new URL(String(value||'').trim())}catch{throw Error('Paste a complete WhatsApp group invitation URL.')}
 if(u.protocol!=='https:'||u.hostname!=='chat.whatsapp.com'||u.username||u.password||u.port||!/^\/[A-Za-z0-9_-]{10,100}\/?$/.test(u.pathname)||u.href.length>500)throw Error('Use an official https://chat.whatsapp.com/ group invitation link.');
 u.hash='';return u.href;
}
export function whatsappDetails(value){const name=String(value.name||'').trim(),description=String(value.description||'').trim(),status=value.status||'Active';if(name.length<3||name.length>80||description.length<10||description.length>600)throw Error('Add a name (3–80 characters) and description (10–600 characters).');if(!['Active','Archived'].includes(status))throw Error('Choose Active or Archived.');return {name,description,url:whatsappUrl(value.url),status};}
export function pollDetails(value){const question=String(value.question||'').trim(),description=String(value.description||'').trim(),options=(value.options||[]).map(x=>String(x).trim()),status=value.status||'Draft';if(question.length<5||question.length>160||description.length>1000)throw Error('Use a question of 5–160 characters and a description under 1,000 characters.');if(options.length<2||options.length>5||options.some(x=>!x||x.length>120)||new Set(options.map(x=>x.toLowerCase())).size!==options.length)throw Error('Add 2–5 distinct options, each under 120 characters.');if(!['Draft','Open','Closed','Archived'].includes(status))throw Error('Choose a valid poll status.');return {question,description,options,status};}
export const emptyCounts=()=>[0,0,0,0,0];
export function pollTally(poll,previous,choice){
 if(poll.status!=='Open')throw Error('This poll is closed.');
 if(!Number.isInteger(choice)||choice<0||choice>=poll.options.length)throw Error('Choose a valid poll option.');
 if(previous!==null&&(!Number.isInteger(previous)||previous<0||previous>=poll.options.length))throw Error('The saved vote is invalid. Ask an administrator for help.');
 if(!Array.isArray(poll.counts)||poll.counts.length!==5||poll.counts.some(n=>!Number.isSafeInteger(n)||n<0)||!Number.isSafeInteger(poll.total)||poll.total<0||poll.counts.reduce((a,b)=>a+b,0)!==poll.total)throw Error('Poll results need administrator attention.');
 const counts=[...poll.counts];if(previous!==null)counts[previous]--;counts[choice]++;if(counts.some(n=>n<0))throw Error('Poll results need administrator attention.');return {counts,total:poll.total+(previous===null?1:0)};
}
export function engagementSeed(){return {whatsappGroups:[],pollVotes:{},polls:[{id:'sample-pulse',question:'What should we improve next?',description:'Choose one priority for our community. Sample responses stay on this device.',options:['Better lighting on shared paths','More community market days','Improved play areas'],status:'Open',counts:[0,0,0,0,0],total:0,createdAt:'2026-11-18T06:00:00.000Z'}]};}
