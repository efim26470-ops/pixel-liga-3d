const test=require('node:test'),assert=require('node:assert/strict');
const M=require('./model'),P=M.PlayerStats;
const tick=(m,n)=>{for(let i=0;i<n;++i)M.tick(m,1/120);};
const cross=(m,side=0)=>{const dir=side?-1:1;Object.assign(m.ball,{owner:null,x:dir*m.field.x,z:2,y:.6,vx:dir*30,vy:1,vz:0,lock:1});tick(m,1);};
const win=(m,s)=>{m.ended=true;return M.result(s,m);};
test('real pass, reception, and shot attribute exactly one assist to the right player',()=>{
 const s=M.initial(),m=M.create({mode:'club',diff:0},()=>.44);tick(m,161);
 const passer=m.players[m.active];assert(M.action(m,'pass',0,1));const taker=m.players[m.ball.target];
 for(let i=0;i<200&&m.ball.owner===null;++i)tick(m,1);
 assert.equal(m.ball.owner,taker.id);assert(M.action(m,'shot',0,0,.7));cross(m);
 assert.equal(m.score[0],1);assert.equal(m.scoring[0].player.id,taker.native.id);assert.equal(m.scoring[0].assistant.id,passer.native.id);
 assert(win(m,s));assert.equal(M.result(s,m),0);
 const restored=M.load(JSON.stringify(s));
 assert.deepEqual(P.read(restored,taker.native,'club'),{played:1,goals:1,assists:0});
 assert.deepEqual(P.read(restored,passer.native,'club'),{played:1,goals:0,assists:1});
 assert.deepEqual(P.read(restored,m.players[0].native,'club'),{played:1,goals:0,assists:0});
 assert.equal(P.read(restored,M.roster(M.teams[0])[6],'club').played,0);
 assert.equal(P.read(restored,m.players[m.n].native,'club').played,0);
});
test('goals without eligible assist: expired pass, deflection, and opposition or own goal',()=>{
 const s=M.initial(),m=M.create({mode:'quick'},()=>.44);tick(m,161);
 let player=m.players[m.active],helper=m.players[1];
 m.lastAssist={id:player.id,from:helper.id,at:m.t-6};M.action(m,'shot',0,0,.6);cross(m,0);
 assert.equal(m.scoring[0].assistant,null);
 tick(m,230);M.reset(m,0,null,'',.01);tick(m,3);player=m.players[m.active];
 m.lastAssist={id:player.id,from:helper.id,at:m.t};M.action(m,'shot',0,0,.6);m.ball.flight='deflect';cross(m,0);
 assert.equal(m.scoring[1].assistant,null);
 tick(m,230);m.ball.last=m.n;m.ball.goalShot=null;cross(m,0);assert(m.scoring.at(-1).own);
 tick(m,230);m.ball.last=m.n;m.ball.goalShot=null;cross(m,1);
 win(m,s);assert.equal(P.read(s,player.native,'aurora').goals,2);assert.equal(P.read(s,helper.native,'aurora').assists,0);
 assert.equal(P.read(s,m.players[m.n].native,'aurora').played,0);
});
test('promo cards of the same player share records and team records remain separate',()=>{
 const s=M.initial(),c=M.cards.find(p=>p.id==='summit-striker'),base=M.cards.find(p=>p.id===c.baseId);
 assert(base);
 let m=M.create({mode:'club',slots:[null,null,null,null,c.id]});win(m,s);
 assert.equal(P.read(s,c,'club').played,1);assert.deepEqual(P.read(s,c,'club'),P.read(s,base,'club'));
 m=M.create();win(m,s);
 const teamPlayer=m.players[0].native;
 assert.equal(P.read(s,teamPlayer,'aurora').played,1);
 assert.equal(P.read(s,teamPlayer,'club').played,1);
});
test('old saves keep team totals and do not invent individual records; abandoned matches excluded',()=>{
 const s=M.load(JSON.stringify({stats:{games:400,goals:1000}}));assert.equal(s.stats.games,400);
 for(const mode of ['club','practice','penalty','freekick','shootout']){
  const m=M.create({mode});m.abandoned=mode==='club';assert.equal(win(m,s),0);
  assert.equal(P.read(s,m.players[0].native,'club').played,0);
 }
});
