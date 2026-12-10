'use strict';
(function(global){
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), norm=(x,z)=>{let l=Math.hypot(x,z)||1;return[x/l,z/l];};
const pitch={x:39,z:24,goal:5.25,bar:3};
const teams=[
 ['aurora','Аврора','AUR','#45dbb8','#183940',79,81,75,[['Марко',1,73],['Белов',4,75],['Левин',5,79],['Рейес',8,82],['Орлов',9,83]]],
 ['volna','Прибой','PRB','#48acff','#182861',77,80,81,[['Марин',1,81],['Сото',3,78],['Рудин',5,82],['Пак',10,81],['Санти',9,77]]],
 ['zarya','Заря','ZRY','#ff655f','#59294b',84,73,71,[['Ли',1,69],['Власов',4,71],['Котов',6,73],['Рей',8,78],['Альвар',11,88]]],
 ['polus','Полюс','PLS','#d4c6ff','#4f3377',74,83,84,[['Берг',1,84],['Норд',2,82],['Ильин',4,84],['Раск',8,83],['Рен',9,74]]],
 ['iskra','Искра','ISK','#fbd46b','#582720',82,78,73,[['Дин',1,72],['Шевцов',3,73],['Круз',4,75],['Вега',7,80],['Петров',10,83]]],
 ['orbit','Орбита','ORB','#e681d2','#472750',76,85,79,[['Ло',1,79],['Дюран',3,80],['Кай',6,78],['Ким',8,87],['Ромеро',9,76]]]
].map(([id,name,abbr,home,away,att,mid,def,squad])=>({id,name,abbr,home,away,att,mid,def,squad}));
const stadiums=[
 {id:'city',name:'Крыши мегаполиса',era:'01 / ВЕЧЕР',desc:'Пиксельный закат, силуэты высоток и тёплый свет над полем.',accent:'#ff8d8a',sky:['#1b2851','#f28a92'],turf:['#258761','#23805b'],seats:'#5a466b',trim:'#f68d9a',style:'city'},
 {id:'port',name:'Северный порт',era:'02 / ПАСМУРНО',desc:'Холодное утро, маяк, контейнеры и прохладный свет трибун.',accent:'#6bd5ff',sky:['#1d4d70','#a5d6e0'],turf:['#2d815d','#267653'],seats:'#365772',trim:'#68bdd2',style:'port'},
 {id:'neon',name:'Неоновый купол',era:'03 / НОЧЬ',desc:'Пурпурные прожекторы, световые балки и тёмное небо.',accent:'#dba6ff',sky:['#0d102c','#382360'],turf:['#20665c','#1d5e58'],seats:'#504373',trim:'#ba75e5',style:'neon'}
];
const shapes=[
 {id:'balanced',name:'2–1–1',desc:'Два защитника, связующий и нападающий.',points:[[-36,0],[-21,-9],[-21,9],[-6,0],[11,0]]},
 {id:'attack',name:'1–2–1',desc:'Широкая середина и больше вариантов для паса.',points:[[-36,0],[-20,0],[-6,-11],[-6,11],[14,0]]},
 {id:'wide',name:'2–0–2',desc:'Два игрока впереди, быстрые атаки по флангам.',points:[[-36,0],[-19,-10],[-19,10],[11,-8],[11,8]]}
];
const diffs=[
 {id:'rookie',name:'Любитель',press:6.4,pace:.84,delay:.9,range:14,save:.72,tackle:1.04,prize:1},
 {id:'pro',name:'Профи',press:8.7,pace:.98,delay:.58,range:19,save:1.00,tackle:1.23,prize:1.2},
 {id:'legend',name:'Легенда',press:11.2,pace:1.09,delay:.36,range:23,save:1.23,tackle:1.43,prize:1.45}
];
const cards=[
 ['s1','Томас Моро','ВР',77,'Серебро'],['s2','Илья Мирный','ЗЩ',78,'Серебро'],['s3','Ноа Кларк','ПЗ',79,'Серебро'],['s4','Дани Рико','НП',79,'Серебро'],['s5','Макс Юдин','ЗЩ',76,'Серебро'],['s6','Юн Ли','НП',78,'Серебро'],
 ['g1','Рико Сальва','НП',84,'Золото'],['g2','Адам Стоун','ЗЩ',85,'Золото'],['g3','Эли Симо','ПЗ',86,'Золото'],['g4','Роман Лис','ВР',84,'Золото'],['g5','Лукас Моретти','НП',87,'Золото'],['g6','Матео Алвес','ПЗ',83,'Золото'],
 ['e1','Диего Сол','НП',91,'Элита'],['e2','Тео Бланк','ПЗ',90,'Элита'],['e3','Кай Грей','ВР',90,'Элита'],['e4','Давид Гром','ЗЩ',89,'Элита']
].map(([id,name,role,rate,rarity])=>({id,name,role,rate,rarity}));
const prices={silver:180,gold:380};
const clone=x=>JSON.parse(JSON.stringify(x));
const KEY='pixel-liga.club.v1';
const initial=()=>({coins:450,owned:[],slots:[null,null,null,null,null],stats:{games:0,wins:0,goals:0,cups:0},kit:{club:'Мой клуб',main:'#45dbb8',second:'#f1e7a5',pattern:'stripe',number:9,enabled:false},squad:[0,1,2,3,4],config:{home:0,away:2,stadium:0,diff:1,shape:0,duration:150}});
const hex=/^#[0-9a-f]{6}$/i;
function load(raw){
 let v;try{v=JSON.parse(raw)}catch{}let s=initial();if(!v||typeof v!=='object')return s;
 const finite=(x,d,max)=>Number.isFinite(x)?Math.floor(clamp(x,0,max)):d;
 s.coins=finite(v.coins,450,1e9);
 if(Array.isArray(v.owned))s.owned=cards.filter(c=>v.owned.includes(c.id)).map(c=>c.id);
 if(Array.isArray(v.slots))s.slots=s.slots.map((_,i)=>s.owned.includes(v.slots[i])&&v.slots.indexOf(v.slots[i])===i?v.slots[i]:null);
 if(v.stats)for(const k of Object.keys(s.stats))s.stats[k]=finite(v.stats[k],0,1e8);
 if(v.kit){for(const k of ['main','second'])if(hex.test(v.kit[k]))s.kit[k]=v.kit[k];if(typeof v.kit.club==='string'&&v.kit.club.trim())s.kit.club=v.kit.club.slice(0,22);if(['plain','stripe','split','hoops'].includes(v.kit.pattern))s.kit.pattern=v.kit.pattern;s.kit.number=finite(v.kit.number,9,99)||9;s.kit.enabled=v.kit.enabled===true;}
 if(v.config){const limits={home:5,away:5,diff:2,shape:2,stadium:2};for(const k of Object.keys(limits))s.config[k]=finite(v.config[k],s.config[k],limits[k]);if([90,150,240].includes(v.config.duration))s.config.duration=v.config.duration;}
 if(s.config.home===s.config.away)s.config.away=(s.config.home+1)%teams.length;
 if(Array.isArray(v.squad)&&v.squad.length===5&&v.squad[0]===0&&new Set(v.squad).size===5&&v.squad.every(x=>Number.isInteger(x)&&x>=0&&x<=4))s.squad=v.squad.slice();
 return s;
}
function pack(s,kind,rng=Math.random){
 if(!Object.hasOwn(prices,kind)||s.coins<prices[kind])return null;
 s.coins-=prices[kind];let pool=cards.filter(c=>kind==='gold'||c.rarity!=='Элита'), got=[];
 for(let i=0;i<3;i++){
  const roll=rng();
  const rarity=kind==='gold'?(roll<.15?'Элита':roll<.77?'Золото':'Серебро'):(roll<.18?'Золото':'Серебро');
  let legal=pool.filter(x=>x.rarity===rarity&&!got.some(v=>v.card.id===x.id));if(!legal.length)legal=pool.filter(x=>!got.some(v=>v.card.id===x.id));
  const card=legal[Math.min(legal.length-1,Math.floor(rng()*legal.length))],duplicate=s.owned.includes(card.id);if(!duplicate)s.owned.push(card.id);else s.coins+=25;got.push({card,duplicate});
 }
 return got;
}
function equip(s,slot,id){if(!Number.isInteger(slot)||slot<0||slot>=5)return false;if(id!==null&&!s.owned.includes(id))return false;
 if(id&&slot===0&&cards.find(c=>c.id===id).role!=='ВР'||id&&slot>0&&cards.find(c=>c.id===id).role==='ВР')return false;
 const already=s.slots.indexOf(id);if(id!==null&&already>=0)s.slots[already]=null;s.slots[slot]=id;return true;
}
function result(s,match,extra=0){if(!match.ended||match.rewarded||match.mode==='practice')return 0;match.rewarded=true;
 let [a,b]=match.score;const n=Math.round((a>b?155:a===b?105:75)*match.diff.prize+18*a+extra);s.coins+=n;s.stats.games++;s.stats.wins+=Number(a>b);s.stats.goals+=a;return n;
}
function create(settings={},rng=Math.random){
 const cfg={...initial().config,...settings},home=teams[cfg.home],away=teams[cfg.away],shape=shapes[cfg.shape],diff=diffs[cfg.diff],arena=stadiums[cfg.stadium];
 const kit=cfg.kit?.enabled?cfg.kit:null, human=kit?{...home,name:kit.club,abbr:kit.club.replace(/[^\p{L}\p{N}]/gu,'').slice(0,3).toUpperCase()||'МОЙ',home:kit.main,alt:kit.second,pattern:kit.pattern}:home;
 const colorDiff=(a,b)=>{const cs=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return Math.hypot(...cs(a).map((x,i)=>x-cs(b)[i]));};
 const awayColor=colorDiff(human.home,away.home)<113?(colorDiff(human.home,away.away)<95?'#ff8b67':away.away):away.home;
 const m={cfg,home:human,away,awayColor,arena,diff,shape,mode:cfg.mode||'quick',score:[0,0],players:[],ball:null,t:0,elapsed:0,phase:'intro',wait:2.6,message:'ПРИГОТОВЬСЯ',ended:false,active:4,rng,rewarded:false,charge:0,selectedAt:0,whoLast:0,grace:0,shots:[0,0],possession:[0,0]};
 for(let side=0;side<2;side++)for(let i=0;i<5;i++){
  const path=side===0?shape.points:shapes[cfg.diff===2?1:0].points;
  const club=side===0?home:away, si=side===0&&cfg.squad?cfg.squad[i]:i, card=side===0&&cfg.mode==='club'&&cfg.slots?cards.find(c=>c.id===cfg.slots[i]):null;
  const [name,num,rate]=club.squad[si];const [x,z]=path[i].map(v=>v*(side===0?1:-1));
  m.players.push({id:m.players.length,side,slot:i,gk:i===0,homeX:x,homeZ:z,x,z,vx:0,vz:0,dir:side===0?0:Math.PI,name:card?card.name:name,num:i===4&&side===0&&kit?kit.number:num,rate:card?card.rate:rate,skin:(si+side*2)%5,cool:0,wiggle:(si*1.72+side*.4)});
 }
 reset(m,0);
 return m;
}
function reset(m,side,where=null,message='СТАРТ',delay=1.1){
 for(const p of m.players){p.x=p.homeX;p.z=p.homeZ;p.vx=p.vz=0;p.dir=p.side===0?0:Math.PI;}
 const id=side*5+(where?.gk?0:4),p=m.players[id];
 if(where){p.x=where.x;p.z=where.z;}else{p.x=side===0?-1.5:1.5;p.z=0;}
 m.ball={x:p.x,y:.25,z:p.z,vx:0,vy:0,vz:0,owner:id,lock:.75,last:id,target:null};
 m.whoLast=side;m.phase='restart';m.wait=delay;m.message=message;m.charge=0;m.grace=.9;
 m.active=side===0?id:nearest(m,0,p.x,p.z,false).id;
}
function nearest(m,side,x,z,keeper=false){return m.players.filter(p=>p.side===side&&(keeper||!p.gk)).reduce((a,p)=>!a||Math.hypot(p.x-x,p.z-z)<Math.hypot(a.x-x,a.z-z)?p:a,null);}
function own(m,p){
 m.ball.owner=p.id;m.whoLast=p.side;m.ball.last=p.id;m.ball.target=null;m.ball.vx=m.ball.vy=m.ball.vz=0;m.ball.lock=.44;
 if(p.side===0)m.active=p.id;
}
function release(m,p,x,z,power,loft,target=null){
 const [dx,dz]=norm(x-p.x,z-p.z);m.ball.owner=null;m.ball.last=p.id;m.ball.target=target?.id??null;m.whoLast=p.side;
 m.ball.x=p.x+dx*.87;m.ball.z=p.z+dz*.87;m.ball.y=.29;m.ball.vx=dx*power;m.ball.vz=dz*power;m.ball.vy=loft;
 m.ball.lock=.13;p.cool=.46;
}
function pass(m,p,ax,az){
 const fwd=p.side===0?1:-1;const aiming=Math.hypot(ax,az)>.15?[ax,az]:[fwd,0];
 let receiver=null,best=-Infinity;
 for(const q of m.players){if(q===p||q.side!==p.side||q.gk)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<.8)continue;const [dx,dz]=norm(q.x-p.x,q.z-p.z);
  const mark=nearest(m,1-p.side,q.x,q.z,true), space=Math.min(8,Math.hypot(mark.x-q.x,mark.z-q.z));
  const score=(dx*aiming[0]+dz*aiming[1])*10 - d*.11+space*.32;
  if(score>best){receiver=q;best=score;}
 }
 if(!receiver)return;
 const d=Math.hypot(receiver.x-p.x,receiver.z-p.z);
 release(m,p,receiver.x+receiver.vx*.12,receiver.z+receiver.vz*.12,clamp(d*1.42,14,30),d>23?2.3:.85,receiver);
 if(p.side===0)m.active=receiver.id;
}
function shoot(m,p,az,charge){
 const dir=p.side===0?1:-1,range=Math.abs(dir*pitch.x-p.x),scatter=(m.rng()-.5)*(p.side?7-(m.cfg.diff*2):2.15+range*.055);
 const targetZ=clamp(az*4.2+scatter,-7.4,7.4);let power=27+16*charge+p.rate*.036;
 if(range>29)power*=.95;const loft=clamp(.65+4.0*charge+(range>18?1.2:0),.7,6.1);
 release(m,p,dir*(pitch.x+.8),targetZ,power,loft);m.shots[p.side]++;
}
function action(m,type,mx=0,mz=0,value=.65){
 if(m.ended||m.phase!=='play')return false;
 if(type==='switch'){
  const b=m.ball,p=m.players[m.active];if(b.owner===p.id)return false;
  const options=m.players.filter(q=>q.side===0&&!q.gk).sort((a,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(c.x-b.x,c.z-b.z));
  m.active=(options[0].id===p.id?options[1]:options[0]).id;m.selectedAt=m.t;return true;
 }
 const p=m.players[m.active],b=m.ball,other=b.owner!=null?m.players[b.owner]:null;
 if(other===p){if(type==='pass'){pass(m,p,mx,mz);return true;}if(type==='shot'){shoot(m,p,mz,clamp(value,.21,1));return true;}}
 if(type==='pass'&&other?.side===1&&p.cool<=0){p.cool=.58;if(Math.hypot(p.x-other.x,p.z-other.z)<2.05&&m.grace<=0){own(m,p);m.grace=.55;return true;}}
 return false;
}
function move(p,tx,tz,s,dt,vector=false){
 let dx=vector?tx:tx-p.x,dz=vector?tz:tz-p.z,l=Math.hypot(dx,dz),v=(vector?Math.min(l,1):Math.min(l*.9,1))*s;
 let nx=l?dx/l:0,nz=l?dz/l:0,blend=Math.min(1,dt*11);
 p.vx+=(nx*v-p.vx)*blend;p.vz+=(nz*v-p.vz)*blend;
 p.x=clamp(p.x+p.vx*dt,-pitch.x+.6,pitch.x-.6);p.z=clamp(p.z+p.vz*dt,-pitch.z+.5,pitch.z-.5);
 if(Math.hypot(p.vx,p.vz)>.35)p.dir=Math.atan2(p.vz,p.vx);
}
function tick(m,dt,controls={}){
 if(m.ended||m.paused)return;
 dt=clamp(dt,0,.08);m.t+=dt;
 if(m.phase!=='play'){m.wait-=dt;if(m.wait<=0){m.phase='play';m.message='';}return;}
 m.elapsed+=dt;
 if(m.mode!=='practice'&&m.elapsed>=m.cfg.duration){m.elapsed=m.cfg.duration;m.ended=true;m.phase='end';m.message='ФИНАЛЬНЫЙ СВИСТОК';return;}
 let b=m.ball,O=b.owner!=null?m.players[b.owner]:null, oldx=b.x, oldz=b.z;
 m.grace=Math.max(0,m.grace-dt);b.lock=Math.max(0,b.lock-dt);m.possession[O?.side??m.whoLast]+=dt;
 if(!O&&b.target!==null&&m.players[b.target].side===0&&m.t-m.selectedAt>.12)m.active=b.target;
 if(!O&&b.target===null&&m.players[m.active].gk)m.active=nearest(m,0,b.x,b.z).id;
 let hHunt=nearest(m,0,b.x,b.z),aHunt=nearest(m,1,b.x,b.z),press=m.diff.press;
 for(const p of m.players){
  p.cool=Math.max(0,p.cool-dt);
  const ownB=O===p, side=p.side,dir=side===0?1:-1, enemy=O?.side!==side, base=(6+p.rate*.026)*(side===1?m.diff.pace:1);
  if(p.id===m.active&&side===0){
   const mx=Number(controls.x)||0,mz=Number(controls.z)||0;move(p,mx,mz,base*(controls.sprint?1.3:1)*(ownB?.92:1),dt,true);
  }else if(p.gk){
   const x=dir*(-36+clamp((dir*b.x+37)*.13,0,3.8));
   const ballComing=b.owner===null&&dir*b.vx<-11&&dir*b.x<-13;
   const eta=ballComing?clamp((x-b.x)/b.vx,0,.62):0;
   let z=clamp(ballComing?(b.z+b.vz*eta)*.77:b.z*.30,-pitch.goal+.9,pitch.goal-.9);
   move(p,x,z,base*(ballComing?1.12:1),dt);
   if(ownB&&p.cool<=0){p.cool=.7;pass(m,p,dir,0);}
  }else if(ownB&&side===1){
   const defender=nearest(m,0,p.x,p.z,true), risk=Math.hypot(defender.x-p.x,defender.z-p.z), awayGoal=Math.abs(-pitch.x-p.x);
   const targetZ=clamp(p.z*.55+(risk<3?(p.z>=defender.z?4:-4):0),-17,17);
   move(p,-pitch.x+2.25,targetZ,base*.89,dt);
   if(p.cool<=0&&m.grace<=0){
    p.cool=m.diff.delay*(.86+.25*m.rng());
    if(awayGoal<m.diff.range&&Math.abs(p.z)<12&&(risk>1.3||m.rng()<.75))shoot(m,p,(p.z>0?-1:1)*.52,.47+m.rng()*.27);
    else if(risk<4&&m.rng()<(m.cfg.diff===0?.34:.67))pass(m,p,-1,(p.z>0?-1:1)*.3);
   }
  }else{
   const hunter=side===1?aHunt:hHunt;
   const chase=enemy&&(p===hunter)&&(side===1||!O||hHunt.id!==m.active&&Math.hypot(p.x-b.x,p.z-b.z)<5.3);
   let tx=p.homeX+clamp(b.x*.44,-16,16),tz=p.homeZ+clamp(b.z*.26,-6.8,6.8);
   if(chase){tx=b.x+b.vx*.075;tz=b.z+b.vz*.075;}
   if(!O&&b.target===p.id){tx=b.x+b.vx*.12;tz=b.z+b.vz*.12;}
   if(!enemy&&p.slot===4){tx+=dir*4;tz+=Math.sin(m.t*.8+p.wiggle)*3.1;}
   move(p,clamp(tx,-36.8,36.8),clamp(tz,-21.7,21.7),chase?(side===1?press:base*1.08):base*.83,dt);
  }
  if(O&&p!==O&&p.side!==O.side&&p.cool<=0&&m.grace<=0&&b.lock<=0){
   let d=Math.hypot(p.x-O.x,p.z-O.z);
   if(d<(p.gk?1.46:p.side===1?m.diff.tackle:.75)){
    p.cool=.62;own(m,p);m.grace=p.side===0?.84:.77;O=p;
   }
  }
 }
 if(b.owner!==null){
  const q=m.players[b.owner];b.x=q.x+Math.cos(q.dir)*.68;b.z=q.z+Math.sin(q.dir)*.68;b.y=.24;
 }else{
  b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;b.vy-=15.5*dt;
  if(b.y<.24){b.y=.24;b.vy=Math.abs(b.vy)*.38;if(b.vy<.85)b.vy=0;}
  const drag=Math.pow(b.y>.30?.985:.936,dt*20);b.vx*=drag;b.vz*=drag;
 }
 if(Math.abs(b.x)>pitch.x){
  const goalSide=b.x>0?0:1, edge=b.x>0?pitch.x:-pitch.x,
   t=clamp((edge-oldx)/(b.x-oldx||1),0,1), gz=oldz+(b.z-oldz)*t;
  if(Math.abs(gz)<pitch.goal-.10&&b.y<pitch.bar){m.score[goalSide]++;reset(m,1-goalSide,null,'ГОЛ · '+(goalSide===0?m.home.name:m.away.name).toUpperCase(),1.7);return;}
  if(Math.abs(gz)<pitch.goal+.24&&b.y<pitch.bar+.22&&b.owner===null){b.x=edge*.997;b.vx*=-.65;b.vz*=.76;return;}
  const corner=m.whoLast!==goalSide;const side=corner?goalSide:1-goalSide;
  reset(m,side,{x:Math.sign(edge)*(corner?37.7:34),z:corner?Math.sign(b.z||1)*22.5:0,gk:!corner},corner?'УГЛОВОЙ':'УДАР ОТ ВОРОТ');return;
 }
 if(Math.abs(b.z)>pitch.z){
  const side=1-m.whoLast;
  reset(m,side,{x:clamp(b.x,-34,34),z:Math.sign(b.z)*22.6},'АУТ');return;
 }
 if(b.owner===null&&b.lock<=0){
  const velocity=Math.hypot(b.vx,b.vz);let picked=null,dist=100;
  for(const p of m.players){const d=Math.hypot(b.x-p.x,b.z-p.z);if(p.id===b.last&&p.cool>0&&velocity>5)continue;
   const mine=p.id===b.target,r=p.gk?1.22*(p.side===1?m.diff.save:1.02):mine?1.32:velocity>26?.73:.97;
   const y=p.gk?2.2*(p.side===1?m.diff.save:1.02):mine?1.66:1.22;
   if(d<r&&b.y<y&&d<dist){dist=d;picked=p;}
  }
  if(picked){own(m,picked);m.grace=picked.side===0?.64:.52;}
 }
 if(b.owner===null&&m.t-m.selectedAt>1.05&&b.target===null){
  const cp=m.players[m.active], np=nearest(m,0,b.x,b.z);
  if(Math.hypot(cp.x-b.x,cp.z-b.z)>Math.hypot(np.x-b.x,np.z-b.z)+7)m.active=np.id;
 }
}
const api={pitch,teams,stadiums,shapes,diffs,cards,prices,KEY,initial,load,pack,equip,result,create,tick,action,clamp,reset};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.LIGA=api;
})(typeof globalThis!=='undefined'?globalThis:this);
