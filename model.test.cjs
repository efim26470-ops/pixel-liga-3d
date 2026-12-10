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
test('street 3x3 has different arenas, dimensions and ball returns off walls',()=>{
 const m=L.create({mode:'street',streetArena:1},rnd);assert.equal(m.n,3);assert.equal(m.players.length,6);assert.equal(m.field.x,22);assert.equal(m.arena.style,'dockyard');
 adv(m,80);Object.assign(m.ball,{owner:null,x:-2,z:14.05,y:.4,vx:2,vy:1,vz:18,lock:1});adv(m,2);
 assert(m.ball.vz<0);assert.equal(m.phase,'play');
});
test('big format uses 14 players with exactly two keepers and tactical variety',()=>{
 const m=L.create({format:7,sevenShape:2},rnd);assert.equal(m.players.length,14);assert.equal(m.players.filter(p=>p.gk||p.profile.role==='ВР').length,2);
 assert.equal(m.shape.name,'3–2–1');assert(m.field.x>L.pitch.x);adv(m,900,{x:1,z:0});
 assert(m.players.every(p=>Number.isFinite(p.x)&&Math.abs(p.x)<m.field.x));
});
test('drag lineup commits reserve swap per club and survives JSON reload',()=>{
 const s=L.initial(),n=5,team=L.roster(L.teams[s.config.home]);
 assert.equal(team.length,9);assert.equal(L.changeLine(s,n,0,6),false);
 assert(L.changeLine(s,n,4,8));assert(L.changeLine(s,n,0,5));
 const back=L.load(JSON.stringify(s)),order=L.line(back,n);assert.equal(order[0],5);assert.equal(order[4],8);
 const m=L.create({...back.config,squad:order},rnd);assert.equal(m.players[4].name,team[8].name);
});
test('penalties aim with directional input and score an off-centre shot',()=>{
 const m=L.create({mode:'penalty',diff:0},rnd);assert.equal(m.players.filter(p=>!p.hidden).length,2);
 adv(m,34,{z:1});assert(m.drill.aim>.75);assert(L.action(m,'shot',0,0,.59));adv(m,48);
 assert.equal(m.drill.attempts,1);assert.equal(m.drill.goals,1);
});
test('free kicks create a wall and auto-reset without changing score history',()=>{
 const m=L.create({mode:'freekick'},rnd);assert.equal(m.players.filter(p=>!p.hidden).length,5);
 assert(L.action(m,'shot',0,0,.42));adv(m,300);assert.equal(m.drill.attempts,1);assert.equal(m.drill.shot,0);assert.equal(m.ball.owner,m.active);
});
test('strong pace cards move visibly faster even against the same AI setting',()=>{
 const lo=L.cards.filter(c=>c.role==='НП').sort((a,b)=>a.pace-b.pace)[0],hi=L.cards.find(c=>c.rate===99);
 const a=L.create({mode:'club',slots:[null,null,null,null,lo.id]},rnd),b=L.create({mode:'club',slots:[null,null,null,null,hi.id]},rnd);
 for(const m of [a,b]){adv(m,80);adv(m,30,{x:1,sprint:true});}
 assert(b.players[4].x-a.players[4].x>.9);assert.equal(b.players[4].profile.weak,5);
});
