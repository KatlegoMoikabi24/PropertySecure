import test from 'node:test';import assert from 'node:assert/strict';
import {checkedGender,mayViewGroup,roomAudience,postDetails,rewardDetails,communitySeed} from '../services/community.js';
import {groupDetails} from '../services/groups.js';
test('gender access fails closed and built-in group audiences cannot be loosened by metadata',()=>{
 const men={id:'men',audience:'Everyone'},women={id:'ladies',audience:'Everyone'};
 for(const gender of ['Male','Female','Other','Prefer not to say',undefined,'Unspecified']){const p={role:'Resident',gender};assert.equal(mayViewGroup(men,p),gender==='Male');assert.equal(mayViewGroup(women,p),gender==='Female');assert.equal(mayViewGroup({id:'community'},p),true)}
 assert.equal(mayViewGroup(men,{role:'Admin',gender:'Female'}),true);assert.equal(roomAudience(women),'Women');assert.throws(()=>checkedGender('anything'));assert.equal(checkedGender('Prefer not to say'),'Prefer not to say');
 assert.equal(mayViewGroup({id:'club',audience:'Men'},{role:'Resident',gender:'Female'}),false);assert.throws(()=>groupDetails({name:'Club',description:'Community club description',audience:'Unknown'}));
});
test('community posts validate lengths, publication state and external resources',()=>{
 const p={title:'Study together',topic:'Study skills',body:'A useful post for community learning.',link:'https://example.org/learn'};assert.equal(postDetails(p).status,'Published');
 for(const patch of [{title:'a'},{topic:''},{body:'short'},{body:'x'.repeat(4001)},{status:'Draft'},{link:'javascript:alert(1)'},{link:'http://example.org'},{link:'https://a:b@example.org'}])assert.throws(()=>postDetails({...p,...patch}));
});
test('winner announcements require a valid date, display names and publication consent',()=>{
 const r={title:'Community thank you',prize:'A local hamper',details:'Eligibility and participation steps from the sponsor.',date:'2026-12-01'};
 assert.equal(rewardDetails(r).status,'Upcoming');for(const patch of [{date:'2026-02-30'},{status:'Winners'},{status:'Winners',winners:'Refilwe M.'},{winners:'Refilwe M.'},{status:'Unknown'}])assert.throws(()=>rewardDetails({...r,...patch}));
 assert.equal(rewardDetails({...r,status:'Winners',winners:'Refilwe M.',winnerConsent:true}).winners,'Refilwe M.');
});
test('demo community data is isolated and prizes are explicitly illustrative',()=>{const a=communitySeed(),b=communitySeed();a.fitnessPosts[0].body='Changed';assert.notEqual(a.fitnessPosts[0].body,b.fitnessPosts[0].body);assert.match(b.rewards[0].details,/no real prize/);});
