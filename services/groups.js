export const groupIcons=['forum-outline','account-group-outline','soccer','book-open-variant'];
export function groupDetails(value){
 const name=String(value.name||'').trim(),description=String(value.description||'').trim(),topic=String(value.topic||description).trim();
 if(name.length<3||name.length>60)throw Error('Use a group name between 3 and 60 characters.');
 if(description.length<10||description.length>400)throw Error('Describe the group in 10–400 characters.');
 if(topic.length<10||topic.length>600)throw Error('Group guidelines must be 10–600 characters.');
 const status=value.status||'Active';if(!['Active','Archived'].includes(status))throw Error('Choose Active or Archived.');
 const audience=value.audience||'Everyone';if(!['Everyone','Men','Women'].includes(audience))throw Error('Choose a valid group audience.');
 return {name,description,topic,status,audience,icon:groupIcons.includes(value.icon)?value.icon:'forum-outline',theme:'stoep',tag:'YOUR COMMUNITY',label:name};
}
export function groupRequestDetails(value){const {name,description}=groupDetails(value);return {name,description};}
export function groupReview(request,decision,note){if(request.status!=='Pending')throw Error('This request was already reviewed.');if(!['Approved','Declined'].includes(decision))throw Error('Choose approve or decline.');if(String(note||'').length>300)throw Error('Keep your feedback under 300 characters.');if(decision==='Declined'&&!String(note||'').trim())throw Error('Add a reason so the resident knows why.');}
export function mergeGroups(defaults,overrides){const rows=new Map(defaults.map(r=>[r.id,{...r,status:'Active'}]));for(const r of overrides||[])rows.set(r.id,{...rows.get(r.id),...r});return [...rows.values()];}
export function groupIsActive(id,defaults,overrides){return mergeGroups(defaults,overrides).some(r=>r.id===id&&r.status==='Active');}
