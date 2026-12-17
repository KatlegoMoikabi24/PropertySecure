export function money(cents) { return new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR',maximumFractionDigits:0}).format(cents / 100) }
export function financeSummary(entries) {
 const published = entries.filter(x=>x.status==='Published');
 const income=published.filter(x=>x.type==='Income').reduce((s,x)=>s+x.amountCents,0);
 const expenses=published.filter(x=>x.type==='Expense').reduce((s,x)=>s+x.amountCents,0);
 return {income,expenses,balance:income-expenses,pending:entries.filter(x=>x.status!=='Published').reduce((s,x)=>s+x.amountCents,0)};
}
export function verifyDemoPass(pass, now=Date.now()) {
 if(!pass) return {ok:false,message:'Pass not found. Verify with the resident.'};
 if(pass.status!=='Active') return {ok:false,message:`Pass is ${pass.status.toLowerCase()}. Entry not approved.`};
 if(!Number.isFinite(new Date(pass.expiresAt).getTime())||new Date(pass.expiresAt).getTime()<=now) return {ok:false,message:'This pass has expired. Request a new invitation.'};
 return {ok:true,message:'Valid invitation. Confirm identity before recording entry.'};
}
export const permissions={Resident:['fitness','education','rewards','overview','market','access','chat','community','village','cctv','finance','support','home','map'],Visitor:['overview','market','community','village','support'],Security:['overview','gate','map','community','village','cctv'],Admin:['fitness','education','rewards','overview','market','access','chat','community','village','cctv','finance','support','home','map','gate','admin']};
