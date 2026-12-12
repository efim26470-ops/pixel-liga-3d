'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const roster=require('./roster.js');
const originals=[
 {id:'s1',name:'Томас Моро',role:'ВР',rate:77,rarity:'Серебро'},
 {id:'g4',name:'Роман Лис',role:'ВР',rate:84,rarity:'Золото'},
 {id:'e1',name:'Диего Сол',role:'НП',rate:91,rarity:'Элита'}
];
const catalog=roster.extend(originals);
const game=(coins=450)=>({coins,owned:[],slots:[null,null,null,null,null]});
const statNames=['pace','dribble','shot','defense','pass','physical'];

test('catalog preserves IDs, varies dimensions/skills and caps rating and attributes',()=>{
 assert(catalog.length>100);
 assert.equal(new Set(catalog.map(c=>c.id)).size,catalog.length);
 for(const og of originals){const c=catalog.find(c=>c.id===og.id);assert.equal(c.rate,og.rate);assert.equal(c.name,og.name);}
 const bounds={rate:[1,99],height:[158,207],build:[.83,1.22],skills:[1,5],weak:[1,5],...Object.fromEntries(statNames.map(k=>[k,[1,99]]))};
 for(const c of catalog){
  for(const [k,[a,b]] of Object.entries(bounds))assert(c[k]>=a&&c[k]<=b,c.id+':'+k);
  assert.match(c.boots,/^#[0-9a-f]{6}$/i);assert(['L','R'].includes(c.foot));
  assert.equal(roster.profile(c).pace,c.pace);
 }
 assert(new Set(catalog.map(c=>c.height)).size>=20);
 assert(new Set(catalog.map(c=>c.hair)).size>=5);
 assert.equal(catalog.filter(c=>c.rate===99).length,1);
});
test('same player promos retain physical identity and improve the base attributes',()=>{
 const specials=catalog.filter(c=>c.tier==='promo');
 assert(specials.length>=8);
 for(const c of specials){
  const base=catalog.find(x=>x.id===c.baseId);
  assert(base,c.id);assert.equal(c.name,base.name);
  for(const k of ['height','build','hair','foot','boots'])assert.equal(c[k],base[k]);
  assert(c.rate>base.rate);assert(statNames.some(k=>c[k]>base[k]));
 }
});
test('stable bench supplies a goalkeeper and three outfield reserves without duplicate shirt numbers',()=>{
 const team={id:'aurora',squad:[['Марко',13,73],['Белов',16,75],['Левин',19,79],['Рейес',21,82]]};
 const a=roster.bench(team);
 assert.deepEqual(a,roster.bench(team));assert.equal(a.filter(p=>p[3]==='ВР').length,1);assert.equal(a.length,4);
 assert.equal(new Set([...team.squad,...a].map(p=>p[1])).size,8);
});
test('free pack is one-time, coin packs cost only coins and pay duplicate refund',()=>{
 const s=game(),first=roster.openPack(s,'starter',catalog,()=>.13);
 assert.equal(first.length,4);assert.equal(s.coins,450);assert(s.freePack);
 assert.equal(roster.openPack(s,'starter',catalog,()=>.13),null);
 let got=roster.openPack(s,'bronze',catalog,()=>.13);
 assert.equal(got.length,3);assert.equal(got.filter(g=>g.duplicate).length,3);assert.equal(s.coins,435);
 assert.equal(roster.openPack(game(1),'promo',catalog),null);
});
test('only the final one-tenth of a percent of promo rolls can draw the 99',()=>{
 assert.equal(roster.packs.promo.odds.icon,.001);
 let first=roster.openPack(game(1000),'promo',catalog,()=>.9989);
 assert(first.every(x=>x.card.tier==='promo'&&x.card.rate<99));
 let last=roster.openPack(game(1000),'promo',catalog,()=>.9991);
 assert(last.every(x=>x.card.chase&&x.card.rate===99));
 assert(roster.openPack(game(1000),'gold',catalog,()=>.9999).every(x=>x.card.rate<99));
 for(const p of Object.values(roster.packs))assert(Math.abs(Object.values(p.odds).reduce((a,b)=>a+b,0)-1)<1e-10);
});
test('exchange is atomic, only gives gold, and guards starters and duplicate submissions',()=>{
 const s=game(),ten=catalog.filter(c=>c.tier==='silver'||c.tier==='bronze').slice(0,10).map(c=>c.id);
 s.owned=ten.slice();const second=ten[1];
 s.slots[2]=second;assert.equal(roster.exchange(s,ten,catalog,()=>.1),null);assert.deepEqual(s.owned,ten);
 s.slots[2]=null;assert.equal(roster.exchange(s,[...ten.slice(0,9),ten[8]],catalog,()=>.1),null);
 const gold=roster.exchange(s,ten,catalog,()=>.1);
 assert.equal(gold.tier,'gold');assert.deepEqual(s.owned,[gold.id]);
});
test('local LIGA-TEST code is case-insensitive, one-time and grants test coins',()=>{
 const s=game();assert.equal(roster.redeem(s,'WRONG'),false);assert.equal(s.coins,450);
 assert(roster.redeem(s,'  liga-test'));assert.equal(s.coins,450+roster.testCoins);
 assert.equal(roster.redeem(s,roster.code),false);
});
test('expanded catalog exceeds 200 while only one pack-only 99 exists',()=>{
 assert(catalog.length>=200);
 assert(catalog.some(c=>c.id.startsWith('street-')));
 assert(catalog.some(c=>c.id.startsWith('captain-')));
 assert.equal(new Set(catalog.filter(c=>!c.baseId).map(c=>c.name)).size,catalog.filter(c=>!c.baseId).length);
 assert.equal(catalog.filter(c=>c.rate===99).length,1);
});
test('challenge ladder filters ownership, tier, active cards, and gives expected upgrades',()=>{
 for(const id of ['bronze','silver','gold','elite']){
  const s=game(),c=roster.challenges[id];
  const cards=catalog.filter(card=>c.tiers.includes(card.tier)).slice(0,c.count);
  s.owned=cards.map(x=>x.id);
  assert(roster.isChallengeEligible(s,id,cards[0]));
  assert(!roster.isChallengeEligible(s,'unknown',cards[0]));
  s.sevenSlots=[cards[0].id];
  assert(!roster.isChallengeEligible(s,id,cards[0]));
  assert.equal(roster.exchangeChallenge(s,id,s.owned,catalog,()=>.9999),null);
  delete s.sevenSlots;
  const reward=roster.exchangeChallenge(s,id,s.owned,catalog,()=>.9999);
  assert.equal(reward.tier,c.rewardTier);
  assert(!reward.chase);
  assert.deepEqual(s.owned,[reward.id]);
 }
});
test('Clean Sheet requires an exact keeper/defender combination and yields one of those positions',()=>{
 const s=game(),c=roster.challenges.special,matching=catalog.filter(c.eligible);
 const keepers=matching.filter(x=>x.role==='ВР').slice(0,3);
 const defenders=matching.filter(x=>x.role==='ЗЩ').slice(0,3);
 s.owned=[...keepers,...defenders].map(x=>x.id);
 const wrong=s.owned.slice(0,5),right=[...s.owned.slice(0,2),...s.owned.slice(3)];
 assert.equal(roster.exchangeChallenge(s,c.id,wrong,catalog),null);
 assert.equal(s.owned.length,6);
 const reward=roster.exchangeChallenge(s,c.id,right,catalog);
 assert.equal(s.owned.length,2);
 assert.equal(reward.tier,'promo');assert(c.rewardRoles.includes(reward.role));assert(!reward.chase);
});
test('new promo codes are independent of one another and of legacy saves',()=>{
 const s={...game(),testRedeemed:true};
 assert.equal(roster.redeem(s,roster.code),false);
 for(const code of Object.keys(roster.promoCodes).filter(c=>c!==roster.code)){
  const coins=s.coins;assert(roster.redeem(s,code));assert.equal(s.coins,coins+roster.promoCodes[code]);
  assert.equal(roster.redeem(s,code),false);
 }
 assert.equal(s.redeemedCodes.length,Object.keys(roster.promoCodes).length-1);
});


test('every one of 2,000–2,500 cards uses the exact arithmetic mean of its six displayed stats',()=>{
 assert(catalog.length>=2000&&catalog.length<=2500);
 for(const c of catalog){
  const found=c.role==='ВР'?c.gk:c;
  const keys=c.role==='ВР'?roster.keeperKeys:roster.statKeys;
  assert.equal(keys.length,6);
  assert(keys.every(k=>Number.isInteger(found[k])&&found[k]>=1&&found[k]<=99),c.id);
  assert.equal(c.rate,Math.round(keys.map(k=>found[k]).reduce((a,b)=>a+b,0)/6),c.id);
 }
 assert(catalog.some(c=>c.role==='НП'&&c.rate<74&&c.pace>=90));
 assert(catalog.some(c=>c.role==='ЗЩ'&&c.rate<74&&c.defense>=85));
 assert(catalog.some(c=>c.role==='ВР'&&c.rate<74&&c.gk.reflexes>=85));
 assert.equal(catalog.filter(c=>c.rate===99).length,1);
});
test('profiles honor explicitly provided attributes, and role fit uses the effective six-stat average',()=>{
 const field=roster.profile({id:'explicit',role:'ЗЩ',rate:98,pace:74,dribble:63,shot:45,defense:93,pass:70,physical:91});
 assert.equal(field.rate,Math.round((74+63+45+93+70+91)/6));assert.equal(roster.roleFit(field,'ЗЩ'),field.rate);
 const finish=roster.onRole(field,'НП');assert.equal(finish.role,'НП');assert.equal(finish.baseRate,field.rate);assert(finish.rolePenalty>0);
 assert.equal(finish.rate,roster.rating(finish));
 const gk=roster.onRole(field,'GK');assert.equal(gk.role,'ВР');
 assert.equal(gk.rate,roster.rating(gk));assert(gk.rate<field.rate);
 const fielder=roster.onRole(catalog.find(c=>c.id==='g4'),'ПЗ');
 assert.equal(fielder.rate,roster.rating(fielder));
 assert.equal(roster.profile({role:'GK',gk:{diving:80,handling:70,kicking:60,reflexes:85,speed:57,positioning:88}}).rate,73);
});
test('colored series packs honor the advertised series on promo rolls',()=>{
 const ids=['night','ember','aurora'];
 for(const id of ids){
  const p=roster.getPack(id);assert.equal(p.seriesId,id);
  const items=roster.openPack(game(1000),id,catalog,()=>.9999);
  assert.equal(items.length,4);assert(items.every(i=>i.card.seriesId===id&&i.card.rate!==99));
  assert(items.every(i=>i.card.seriesColor===p.color));
 }
});
test('daily pack stays stable within a UTC day; rotation, discount and actual odds match',()=>{
 const first=roster.dailyPack('2026-07-14T01:00:00Z'),same=roster.dailyPack('2026-07-14T23:59:59Z'),next=roster.dailyPack('2026-07-15T00:00:00Z');
 assert.deepEqual(first,same);assert.notEqual(first.seriesId,next.seriesId);
 assert.equal(first.endsAt,'2026-07-15T00:00:00.000Z');
 assert.equal(first.id,'daily');assert.deepEqual(first.odds,roster.getPack(first.sourceId).odds);
 assert(first.price<roster.getPack(first.sourceId).price);
 const s=game(2000),items=roster.openPack(s,'daily',catalog,()=>.9999,'2026-07-14T01:00:00Z');
 assert(items.every(i=>i.card.seriesId===first.seriesId));
 assert.equal(s.coins,2000-first.price);
});

test('nationality is assigned to fictional players deterministically and localizes the flag label',()=>{
 assert(Object.keys(roster.nations).length>=40);
 const actual=new Set(catalog.map(c=>c.nation));
 assert(actual.size>=40);
 for(const c of catalog){
  assert.match(c.nation,/^[A-Z]{2}$/);
  assert.equal(roster.nationInfo(c),roster.nations[c.nation]);
  if(c.baseId)assert.equal(c.nation,catalog.find(x=>x.id===c.baseId).nation);
 }
 assert.equal(roster.profile({id:'club-player-1',name:'Марко',role:'ВР',rate:68}).nation,roster.profile({id:'club-player-1',name:'Marco',role:'НП',rate:99}).nation);
 assert.deepEqual(roster.nationInfo('br'),{code:'BR',name:'Бразилия',nameEn:'Brazil',flag:'🇧🇷'});
 assert.equal(roster.nationLabel('BR','en'),'Brazil');
 assert.equal(roster.nationLabel('BR'),'Бразилия');
 assert.equal(roster.nationInfo('__proto__').flag,'');
});
test('rating-band packs use exactly the published nonoverlapping ranges and never contain promos',()=>{
 for(const id of ['scouting72','rated84','rated88']){
  const p=roster.getPack(id), intervals=Object.entries(p.odds);
  assert(p.ratingPack);
  let progress=0,last=null;
  for(const [key,probability] of intervals){
   const roll=progress+probability/2;sameRange(id,roll,key,p.price);
   progress+=probability;
   const band=roster.ratingBands[key];
   if(last)assert.equal(last[1]+1,band[0]);
   last=band;
  }
  assert(Math.abs(progress-1)<1e-10);
 }
 function sameRange(id,value,key,price){
  const [lo,hi]=roster.ratingBands[key],state=game(2000),items=roster.openPack(state,id,catalog,()=>value);
  assert(items.length>=4);assert.equal(state.coins,2000-price);
  assert(items.every(x=>x.card.rate>=lo&&x.card.rate<=hi&&x.card.tier!=='promo'&&!x.card.chase));
  assert.equal(roster.oddsLabel(key,'en'),key+' OVR');
 }
});
test('keeper and tier premium packs only contain their advertised card pools',()=>{
 for(const id of ['bronzePlus','silverPlus','goldPrime','keepers']){
  const p=roster.getPack(id),s=game(2000),got=roster.openPack(s,id,catalog,()=>.9999);
  const last=Object.keys(p.odds).at(-1);
  assert.equal(got.length,p.count);assert.equal(s.coins,2000-p.price);
  assert(got.every(x=>x.card.tier===last&&!x.card.chase&&(!p.role||x.card.role===p.role)));
 }
 assert.equal(roster.oddsLabel('icon','ru'),'Икона 99');
});

test('detailed attributes are deterministic, bounded, and do not alter any of the six headline stats',()=>{
 for(const card of catalog.filter((_,i)=>i%49===0)){
  const snapshot=JSON.stringify(card),detail=roster.detailedStats(card);
  assert.deepEqual(detail,roster.detailedStats({...card}));
  assert.equal(roster.detailedStats(card),detail);
  for(const [group,attrs] of Object.entries(detail)){
   assert.equal(Object.keys(attrs).length,Object.keys(roster.detailGroups[group].keys).length);
   assert(Object.values(attrs).every(v=>Number.isInteger(v)&&v>=1&&v<=99));
  }
  assert.equal(JSON.stringify(card),snapshot);assert.equal(roster.rating(card),card.rate);
  if(card.role==='ВР'){
   assert.deepEqual(Object.fromEntries(roster.keeperKeys.map(k=>[k,detail.goalkeeping[k]])),card.gk);
   assert(Number.isInteger(detail.goalkeeping.oneOnOnes));
  }else assert(!detail.goalkeeping);
 }
});
test('equally rated high forwards trade shot power for finish and explosive pace for long runs',()=>{
 const candidate=roster.profile({id:'shared-forward-test',role:'НП',rate:91,pace:91,dribble:91,
  shot:91,defense:91,pass:91,physical:91,build:1,height:180});
 const poacher=roster.detailedStats({...candidate,archetype:'poacher'});
 const target=roster.detailedStats({...candidate,archetype:'target'});
 const speedster=roster.detailedStats({...candidate,archetype:'speedster'});
 assert(poacher.shot.finishing>target.shot.finishing);
 assert(target.shot.shotPower>poacher.shot.shotPower);
 assert(speedster.pace.acceleration>target.pace.acceleration);
 assert(speedster.pace.sprintSpeed<target.pace.sprintSpeed);
 assert(target.physical.strength>speedster.physical.strength);
});
test('50/60/70/100 bulk packs draw the exact advertised at-least-one 90+ probabilities, with no promos',()=>{
 for(const count of [50,60,70,100]){
  const id='bulk'+count,p=roster.getPack(id);
  assert.equal(p.count,count);
  assert.equal(p.highOdds.threshold,90);
  assert(p.highOdds.slot>0&&p.highOdds.slot<.001);
  assert(p.highOdds.pack>p.highOdds.slot&&p.highOdds.pack<.065);
  assert(Math.abs(p.highOdds.slot-(p.odds['90–94']+p.odds['95–96']))<1e-12);
  assert(Math.abs(p.highOdds.pack-(1-Math.pow(1-p.highOdds.slot,count)))<1e-12);
  assert(Math.abs(Object.values(p.odds).reduce((a,b)=>a+b,0)-1)<1e-12);
  const s=game(20000),got=roster.openPack(s,id,catalog,()=>.999999);
  assert.equal(got.length,count);
  assert(got.every(({card:c})=>c.rate>=95&&c.rate<=96&&c.tier!=='promo'&&!c.chase));
  assert.equal(new Set(s.owned).size,s.owned.length);
  assert.equal(new Set(got.map(x=>x.card.id)).size,s.owned.length);
  assert.equal(s.coins,20000-p.price+got.filter(g=>g.duplicate).length*25);
 }
});
test('bulk opening charges only when funds suffice, and repeated pulls save each player once',()=>{
 const id='bulk100',p=roster.getPack(id),no=game(p.price-1);
 assert.equal(roster.openPack(no,id,catalog,()=>.19),null);
 assert.deepEqual(no,game(p.price-1));
 const s=game(p.price*2),draw=()=>.27;
 const first=roster.openPack(s,id,catalog,draw);
 const second=roster.openPack(s,id,catalog,draw);
 assert.equal(first.filter(c=>c.duplicate).length,0);
 assert.equal(second.filter(c=>c.duplicate).length,100);
 assert.equal(s.owned.length,100);
 assert.equal(s.coins,2500);
});

test('every catalogue detail group rounds exactly to its headline and then to the catalog OVR',()=>{
 for(const card of catalog){
  const d=roster.detailedStats(card),summary=roster.summarizeDetails(d,card.role);
  assert(summary,card.id);
  for(const key of roster.statKeys)assert.equal(summary[key],card[key],card.id+' '+key);
  assert.equal(summary.rate,card.rate,card.id);
  assert.equal(roster.ratingFromDetails(card),card.rate,card.id);
  if(card.role==='ВР')assert.deepEqual(summary.gk,card.gk);
 }
});
test('high-rated and custom reward profiles stay exact, with near-cap variation',()=>{
 const reward=roster.profile({id:'club-reward-test',role:'НП',rate:88,pace:99,dribble:98,
  shot:98,pass:91,defense:72,physical:84,archetype:'speedster'});
 const stats=roster.detailedStats(reward);
 assert.equal(roster.ratingFromDetails(reward),90);assert.equal(reward.rate,90);
 assert.equal(Math.round((stats.pace.acceleration+stats.pace.sprintSpeed)/2),99);
 assert.notEqual(stats.pace.acceleration,stats.pace.sprintSpeed);
 const keeper=roster.onRole(reward,'ВР');
 assert.equal(roster.summarizeDetails(roster.detailedStats(keeper),keeper.role).rate,keeper.rate);
});

test('real footballers use stable IDs and original, internally consistent game attributes',()=>{
 const stars=roster.realPlayers;
 assert.equal(stars.length,17);
 assert.equal(new Set(stars.map(c=>c.id)).size,17);
 for(const c of stars){
  assert.match(c.id,/^real-/);assert(c.real);assert(c.nameEn);
  assert(catalog.find(x=>x.id===c.id)===c);
  assert.equal(roster.ratingFromDetails(c),c.rate);
 }
 assert.equal(stars.find(x=>x.id==='real-mbappe').nation,'FR');
 assert(stars.filter(x=>x.role==='ВР').length>=2);
 assert.match(roster.realPlayersSource,/^https:\/\/www\.fifa\.com\//);
});
test('world stars pack is isolated from ordinary pulls and costs coins exactly',()=>{
 const bands=[.10,.50,.96],expected=[[84,87],[88,91],[92,94]];
 for(const [i,roll] of bands.entries()){
  const s=game(2000),items=roster.openPack(s,'worldStars',catalog,()=>roll),[lo,hi]=expected[i];
  assert.equal(items.length,1);assert.equal(s.coins,150);
  assert(items.every(x=>x.card.real&&x.card.rate>=lo&&x.card.rate<=hi));
 }
 for(const pack of ['gold','elite','rated88','promo','bulk100']){
  const s=game(20000),items=roster.openPack(s,pack,catalog,()=>.93);
  assert(items.every(x=>!x.card.real),pack);
 }
});
