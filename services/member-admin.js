import {featureCatalog,includedFeatures} from './controls.js'
export const memberPlans=['Basic','Community Plus','Security Plus','Custom'];
export function memberFilterDefaults(){return {approval:'All',subscription:'All',role:'All',plan:'All',gender:'All',extension:'All'};}
export function subscriptionState(m,now=Date.now()){return m.subscriptionStatus==='active'?(Date.parse(m.subscriptionUntil)>now?'Active':'Expired'):m.subscriptionStatus==='suspended'?'Suspended':'Inactive';}
export function memberMatches(m,search,filters,now=Date.now()){
 const f={...memberFilterDefaults(),...filters},q=String(search||'').trim().toLowerCase();
 return (!q||[m.displayName,m.householdId,m.extension,m.id].join(' ').toLowerCase().includes(q))&&(f.approval==='All'||(f.approval==='Approved'?m.approved===true:m.approved!==true))&&(f.subscription==='All'||subscriptionState(m,now)===f.subscription)&&(f.role==='All'||m.role===f.role)&&(f.plan==='All'||(m.plan||'Basic')===f.plan)&&(f.gender==='All'||(m.gender||'Unspecified')===f.gender)&&(f.extension==='All'||String(m.extension||'')===f.extension);
}
export function canManageMember(m,actor){return actor?.approved===true&&actor?.role==='Admin'&&m.id!==actor.id&&!m.systemAdmin&&(actor.systemAdmin===true||m.role==='Resident');}
export function bulkDefaults(){return {approved:'keep',subscriptionStatus:'keep',role:'keep',plan:'keep',changeExpiry:false,expiryDate:'',features:Object.fromEntries(featureCatalog.map(f=>[f.id,'keep']))};}
export function bulkChangeSummary(spec){const rows=[];for(const [key,label] of [['approved','Account approval'],['subscriptionStatus','Subscription'],['role','Role'],['plan','Plan']])if(spec[key]&&spec[key]!=='keep')rows.push({label,value:key==='approved'?(spec[key]==='true'?'Approved':'Paused'):spec[key]});if(spec.changeExpiry)rows.push({label:'Subscription expiry',value:spec.expiryDate||'Date required'});for(const f of featureCatalog)if(spec.features?.[f.id]&&spec.features[f.id]!=='keep')rows.push({label:f.label,value:spec.features[f.id]==='on'?'Enabled':'Disabled'});return rows;}
export function validateBulkSpec(spec){
 if(!spec||typeof spec!=='object')throw Error('Choose the changes to apply.');
 for(const [key,values] of [['approved',['keep','true','false']],['subscriptionStatus',['keep','active','inactive','suspended']],['role',['keep','Resident','Security','Admin']],['plan',['keep',...memberPlans]]])if(!values.includes(spec[key]||'keep'))throw Error('Invalid bulk setting: '+key);
 for(const [key,mode] of Object.entries(spec.features||{}))if(!featureCatalog.some(f=>f.id===key)||!['keep','on','off'].includes(mode))throw Error('Invalid feature setting.');
 if(spec.changeExpiry){const d=String(spec.expiryDate||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d+'T00:00:00Z'))||new Date(d+'T00:00:00Z').toISOString().slice(0,10)!==d)throw Error('Choose a valid subscription expiry date.');}
 if(!bulkChangeSummary(spec).length)throw Error('Choose at least one setting to change.');
}
export function bulkMemberPatch(m,spec,actor,now=Date.now()){
 validateBulkSpec(spec);if(!canManageMember(m,actor))throw Error('A selected account is protected or outside your administrator permissions.');
 if((spec.role||'keep')!=='keep'&&!actor.systemAdmin)throw Error('Only a system administrator can change roles.');
 const patch={};if(spec.approved&&spec.approved!=='keep')patch.approved=spec.approved==='true';for(const key of ['subscriptionStatus','role','plan'])if(spec[key]&&spec[key]!=='keep')patch[key]=spec[key];
 if(spec.changeExpiry)patch.subscriptionUntil=spec.expiryDate+'T21:59:59.000Z';
 if((patch.subscriptionStatus||m.subscriptionStatus)==='active'&&(spec.changeExpiry||patch.subscriptionStatus==='active')&&!(Date.parse(patch.subscriptionUntil||m.subscriptionUntil)>now))throw Error('An active subscription needs a future expiry for every selected user. Choose an expiry or exclude expired accounts.');
 if(Object.values(spec.features||{}).some(v=>v!=='keep'))patch.features=Object.fromEntries(featureCatalog.map(f=>[f.id,spec.features?.[f.id]==='on'?true:spec.features?.[f.id]==='off'?false:typeof m.features?.[f.id]==='boolean'?m.features[f.id]:includedFeatures.includes(f.id)]));
 // Safe defaults only for missing legacy access fields required by existing rules.
 if(!m.subscriptionStatus&&!patch.subscriptionStatus)patch.subscriptionStatus='inactive';if(!m.subscriptionUntil&&!patch.subscriptionUntil)patch.subscriptionUntil='';if(!m.features&&!patch.features)patch.features=Object.fromEntries(featureCatalog.map(f=>[f.id,includedFeatures.includes(f.id)]));
 return patch;
}
export function checkedMemberIds(ids){if(!Array.isArray(ids)||!ids.length||ids.length>100||ids.some(id=>typeof id!=='string'||!id||id.length>128||id.includes('/'))||new Set(ids).size!==ids.length)throw Error('Select 1–100 distinct users.');return ids;}
