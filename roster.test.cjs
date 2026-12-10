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
