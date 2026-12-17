import {whatsappDetails,pollDetails,pollTally,emptyCounts} from '../services/engagement.js';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {externalPage,reviewChecks,approvedHousehold,businessPatch} from '../services/admin.js';
import {bulkMemberPatch,checkedMemberIds,validateBulkSpec,bulkDefaults} from '../services/member-admin.js';
import {checkedGender,mayViewGroup,postDetails,rewardDetails} from '../services/community.js';
import {groupDetails,groupRequestDetails,groupReview} from '../services/groups.js';
import {featureCatalog,includedFeatures} from '../services/controls.js';
import {gateInboxMessage,reportInboxMessage,approvalInboxMessage,winnerInboxMessage,wheelWinInboxMessage,drawResultInboxMessage,referralInboxMessage,welcomeBonusInboxMessage} from '../services/inbox.js';
import {rewardCaps,dayKey,claimId,spinPeriod,spinIndex,spinEvery,wheelDetails,randomFloat,pickWinner,newReferralCode,normaliseCode,entryName,drawDetails} from '../services/rewards.js';
const source=fs.readFileSync(new URL('../services/firebase.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export async function createGateway','async function createGateway');
async function fixture({role='Admin',existing=false,conflict=false}={}){
 const writes=[];const documents={
 'members/reviewer':{approved:true,role,gender:'Unspecified'},
 'membershipRequests/applicant':{uid:'applicant',name:'Nyeleti Baloyi',house:'123',street:'Mopane Street',extension:'4',dob:'1998-04-12',status:'Pending',kind:'Membership'},
 ...(existing?{'members/applicant':{approved:true,role:'Security'}}:{}),
 ...(conflict?{'households/123':{street:'Different Street',extension:'4',residents:[]}}:{})};
 const doc=(...a)=>{const parts=a.slice(1);const path=parts.length?parts.join('/'):a[0].path+'/audit-id';return{path,id:path.split('/').at(-1)}};
 const snap=ref=>({ref,exists:()=>Object.hasOwn(documents,ref.path),data:()=>documents[ref.path]});
 const sandbox={gateInboxMessage,reportInboxMessage,approvalInboxMessage,winnerInboxMessage,wheelWinInboxMessage,drawResultInboxMessage,referralInboxMessage,welcomeBonusInboxMessage,rewardCaps,dayKey,claimId,spinPeriod,spinIndex,spinEvery,wheelDetails,randomFloat,pickWinner,newReferralCode,normaliseCode,entryName,drawDetails,whatsappDetails,pollDetails,pollTally,emptyCounts,bulkMemberPatch,checkedMemberIds,validateBulkSpec,checkedGender,mayViewGroup,postDetails,rewardDetails,groupDetails,groupRequestDetails,groupReview,externalPage,reviewChecks,approvedHousehold,businessPatch,featureCatalog,includedFeatures,roomDefinitions:[],getApps:()=>[],initializeApp:()=>({}),getAuth:()=>({currentUser:{uid:'reviewer'}}),getFirestore:()=>({}),increment:n=>({__inc:n}),query:(ref)=>({ref}),where:()=>0,orderBy:()=>0,limit:()=>0,getDocs:async q=>{const base=q.ref.path;const list=Object.keys(documents).filter(k=>k.startsWith(base+'/')&&!k.slice(base.length+1).includes('/')).map(k=>({id:k.split('/').pop(),data:()=>documents[k],ref:{path:k}}));return{empty:!list.length,docs:list}},getDoc:async ref=>snap(ref),updateDoc:async(ref,data)=>writes.push({path:ref.path,data}),setDoc:async(ref,data)=>writes.push({path:ref.path,data}),writeBatch:()=>({set:(ref,data)=>writes.push({path:ref.path,data}),update:(ref,data)=>writes.push({path:ref.path,data}),commit:async()=>{}}),doc,collection:(_,...p)=>({path:p.join('/')}),serverTimestamp:()=> 'SERVER_TIME',Timestamp:{fromMillis:n=>n,fromDate:d=>d.toISOString()},runTransaction:async(_,f)=>{let writing=false;return await f({get:async ref=>{assert.equal(writing,false,'transaction reads must precede writes');return snap(ref)},set:(ref,data)=>{writing=true;writes.push({path:ref.path,data})},update:(ref,data)=>{writing=true;writes.push({path:ref.path,data})}})},console};
 vm.createContext(sandbox);vm.runInContext(source+';globalThis.makeGateway=createGateway;',sandbox);return{gateway:await sandbox.makeGateway({}),writes,documents};
}
test('gateway approval writes household identity, resident profile, review result and audit together',async()=>{
 const {gateway,writes}=await fixture();await gateway.call('reviewMembership',{id:'applicant',status:'Approved',identityVerified:true,addressVerified:true});
 assert.equal(writes.length,5);const note=writes.find(w=>w.data?.kind==='approval');assert.ok(note,'applicant is told in their inbox');assert.match(note.data.title,/Welcome/);assert.equal(note.data.read,false);assert.equal(note.data.fromUid,'reviewer');assert.equal(writes.find(w=>w.path==='members/applicant').data.role,'Resident');assert.equal(writes.find(w=>w.path==='households/123').data.residents[0].uid,'applicant');assert.equal(writes.find(w=>w.path==='membershipRequests/applicant').data.identityVerified,true);
});
test('gateway rejects non-admin, unchecked, conflicting and already-provisioned approvals before writes',async()=>{
 for(const options of [{role:'Resident'},{existing:true},{conflict:true},{}]){
  const {gateway,writes}=await fixture(options);const review={id:'applicant',status:'Approved',identityVerified:true,addressVerified:true,...(Object.keys(options).length?{}:{addressVerified:false})};
  await assert.rejects(()=>gateway.call('reviewMembership',review));assert.equal(writes.length,0);
 }
});
test('gateway decline records feedback and audit without creating a member or household',async()=>{
 const {gateway,writes}=await fixture();await gateway.call('reviewMembership',{id:'applicant',status:'Declined',reason:'Please confirm the extension.'});assert.equal(writes.length,3);assert.equal(writes[0].data.reviewNote,'Please confirm the extension.');assert.match(writes.find(w=>w.data?.kind==='approval').data.body,/confirm the extension/);
});

test('approving a group proposal creates its room and review atomically; decline creates no room',async()=>{
 for(const decision of ['Approved','Declined']){const {gateway,writes,documents}=await fixture();documents['groupRequests/proposal']={name:'Book club',description:'Read and discuss books together.',ownerId:'applicant',status:'Pending'};await gateway.reviewGroup('proposal',decision,decision==='Declined'?'A similar group exists.':'');assert.equal(writes.length,decision==='Approved'?3:2);if(decision==='Approved'){const room=writes.find(w=>w.path==='rooms/requested-proposal');assert.equal(room.data.status,'Active');assert.equal(room.data.name,'Book club');}else assert.equal(writes.some(w=>w.path.startsWith('rooms/')),false);}
});
test('group proposal review rejects residents and prevents replay',async()=>{
 for(const role of ['Resident','Admin']){const {gateway,writes,documents}=await fixture({role});documents['groupRequests/proposal']={name:'Book club',description:'Read and discuss books together.',status:role==='Admin'?'Approved':'Pending'};await assert.rejects(()=>gateway.reviewGroup('proposal','Approved',''));assert.equal(writes.length,0);}
});

test('gender completion is one-time; a saved profile requires admin correction',async()=>{const {gateway,writes,documents}=await fixture({role:'Resident'});await gateway.completeGender('Female');assert.equal(writes[0].data.gender,'Female');documents['members/reviewer'].gender='Female';await assert.rejects(()=>gateway.completeGender('Male'));});
test('publishing feeds and rewards requires an administrator and validated content',async()=>{for(const role of ['Resident','Admin']){const {gateway,writes}=await fixture({role});const publication={title:'Neighbourhood walking',topic:'Walking',body:'Try a comfortable walking route with neighbours.'};if(role==='Resident'){await assert.rejects(()=>gateway.saveCommunity('fitnessPosts',null,publication));assert.equal(writes.length,0)}else{await gateway.saveCommunity('fitnessPosts',null,publication);assert.equal(writes.length,2);assert.equal(writes[0].data.status,'Published');assert.equal(writes[0].data.createdAt,'SERVER_TIME');await assert.rejects(()=>gateway.saveCommunity('members',null,publication))}}});

test('room joins check gender and active status before membership is written',async()=>{const {gateway,writes,documents}=await fixture({role:'Resident'});documents['members/reviewer'].gender='Female';documents['rooms/men']={status:'Active',audience:'Everyone'};documents['rooms/ladies']={status:'Active',audience:'Women'};await assert.rejects(()=>gateway.joinRoom('men'));assert.equal(writes.length,0);documents['rooms/ladies'].status='Archived';await assert.rejects(()=>gateway.joinRoom('ladies'));assert.equal(writes.length,0);});

test('bulk access updates read all targets first, preserve unrelated flags and audit one atomic operation',async()=>{const {gateway,writes,documents}=await fixture();for(const id of ['one','two'])documents['members/'+id]={displayName:id,approved:true,role:'Resident',features:{chat:id==='one',market:true},subscriptionStatus:'inactive',subscriptionUntil:'2020-01-01T00:00:00Z'};const spec=bulkDefaults();spec.features.market='off';const result=await gateway.bulkManageMembers(['one','two'],spec);assert.equal(result.count,2);assert.equal(result.updates.length,2);assert.equal(result.updates[0].id,'one');assert.equal(writes.length,3);assert.equal(writes[0].data.features.chat,true);assert.equal(writes[1].data.features.chat,false);assert.equal(writes[0].data.features.market,false);assert.equal(Object.hasOwn(writes[0].data,'dob'),false);assert.equal(writes[2].data.memberIds.length,2);});
test('one invalid or protected bulk target prevents every write',async()=>{for(const target of [{approved:true,role:'Resident',systemAdmin:true},{approved:true,role:'Security'},null]){const {gateway,writes,documents}=await fixture();documents['members/one']={displayName:'One',role:'Resident',approved:true};if(target)documents['members/two']={displayName:'Two',...target};await assert.rejects(()=>gateway.bulkManageMembers(['one','two'],{...bulkDefaults(),approved:'false'}));assert.equal(writes.length,0);}});
test('bulk endpoint rejects non-admin callers, duplicate targets and empty changes',async()=>{for(const role of ['Resident','Admin']){const {gateway,writes}=await fixture({role});await assert.rejects(()=>gateway.bulkManageMembers(['reviewer'],role==='Resident'?{...bulkDefaults(),approved:'false'}:bulkDefaults()));await assert.rejects(()=>gateway.bulkManageMembers(['x','x'],{...bulkDefaults(),approved:'false'}));assert.equal(writes.length,0);}});

test('live vote gateway atomically updates one ballot and tally; changing choice preserves total',async()=>{const {gateway,writes,documents}=await fixture({role:'Resident'});documents['polls/feedback']={question:'What matters most?',options:['Lighting','Play areas'],counts:[0,0,0,0,0],total:0,status:'Open'};const first=await gateway.castVote('feedback',0);assert.equal(first.total,1);assert.equal(first.counts[0],1);assert.equal(writes.length,2);assert.equal(writes[1].path,'polls/feedback/votes/reviewer');documents['polls/feedback']={...documents['polls/feedback'],...first};documents['polls/feedback/votes/reviewer']={choice:0};const changed=await gateway.castVote('feedback',1);assert.equal(changed.total,1);assert.deepEqual(changed.counts,[0,1,0,0,0]);});
test('live vote gateway rejects closed polls, invalid choices and unapproved roles before writes',async()=>{for(const [role,status,choice] of [['Resident','Closed',0],['Resident','Open',99],['Security','Open',0]]){const {gateway,writes,documents}=await fixture({role});documents['polls/feedback']={options:['One','Two'],counts:[0,0,0,0,0],total:0,status};await assert.rejects(()=>gateway.castVote('feedback',choice));assert.equal(writes.length,0);}});
test('WhatsApp publishing requires admin and an official invitation URL',async()=>{for(const role of ['Resident','Admin']){const {gateway,writes}=await fixture({role});const details={name:'Village walking club',description:'Plan our neighbourhood walks together.',url:'https://chat.whatsapp.com/DemoOnlyInvite12345',status:'Active'};if(role==='Resident'){await assert.rejects(()=>gateway.saveWhatsapp(null,details));assert.equal(writes.length,0)}else{await gateway.saveWhatsapp(null,details);assert.equal(writes[0].data.name,details.name);assert.equal(writes.length,2);await assert.rejects(()=>gateway.saveWhatsapp(null,{...details,url:'javascript:alert(1)'}));}}});
test('published poll wording and totals cannot be rewritten through the publishing gateway',async()=>{const {gateway,writes,documents}=await fixture();documents['polls/feedback']={question:'What matters most?',description:'',options:['Lighting','Play areas'],counts:[1,0,0,0,0],total:1,status:'Open'};await assert.rejects(()=>gateway.savePoll('feedback',{question:'A different question?',description:'',options:['Lighting','Play areas'],status:'Closed'}));assert.equal(writes.length,0);await gateway.savePoll('feedback',{question:'What matters most?',description:'',options:['Lighting','Play areas'],status:'Closed'});assert.equal(writes[0].data.status,'Closed');assert.equal(Object.hasOwn(writes[0].data,'counts'),false);});

test('notifying a household also drops an inbox message to each linked resident (not the guard)',async()=>{
 const {gateway,writes,documents}=await fixture({role:'Security'});documents['households/55']={number:'55',residents:[{uid:'r1',name:'A',status:'Active'},{uid:'r2',name:'B',status:'Active'},{name:'No account'},{uid:'gone',status:'Inactive'},{uid:'reviewer'}]};
 const id=await gateway.notifyHousehold({householdId:'55',visitorName:'Thabo',purpose:'Delivery'});
 const req=writes.find(w=>w.path.startsWith('gateRequests/'));assert.equal(req.data.status,'Waiting');assert.ok(id);
 const inbox=writes.filter(w=>w.path.startsWith('inbox/'));assert.deepEqual(inbox.map(w=>w.path.split('/')[1]).sort(),['r1','r2']);
 for(const w of inbox){assert.equal(w.data.kind,'gate');assert.equal(w.data.houseId,'55');assert.equal(w.data.read,false);assert.match(w.data.body,/Thabo/)}
});
test('replying to a report updates it and tells the resident; resolving without a note still notifies',async()=>{
 const {gateway,writes}=await fixture();
 await gateway.replyReport({id:'rp1',title:'Street light',status:'Open',ownerId:'res1'},{text:'On the list',resolve:false});
 assert.equal(writes.find(w=>w.path==='reports/rp1').data.reply,'On the list');assert.equal(writes.find(w=>w.path==='reports/rp1').data.status,'Open');
 assert.equal(writes.find(w=>w.path.startsWith('inbox/res1/')).data.title,'The community team replied');
 writes.length=0;await gateway.replyReport({id:'rp2',title:'Noise',status:'Open',ownerId:'res2'},{resolve:true});
 assert.equal(writes.find(w=>w.path==='reports/rp2').data.status,'Resolved');assert.equal('reply' in writes.find(w=>w.path==='reports/rp2').data,false);
 assert.match(writes.find(w=>w.path.startsWith('inbox/res2/')).data.title,/resolved/);
});
test('inbox rules: owner-only reads, staff gate messages tied to the household, admin-only other kinds',()=>{
 const rules=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
 const block=rules.slice(rules.indexOf('match /inbox/{uid}/items/{id}'));const end=block.slice(0,block.indexOf('\n  }\n')+5);
 assert.match(end,/allow get: if signed\(\) && request\.auth\.uid == uid/);assert.match(end,/allow list: if signed\(\) && request\.auth\.uid == uid && limited\(30\)/);
 assert.match(end,/kind == 'gate' && staff\(\)/);assert.match(end,/householdId','']\) == request\.resource\.data\.houseId|householdId',''\) == request\.resource\.data\.houseId/);
 assert.match(end,/kind in \['report','approval','message','reward'\] && admin\(\)/);assert.match(end,/hasOnly\(\['read'\]\) && request\.resource\.data\.read == true/);
 assert.equal(/allow (create|update|delete)[^;]*: if (true|signed\(\));/.test(end),false);
});

test('claiming entries writes one claim, the entry and the draw counters together, and clamps to the caps',async()=>{
 const {gateway,writes,documents}=await fixture({role:'Resident'});documents['members/reviewer'].name='Thandi Mokoena';documents['members/reviewer'].house='55';documents['draws/d1']={status:'Open',prize:'Voucher'};
 const r=await gateway.claimEntries({id:'d1'},'spin',99);assert.equal(r.amount,5);
 const claim=writes.find(w=>w.path.startsWith('draws/d1/claims/reviewer_spin_'));assert.equal(claim.data.amount,5);assert.equal(claim.data.kind,'spin');
 const entry=writes.find(w=>w.path==='draws/d1/entries/reviewer');assert.equal(entry.data.count.__inc,5);assert.equal(entry.data.spin.__inc,5);assert.equal(entry.data.share.__inc,0);assert.equal(entry.data.name,'Thandi M.');assert.equal(entry.data.lastClaim,claim.path.split('/').pop());
 const draw=writes.find(w=>w.path==='draws/d1');assert.equal(draw.data.totalEntries.__inc,5);assert.equal(draw.data.entrants.__inc,1);
 writes.length=0;documents['draws/d1/entries/reviewer']={count:5};await gateway.claimEntries({id:'d1'},'share',50);
 assert.equal(writes.find(w=>w.path==='draws/d1').data.totalEntries.__inc,1);assert.equal(writes.find(w=>w.path==='draws/d1').data.entrants.__inc,0);
 await assert.rejects(()=>gateway.claimEntries({id:'d1'},'referral',5),/Unknown reward/);
});
test('drawing the winner closes the draw, records the ticket and tells everyone who entered',async()=>{
 const {gateway,writes,documents}=await fixture();documents['draws/d1']={status:'Open',prize:'R500 voucher'};
 documents['draws/d1/entries/a']={uid:'a',name:'Ann',house:'1',count:2};documents['draws/d1/entries/b']={uid:'b',name:'Bo',house:'2',count:8};documents['draws/d1/entries/c']={uid:'c',name:'Cy',house:'3',count:0};
 const r=await gateway.drawWinner({id:'d1',prize:'R500 voucher'});assert.ok(['a','b'].includes(r.winner.uid));assert.equal(r.total,10);assert.equal(r.entrants,2);
 const d=writes.find(w=>w.path==='draws/d1');assert.equal(d.data.status,'Drawn');assert.equal(d.data.winnerUid,r.winner.uid);assert.equal(d.data.winningTicket,r.ticket);assert.equal(d.data.totalEntries,10);
 const inbox=writes.filter(w=>w.path.startsWith('inbox/'));assert.equal(inbox.length,2);const mine=inbox.find(w=>w.path.startsWith('inbox/'+r.winner.uid+'/'));assert.match(mine.data.title,/won/i);assert.equal(mine.data.kind,'reward');
 assert.ok(inbox.find(w=>!w.path.startsWith('inbox/'+r.winner.uid+'/')).data.body.includes(r.winner.name));
 documents['draws/d1'].status='Drawn';await assert.rejects(()=>gateway.drawWinner({id:'d1'}),/already closed/);
 documents['draws/d2']={status:'Open',prize:'x'};await assert.rejects(()=>gateway.drawWinner({id:'d2'}),/Nobody has entered/);
 const res=await fixture({role:'Resident'});res.documents['draws/d3']={status:'Open'};await assert.rejects(()=>res.gateway.drawWinner({id:'d3'}),/Administrator/);
});
test('approving a referred neighbour rewards the referrer and welcomes the newcomer, once',async()=>{
 const {gateway,writes,documents}=await fixture();documents['draws/d1']={status:'Open',prize:'Voucher'};documents['referralCodes/SV-ABCDE']={uid:'ref1',name:'Ref R.'};
 const r=await gateway.grantReferralRewards({uid:'newbie',name:'Sipho Dlamini',house:'9',referralCode:'SV-ABCDE'});assert.equal(r.granted,true);
 assert.equal(writes.find(w=>w.path==='draws/d1/claims/ref_newbie').data.uid,'ref1');assert.equal(writes.find(w=>w.path==='draws/d1/claims/ref_newbie').data.amount,10);
 assert.equal(writes.find(w=>w.path==='draws/d1/claims/welcome_newbie').data.uid,'newbie');
 assert.equal(writes.find(w=>w.path==='draws/d1/entries/ref1').data.referral.__inc,10);assert.equal(writes.find(w=>w.path==='draws/d1/entries/newbie').data.bonus.__inc,3);
 const draw=writes.find(w=>w.path==='draws/d1');assert.equal(draw.data.totalEntries.__inc,13);assert.equal(draw.data.entrants.__inc,2);
 assert.match(writes.find(w=>w.path.startsWith('inbox/ref1/')).data.title,/\+10/);assert.match(writes.find(w=>w.path.startsWith('inbox/newbie/')).data.title,/\+3/);
 writes.length=0;assert.equal((await gateway.grantReferralRewards({uid:'x',referralCode:'SV-NOPE2',name:'X'})).granted,false);assert.equal(writes.length,0);
 assert.equal((await gateway.grantReferralRewards({uid:'ref1',referralCode:'SV-ABCDE',name:'Self'})).granted,false);
 delete documents['draws/d1'];assert.equal((await gateway.grantReferralRewards({uid:'newbie2',name:'N',referralCode:'SV-ABCDE'})).reason,'no-open-draw');
});
test('creating a draw allows only one open prize at a time',async()=>{
 const {gateway,writes,documents}=await fixture();
 await assert.rejects(()=>gateway.createDraw({prize:' '}),/prize/);
 documents['draws/open']={status:'Open'};await assert.rejects(()=>gateway.createDraw({prize:'Hamper'}),/already open/);
});
test('rewards rules: one claim a day, entry change must equal the claim, referral rewards are admin only',()=>{
 const rules=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
 assert.match(rules,/function today\(\)/);assert.match(rules,/duration\.value\(2,'h'\)/);
 assert.match(rules,/d\.count - b\.count == c\.amount/);assert.match(rules,/!exists\(claimPath\(drawId,cid\)\)/);
 assert.match(rules,/function spinOk\(drawId,p\)/);assert.match(rules,/spinOk\(drawId,request\.resource\.data\.get\('period',-1\)\)/);
 assert.match(rules,/admin\(\) && request\.resource\.data\.keys\(\)\.hasOnly\(\['uid','drawId','kind','amount','day','at','by','source'\]\) && request\.resource\.data\.kind in \['referral','welcome'\]/);
 assert.match(rules,/request\.resource\.data\.amount <= \(request\.resource\.data\.kind == 'spin' \? 5 : 1\)/);
 assert.match(rules,/match \/draws\/\{drawId\}[\s\S]*allow delete: if false/);assert.match(rules,/match \/referralCodes\/\{code\}[\s\S]*allow list: if false/);
 assert.match(rules,/'referralCode' in request\.resource\.data/);
});

test('a spin that wins nothing or the prize writes only its claim, with the result and label',async()=>{
 const {gateway,writes,documents}=await fixture({role:'Resident'});documents['members/reviewer'].displayName='Thandi Mokoena';documents['draws/d1']={status:'Open',prize:'R500 voucher'};
 await gateway.claimEntries({id:'d1'},'spin',0,{result:'prize',label:'R10 voucher'});
 assert.equal(writes.length,1);const c=writes[0];assert.match(c.path,/^draws\/d1\/claims\/reviewer_spin_p/);assert.equal(c.data.amount,0);assert.equal(c.data.result,'prize');assert.equal(c.data.label,'R10 voucher');assert.equal(c.data.name,'Thandi M.');assert.equal(c.data.period,spinIndex({id:'d1'}));assert.equal(c.data.day,'p'+c.data.period);
 documents[c.path]={};await assert.rejects(()=>gateway.claimEntries({id:'d1'},'spin',0,{result:'lose',label:'No win'}),/already spun/);
});
test('confirming a wheel win closes the draw, names the winner and tells everyone',async()=>{
 const {gateway,writes,documents}=await fixture();documents['draws/d1']={status:'Open',prize:'R500 voucher',totalEntries:10,entrants:2};
 documents['draws/d1/entries/a']={uid:'a',name:'Ann',house:'1',count:2};documents['draws/d1/entries/b']={uid:'b',name:'Bo',house:'2',count:8};
 const r=await gateway.confirmWheelWin({id:'d1'},{uid:'a',name:'Ann',label:'R10 voucher'});
 const d=writes.find(w=>w.path==='draws/d1');assert.equal(d.data.status,'Drawn');assert.equal(d.data.method,'wheel');assert.equal(d.data.winnerUid,'a');assert.equal(d.data.winningTicket,0);assert.equal(r.method,'wheel');
 const inbox=writes.filter(w=>w.path.startsWith('inbox/'));assert.equal(inbox.length,2);assert.ok(inbox.some(w=>/R10 voucher/.test(w.data.body)&&w.data.title.startsWith('You won')));assert.ok(inbox.some(w=>/Draw result/.test(w.data.title)));
 documents['draws/d1'].status='Drawn';await assert.rejects(()=>gateway.confirmWheelWin({id:'d1'},{uid:'a'}),/already closed/);
});
test('only admins change the wheel and it is validated',async()=>{
 const res=await fixture({role:'Resident'});await assert.rejects(()=>res.gateway.setWheel({id:'d1'},[]),/Administrator/);await assert.rejects(()=>res.gateway.prizeClaims('d1'),/Administrator/);
 const {gateway,writes,documents}=await fixture();documents['draws/d1']={status:'Open'};
 await assert.rejects(()=>gateway.setWheel({id:'d1'},[{kind:'lose'}]),/at least 2/);
 const w=await gateway.setWheel({id:'d1'},[{kind:'prize',label:'R10 voucher'},{kind:'lose'}]);assert.equal(w[0].label,'R10 voucher');assert.equal(writes.find(x=>x.path==='draws/d1').data.wheel.length,2);
});
test('wheel rules: admin wheel is bounded, zero-entry spins and prize claims are constrained, admins can list prize claims',()=>{
 const rules=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
 assert.match(rules,/'spinEveryDays','wheel','status'/);assert.match(rules,/get\('wheel',\[\]\)\.size\(\) <= 10/);
 assert.match(rules,/get\('result','entries'\) != 'prize' \|\| \(request\.resource\.data\.kind == 'spin' && request\.resource\.data\.amount == 0/);
 assert.match(rules,/amount >= \(request\.resource\.data\.kind == 'spin' \? 0 : 1\)/);assert.match(rules,/allow list: if admin\(\) && limited\(100\)/);
});
