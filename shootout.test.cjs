const test=require('node:test'),assert=require('node:assert/strict');
const S=require('./shootout'),L=require('./model');
function kicks(turns){const s=S.create();for(const goal of turns){if(s.winner!==null)break;S.add(s,goal);S.next(s);}return s;}
test('early victory and early defeat stop an uncatchable contest',()=>{
 const win=kicks([true,false,true,false,true,false]);
 const loss=kicks([false,true,false,true,false,true]);
 assert.equal(win.winner,0);assert.equal(loss.winner,1);
 assert.deepEqual(win.kicks.map(x=>x.length),[3,3]);
 assert.equal(S.add(win,true),false);
});
test('a level series after five goes to paired sudden death, not next-goal-wins',()=>{
 const s=kicks([true,true,true,true,true,true,true,true,true,true]);
 assert.equal(s.round,6);assert(S.add(s,true));assert.equal(s.winner,null);
 assert(S.next(s));assert(S.add(s,false));assert.equal(s.winner,0);
});
test('actual 3D drill alternates shooter and goalkeeper, saving no club stats',()=>{
 const m=L.create({mode:'shootout'},()=>.32),s=L.initial();
 const tick=()=>L.tick(m,1/120,{});
 assert.equal(m.drill.series.turn,0);assert.equal(m.players[m.active].side,0);
 assert(L.action(m,'shot',0,0,.33));assert(!L.action(m,'shot'));
 for(let i=0;i<500&&m.drill.series.turn===0;i++)tick();
 assert.equal(m.drill.series.turn,1);assert.equal(m.players[m.active].side,1);
 assert.equal(m.players[m.drill.keeperId].side,0);assert.equal(m.drill.series.kicks[0].length,1);
 m.drill.series.choice=-1;assert(L.action(m,'shot'));assert.equal(m.drill.keeperGuess,-1);
 for(let i=0;i<500&&m.drill.series.turn===1;i++)tick();
 assert.equal(m.drill.series.turn,0);assert.equal(m.drill.series.kicks[1].length,1);
 m.ended=true;assert.equal(L.result(s,m),0);assert.equal(s.stats.games,0);
});
test('keeper choice has a real effect, not an instant dice roll',()=>{
 function observe(choice){
  const m=L.create({mode:'shootout',diff:1},()=>.18);
  m.drill.series.turn=1;L.resetDrill(m);
  m.drill.series.choice=choice;L.action(m,'shot');
  for(let i=0;i<150&&!m.drill.wait;i++)L.tick(m,1/120,{});
  return m.drill.series.kicks[1][0];
 }
 assert.equal(observe(-1),false);
 assert.equal(observe(1),true);
});
test('full catalogue ratings, including unique rewards, match summarized detail',()=>{
 const R=require('./roster');
 for (const card of L.cards) assert.equal(R.ratingFromDetails(card),card.rate,card.id);
});
