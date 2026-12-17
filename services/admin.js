// Shared validation for administrator workflows. All names in demos are fictional.
export function externalPage(value){
 const raw=String(value||'').trim();
 if(raw.length>500)throw Error('Keep the website link under 500 characters.');
 let url;try{url=new URL(raw)}catch{throw Error('Enter a complete HTTPS website or app link.')}
 if(url.protocol!=='https:'||url.port||url.username||url.password||!url.hostname.includes('.')||/\s/.test(raw)||url.hostname==='localhost'||/^\d+(\.\d+){3}$/.test(url.hostname))throw Error('Use a public HTTPS link without a username or password.');
 return url.href;
}
export function reviewChecks(request,review){
 if(!['Approved','Declined'].includes(review.status))throw Error('Choose approve or decline.');
 if(review.status==='Approved'&&(!review.identityVerified||!review.addressVerified))throw Error('Confirm identity and household address before approval.');
 if(review.status==='Declined'&&!String(review.reason||'').trim())throw Error('Explain what the applicant needs to correct.');
 if(String(review.reason||'').length>300)throw Error('Keep the review note under 300 characters.');
 if(request.status!=='Pending')throw Error('This request has already been reviewed.');
}
export function approvedHousehold(request,existing){
 if(existing&&(String(existing.extension).trim().toLowerCase()!==request.extension.trim().toLowerCase()||String(existing.street).trim().toLowerCase()!==request.street.trim().toLowerCase()))throw Error('This house number has a different registered street or extension. Resolve the address conflict before approval.');
 const residents=existing?.residents||[];
 if(residents.some(r=>r.uid===request.uid))throw Error('This person is already linked to the household.');
 return {...(existing||{}),number:request.house,street:request.street,extension:request.extension,residents:[...residents,{uid:request.uid,name:request.name,dob:request.dob,gender:request.gender||'Unspecified',relationship:'Resident',status:'Active'}],activeNames:[...new Set([...(existing?.activeNames||[]),request.name])],vehicles:existing?.vehicles||[]};
}
export function businessPatch(f){
 if(!String(f.seller||'').trim()||!String(f.title||'').trim()||!String(f.description||'').trim())throw Error('Add the business name, listing title and description.');
 if(f.seller.trim().length>90||f.title.trim().length>90||f.description.trim().length>1200)throw Error('Business details exceed the allowed length.');
 if(!Number.isInteger(f.price)||f.price<=0||f.price>100000000)throw Error('Enter a valid positive price.');
 if(!['Pending','Published','Declined','Archived'].includes(f.status))throw Error('Choose a valid listing status.');
 return {seller:f.seller.trim(),title:f.title.trim(),description:f.description.trim(),externalUrl:externalPage(f.externalUrl),price:f.price,status:f.status};
}
