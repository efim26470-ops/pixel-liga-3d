'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('./career.js');
test('both leagues have 20 teams, 38 complete matchdays and exactly one home match per pairing',()=>{
 assert.equal(C.clubs.length,40);
 for(const l of C.leagues){
  const pool=C.clubs.filter(x=>x.league===l.id), games=[];
  assert.equal(pool.length,20);
  for(let i=1;i<=38;i++){const f=C.fixtures(i,l.id);assert.equal(f.length,10);assert.equal(new Set(f.flat()).size,20);games.push(...f);}
  assert.equal(new Set(games.map(t=>t.join(':'))).size,380);
  assert(C.date(2027,38)>C.date(2027,1));
 }
});
test('results for both leagues persist deterministically and a complete season can roll over',()=>{
 const a=C.create('coast-2'),b=C.create('coast-2');
 for(let i=0;i<38;i++)assert.deepEqual(C.advance(a),C.advance(b));
 assert.equal(C.advance(a),null);
 for(const l of C.leagues){const p=C.standings(a,l.id); assert.equal(p.length,20);assert(p.every(x=>x.p===38));assert.equal(p.reduce((n,x)=>n+x.gf,0),p.reduce((n,x)=>n+x.ga,0));}
 const re=C.load(JSON.stringify(a));assert.deepEqual(re.runs,a.runs);assert.deepEqual(re.last,a.last);
 assert(C.seasonNext(re));assert.equal(re.round,0);assert.equal(re.season,2028);assert.equal(re.past.length,1);assert(C.budget(re)>C.budget(a));
});
test('transfer fees conserve buyer and seller cash, market allows keepers and wards off assigned squad shortages',()=>{
 const s=C.create('metro-1'),budget=C.budget(s), GK=C.market(s,'GK')[0], keeperCount=id=>C.squad(s,id).filter(x=>x.role==='GK').length;
 const buyer=GK.club.id, prior=C.budget(s,buyer);
 assert(C.buy(s,buyer,GK.player.id));assert.equal(C.budget(s),budget-GK.price);assert.equal(C.budget(s,buyer),prior+GK.price);assert.equal(keeperCount(buyer),2);
 assert.equal(C.market(s,'GK').some(o=>o.club.id===buyer),false);
 assert(!C.buy(s,buyer,GK.player.id));
 const offer=C.saleOffer(s,GK.player.id);
 assert(offer&&offer.price<GK.price);assert(C.sell(s,GK.player.id));
 assert.equal(C.budget(s),budget-GK.price+offer.price);assert(C.squad(s,offer.club.id).some(p=>p.id===GK.player.id));assert(!C.squad(s).some(p=>p.id===GK.player.id));
 const re=C.load(JSON.stringify(s));assert(re);assert.equal(C.squad(re,offer.club.id).length,C.squad(s,offer.club.id).length);
});
test('academy promotes once, improves up to potential and has a training cooldown',()=>{
 const s=C.create('metro-3'),v=C.academy(s)[0],p=v.player,original=C.budget(s);
 assert.equal(C.academy(s).length,4);assert(C.promote(s,p.id));assert.equal(C.budget(s),original-v.price);assert(!C.promote(s,p.id));
 const fee=C.trainingCost(s,p.id);assert(C.develop(s,p.id));assert.equal(C.budget(s),original-v.price-fee);assert.equal(C.viewPlayer(s,p.id).rating,p.rating+1);assert(!C.develop(s,p.id));
 for(let i=0;i<4;i++)C.advance(s);
 assert(C.develop(s,p.id));assert.equal(C.viewPlayer(s,p.id).rating,p.rating+2);
 assert.equal(C.viewPlayer(C.load(JSON.stringify(s)),p.id).rating,p.rating+2);
});
test('invalid saved state returns null without throwing',()=>{
 for(const v of ['{','null','"bad"','{}','{"version":1,"clubId":"missing"}'])assert.equal(C.load(v),null);
});
test('career GUI allows team selection, match simulation, language change and reset',()=>{
 const memory=new Map(),orig=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}});
 try{
  const {render}=require('./career-ui.js'), handlers={};
  const page={html:'',set innerHTML(x){this.html=x;},addEventListener:(k,fn)=>handlers[k]=fn,querySelector:()=>null};
  const click=(cAct,cValue)=>{const b={dataset:{cAct,cValue},closest:()=>true};handlers.click({target:{closest:()=>b}});};
  render(page);assert.match(page.html,/Карьера тренера/);assert.equal((page.html.match(/data-c-act="pick"/g)||[]).length,40);
  click('pick','coast-2');click('create');assert.match(page.html,/Прибой/);
  click('advance');assert.equal(JSON.parse(memory.get(C.KEY)).round,1);
  click('route','calendar');assert.equal((page.html.match(/<tbody>.*?<\/tbody>/)?.[0].match(/<tr/g)||[]).length,38);
   const filter=(cFilter,value)=>handlers.change({target:{dataset:{cFilter},closest:()=>true,value}});
  filter('scope','leagueCalendar');filter('league','metro');filter('round','1');
  assert.equal((page.html.match(/<tbody>.*?<\/tbody>/)?.[0].match(/<tr/g)||[]).length,10);
  assert.match(page.html,/Столичная лига/);
  render(page,{lang:'en'});assert.match(page.html,/Manager Career/);assert.match(page.html,/Surf/);assert.match(page.html,/Next Match|Calendar/);
  click('route','transfers');assert.match(page.html,/Transfer Market/);
  click('route','manage');assert.match(page.html,/Delete Career/);click('clearAsk');click('confirm');assert(!memory.has(C.KEY));assert.match(page.html,/Choose a fictional club/);
 }finally{if(orig)Object.defineProperty(globalThis,'localStorage',orig);else delete globalThis.localStorage;}
});
