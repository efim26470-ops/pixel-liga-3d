const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('./model'),R=require('./roster'),S=M.Season;
test('Summit: exactly five ascending rounds, persistent checkpoint and one prize claim',()=>{
 let s=M.initial();assert(S.enter(s));
 let lastDiff=-1,lastRating=0;
 for(let i=0;i<5;i++){
  const tier=S.rounds[i], roles=['ВР','ЗЩ','ПЗ','НП','НП'],op=S.opponents(M.cards,roles,tier.rate,i);
  const selected=op.map(id=>M.cards.find(c=>c.id===id)),rating=S.strength(selected);
  assert(tier.diff>lastDiff&&rating>lastRating);lastRating=rating;lastDiff=tier.diff;
  assert.equal(new Set(op).size,5);assert.equal(selected[0].role,'ВР');
  const m=M.create({mode:'summit',summitRound:i,diff:tier.diff,awaySlots:op});
  m.ended=true;m.score=[1,0];assert.equal(S.advance(s,m),i===4?'win':'next');
  assert.equal(S.advance(s,m),null);
  s=M.load(JSON.stringify(s));assert.equal(s.summit.step,i+1);
 }
 const pack=S.collect(s,M.cards);
 assert.equal(pack.length,3);
 for(const c of pack){assert.equal(c.rate,R.rating(c));assert(c.rewardOnly);assert(s.owned.includes(c.id));}
 assert.equal(S.collect(M.load(JSON.stringify(s)),M.cards),null);
});
test('Summit draws and defeats eliminate without a reward',()=>{
 for (const score of [[0,0],[0,2]]) {
  const s=M.initial();S.enter(s);
  assert.equal(S.advance(s,{score,mode:'summit',cfg:{summitRound:0},ended:true}),'out');
  assert.equal(s.summit.active,false);assert.equal(S.collect(s,M.cards),null);
 }
});
test('elite cards keep their displayed attributes, and match strengths are compressed only in club modes',()=>{
 const c=M.cards.find(c=>c.rate===95&&c.role==='НП');
 assert.equal(S.tuned(c,false),c);const effective=S.tuned(c,true);assert(effective.pace<=c.pace);assert(effective.shot<c.shot);
 const m=M.create({mode:'summit',slots:[null,null,null,null,c.id]});
 assert.equal(m.players[4].native.id,c.id);assert.equal(m.players[4].native.rate,95);
 assert(Number.isFinite(m.players[4].details.shot.finishing));
});
test('high or low graphics migrate, but the deterministic same match never simulates differently',()=>{
 const a=M.create({graphics:'high'},()=>.32),b=M.create({graphics:'low'},()=>.32);
 for(let i=0;i<180;i++)for(const p of [a,b])M.tick(p,1/60,{x:.7,z:.4,sprint:!!(i%2)});
 assert.deepEqual(a.ball,b.ball);assert.deepEqual(a.score,b.score);
 const s=M.initial();s.config.graphics='low';assert.equal(M.load(JSON.stringify(s)).config.graphics,'low');
});
test('scorer keeps native card data and elapsed minute when credited',()=>{
 const m=M.create({mode:'club',slots:[null,null,null,null,'objective-terrace-legend']},()=>.44);
 for(let i=0;i<81;i++)M.tick(m,1/60);
 m.elapsed=75;const p=m.players[m.active];p.x=25;
 assert(M.action(m,'shot',0,0,.7));Object.assign(m.ball,{owner:null,x:39,z:2,y:.6,vx:25,vy:1,vz:0,lock:1});M.tick(m,1/60);
 assert.deepEqual(m.score,[1,0]);assert.equal(m.scoring[0].minute,46);assert.equal(m.scoring[0].player.id,'objective-terrace-legend');
});
