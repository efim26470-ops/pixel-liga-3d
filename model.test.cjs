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
test('pass types have different arcs and lead, and count attempted passes',()=>{
 const variants=['pass','through','cross'].map(k=>{const m=L.create({},rnd);adv(m,80);assert(L.action(m,k,1,0));assert.equal(m.passes[0],1);assert.equal(m.ball.flight,k);return m;});
 assert(variants[2].ball.vy>variants[0].ball.vy+3);
 assert(variants[1].ball.vx>variants[0].ball.vx);
});
test('slide from behind records a foul, sends off a dangerous offender and gives a restart',()=>{
 const m=L.create({},rnd);adv(m,80);
 const p=m.players[m.active],v=m.players[m.n+2];
 Object.assign(p,{x:6.62,z:0,dir:0,vx:0,vz:0});
 Object.assign(v,{x:8,z:0,dir:0,vx:0,vz:0});
 Object.assign(m.ball,{x:8.7,z:0,owner:v.id,lock:0});
 m.grace=0;
 assert(L.action(m,'slide',1,0));adv(m,1);
 assert.equal(m.fouls[0],1);assert.equal(m.reds[0],1);
 assert.equal(m.ref.signal,'red');assert(p.sentOff&&p.hidden);
 assert.equal(m.phase,'restart');assert.equal(m.players[m.ball.owner].side,1);
});
test('a late but less severe side slide earns yellow instead of red',()=>{
 const m=L.create({},rnd);adv(m,80);const p=m.players[m.active],v=m.players[m.n+2];
 Object.assign(p,{x:7.18,z:-.68,dir:0,vx:0,vz:0});
 Object.assign(v,{x:8,z:0,dir:0,vx:0,vz:0});
 Object.assign(m.ball,{x:8.59,z:0,owner:v.id,lock:0});
 m.grace=0;
 assert(L.action(m,'slide',1,0));adv(m,1);
 assert.equal(m.fouls[0],1);assert.equal(m.yellows[0],1);assert.equal(m.reds[0],0);
});
test('stationary ball does not accumulate rotation; moving ball does',()=>{
 const m=L.create({mode:'penalty'},rnd);adv(m,70);assert.equal(m.ball.spin,0);
 assert(L.action(m,'shot',0,0,.4));adv(m,10);assert.notEqual(m.ball.spin,0);
});
test('penalty guess changes position before shooting and allows card to be selected',()=>{
 let m=L.create({mode:'penalty',drillCards:['e1']},()=>.64),k=m.players[m.n];
 adv(m,85);assert(k.z>.30);
 assert(L.setDrillTaker(m,'e1'));assert.equal(m.players[m.active].profile.id,'e1');assert.equal(m.ball.owner,m.active);
});
test('a blocked free kick and a saved penalty move away from contact during the result delay',()=>{
 const m=L.create({mode:'freekick'},()=>.09);
 assert(L.action(m,'shot',0,0,.22));
 let i=0;while(m.drill.wait<=0&&i++<130)adv(m,1);
 assert.equal(m.message,'СТЕНКА');
 const x=m.ball.x;adv(m,8);assert(m.ball.x<x-.4);
});
test('normal goal stores net impact coordinates and referee moves during play',()=>{
 const m=L.create({},rnd);adv(m,90);const pos=[m.ref.x,m.ref.z];
 Object.assign(m.ball,{owner:null,x:38.95,z:1.9,y:.55,vx:41,vy:1,vz:0,lock:1});adv(m,1);
 assert.equal(m.net.dir,1);assert(m.net.power>.5);assert(m.net.z>1);
 assert.notDeepEqual([m.ref.x,m.ref.z],pos);
});
test('difficulty progression uses six closer levels and migrates an older saved level',()=>{
 assert.equal(L.diffs.length,6);for(let i=1;i<6;i++)assert(L.diffs[i].press-L.diffs[i-1].press<.85);
 assert.equal(L.load(JSON.stringify({config:{diff:1}})).config.diff,3);
 assert.equal(L.load(JSON.stringify({config:{diff:2,diffV:2}})).config.diff,2);
});
test('xG per chance rewards central close shots over wide longer attempts',()=>{
 const m=L.create({},rnd);adv(m,80);const p=m.players[m.active];p.x=30;p.z=0;
 const chance=L.expectedGoal(m,p);p.x=7;p.z=15;const distant=L.expectedGoal(m,p);
 assert(chance>distant+.32);assert(L.action(m,'shot',0,0,.4));assert.equal(m.xg[0],distant);
});
test('keeper height, reflexes and handling change reach, reaction and catch limits',()=>{
 const weak=L.keeperReach({height:168,gk:{diving:66,handling:60,kicking:60,reflexes:58,speed:57,positioning:60}});
 const tall=L.keeperReach({height:203,gk:{diving:91,handling:91,kicking:79,reflexes:91,speed:73,positioning:89}});
 assert(tall.high>weak.high+.8);assert(tall.reaction<weak.reaction-.07);assert(tall.catchSpeed>weak.catchSpeed+9);
});
test('putting an out-of-position player on the pitch applies the displayed effective rating',()=>{
 const m=L.create({squad:[0,4,2,3,1]},rnd),p=m.players[1],q=m.players[4];
 assert.equal(p.role,'ЗЩ');assert.equal(p.native.role,'НП');assert(p.rate<p.native.rate);
 assert.equal(q.role,'НП');assert(q.rate<q.native.rate);
});

test('sprint stamina is individual, drains under sustained load, and recovers at rest',()=>{
 const match=L.create({mode:'quick'},()=>.5),p=match.players[match.active],other=match.players.find(q=>q!==p);
 const mid=L.workRate(p,4,1);
 assert.ok(p.stamina<.75&&p.stamina>.12);
 assert.ok(mid<1&&mid>.62);
 assert.equal(other.stamina,1);
 L.workRate(p,10,0);
 assert.equal(p.stamina,1);
});
test('pressure reflects nearby defenders, not teammates or a sent-off opponent',()=>{
 const m=L.create({},()=>.5),p=m.players[m.active];p.x=0;p.z=0;p.dir=0;
 for(const q of m.players)if(q!==p){q.x=17;q.z=10;}
 assert.equal(L.pressureOn(m,p),0);
 const d=m.players.find(q=>q.side!==p.side&&!q.gk);
 d.x=1;d.z=0;
 assert.ok(L.pressureOn(m,p)>.65);
 d.sentOff=true;assert.equal(L.pressureOn(m,p),0);
});
test('sideline restarts keep distant players in position and assign a nearby taker',()=>{
 const m=L.create({},rnd);
 const p=m.players.find(q=>q.side===0&&!q.gk);
 p.x=5;p.z=21;
 const far=m.players.find(q=>q.side===1&&q.gk);far.x=36;far.z=-2;
 L.reset(m,0,{x:6,z:23},'АУТ',1);
 assert.equal(m.ball.owner,p.id);assert.equal(p.z,23);
 assert.equal(far.x,36);assert.equal(far.z,-2);
});
test('World Stars 5v5 uses ten real players and never changes club progress',()=>{
 const s=L.initial(),m=L.create({mode:'stars',format:7,duration:1},rnd);
 assert.equal(m.n,5);assert.equal(new Set(m.players.map(p=>p.native.id)).size,10);
 assert.ok(m.players.every(p=>p.native.id.startsWith('real-')));
 assert.ok(m.players.some(p=>p.native.id==='real-mbappe'));
 assert.ok(m.players.some(p=>p.native.id==='real-yamal'));
 adv(m,260);assert.equal(m.ended,true);assert.equal(L.result(s,m),0);assert.equal(s.stats.games,0);
});
