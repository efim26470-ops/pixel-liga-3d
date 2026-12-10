const test=require('node:test'),assert=require('node:assert/strict'),L=require('./model.js');
const rnd=()=>.44;const adv=(m,n,k={})=>{for(let i=0;i<n;i++)L.tick(m,1/60,k);};
test('lineups, stadiums, and difficulty settings',()=>{for(let a=0;a<3;a++)for(let d=0;d<3;d++){const m=L.create({stadium:a,diff:d,shape:a},rnd);assert.equal(m.players.length,10);assert.equal(m.arena,L.stadiums[a]);assert.equal(m.diff,L.diffs[d]);assert.equal(m.players.filter(p=>p.gk).length,2);}assert(L.diffs[2].pace>L.diffs[0].pace);});
test('keyboard movement, pass and control switches',()=>{const m=L.create({},rnd);adv(m,80);let p=m.players[m.active];let x=p.x;adv(m,18,{x:1});assert(p.x>x);assert(L.action(m,'pass',0,1));assert.equal(m.ball.owner,null);assert.notEqual(m.active,p.id);assert(m.ball.target!==null);});
test('goals and ball out on the full pitch',()=>{const m=L.create({},rnd);adv(m,80);Object.assign(m.ball,{owner:null,x:39.0,z:2,y:.6,vx:25,vy:1,vz:0,lock:1});adv(m,1);assert.deepEqual(m.score,[1,0]);assert.equal(m.phase,'restart');adv(m,105);Object.assign(m.ball,{owner:null,x:0,z:24.0,y:.6,vx:0,vy:1,vz:25,lock:1});adv(m,1);assert.equal(m.message,'АУТ');});
test('keyboard shot creates height and shot count',()=>{const m=L.create({},rnd);adv(m,80);assert(L.action(m,'shot',0,0,.7));const y=m.ball.y;adv(m,1);assert(m.ball.y>y);assert.equal(m.shots[0],1);});
test('AI moves and can score; full time pays exactly once',()=>{const m=L.create({diff:2,duration:90},rnd);adv(m,14300);assert(m.ended);assert(m.possession.reduce((s,n)=>s+n,0)>89);assert(m.shots[1]>0);const s=L.initial();assert(L.result(s,m)>0);assert.equal(L.result(s,m),0);assert.equal(s.stats.games,1);});
test('packs, safe local saves and equipping cards',()=>{const s=L.initial(),got=L.pack(s,'gold',rnd);assert.equal(got.length,3);assert.equal(s.owned.length,3);assert.equal(s.coins,70);assert.equal(L.pack(s,'gold'),null);const c=got.find(v=>v.card.role!=='ВР').card;assert(L.equip(s,4,c.id));assert(!L.equip(s,0,c.id));s.kit.club='Атлас';s.kit.enabled=true;const back=L.load(JSON.stringify(s)),m=L.create({...back.config,mode:'club',kit:back.kit,slots:back.slots},rnd);assert.equal(m.home.name,'Атлас');assert.equal(m.players[4].name,c.name);});
test('a directed kickoff pass reaches its intended teammate without holding movement',()=>{
 const m=L.create({diff:0,assist:true},rnd); adv(m,81); assert(L.action(m,'pass',0,1));
 const target=m.ball.target;let n=0;while(m.ball.owner===null&&n++<100)L.tick(m,1/60);
 assert.equal(m.ball.owner,target);
});
test('assist preferences persist while keeping old local progress',()=>{
 const save=L.initial();save.coins=1790;save.config.assist=false;
 assert.equal(L.load(JSON.stringify(save)).config.assist,false);assert.equal(L.load(JSON.stringify(save)).coins,1790);
 assert.equal(L.load(JSON.stringify({config:{home:2}})).config.assist,true);
});
test('a low far-post shot can beat the rookie goalkeeper',()=>{
 const m=L.create({diff:0,assist:true},()=>.5);adv(m,80);const p=m.players[m.active];p.x=24;p.z=3;
 Object.assign(m.ball,{x:p.x,z:p.z});assert(L.action(m,'shot',0,-1,.4));adv(m,58);
 assert.deepEqual(m.score,[1,0]);
});
test('post and high crossbar outcomes use goal geometry',()=>{
 const m=L.create({},rnd);adv(m,80);
 Object.assign(m.ball,{owner:null,x:39,z:L.pitch.goal,y:1,vx:30,vy:0,vz:0,lock:1});adv(m,1);
 assert(m.ball.vx<0);assert.deepEqual(m.score,[0,0]);
 Object.assign(m.ball,{owner:null,x:39,z:0,y:L.pitch.bar+1,vx:32,vy:0,vz:0,lock:1,flight:'shot'});adv(m,1);
 assert.equal(m.message,'УДАР ОТ ВОРОТ');assert.deepEqual(m.score,[0,0]);
});
test('a keeper parries a hard shot into play rather than absorbing it',()=>{
 const m=L.create({diff:1},rnd);adv(m,80);const keeper=m.players[5];keeper.z=0;
 Object.assign(m.ball,{owner:null,flight:'shot',x:keeper.x-1.6,z:0,y:.6,vx:37,vy:0,vz:0,lock:0});
 adv(m,3); assert.equal(m.ball.owner,null);assert.equal(m.ball.flight,'deflect');assert(m.ball.vx<0);
});
