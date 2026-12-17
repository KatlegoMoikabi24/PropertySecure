import test from 'node:test'
import assert from 'node:assert/strict'
import {rewardCaps,dayKey,claimId,spinOutcome,wheelRotation,chancePercent,chanceText,pickWinner,newReferralCode,normaliseCode,validCode,appLink,shareAppMessage,shareGroupMessage,shareWhatsappUrl,entryName,drawDetails,drawIsOpen,rewardsSeed} from '../services/rewards.js'
import {winnerInboxMessage,drawResultInboxMessage,referralInboxMessage,welcomeBonusInboxMessage,inboxKinds} from '../services/inbox.js'

import {defaultWheel as _dw,wheelPreset as _wp,wheelDetails as _wd,wheelFor as _wf,wheelOdds as _wo,segmentLabel as _sgl,maxFreeInARow as _mf} from '../services/rewards.js'
test('the standard wheel never pays more than the spin cap and has 8 slices',()=>{
  const w=_dw();assert.equal(w.length,8)
  assert.ok(Math.max(...w.map(s=>s.value))<=rewardCaps.spin)
  assert.equal(w.reduce((n,s)=>n+s.value,0)/w.length,2)
})
test('spin outcome follows the weights and covers every slice',()=>{
  const w=_dw()
  assert.equal(spinOutcome(0,w).index,0);assert.equal(spinOutcome(0.9999999,w).index,7);assert.equal(spinOutcome(1,w).index,7)
  for(let i=0;i<8;i++)assert.equal(spinOutcome((i+0.5)/8,w).index,i)
  const heavy=[{kind:'lose',weight:9,value:0,label:'No win'},{kind:'prize',weight:1,value:0,label:'R10 voucher'}]
  assert.equal(spinOutcome(0.89,heavy).kind,'lose');assert.equal(spinOutcome(0.91,heavy).kind,'prize');assert.equal(spinOutcome(0.91,heavy).label,'R10 voucher')
  let prize=0;for(let i=0;i<20000;i++)if(spinOutcome(Math.random(),heavy).kind==='prize')prize++
  assert.ok(prize>1700&&prize<2300,'about 10% should win: '+prize)
})
test('free spins can be capped so a chain always ends',()=>{
  const w=_wp();assert.ok(w.some(s=>s.kind==='free'))
  for(let i=0;i<500;i++)assert.notEqual(spinOutcome(Math.random(),w,{noFree:true}).kind,'free')
  assert.equal(_mf,3)
})
test('admin wheel setup is validated in plain words',()=>{
  assert.equal(_wd(_wp()).length,8)
  assert.throws(()=>_wd([{kind:'lose'}]),/at least 2/)
  assert.throws(()=>_wd(Array.from({length:11},()=>({kind:'entries',value:1}))),/at most 10/)
  assert.throws(()=>_wd([{kind:'lose'},{kind:'lose'}]),/give entries or the prize/)
  assert.throws(()=>_wd([{kind:'prize',label:''},{kind:'lose'}]),/name the prize/)
  assert.throws(()=>_wd([{kind:'entries',value:9},{kind:'lose'}]),/entries must be 1 to 5/)
  assert.throws(()=>_wd([{kind:'entries',value:1,weight:0},{kind:'lose'}]),/1 to 20/)
  assert.throws(()=>_wd([{kind:'bogus'},{kind:'lose'}]),/pick what happens/)
  const ok=_wd([{kind:'entries',value:2},{kind:'free'},{kind:'lose',label:'Lost'},{kind:'prize',label:'R10 voucher',weight:2}])
  assert.deepEqual(ok.map(s=>s.label),['+2','Free spin','Lost','R10 voucher']);assert.equal(ok[3].weight,2)
  assert.equal(_wf({}).length,8);assert.equal(_wf({wheel:[{kind:'lose'}]}).length,8);assert.equal(_wf({wheel:_wp()}).length,8)
  assert.equal(_sgl({kind:'entries',value:3}),'+3')
  const o=_wo([{kind:'lose',weight:3},{kind:'prize',weight:1}]);assert.equal(Math.round(o.by.lose),75);assert.equal(Math.round(o.by.prize),25)
})
test('wheel rotation lands the chosen slice under the pointer for any slice count',()=>{
  for(const n of [2,3,5,8,10])for(let i=0;i<n;i++){const deg=wheelRotation(i,5,0.5,n)%360;const under=((360-deg)%360);assert.equal(Math.floor(under/(360/n)),i)}
  assert.ok(wheelRotation(2,5)>=5*360)
})
test('day key follows South African midnight (UTC+2)',()=>{
  assert.equal(dayKey(Date.parse('2026-12-16T21:59:00Z')),'20261216')
  assert.equal(dayKey(Date.parse('2026-12-16T22:00:00Z')),'20261217')
  assert.equal(dayKey(Date.parse('2026-12-31T22:30:00Z')),'20270101')
})
test('claim ids make each claim happen once',()=>{
  assert.equal(claimId('spin','u1','20261216'),'u1_spin_20261216')
  assert.equal(claimId('share','u1','20261216'),'u1_share_20261216')
  assert.equal(claimId('referral','newbie','x'),'ref_newbie');assert.equal(claimId('welcome','newbie','x'),'welcome_newbie')
})
test('more entries means a proportionally better chance, never above 100%',()=>{
  assert.equal(chancePercent(0,100),0);assert.equal(chancePercent(10,100),10);assert.equal(chancePercent(200,100),100)
  assert.equal(chanceText(0,50),'No entries yet');assert.equal(chanceText(5,100),'5.0% chance');assert.equal(chanceText(25,100),'25% chance')
})
test('the winner is picked by tickets and the winning ticket is recorded',()=>{
  const entries=[{uid:'a',count:1},{uid:'b',count:3},{uid:'c',count:6}]
  assert.deepEqual(pickWinner(entries,0).winner.uid,'a');assert.equal(pickWinner(entries,0).ticket,1)
  assert.equal(pickWinner(entries,0.1).winner.uid,'b');assert.equal(pickWinner(entries,0.39).winner.uid,'b')
  assert.equal(pickWinner(entries,0.4).winner.uid,'c');assert.equal(pickWinner(entries,0.9999).winner.uid,'c')
  const r=pickWinner(entries,0.5);assert.equal(r.total,10);assert.equal(r.entrants,3);assert.equal(r.ticket,6)
})
test('a bigger ticket holder wins proportionally more often (statistical)',()=>{
  const entries=[{uid:'small',count:10},{uid:'big',count:30}];let big=0;const n=20000
  let seed=12345;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32}
  for(let i=0;i<n;i++)if(pickWinner(entries,rnd()).winner.uid==='big')big++
  const share=big/n;assert.ok(share>0.73&&share<0.77,'share '+share)
})
test('no entries means no winner; zero and bad counts are ignored',()=>{
  assert.equal(pickWinner([],0.5),null);assert.equal(pickWinner([{uid:'a',count:0},{uid:'b',count:'x'}],0.5),null)
  assert.equal(pickWinner([{uid:'a',count:0},{uid:'b',count:2}],0.7).winner.uid,'b')
})
test('referral codes are readable and validated',()=>{
  const c=newReferralCode();assert.match(c,/^SV-[A-Z2-9]{5}$/);assert.ok(validCode(c));assert.ok(!/[01OIL]/.test(c.slice(3)))
  assert.equal(normaliseCode(' sv-k7m2p '),'SV-K7M2P');assert.equal(normaliseCode('k7m2p'),'SV-K7M2P');assert.equal(normaliseCode('nope'),'')
  assert.ok(!validCode('SV-0OOO1'));assert.ok(!validCode(''))
})
test('share messages carry the code and deep links',()=>{
  assert.equal(appLink('https://x.app/','SV-ABCDE'),'https://x.app/?ref=SV-ABCDE');assert.equal(appLink('https://x.app'),'https://x.app/')
  const m=shareAppMessage({origin:'https://x.app',code:'SV-ABCDE'});assert.match(m.text,/SV-ABCDE/);assert.equal(m.url,'https://x.app/?ref=SV-ABCDE')
  const g=shareGroupMessage({origin:'https://x.app',room:{id:'men',name:'Men’s Group'},code:'SV-ABCDE'});assert.equal(g.url,'https://x.app/?ref=SV-ABCDE#/chat/men');assert.match(g.text,/Men’s Group/)
  assert.ok(shareWhatsappUrl(m).startsWith('https://wa.me/?text='));assert.ok(shareWhatsappUrl(m).includes(encodeURIComponent('SV-ABCDE')))
  assert.equal(shareGroupMessage({origin:'https://x.app',room:{id:'community',name:'Community'}}).url,'https://x.app/#/chat/community')
})
test('entry names are first name plus last initial',()=>{
  assert.equal(entryName('Thandi Mokoena'),'Thandi M.');assert.equal(entryName('Sipho'),'Sipho');assert.equal(entryName(''),'Neighbour');assert.equal(entryName('Ann van der Merwe'),'Ann M.')
})
test('a draw has exactly one prize and validates its fields',()=>{
  assert.throws(()=>drawDetails({prize:' '}),/prize/);assert.throws(()=>drawDetails({prize:'x'.repeat(81)}),/80/)
  assert.throws(()=>drawDetails({prize:'A',details:'y'.repeat(301)}),/300/);assert.throws(()=>drawDetails({prize:'A',closesAt:'31/12'}),/date/)
  assert.deepEqual(drawDetails({prize:' Hamper ',closesAt:'2026-12-31'}),{prize:'Hamper',details:'',closesAt:'2026-12-31',spinEveryDays:1,wheel:_dw(),emoji:'🎁'})
})
test('a draw closes after its closing day (SAST)',()=>{
  const d={status:'Open',closesAt:'2026-12-31'}
  assert.ok(drawIsOpen(d,Date.parse('2026-12-31T21:00:00Z')));assert.ok(!drawIsOpen(d,Date.parse('2026-12-31T22:30:00Z')))
  assert.ok(drawIsOpen({status:'Open'}));assert.ok(!drawIsOpen({status:'Drawn'}));assert.ok(!drawIsOpen(null))
})
test('winner and result messages are written for the inbox',()=>{
  assert.ok(inboxKinds.reward)
  const w=winnerInboxMessage({prize:'Voucher',ticket:42,total:214});assert.equal(w.kind,'reward');assert.match(w.title,/won/i);assert.match(w.body,/42 of 214/);assert.equal(w.route,'#/rewards')
  assert.match(drawResultInboxMessage({winnerName:'Thandi M.',prize:'Voucher'}).body,/Thandi M\./)
  assert.match(referralInboxMessage({friend:'Sipho',amount:10}).title,/\+10/);assert.match(welcomeBonusInboxMessage({amount:3}).title,/\+3/)
  assert.ok(w.title.length<=100&&w.body.length<=300)
})
test('demo seed has one open prize and a past winner',()=>{
  const s=rewardsSeed();assert.equal(s.draws.filter(d=>d.status==='Open').length,1);assert.ok(s.draws.some(d=>d.status==='Drawn'&&d.winnerName))
})

import {spinEvery as _se,spinPeriod as _sp,nextSpinAt as _ns,spinEveryLabel as _sl,drawDetails as _dd,dayNumber as _dn} from '../services/rewards.js'
test('admin-set spin frequency: periods count from the day the draw opened', () => {
  const opened = Date.parse('2026-12-17T08:00:00Z'), draw = {createdAt: new Date(opened).toISOString(), spinEveryDays: 3}
  assert.equal(_se({}), 1); assert.equal(_se(draw), 3); assert.equal(_se({spinEveryDays: 99}), 1); assert.equal(_se(null), 1)
  assert.equal(_sp(draw, opened), 'p0')
  assert.equal(_sp(draw, opened + 2 * 86400e3 + 10 * 3600e3), 'p0')   // still the first 3-day period
  assert.equal(_sp(draw, opened + 3.2 * 86400e3), 'p1')
  assert.equal(_sp({...draw, spinEveryDays: 1}, opened + 86400e3), 'p1')
  const end = _ns(draw, opened)
  assert.equal(end - Date.parse('2026-12-16T22:00:00Z'), 3 * 86400e3)    // opens 3 SA midnights after the opening day started
  assert.equal(_sp(draw, end - 1000), 'p0'); assert.equal(_sp(draw, end + 1000), 'p1')
  assert.equal(_sl(1), 'once a day'); assert.equal(_sl(3), 'once every 3 days'); assert.equal(_sl(7), 'once a week')
  assert.equal(_dd({prize: 'X', spinEveryDays: 3}).spinEveryDays, 3); assert.equal(_dd({prize: 'X'}).spinEveryDays, 1)
  assert.throws(() => _dd({prize: 'X', spinEveryDays: 0})); assert.throws(() => _dd({prize: 'X', spinEveryDays: 31}))
})
