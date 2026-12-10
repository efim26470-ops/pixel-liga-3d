const test=require('node:test'),assert=require('node:assert/strict'),M=require('./model'),O=require('./objectives'), R=require('./roster');
test('migrates existing match totals without granting invented shot details',()=>{
 const s=M.load(JSON.stringify({coins:450,stats:{games:7,wins:4,goals:25}}));
 assert.equal(O.progress(s,O.tasks.find(t=>t.id==='score25')),25);
 assert.equal(s.objectives.counts.long,0);
 assert.equal(O.claim(s,'debut',M.cards).coins,350);
 assert.equal(M.load(JSON.stringify(s)).coins,800);
 assert.equal(O.claim(M.load(JSON.stringify(s)),'debut',M.cards),null);
});
test('counts distinct long shots, assists and a hat-trick only once per completed match',()=>{
 const m=M.create({mode:'street'}),s=M.initial();m.ended=true;m.score=[3,0];
 for(const [long,assisted] of [[true,false],[true,true],[false,true]]) O.goal(m,0,{flight:'shot',goalShot:{id:2,side:0,long,assisted}});
 O.goal(m,1,{flight:'shot',goalShot:{id:5,side:1,long:true,assisted:true}});
 O.goal(m,0,{flight:'deflect',goalShot:{id:2,side:0,long:true,assisted:true}});
 assert(M.result(s,m)>0);assert.equal(M.result(s,m),0);
 for(const [k,v] of Object.entries({long:2,assisted:2,hats:1,street:1,clean:1}))assert.equal(s.objectives.counts[k],v);
 assert.equal(s.stats.goals,3);
});
test('match shots are attributed at the actual goal-line crossing',()=>{
 const m=M.create({},()=>.44);for(let i=0;i<80;i++)M.tick(m,1/60);
 const p=m.players[m.active];p.x=20;p.z=0;m.lastAssist={id:p.id,at:m.t-1};
 assert(M.action(m,'shot',0,0,.7));assert.equal(m.ball.goalShot.long,true);
 Object.assign(m.ball,{owner:null,x:39,z:2,y:.6,vx:25,vy:1,vz:0,lock:1});
 M.tick(m,1/60);assert.deepEqual(m.score,[1,0]);assert.equal(m.goalLedger.long,1);assert.equal(m.goalLedger.assisted,1);
});
test('instant rewards respect published rating bands and exclusive 88 is not a normal pack item',()=>{
 const s=M.initial();s.stats.goals=50;
 const pack=O.claim(s,'score5',M.cards,()=>.1);
 pack.cards.forEach(({card},i)=>{const [a,b]=O.bands.score5[i];assert(card.rate>=a&&card.rate<=b&&!card.rewardOnly)});
 const {cards:[{card}]}=O.claim(s,'legend',M.cards);assert.equal(R.rating(card),88);assert.equal(card.id,'objective-terrace-legend');
 assert(M.load(JSON.stringify(s)).owned.includes(card.id));
 for(const k of Object.keys(R.packs)){const sim=M.initial();sim.coins=25000;assert(!M.pack(sim,k,()=>.9999)?.some(x=>x.card.rewardOnly));}
});
test('abandoned games and practice cannot advance objectives',()=>{
 const s=M.initial();
 for(const m of [{...M.create({mode:'practice'}),ended:true,score:[9,0]},{...M.create(),ended:true,abandoned:true,score:[9,0]}])assert.equal(M.result(s,m),0);
 assert.equal(s.stats.games,0);
});
