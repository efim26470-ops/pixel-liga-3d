'use strict';
(function(global){
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), norm=(x,z)=>{let l=Math.hypot(x,z)||1;return[x/l,z/l];};
const PlayerStats=typeof module==='object'&&module.exports?require('./player-stats.js'):global.LigaPlayerStats;
const Shootout=typeof module==='object'&&module.exports?require('./shootout.js'):global.LigaShootout;
const Season=typeof module==='object'&&module.exports?require('./season.js'):global.LigaSeason;
const Objectives=typeof module==='object'&&module.exports?require('./objectives.js'):global.LigaObjectives;
const R=typeof module==='object'&&module.exports?require('./roster.js'):global.LigaRoster;
const pitch={x:39,z:24,goal:5.25,bar:3}, streetField={x:22,z:14,goal:3.3,bar:2.4}, sevenField={x:45,z:28,goal:5.65,bar:3.1};
const baseRole=['ВР','ЗЩ','ЗЩ','ПЗ','НП'];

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
 ,{id:'court',name:'Двор под эстакадой',era:'УЛИЦА / ВЕЧЕР',desc:'Асфальт, сетчатые борта и поезда над площадкой.',accent:'#ffc477',sky:['#30283e','#9e5e57'],turf:['#48616a','#435a62'],seats:'#4d5462',trim:'#f09352',style:'court',street:true}
 ,{id:'dockyard',name:'Портовый бокс',era:'УЛИЦА / НОЧЬ',desc:'Закрытая коробка у доков, контейнеры и прожекторы.',accent:'#6dffdb',sky:['#10212c','#345f71'],turf:['#294f56','#254951'],seats:'#354853',trim:'#54d5c9',style:'dockyard',street:true}
 ,{id:'metro',name:'Метро «Восток»',era:'04 / ВЕЧЕР',desc:'Закрытая городская арена с длинной двускатной крышей.',accent:'#ffcf69',sky:['#161b35','#b58579'],turf:['#307a61','#2b735a'],seats:'#515d78',trim:'#ddba58',style:'metro'}
 ,{id:'summit',name:'Высота',era:'05 / УТРО',desc:'Открытые ярусные трибуны и горный горизонт.',accent:'#b3e8fa',sky:['#537b9e','#b9d1cc'],turf:['#3b875f','#317b52'],seats:'#526f80',trim:'#b7e5df',style:'summit'}
 ,{id:'alley',name:'Кирпичный квартал',era:'УЛИЦА / ЗАКАТ',desc:'Двор с граффити, лестницами и стальной оградой.',accent:'#ffa4bd',sky:['#30213d','#ae5f58'],turf:['#52525b','#484b56'],seats:'#53526b',trim:'#f59d9a',style:'alley',street:true}

];
const arenas={standard:stadiums.filter(a=>!a.street),street:stadiums.filter(a=>a.street)};
function getArena(c){return c.format===3?arenas.street[c.streetArena]||arenas.street[0]:arenas.standard[c.stadium]||arenas.standard[0];}
const cameraIds=['tv','high','close','end'];
const shapes=[
 {id:'balanced',name:'2–1–1',desc:'Два защитника, связующий и нападающий.',points:[[-36,0],[-21,-9],[-21,9],[-6,0],[11,0]]},
 {id:'attack',name:'1–2–1',desc:'Широкая середина и больше вариантов для паса.',points:[[-36,0],[-20,0],[-6,-11],[-6,11],[14,0]]},
 {id:'wide',name:'2–0–2',desc:'Два игрока впереди, быстрые атаки по флангам.',points:[[-36,0],[-19,-10],[-19,10],[11,-8],[11,8]]}
 ,{id:'diamond',name:'1–1–2',desc:'Один защитник, связующий и пара форвардов.',points:[[-36,0],[-21,0],[-7,0],[10,-9],[10,9]]}
 ,{id:'block',name:'3–0–1',desc:'Низкий блок: тройка сзади и форвард для выхода в контратаку.',points:[[-36,0],[-22,-10],[-24,0],[-22,10],[9,0]]}
];
const streetShapes=[
 {id:'funnel',name:'1–1',desc:'Защитник по центру, форвард ищет пространство.',points:[[-20,0],[-10,0],[5,0]]},
 {id:'duo',name:'0–2',desc:'Два широких игрока для атак через борта.',points:[[-20,0],[-4,-6],[5,6]]}
];
const sevenShapes=[
 {id:'wide7',name:'2–3–1',desc:'Широкая полузащита и один форвард.',points:[[-42,0],[-24,-10],[-24,10],[-8,-17],[-12,0],[-8,17],[12,0]]},
 {id:'press7',name:'2–2–2',desc:'Два нападающих для высокого прессинга.',points:[[-42,0],[-25,-10],[-25,10],[-7,-9],[-7,9],[12,-9],[12,9]]},
 {id:'block7',name:'3–2–1',desc:'Страховка флангов тройкой защитников.',points:[[-42,0],[-26,-14],[-29,0],[-26,14],[-7,-9],[-7,9],[12,0]]}
];
const diffs=[
 {id:'novice',name:'Новичок',press:4.9,pace:.71,delay:1.55,range:10.8,save:.72,tackle:.78,prize:.88,scatter:6.4,reaction:.30,aggression:.07},
 {id:'rookie',name:'Любитель',press:5.7,pace:.79,delay:1.22,range:13.0,save:.80,tackle:.86,prize:1,scatter:5.6,reaction:.25,aggression:.11},
 {id:'semi',name:'Полупрофи',press:6.45,pace:.86,delay:.98,range:15.0,save:.88,tackle:.94,prize:1.08,scatter:4.7,reaction:.21,aggression:.16},
 {id:'pro',name:'Профи',press:7.13,pace:.91,delay:.80,range:16.8,save:.96,tackle:1.01,prize:1.17,scatter:3.9,reaction:.185,aggression:.21},
 {id:'master',name:'Мастер',press:7.83,pace:.95,delay:.67,range:18.3,save:1.03,tackle:1.08,prize:1.30,scatter:3.2,reaction:.165,aggression:.27},
 {id:'legend',name:'Легенда',press:8.56,pace:.99,delay:.56,range:20.3,save:1.09,tackle:1.15,prize:1.45,scatter:2.55,reaction:.145,aggression:.33}
];
function fieldRole(shape,slot,n=5){
 if(slot===0)return 'ВР';if(n===3)return slot===1&&shape.id!=='duo'?'ЗЩ':'НП';
 const x=shape.points[slot]?.[0]??0;return x<=-16?'ЗЩ':x>=5?'НП':'ПЗ';
}
function keeperTraits(profile){
 return profile?.gk||{diving:profile?.defense??76,handling:profile?.physical??72,kicking:profile?.pass??70,reflexes:profile?.dribble??71,speed:profile?.pace??74,positioning:profile?.defense??75};
}
function keeperReach(profile,diff=1){
 const G=keeperTraits(profile),height=profile?.height??180;
 return {
  reach:(.53+.012*G.diving+(height-178)*.013)*(.68+.32*diff),
  high:(1.40+.0063*G.diving+(height-170)*.025)*(.76+.24*diff),
  reaction:.229-(G.reflexes-50)*.00235,
  catchSpeed:13+(G.handling-55)*.32,
  run:3.2+G.speed*.052,cover:.53+G.positioning*.0044
 };
}
function expectedGoal(m,p){
 if(m.mode==='penalty')return .76;
 const field=m.field,dir=p.side===0?1:-1,d=Math.max(.4,field.x-dir*p.x);
 const az=Math.atan2(field.goal-p.z,d)-Math.atan2(-field.goal-p.z,d);
 const defenders=m.players.filter(q=>q.side!==p.side&&!q.gk&&!q.sentOff);
 let pressure=0;
 for(const q of defenders){
  const front=(q.x-p.x)*dir,side=Math.abs(q.z-p.z);
  if(front>0&&front<5&&side<3)pressure+=Math.max(0,1-Math.hypot(front,side)/6);
 }
 const logit=1.86-d*.11+Math.log(Math.max(.035,az)/.55)*1.23-pressure*.55-Math.max(0,Math.abs(p.z)-field.goal)*.028;
 return clamp(1/(1+Math.exp(-logit)),.013,.89);
}
const originalCards=[
 ['s1','Томас Моро','ВР',77,'Серебро'],['s2','Илья Мирный','ЗЩ',78,'Серебро'],['s3','Ноа Кларк','ПЗ',79,'Серебро'],['s4','Дани Рико','НП',79,'Серебро'],['s5','Макс Юдин','ЗЩ',76,'Серебро'],['s6','Юн Ли','НП',78,'Серебро'],
 ['g1','Рико Сальва','НП',84,'Золото'],['g2','Адам Стоун','ЗЩ',85,'Золото'],['g3','Эли Симо','ПЗ',86,'Золото'],['g4','Роман Лис','ВР',84,'Золото'],['g5','Лукас Моретти','НП',87,'Золото'],['g6','Матео Алвес','ПЗ',83,'Золото'],
 ['e1','Диего Сол','НП',91,'Элита'],['e2','Тео Бланк','ПЗ',90,'Элита'],['e3','Кай Грей','ВР',90,'Элита'],['e4','Давид Гром','ЗЩ',89,'Элита']
].map(([id,name,role,rate,rarity])=>({id,name,role,rate,rarity}));
const pool=R.extend(originalCards), terraceBase=pool.find(c=>c.role==='НП'&&c.tier==='gold'&&c.rate>=80), terraceCard={...terraceBase,id:'objective-terrace-legend',baseId:terraceBase.baseId||terraceBase.id,rewardOnly:true,tier:'promo',rarity:'Промо',series:'Легенда трибун',seriesEn:'Terrace legend',seriesId:'terrace',seriesTone:'aurora',rate:88,pace:92,shot:92,pass:82,dribble:91,defense:78,physical:93};
const summitCards=Season.ids.map((id,i)=>{
 const role=['ВР','ЗЩ','НП'][i],base=pool.find(c=>c.role===role&&c.tier==='elite'&&c.rate===92);
 const stats=i===0?{gk:{diving:95,handling:94,kicking:87,reflexes:96,speed:81,positioning:93}}:i===1?{pace:86,shot:70,pass:91,dribble:94,defense:99,physical:97}:{pace:96,shot:98,pass:93,dribble:96,defense:73,physical:96};
 return {...base,...stats,id,baseId:base.baseId||base.id,rate:[91,90,92][i],tier:'promo',rewardOnly:true,rarity:'Промо',series:'Вершина',seriesEn:'Summit',seriesId:'summit',seriesTone:'ember'};
});
const cards=[...pool,terraceCard,...summitCards], prices=Object.fromEntries(Object.entries(R.packs).map(([k,p])=>[k,p.price]));
const rosterCache=new Map();
function roster(team){
 if(rosterCache.has(team.id))return rosterCache.get(team.id);
 const result=[...team.squad,...R.bench(team)].map(([name,num,rate,role],i)=>R.profile({id:team.id+'-'+i,name,num,rate,role:role||baseRole[i]||'ПЗ'}));rosterCache.set(team.id,result);return result;
}
function splitFormats(config){return config.format===3?streetShapes:config.format===7?sevenShapes:shapes;}
function line(s,n=5,team=s.config.home){
 const pool=roster(teams[team]),saved=s.lineups?.[team]?.[n]||(n===5&&team===s.config.home?s.squad:n===3?[0,1,4]:null),taken=new Set(),a=[];
 for(let i=0;i<n;i++){
   let k=Number(saved?.[i]);const correct=j=>Number.isInteger(j)&&pool[j]&&!taken.has(j)&&(i===0?pool[j].role==='ВР':pool[j].role!=='ВР');
   if(!correct(k))k=pool.findIndex((_,j)=>correct(j));
   taken.add(k);a.push(k);
 }
 return a;
}
function changeLine(s,n,from,to){
 const team=s.config.home,pool=roster(teams[team]),a=line(s,n),i=a.indexOf(from),j=a.indexOf(to);
 if(!pool[from]||!pool[to]||from===to||pool[from].role==='ВР'&&pool[to].role!=='ВР'||pool[to].role==='ВР'&&pool[from].role!=='ВР'||i<0&&j<0)return false;
 if(i>=0)a[i]=to;if(j>=0)a[j]=from;
 s.lineups[team]??={};s.lineups[team][n]=a;if(n===5)s.squad=a.slice();return true;
}
const isPractice=m=>['practice','penalty','freekick','shootout'].includes(typeof m==='string'?m:m.mode);

const clone=x=>JSON.parse(JSON.stringify(x));
const KEY='pixel-liga.club.v1';
const initial=()=>({coins:450,owned:[],slots:[null,null,null,null,null,null,null],lineups:{},lang:'ru',freePack:false,testRedeemed:false,redeemedCodes:[],drillTakers:{},music:{list:'kickoff',volume:.32},stats:{games:0,wins:0,goals:0,cups:0},playerStats:PlayerStats.load(null,[]),objectives:Objectives.load(),summit:Season.load(),kit:{club:'Мой клуб',main:'#45dbb8',second:'#f1e7a5',pattern:'stripe',number:9,enabled:false,crest:''},squad:[0,1,2,3,4],config:{home:0,away:2,stadium:0,diff:1,diffV:2,shape:0,streetShape:0,sevenShape:0,duration:150,assist:true,format:5,streetArena:0,keeper:'rush',rival:'regular',camera:'tv',graphics:'high',cameraZoom:1,cameraPan:0}});
const hex=/^#[0-9a-f]{6}$/i;
function load(raw){
 let v;try{v=JSON.parse(raw)}catch{}let s=initial();if(!v||typeof v!=='object')return s;
 const finite=(x,d,max)=>Number.isFinite(x)?Math.floor(clamp(x,0,max)):d;
 s.coins=finite(v.coins,450,1e9);
 if(Array.isArray(v.owned))s.owned=cards.filter(c=>v.owned.includes(c.id)).map(c=>c.id);
 if(Array.isArray(v.slots))s.slots=s.slots.map((_,i)=>s.owned.includes(v.slots[i])&&v.slots.indexOf(v.slots[i])===i?v.slots[i]:null);
 s.lang=v.lang==='en'?'en':'ru';
 if(Array.isArray(v.redeemedCodes))s.redeemedCodes=[...new Set(v.redeemedCodes.filter(code=>Object.hasOwn(R.promoCodes,code)))];
 if(v.drillTakers)for(const kind of ['penalty','freekick'])if(typeof v.drillTakers[kind]==='string'&&v.drillTakers[kind].length<48)s.drillTakers[kind]=v.drillTakers[kind];
 if(v.music){if(['kickoff','night','garage','arena','synthwave','indie'].includes(v.music.list))s.music.list=v.music.list;if(Number.isFinite(v.music.volume))s.music.volume=clamp(v.music.volume,0,1);}
 s.freePack=v.freePack===true;s.testRedeemed=v.testRedeemed===true;
 if(v.lineups&&typeof v.lineups==='object')for(const [team,bySize] of Object.entries(v.lineups)){if(!teams[team]||!bySize)continue;s.lineups[team]={};for(const n of [3,5,7])if(Array.isArray(bySize[n]))s.lineups[team][n]=bySize[n].slice(0,n).map(x=>Number.isInteger(x)&&x>=0&&x<16?x:-1);}
 s.playerStats=PlayerStats.load(v.playerStats,['club',...teams.map(t=>t.id)]);s.objectives=Objectives.load(v.objectives);s.summit=Season.load(v.summit);
 if(v.stats)for(const k of Object.keys(s.stats))s.stats[k]=finite(v.stats[k],0,1e8);
 if(v.kit){for(const k of ['main','second'])if(hex.test(v.kit[k]))s.kit[k]=v.kit[k];if(typeof v.kit.club==='string'&&v.kit.club.trim())s.kit.club=v.kit.club.slice(0,22);if(['plain','stripe','split','hoops','chevron','pins'].includes(v.kit.pattern))s.kit.pattern=v.kit.pattern;s.kit.number=finite(v.kit.number,9,99)||9;s.kit.enabled=v.kit.enabled===true;if(teams.some(t=>t.id===v.kit.crest))s.kit.crest=v.kit.crest;}
 if(v.config){s.config.graphics=v.config.graphics==='low'?'low':'high';const limits={home:5,away:5,diff:diffs.length-1,shape:4,streetShape:1,sevenShape:2,streetArena:arenas.street.length-1,stadium:arenas.standard.length-1};for(const k of Object.keys(limits))s.config[k]=finite(v.config[k],s.config[k],limits[k]);if(v.config.diffV!==2&&Number.isInteger(v.config.diff)&&v.config.diff>=0&&v.config.diff<=2)s.config.diff=[1,3,5][v.config.diff];if([90,150,240].includes(v.config.duration))s.config.duration=v.config.duration;if(typeof v.config.assist==='boolean')s.config.assist=v.config.assist;if([3,5,7].includes(v.config.format))s.config.format=v.config.format;if(['regular','bronze','silver','elite'].includes(v.config.rival))s.config.rival=v.config.rival;if(v.config.keeper==='fixed')s.config.keeper='fixed';if(cameraIds.includes(v.config.camera))s.config.camera=v.config.camera;if(Number.isFinite(v.config.cameraZoom))s.config.cameraZoom=clamp(v.config.cameraZoom,.8,1.2);if(Number.isFinite(v.config.cameraPan))s.config.cameraPan=clamp(v.config.cameraPan,-1,1);}
 if(s.config.home===s.config.away)s.config.away=(s.config.home+1)%teams.length;
 if(Array.isArray(v.squad)&&v.squad.length===5&&v.squad[0]===0&&new Set(v.squad).size===5&&v.squad.every(x=>Number.isInteger(x)&&x>=0&&x<9))s.squad=v.squad.slice();
 if(!s.lineups[s.config.home]?.[5]){s.lineups[s.config.home]??={};s.lineups[s.config.home][5]=s.squad.slice();}
 return s;
}
function pack(s,kind,rng=Math.random){return R.openPack(s,kind,pool,rng);}
function equip(s,slot,id){if(!Number.isInteger(slot)||slot<0||slot>=s.slots.length)return false;if(id!==null&&!s.owned.includes(id))return false;
 if(id&&slot===0&&cards.find(c=>c.id===id).role!=='ВР'||id&&slot>0&&cards.find(c=>c.id===id).role==='ВР')return false;
 const card=cards.find(c=>c.id===id),person=card?.baseId||card?.personId||card?.id;if(person)s.slots=s.slots.map((x,i)=>i!==slot&&cards.some(c=>c.id===x&&(c.baseId||c.personId||c.id)===person)?null:x);
 const already=s.slots.indexOf(id);if(id!==null&&already>=0)s.slots[already]=null;s.slots[slot]=id;return true;
}
function starLineups(catalog){
 const roles=['ВР','ЗЩ','ПЗ','НП','НП'],taken=new Set(),teams=[[],[]];
 const front=['real-mbappe','real-yamal','real-salah','real-kane'];
 const sorted=[...catalog].sort((a,b)=>{const weight=c=>front.includes(c.id)?front.indexOf(c.id):10;return weight(a)-weight(b);});
 for(let i=0;i<roles.length;i++){
  const order=i%2?[1,0]:[0,1];
  for(const side of order){
   const role=roles[i];
   const p=sorted.find(c=>c.role===role&&!taken.has(c.id))||sorted.find(c=>role!=='ВР'&&c.role!=='ВР'&&!taken.has(c.id));
   if(!p)return null;
   taken.add(p.id);teams[side][i]=p.id;
  }
 }
 return teams;
}
function result(s,match,extra=0){if(!match.ended||match.abandoned||match.rewarded||match.mode==='stars'||isPractice(match))return 0;match.rewarded=true;
 let [a,b]=match.score;const n=Math.round((a>b?155:a===b?105:75)*match.diff.prize+18*a+extra);s.coins+=n;s.stats.games++;s.stats.wins+=Number(a>b);s.stats.goals+=a;Objectives.record(s,match);PlayerStats.record(s,match);return n;
}
function create(settings={},rng=Math.random){
 const cfg={...initial().config,...settings},mode=cfg.mode||'quick';
 if(mode==='street')cfg.format=3;if(['penalty','freekick','shootout','stars'].includes(mode))cfg.format=5;
 if(mode==='stars'){cfg.shape=3;cfg.kit=null;}
 const n=cfg.format===3?3:cfg.format===7?7:5,field=n===3?streetField:n===7?sevenField:pitch;
 const baseHome=teams[cfg.home],baseAway=teams[cfg.away],formations=splitFormats(cfg);
 const home=mode==='stars'?{...baseHome,name:cfg.lang==='en'?'North Stars':'Звёзды Севера',abbr:'NTH',home:'#95ded1'}:baseHome;
 const away=mode==='stars'?{...baseAway,name:cfg.lang==='en'?'South Stars':'Звёзды Юга',abbr:'STH',home:'#d66d57'}:baseAway;
 const stars=mode==='stars'?starLineups(R.realPlayers||[]):null;
 const shape=formations[(n===3?cfg.streetShape:n===7?cfg.sevenShape:cfg.shape)]||formations[0],diff=diffs[cfg.diff]||diffs[1],arena=getArena({...cfg,format:n});
 const kit=cfg.kit?.enabled?cfg.kit:null, human=kit?{...home,name:kit.club,abbr:kit.club.replace(/[^\p{L}\p{N}]/gu,'').slice(0,3).toUpperCase()||'МОЙ',home:kit.main,alt:kit.second,pattern:kit.pattern}:home;
 const colorDiff=(a,b)=>{const cs=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return Math.hypot(...cs(a).map((x,i)=>x-cs(b)[i]));};
 const awayColor=colorDiff(human.home,away.home)<113?(colorDiff(human.home,away.away)<95?'#ff8b67':away.away):away.home;
 const drill=['penalty','freekick','shootout'].includes(mode)?{type:mode==='shootout'?'penalty':mode,series:mode==='shootout'?Shootout.create():null,aim:0,attempts:0,goals:0,streak:0,wait:0,shot:0,taker:cfg.drillTaker||null}:null;
 const m={cfg,n,field,home:human,away,awayColor,arena,diff,shape,mode,drill,score:[0,0],scoring:[],goalLedger:{long:0,assisted:0,scorers:{}},players:[],ball:null,t:0,elapsed:0,phase:'intro',wait:2.6,message:'ПРИГОТОВЬСЯ',ended:false,active:n-1,rng,rewarded:false,charge:0,selectedAt:-9,whoLast:0,grace:0,shots:[0,0],possession:[0,0],onTarget:[0,0],fouls:[0,0],yellows:[0,0],reds:[0,0],passes:[0,0],complete:[0,0],xg:[0,0],saves:[0,0],corners:[0,0],tackles:[0,0],wonTackles:[0,0],ref:{x:-4,z:9,dir:0,signal:null,until:0},net:null};
 const generated=[line({config:cfg,squad:cfg.squad},n,cfg.home),line({config:cfg},n,cfg.away)];
 for(let side=0;side<2;side++)for(let i=0;i<n;i++){
  const usedShape=side===0||mode==='stars'?shape:formations[cfg.diff>=4?Math.min(1,formations.length-1):0],path=usedShape.points;
  const club=side===0?home:away,si=generated[side][i],pool=roster(club),idx=Number.isInteger(si)?si:i;
  const card=stars?(R.realPlayers||[]).find(c=>c.id===stars[side][i]):(side===0&&['club','summit'].includes(mode)&&cfg.slots?cards.find(c=>c.id===cfg.slots[i]):null)||(side===1&&cfg.awaySlots?cards.find(c=>c.id===cfg.awaySlots[i]):null);
  const base=pool[idx]||pool[i],native=card&&((i===0)===(card.role==='ВР'))?card:base;
  const role=fieldRole(usedShape,i,n);
  const profile=Season.tuned(R.onRole?R.onRole(native,role):native,['club','summit'].includes(mode));
  const [x,z]=path[i].map(v=>v*(side===0?1:-1));
  m.players.push({id:m.players.length,side,slot:i,gk:i===0,homeX:x,homeZ:z,x,z,vx:0,vz:0,dir:side===0?0:Math.PI,name:profile.name,num:i===n-1&&side===0&&kit?kit.number:mode==='stars'?(native.num??i+1):base.num,rate:R.roleFit?R.roleFit(native,role):profile.rate,profile,details:R.detailedStats?.(profile),field,role,native,skin:(idx+side*2)%5,stamina:1,cool:0,wiggle:(idx*1.72+side*.4)});
 }
 if(drill)resetDrill(m);else reset(m,0);return m;
}
function drillCandidates(m){
 const pool=roster(teams[m.cfg.home]),owned=(m.cfg.drillCards||[]).map(id=>cards.find(c=>c.id===id)).filter(Boolean);
 return [...pool,...owned];
}
function setDrillTaker(m,id){if(!m.drill||m.drill.shot||m.drill.wait>0||m.drill.series?.turn===1||!drillCandidates(m).some(c=>c.id===id))return false;m.drill.taker=id;resetDrill(m);return true;}
function resetDrill(m){
 const d=m.drill,turn=d.series?.turn||0, p=m.players[turn===0?m.n-1:m.n*2-1],k=m.players[turn===0?m.n:0];
 d.keeperId=k.id;
 if(turn===0){
  const pool=drillCandidates(m),choice=pool.find(c=>c.id===d.taker)||pool.find(c=>c.id===p.profile.id)||pool[4];
  d.taker=choice.id;p.profile=choice;p.details=R.detailedStats?.(choice);p.native=choice;p.name=choice.name;p.rate=choice.rate;p.num=choice.num??m.cfg.kit?.number??9;
 }

 for(const pl of m.players){pl.hidden=true;pl.vx=pl.vz=0;pl.jumpHeight=0;pl.dive=-5;pl.kick=-5;}
 p.hidden=k.hidden=false;p.x=d.type==='penalty'?28.5:17;p.z=d.type==='penalty'?0:-6.3;p.dir=0;k.x=m.field.x-1.15;k.z=0;k.dir=Math.PI;
 if(d.type==='freekick')for(let i=0;i<3;i++){const wall=m.players[m.n+1+i];wall.hidden=false;wall.x=p.x+8.8;wall.z=p.z*.6-1.15+i*.9;wall.dir=Math.PI;wall.markX=wall.x;wall.markZ=wall.z;}
 d.keeperGuess=d.series?Math.min(1,Math.floor(m.rng()*3)-1):m.rng()<.5?-1:1;d.keeperDelay=(d.type==='penalty'?.045:.11)+keeperReach(k.profile,m.diff.save).reaction*(.46+m.rng()*.55);
 d.keeperWait=.34+m.rng()*.55;d.committed=false;d.wallPlan=['hold','jump','rush'][Math.floor(clamp(m.rng(),0,.99999)*3)];
 if(d.series)d.series.choice=0;
 m.active=p.id;m.phase='play';m.message='';m.net=null;d.shot=0;d.wait=0;d.aim=0;d.readyAt=m.t;
 m.lastAssist=null;
 m.ball={x:p.x+.50,y:.23,z:p.z,vx:0,vy:0,vz:0,owner:p.id,last:p.id,flight:'carry',target:null,lock:0,spin:0};
}
function drillResult(m,goal,reason){
 const d=m.drill;if(d.wait>0)return;d.attempts++;d.goals+=Number(goal);d.streak=goal?d.streak+1:0;d.wait=1.65;if(d.series){Shootout.add(d.series,goal);m.score=d.series.score.slice();}else m.score=[d.goals,d.attempts];m.message=goal?'ГОЛ':reason;
}
function integrateBall(b,dt){
 const dx=b.vx*dt,dz=b.vz*dt,air=b.y>.235||b.vy>.05;b.x+=dx;b.z+=dz;
 if(air){b.y+=b.vy*dt-7.9*dt*dt;b.vy-=15.8*dt;}
 if(b.y<=.23){b.y=.23;b.vy=b.vy<-2.25?-b.vy*.42:0;if(b.vy<.83)b.vy=0;}
 const drag=Math.exp(-dt*(air?.22:.78));b.vx*=drag;b.vz*=drag;
 if(!air&&Math.hypot(b.vx,b.vz)<.13)b.vx=b.vz=0;
 if(Math.hypot(dx,dz)>.0005)b.spin=((b.spin||0)+Math.hypot(dx,dz)*(air?.93:3.85))%(2*Math.PI);
}
function tickDrill(m,dt,controls){
 const d=m.drill,b=m.ball,field=m.field,k=m.players[d.keeperId??m.n];m.elapsed+=dt;
 if(d.wait>0){
  integrateBall(b,dt);
  for(const p of m.players)if(p.jumpHeight>0)p.jumpHeight=Math.max(0,p.jumpHeight-dt*(2.15+p.jumpHeight*2));

  if(m.net&&b.x>field.x+2.9){b.x=field.x+2.9;b.vx*=-.23;b.vy*=.50;b.vz*=.57;}
  if(m.net&&Math.abs(b.z)>field.goal){b.z=Math.sign(b.z)*field.goal;b.vz*=-.35;}
  d.wait-=dt;if(d.wait<=0){
   if(d.series&&!Shootout.next(d.series)){m.ended=true;m.phase='end';return;}
   resetDrill(m);
  }return;
 }
 if(!d.shot){
  if(d.series?.turn===1){
   const key=Number(controls.z)||Number(controls.x)||0;
   if(key)d.series.choice=Math.sign(key);
   move(k,k.x,d.series.choice*.46,1.8,dt);return;
  }
  d.aim=clamp(d.aim+(Number(controls.z)||Number(controls.x)||0)*dt*1.64,-1.15,1.15);
  const elapsed=m.t-d.readyAt,feint=Math.sin(elapsed*3.1)*.52;
  if(d.type==='penalty'&&elapsed>d.keeperWait){
   move(k,k.x,feint+d.keeperGuess*1.14,2.1,dt);
  }else if(d.type==='penalty')move(k,k.x,feint,1.65,dt);
  return;
 }
 d.shot+=dt;
 const x=b.x,z=b.z,y=b.y;integrateBall(b,dt);
 const projected=clamp(b.z+b.vz*clamp((k.x-b.x)/(b.vx||.1),0,.45),-field.goal,field.goal);
 if(!d.committed&&d.shot>d.keeperDelay){
  d.committed=true;k.dive=m.t;k.diveDir=d.type==='penalty'?d.keeperGuess:Math.sign(projected-k.z)||d.keeperGuess;
 }
 if(d.committed){
  const reach=d.type==='penalty'?k.diveDir*field.goal*.83:projected*.84;
  move(k,k.x,reach,keeperReach(k.profile,d.series?.turn===1?1:m.diff.save).run*(d.series?.turn===1?1.26:m.diff.save),dt);
 }
 for(const v of m.players){if(v.hidden||v.side===(d.series?.turn||0))continue;
  if(!v.gk){
   if(d.wallPlan==='jump'){
    const phase=clamp((d.shot-.06)/.48,0,1);v.jumpHeight=Math.sin(phase*Math.PI)*.65;
   }else if(d.wallPlan==='rush'){
    const direction=Math.sign(v.markZ-(m.players[m.n+2].markZ))||1;
    move(v,v.markX-1.45,v.markZ+direction*.9,4.4,dt);
   }
  }
  const t=clamp((v.x-x)/(b.x-x||1),0,1), xx=x+(b.x-x)*t, zz=z+(b.z-z)*t,yy=y+(b.y-y)*t;
  const traits=v.gk?keeperReach(v.profile,d.series?.turn===1?1:m.diff.save):null,high=v.gk?traits.high:2.07+(v.jumpHeight||0),low=(v.jumpHeight||0)*.62;
  if(Math.hypot(xx-v.x,zz-v.z)<(v.gk?traits.reach:.46)&&yy<high&&yy>low){
   b.x=xx-.16;b.z=zz;b.y=Math.max(.24,yy);b.vx*=-.43;b.vz+=(Math.sign(zz-v.z)||1)*(v.gk?3.8:3.1);b.vy=Math.abs(b.vy)*.38+1.6;
   if(v.gk){v.dive=m.t;v.diveDir=Math.sign(zz-v.z)||d.keeperGuess;v.divePower=clamp(Math.abs(zz-v.z)/traits.reach,.25,1);m.saves[v.side]++;}
   drillResult(m,false,v.gk?'СЕЙВ':'СТЕНКА');return;
  }
 }
 if(b.x>field.x+.12){
  const t=clamp((field.x-x)/(b.x-x),0,1),gz=z+(b.z-z)*t,gy=y+(b.y-y)*t;
  const good=Math.abs(gz)<field.goal-.16&&gy<field.bar-.1;
  const post=Math.abs(Math.abs(gz)-field.goal)<.26&&gy<field.bar+.23;
  if(good)m.net={at:m.t,dir:1,z:gz,y:gy,power:clamp(Math.abs(b.vx),8,55)};
  else if(post){b.x=field.x-.3;b.vx*=-.62;b.vz+=Math.sign(-gz)*2.1;}
  drillResult(m,good,post?'ШТАНГА':'МИМО');return;
 }
 if(d.shot>2.7||Math.abs(b.z)>field.z)drillResult(m,false,'МИМО');
}
function reset(m,side,where=null,message='СТАРТ',delay=1.1){
 m.lastAssist=null;
 for(const p of m.players){
  if(!where){p.x=p.homeX;p.z=p.homeZ;p.dir=p.side===0?0:Math.PI;}
  p.vx=p.vz=0;p.lunge=0;p.slideUntil=-1;p.slideHit=false;
 }
 const preferred=m.players[side*m.n+(where?.gk?0:m.n-1)];
 const setPlay=where&&!where.gk&&!where.penalty;
 const p=setPlay?nearest(m,side,where.x,where.z,false):preferred&&!preferred.sentOff?preferred:nearest(m,side,where?.x||0,where?.z||0,true),id=p.id;
 if(setPlay)for(const q of m.players){
  if(q===p||q.sentOff)continue;
  const dx=q.x-where.x,dz=q.z-where.z,dist=Math.hypot(dx,dz),gap=q.side!==side?3.5:1.75;
  if(dist<gap){const [ux,uz]=dist>.02?norm(dx,dz):[q.side===0?-1:1,0];q.x=clamp(where.x+ux*gap,-m.field.x+.6,m.field.x-.6);q.z=clamp(where.z+uz*gap,-m.field.z+.5,m.field.z-.5);}
 }
 if(where?.penalty){const dir=side===0?1:-1;for(const q of m.players){if(q===p||q.gk||q.sentOff)continue;q.x=dir*Math.min(dir*q.x,m.field.x-19);}}
 if(where){p.x=where.x;p.z=where.z;}else{p.x=side===0?-1.5:1.5;p.z=0;}
 m.ball={x:p.x,y:.25,z:p.z,vx:0,vy:0,vz:0,owner:id,lock:.55,last:id,target:null,flight:'carry',spin:0,passFrom:null};
 m.whoLast=side;m.phase='restart';m.wait=delay;m.message=message;m.charge=0;m.grace=.9;
 m.active=side===0?id:nearest(m,0,p.x,p.z,false).id;
}
function nearest(m,side,x,z,keeper=false){const all=m.players.filter(p=>p.side===side&&!p.sentOff);const candidates=keeper?all:all.filter(p=>!p.gk);return (candidates.length?candidates:all).reduce((a,p)=>!a||Math.hypot(p.x-x,p.z-z)<Math.hypot(a.x-x,a.z-z)?p:a,null);}
function updateRef(m,dt){
 const r=m.ref;if(!r||!m.ball)return;
 const b=m.ball,pitch=m.field,dir=m.whoLast===0?1:-1;
 if(r.until>m.t)return;
 r.signal=null;
 const tx=clamp(b.x-dir*6.6,-pitch.x+5,pitch.x-5),tz=clamp(b.z+(b.z>=0?-7:7),-pitch.z+3,pitch.z-3);
 const [x,z]=norm(tx-r.x,tz-r.z),d=Math.hypot(tx-r.x,tz-r.z);
 const speed=Math.min(8.1,d*1.25);r.x+=x*speed*dt;r.z+=z*speed*dt;if(speed>.35)r.dir=Math.atan2(z,x);r.vx=x*speed;r.vz=z*speed;
}
function foul(m,p,target,severity){
 const side=target.side, a=m.field,dir=side===0?1:-1,penalty=m.n!==3&&dir*target.x>a.x*.78&&Math.abs(target.z)<a.z*.48;
 const current=p.yellows||0;let card='foul';m.fouls[p.side]++;
 if(severity>=.73){card='red';}
 else if(severity>=.37){p.yellows=current+1;m.yellows[p.side]++;card=p.yellows>=2?'red':'yellow';}
 if(card==='red'){p.sentOff=true;p.hidden=true;m.reds[p.side]++;}
 const tag=card==='red'?'КРАСНАЯ КАРТОЧКА':card==='yellow'?'ЖЁЛТАЯ КАРТОЧКА':'ФОЛ';
 const x=penalty?dir*(a.x-10.5):clamp(target.x,-a.x+2,a.x-2), z=penalty?0:clamp(target.z,-a.z+2,a.z-2);
 reset(m,side,{x,z,penalty},tag+(card==='foul'?'':' · '+p.name.toUpperCase())+(penalty?' / ПЕНАЛЬТИ':' / ШТРАФНОЙ УДАР'),1.8);
 const r=m.ref;r.x=clamp(x-2.45,-a.x+1,a.x-1);r.z=clamp(z+1.65,-a.z+1,a.z-1);r.dir=Math.atan2(z-r.z,x-r.x);r.vx=r.vz=0;r.signal=card;r.until=m.t+1.72;
}
function startSlide(m,p,x,z){
 if(!p||p.sentOff||p.gk||p.slideUntil>m.t||p.slideLock>m.t)return false;
 const b=m.ball, target=b.owner==null?b:m.players[b.owner], dist=Math.hypot(target.x-p.x,target.z-p.z);
 const assist=m.cfg.assist&&dist<5.7&&dist>.12;
 const [dx,dz]=Math.hypot(x,z)>.12?norm(x,z):assist?norm(target.x-p.x,target.z-p.z):[Math.cos(p.dir),Math.sin(p.dir)];
 m.tackles[p.side]++;p.slideAt=m.t;p.slideDir=Math.atan2(dz,dx);p.slideUntil=m.t+.39;p.slideLock=m.t+1.20;p.slideHit=false;return true;
}
function advanceSlide(m,p,dt){
 const b=m.ball, target=b.owner==null?null:m.players[b.owner], phase=clamp((m.t-p.slideAt)/.39,0,1);
 move(p,Math.cos(p.slideDir),Math.sin(p.slideDir),12*(1-phase*.60)+p.profile.pace*.036,dt,true);
 if(p.slideHit)return false;
 if(target&&target.side!==p.side){
  const dx=target.x-p.x,dz=target.z-p.z,dist=Math.hypot(dx,dz);
  if(dist<1.17+p.profile.defense*.006&&Math.cos(p.slideDir)*dx+Math.sin(p.slideDir)*dz>-.75){
   p.slideHit=true;
   const back=(p.x-target.x)*Math.cos(target.dir)+(p.z-target.z)*Math.sin(target.dir);
   const proximity=Math.hypot(p.x-b.x,p.z-b.z),miss=proximity>1.41+p.profile.defense*.004;
   if(back<-.44||miss||m.grace>.55){
    const severity=.20+(back<-.44?.40:0)+(back<-1.05?.19:0)+(miss?.19:0)+(m.grace>.55?.10:0);
    foul(m,p,target,severity);return true;
   }
   own(m,p);m.wonTackles[p.side]++;m.grace=.48;
  }
 }else if(!target&&b.y<.67&&Math.hypot(b.x-p.x,b.z-p.z)<1.32){p.slideHit=true;own(m,p);m.wonTackles[p.side]++;m.grace=.26;}
 return false;
}

function own(m,p){
 if(m.ball.passFrom!==null&&m.ball.passFrom!==undefined){
  const from=m.players[m.ball.passFrom];if(from&&p.id!==from.id&&p.side===from.side){m.complete[p.side]++;m.lastAssist={id:p.id,from:from.id,at:m.t};}
  m.ball.passFrom=null;
 }
 if(m.lastAssist&&m.lastAssist.id!==p.id)m.lastAssist=null;
 m.ball.goalShot=null;m.ball.owner=p.id;m.whoLast=p.side;m.ball.last=p.id;m.ball.target=null;m.ball.flight='carry';m.ball.vx=m.ball.vy=m.ball.vz=0;m.ball.lock=.34;
 if(p.side===0)m.active=p.id;
}
function release(m,p,x,z,power,loft,target=null,kind='shot'){
 const [dx,dz]=norm(x-p.x,z-p.z);const field=m.field,dxGoal=field.x-(p.side===0?p.x:-p.x),boxDepth=field.x*.23;
 const validAssist=m.lastAssist?.id===p.id&&m.t-m.lastAssist.at<=5;
 m.ball.goalShot=kind==='shot'?{id:p.id,side:p.side,long:dxGoal>boxDepth||Math.abs(p.z)>Math.min(field.z*.49,13),assisted:validAssist,assistId:validAssist?m.lastAssist?.from:null}:null;
 m.lastAssist=null;m.ball.owner=null;m.ball.last=p.id;m.ball.target=target?.id??null;m.whoLast=p.side;m.ball.flight=kind;m.ball.released=m.t;m.ball.passFrom=['pass','through','cross'].includes(kind)?p.id:null;
 m.ball.x=p.x+dx*.87;m.ball.z=p.z+dz*.87;m.ball.y=.29;m.ball.vx=dx*power;m.ball.vz=dz*power;m.ball.vy=loft;
 m.ball.lock=.053;p.cool=.49;p.kick=m.t;
}
// Match stamina is per player; losing possession or swapping resets neither the player nor their energy.
function workRate(p,dt,demand){
 const fitness=p.details?.physical?.stamina??p.profile.physical??75;
 const stock=Number.isFinite(p.stamina)?p.stamina:1;
 const drain=.13-(fitness-50)*.00115, refill=.103+(fitness-50)*.00070;
 p.stamina=clamp(stock+dt*(demand>0?-drain*demand:refill),.12,1);
 return .62+p.stamina*.38;
}
function pressureOn(m,p){
 let pressure=0;
 for(const q of m.players){
  if(q.sentOff||q.gk||q.side===p.side)continue;
  const dx=q.x-p.x,dz=q.z-p.z, gap=Math.hypot(dx,dz);
  if(gap>4.1)continue;
  const front=(dx*Math.cos(p.dir)+dz*Math.sin(p.dir))/(gap||1);
  pressure=Math.max(pressure,(1-gap/4.15)*(.78+Math.max(0,front)*.22));
 }
 return pressure;
}
function pass(m,p,ax,az,kind='pass'){
 const fwd=p.side===0?1:-1;const aiming=Math.hypot(ax,az)>.15?[ax,az]:[fwd,0];
 let receiver=null,best=-Infinity;
 for(const q of m.players){if(q===p||q.sentOff||q.side!==p.side||(q.gk&&!(m.n===3&&m.cfg.keeper==='rush')))continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<.8)continue;const [dx,dz]=norm(q.x-p.x,q.z-p.z);
  const mark=nearest(m,1-p.side,q.x,q.z,true), space=Math.min(8,Math.hypot(mark.x-q.x,mark.z-q.z));
  const along=dx*aiming[0]+dz*aiming[1],via=m.players.filter(q=>!q.sentOff&&q.side!==p.side).some(q=>{
   const t=((q.x-p.x)*dx+(q.z-p.z)*dz);return t>1.5&&t<d-1&&Math.hypot(q.x-p.x-dx*t,q.z-p.z-dz*t)<1.2;
  });
  const score=along*(p.side===0?13:9)-d*(kind==='cross'?.06:.2)+space*(kind==='through'?.61:.39)-(via&&kind!=='cross'?3.5:0)+(kind==='through'?fwd*(q.x-p.x)*.18:kind==='cross'?Math.abs(q.z-p.z)*.11:0);
  if(score>best){receiver=q;best=score;}
 }
 if(!receiver)return false;
 const d=Math.hypot(receiver.x-p.x,receiver.z-p.z);
 const pitch=m.field, skill=p.gk?keeperTraits(p.profile).kicking:p.profile.pass*.45+(p.details?.pass?.[kind==='cross'?'crossing':kind==='through'?'vision':d>19?'longPassing':'shortPassing']??p.profile.pass)*.55, pace=clamp(9.8+d*.51+skill*.058+(kind==='through'?4:kind==='cross'?-2:0),13,38),lead=clamp(d/pace*(kind==='through'?.83:.51),.08,.61);
 const snap=pressureOn(m,p)*.85+(1-(p.stamina??1))*.42, err=(m.rng()-.5)*(Math.max(3,98-skill)/64)*(kind==='through'?5.0:kind==='cross'?6.8:3.6)*(1+d/29)*(1+snap);
 const bx=clamp(receiver.x+receiver.vx*lead+(kind==='through'?fwd*(3.25+skill*.022):0),-pitch.x+.75,pitch.x-.75);
 const bz=clamp(receiver.z+receiver.vz*lead+err,-pitch.z+.5,pitch.z-.5),travel=clamp(d/(pace*.88),.18,1.52),loft=kind==='cross'?clamp(7.9*travel+.84/travel,4.2,13):kind==='through'?.31:d>24?1.6:.62;
 release(m,p,bx,bz,pace,loft,receiver,kind);m.passes[p.side]++;
 if(p.side===0)m.active=receiver.id;
 return true;
}
function markShot(m,p,targetX,targetZ,power,loft){
 const lineX=Math.sign(targetX)*m.field.x, span=targetX-p.x, dz=targetZ-p.z,dist=Math.hypot(span,dz);
 const frac=clamp((lineX-p.x)/(span||1),0,1),t=Math.max(0,(dist*frac-.87)/power);
 const y=Math.max(.23,.29+loft*t-7.9*t*t),z=p.z+dz*frac;
 m.shots[p.side]++;m.xg[p.side]+=expectedGoal(m,p);if(Math.abs(z)<m.field.goal-.12&&y<m.field.bar)m.onTarget[p.side]++;
}
function shoot(m,p,az,charge){
 const pitch=m.field,dir=p.side===0?1:-1, range=Math.abs(dir*pitch.x-p.x), spread=p.side?m.diff.scatter:(m.cfg.assist?.9:2.4)+range*.033;
 const footMatch=Math.sign(az||p.z||1)===(p.profile.foot==='L'?-1:1);
 const aimSkill=p.profile.shot*.47+(p.details?.shot?.[range>19?'longShots':'finishing']??p.profile.shot)*.53;
 const rushed=pressureOn(m,p)*.60+(1-(p.stamina??1))*.48;
 const quality=(.46+(99-aimSkill)*.025)*(!footMatch?1+(5-p.profile.weak)*.115:1)*(1+rushed);
 const scatter=(m.rng()-.5)*spread*quality, assisted=p.side===0&&m.cfg.assist;
 const goalie=m.players[p.side===0?m.n:0], open=goalie.z>.22?-1:goalie.z<-.22?1:(p.z>0?-1:1);
 const aim=Math.abs(az)>.16?az:assisted?open*.90:0;
 const over=Math.max(0,charge-.85)*5.5;
 const targetZ=clamp(aim*(assisted?pitch.goal*.886:pitch.goal*.972)+scatter+(aim>0?over:-over),-8,8);
 const power=(20+17*charge+(p.details?.shot?.shotPower??p.profile.shot)*.085)*(1-.18*(1-(p.stamina??1))), loft=clamp(.55+8.1*charge**1.7+(range>21?1.65:0),.65,10.3);
 markShot(m,p,dir*(pitch.x+.5),targetZ,power,loft);release(m,p,dir*(pitch.x+.5),targetZ,power,loft);
}
function action(m,type,mx=0,mz=0,value=.65){
 if(m.ended||m.phase!=='play')return false;
 if(m.drill){
  if(type!=='shot'||m.drill.shot||m.drill.wait)return false;
  const p=m.players[m.active],d=m.drill;
  if(d.series?.turn===1){
   if(mx||mz)d.series.choice=Math.sign(mz||mx);
   d.keeperGuess=d.series.choice;d.keeperDelay=.035;
   const zone=Math.min(1,Math.floor(m.rng()*3)-1),skill=p.details?.shot?.penalties??p.profile.shot;
   const difficulty=Math.max(0,Number(m.cfg.diff)||0);
   const loose=m.rng() < .22-(skill-55)*.002-difficulty*.013;
   const spread=(m.rng()-.5)*(.57+(100-skill)*.019),z=loose?(zone||1)*(m.field.goal+.56)+spread:zone*(m.field.goal*.53)+spread;
   const power=28+skill*.047+difficulty*.7,loft=2.5+m.rng()*2.2;
   markShot(m,p,m.field.x+.35,z,power,loft);release(m,p,m.field.x+.35,z,power,loft);
   d.shot=.001;return true;
  }
  const charge=clamp(value,.21,1),skill=(d.type==='freekick'?p.details?.pass?.freeKickAccuracy:p.details?.shot?.penalties)??p.profile.shot;
  const tz=d.aim*(m.field.goal-.15)+(m.rng()-.5)*(100-skill)*.014;
  const power=21+charge*15+skill*.078,loft=d.type==='freekick'?5.0+8.1*charge+skill*.014:.35+6.6*charge;
  markShot(m,p,m.field.x+.35,tz,power,loft);release(m,p,m.field.x+.35,tz,power,loft);
  d.shot=.001;return true;
 }
 if(type==='switch'){
  const b=m.ball,p=m.players[m.active];if(b.owner===p.id)return false;
  const options=m.players.filter(q=>q.side===0&&!q.gk&&!q.sentOff).sort((a,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(c.x-b.x,c.z-b.z));
  const next=options.find(q=>q.id!==p.id);if(!next)return false;m.active=next.id;m.selectedAt=m.t;return true;
 }
 const p=m.players[m.active],b=m.ball,other=b.owner!=null?m.players[b.owner]:null;
 if(type==='slide'){if(other===p)return false;return startSlide(m,p,mx,mz);}
 if(other===p){if(['pass','cross','through'].includes(type))return pass(m,p,mx,mz,type);if(type==='shot'){shoot(m,p,mz,clamp(value,.21,1));return true;}}
 if(type==='pass'&&other?.side===1&&p.cool<=0){m.tackles[0]++;p.cool=.43;const d=Math.hypot(p.x-other.x,p.z-other.z);
  const reach=(m.cfg.assist?2.64:1.9)+(p.details?.defense?.standingTackle??p.profile.defense)*.009+(p.profile.physical-other.profile.dribble)*.005, front=Math.cos(p.dir)*(other.x-p.x)+Math.sin(p.dir)*(other.z-p.z);
  if(d<reach&&m.grace<.27&&(front>-.9||d<1.38)){own(m,p);m.wonTackles[0]++;m.grace=.78;return true;}
  if(d<4.2&&m.grace<.35){p.lunge=.19;p.dir=Math.atan2(other.z-p.z,other.x-p.x);return true;}}
 return false;
}
function move(p,tx,tz,s,dt,vector=false){
 const pitch=p.field||globalThis.LIGA?.pitch||{x:39,z:24};
 let dx=vector?tx:tx-p.x,dz=vector?tz:tz-p.z,l=Math.hypot(dx,dz),v=(vector?Math.min(l,1):Math.min(l*.9,1))*s;
 let nx=l?dx/l:0,nz=l?dz/l:0,blend=1-Math.exp(-dt*(vector?(v>0?9+p.profile.dribble*.13+(p.details?.pace?.acceleration??p.profile.dribble)*.04:15+p.profile.dribble*.19):11));
 // Fast turns bleed speed before acceleration in the new direction.
 const speed=Math.hypot(p.vx,p.vz);
 if(vector&&speed>2.7&&v>0){
  const align=(nx*p.vx+nz*p.vz)/speed, agility=p.details?.dribble?.agility??p.profile.dribble??75;
  if(align<.2){const brake=1-Math.exp(-dt*(4.4+agility*.075)*(.2-align));p.vx*=1-brake;p.vz*=1-brake;blend*=.48+agility*.004;}
 }
 p.vx+=(nx*v-p.vx)*blend;p.vz+=(nz*v-p.vz)*blend;
 p.x=clamp(p.x+p.vx*dt,-pitch.x+.6,pitch.x-.6);p.z=clamp(p.z+p.vz*dt,-pitch.z+.5,pitch.z-.5);
 if(Math.hypot(p.vx,p.vz)>.35)p.dir=Math.atan2(p.vz,p.vx);
}
function tick(m,dt,controls={}){
 if(m.ended||m.paused)return;
 dt=clamp(dt,0,.08);m.t+=dt;const pitch=m.field;if(m.drill){tickDrill(m,dt,controls);return;}updateRef(m,dt);
 if(m.phase!=='play'){
  if(m.goalBall){const g=m.goalBall;integrateBall(g,dt);const dir=m.net?.dir||1;
   if(dir*g.x>pitch.x+2.55){g.x=dir*(pitch.x+2.55);g.vx*=-.19;g.vy*=.48;g.vz*=.53;}
   if(Math.abs(g.z)>pitch.goal-.05){g.z=Math.sign(g.z)*(pitch.goal-.05);g.vz*=-.35;}
  }
  m.wait-=dt;if(m.wait<=0){m.phase='play';m.message='';m.goalBall=null;}return;
 }
 m.elapsed+=dt;
 if(!isPractice(m)&&m.elapsed>=m.cfg.duration){m.elapsed=m.cfg.duration;m.ended=true;m.phase='end';m.message='ФИНАЛЬНЫЙ СВИСТОК';return;}
 let b=m.ball,O=b.owner!=null?m.players[b.owner]:null, oldx=b.x, oldz=b.z, oldy=b.y;
 const mx=Number(controls.x)||0,mz=Number(controls.z)||0,manualMove=Math.hypot(mx,mz)>.1;
 m.grace=Math.max(0,m.grace-dt);b.lock=Math.max(0,b.lock-dt);m.possession[O?.side??m.whoLast]+=dt;
 if(m.cfg.assist&&O?.side===1&&!manualMove&&m.t-m.selectedAt>1.05){
  const cur=m.players[m.active],near=nearest(m,0,O.x,O.z);
  if(Math.hypot(cur.x-O.x,cur.z-O.z)>Math.hypot(near.x-O.x,near.z-O.z)+4.8)m.active=near.id;
 }
 if(!O&&b.target===null&&m.players[m.active].gk)m.active=nearest(m,0,b.x,b.z).id;
 let hHunt=nearest(m,0,b.x,b.z),aHunt=nearest(m,1,b.x,b.z),press=m.diff.press;
 for(const p of m.players){
  if(p.sentOff)continue;
  if(p.slideUntil>m.t){if(advanceSlide(m,p,dt))return;if(m.ball.owner!=null)O=m.players[m.ball.owner];continue;}
  p.cool=Math.max(0,p.cool-dt);
  const ownB=O===p, side=p.side,dir=side===0?1:-1, enemy=O?.side!==side,
    base=(4+(.75*p.profile.pace+.25*(p.details?.pace?.sprintSpeed??p.profile.pace))*.050)*(side===1?m.diff.pace:1)*(m.n===3?.92:1), dribble=p.profile.dribble*.0035+.65+(p.profile.skills-3)*.033;
  const keeper=p.gk&&!(m.n===3&&m.cfg.keeper==='rush'&&O?.side===side);
  const sprinting=p.id===m.active&&side===0&&manualMove&&controls.sprint&&p.lunge<=0;
  const chasing=side===1&&!keeper&&p===aHunt&&enemy&&Math.hypot(p.x-b.x,p.z-b.z)>4;
  const boost=workRate(p,dt,sprinting?1:chasing?.45:0);

  if(p.id===m.active&&side===0){
   if(p.lunge>0){p.lunge-=dt;move(p,Math.cos(p.dir),Math.sin(p.dir),base*1.42,dt,true);}
   else if(!O&&m.cfg.assist&&!manualMove&&b.target===p.id){
    const dist=Math.hypot(b.x-p.x,b.z-p.z),t=clamp(dist/(Math.hypot(b.vx,b.vz)+base)*.53,.014,.29);
    move(p,b.x+b.vx*t,b.z+b.vz*t,base*.96,dt);
   }else move(p,mx,mz,base*(sprinting?(1.05+boost*.26):1)*(ownB?dribble*(sprinting?.94:1):1),dt,true);
  }else if(keeper){
   const x=dir*(-pitch.x+2.55+clamp((dir*b.x+pitch.x-1)*.13,0,m.n===3?1.8:3.8));
   const G=keeperTraits(p.profile),traits=keeperReach(p.profile,p.side===1?m.diff.save:1),think=p.side===0?.14:m.diff.reaction;
   const readDelay=clamp((think+traits.reaction)*.64,.075,.29);
   const coming=b.owner===null&&b.flight!=='deflect'&&dir*b.vx<-10&&dir*b.x<-pitch.x*.37&&m.t-(b.released??0)>readDelay;
   const eta=coming?clamp((x-b.x)/b.vx,0,.62):0;
   const pred=clamp(coming?(b.z+b.vz*eta)*traits.cover*(p.side?(.77+m.diff.save*.11):.94):b.z*(.13+G.positioning*.0018),-pitch.goal+.78,pitch.goal-.78);
   const rush=O&&O.side!==p.side&&dir*b.x<-pitch.x*.80&&Math.abs(pred)<pitch.goal*.86;
   move(p,rush?x+dir*clamp((pitch.x+dir*b.x-2)*.24,0,2.4):x,pred,traits.run*(coming?1.02:rush?.93:.72),dt);
   if(coming&&eta<.33&&Math.abs(pred-p.z)>.66&&(p.dive??-10)+.91<m.t){p.dive=m.t;p.diveDir=Math.sign(pred-p.z);p.divePower=clamp(Math.abs(pred-p.z)/2.8,.26,1);}
   if(ownB&&p.cool<=0){p.cool=.7;pass(m,p,dir,0);}
  }else if(ownB&&side===1){
   const defender=nearest(m,0,p.x,p.z,true), risk=Math.hypot(defender.x-p.x,defender.z-p.z), awayGoal=Math.abs(-pitch.x-p.x);
   const targetZ=clamp(p.z*.55+(risk<3?(p.z>=defender.z?4:-4):0),-17,17);
   move(p,-pitch.x+2.25,targetZ,base*.89,dt);
   if(p.cool<=0&&m.grace<=0){
    p.cool=m.diff.delay*(.86+.25*m.rng());
    if(awayGoal<m.diff.range*(m.n===3?.69:1)&&Math.abs(p.z)<pitch.z*.54&&(risk>1.3||m.rng()<.75))shoot(m,p,(p.z>0?-1:1)*.52,.47+m.rng()*.27);
    else if(risk<4&&m.rng()<(.24+m.diff.aggression))pass(m,p,-1,(p.z>0?-1:1)*.3);
   }
  }else{
   const hunter=side===1?aHunt:hHunt;
   const chase=enemy&&(p===hunter)&&(side===1||!O||hHunt.id!==m.active&&Math.hypot(p.x-b.x,p.z-b.z)<5.3);
   let tx=p.homeX+clamp(b.x*.44,-16,16),tz=p.homeZ+clamp(b.z*.26,-6.8,6.8);
   if(chase){tx=b.x+b.vx*.075;tz=b.z+b.vz*.075;}
   if(!O&&b.target===p.id){tx=b.x+b.vx*.12;tz=b.z+b.vz*.12;}
   if(!enemy&&p.gk&&m.n===3&&m.cfg.keeper==='rush'){tx=clamp(b.x-dir*8,-pitch.x+3,pitch.x-3);tz=-b.z*.26;}
   if(!enemy&&p.slot===m.n-1){
    const support=O&&O!==p&&dir*(O.x-p.x)>-22;
    tx+=dir*(support?5.8:3.1);
    const mark=nearest(m,1-side,p.x,p.z);
    const lateral=mark&&Math.hypot(mark.x-p.x,mark.z-p.z)<4.4?(mark.z>p.z?-1:1)*3:0;
    tz+=lateral+Math.sin(m.t*.72+p.wiggle)*2.1;
   }
   move(p,clamp(tx,-pitch.x+2.2,pitch.x-2.2),clamp(tz,-pitch.z+2.3,pitch.z-2.3),chase?(side===1?press*(.54+p.profile.pace*.006)*(.77+.23*boost):base*1.08):base*.83,dt);
  }
  if(O&&p!==O&&p.side!==O.side&&p.cool<=0&&m.grace<=0&&b.lock<=0){
   let d=Math.hypot(p.x-O.x,p.z-O.z);
   if(p.side===1&&!p.gk&&m.cfg.diff>=2&&d>2.15&&d<3.65&&p===aHunt&&(p.slideLock??-1)<=m.t&&m.rng()<dt*m.diff.aggression){
    startSlide(m,p,O.x-p.x,O.z-p.z);continue;
   }
   const behind=(p.x-O.x)*Math.cos(O.dir)+(p.z-O.z)*Math.sin(O.dir)<-.25;
   const reach=(.75+p.profile.defense*.003+(p.profile.physical-O.profile.physical)*.004+(p.profile.height-176)*.003);
   const tackle=keeper?1.46:p.side===1?m.diff.tackle*reach*(behind?.60:.89)/(1+(O.profile.skills-3)*.077):p.lunge>0?1.92*reach:.83*reach;
   if(d<tackle){
    p.cool=.62;m.tackles[p.side]++;m.wonTackles[p.side]++;own(m,p);m.grace=p.side===0?.78:.51;O=p;p.lunge=0;
   }
  }
 }
 if(b.owner!==null){
  const q=m.players[b.owner];const speed=Math.hypot(q.vx,q.vz),toe=.53+speed*(q.id===m.active&&controls.sprint?.058:.028)+(1-(q.stamina??1))*.13;
  const pulse=Math.sin(m.t*(15+q.profile.skills)+q.wiggle)*(.074-q.profile.dribble*.00037)*Math.min(1,speed/5);
  b.x=q.x+Math.cos(q.dir)*(toe+pulse);b.z=q.z+Math.sin(q.dir)*(toe+pulse);b.y=.23+Math.max(0,pulse*.25);
 }else{
  integrateBall(b,dt);
 }
 if(b.owner!==null&&Math.hypot(b.x-oldx,b.z-oldz)>.001)b.spin=((b.spin||0)+Math.hypot(b.x-oldx,b.z-oldz)*3.2)%(2*Math.PI);
 if(b.owner===null&&b.lock<=0){
  const speed=Math.hypot(b.vx,b.vz),dx=b.x-oldx,dz=b.z-oldz,len=dx*dx+dz*dz;
  let hit=null,best=Infinity,ratio=1;
  for(const p of m.players){
   if(p.sentOff||p.id===b.last&&p.cool>0&&speed>3.5)continue;
   const t=len?clamp(((p.x-oldx)*dx+(p.z-oldz)*dz)/len,0,1):1, ix=oldx+dx*t,iz=oldz+dz*t,iy=oldy+(b.y-oldy)*t;
   if(Math.abs(ix)>pitch.x||Math.abs(iz)>pitch.z)continue;
   const d=Math.hypot(ix-p.x,iz-p.z), intended=p.id===b.target;
   const reach=p.gk?keeperReach(p.profile,p.side===1?m.diff.save:1):null;
   const r=p.gk?reach.reach:intended?(p.side===0&&m.cfg.assist?1.30:1.00)+(p.details?.dribble?.ballControl??p.profile.dribble)*.006+(p.profile.skills-3)*.055:b.flight==='shot'&&speed>21?.77:1.08;
   const h=p.gk?reach.high:intended?1.43+p.profile.height*.0016:1+p.profile.height*.0014;
   const metric=t+d/r*.20-(intended?.08:0);
   if(d<r&&iy<h&&metric<best){best=metric;hit=p;ratio=t;}
  }
  if(hit){
   const shot=b.flight==='shot',keeper=hit.gk?keeperReach(hit.profile,hit.side===1?m.diff.save:1):null;
   if(keeper&&shot)m.saves[hit.side]++;
   const firstTouch=hit.details?.dribble?.ballControl??hit.profile.dribble;
   const controlLimit=29+(firstTouch-68)*.22-pressureOn(m,hit)*3.2;
   if(!keeper&&!shot&&b.flight!=='deflect'&&speed>controlLimit&&b.y>.55){
    // Firm aerial balls can bounce away instead of stopping dead at a player's feet.
    const vx=b.vx,vz=b.vz;
    b.x=oldx+dx*ratio+vx*.013;b.z=oldz+dz*ratio+vz*.013;
    b.y=Math.max(.24,oldy+(b.y-oldy)*ratio);b.vx=vx*.29;b.vz=vz*.29;b.vy=1.65;
    b.flight='deflect';b.last=hit.id;b.target=null;b.passFrom=null;b.lock=.105;m.lastAssist=null;m.whoLast=hit.side;return;
   }
   if(shot&&speed>(keeper?keeper.catchSpeed:20)){
    const bx=oldx+dx*ratio,bz=oldz+dz*ratio,by=oldy+(b.y-oldy)*ratio,dir=hit.side===0?1:-1;
    b.x=bx+dir*.2;b.z=bz;b.y=Math.max(.25,by);b.vx=dir*speed*(hit.gk?.40:.22);b.vz=(Math.sign(bz-hit.z)||1)*speed*(hit.gk?.26:.18);b.vy=hit.gk?3.25:1.50;
    b.flight='deflect';if((hit.dive??-5)+.20<m.t){hit.dive=m.t;hit.diveDir=Math.sign(bz-hit.z)||1;hit.divePower=clamp(Math.abs(bz-hit.z)/(keeper?.reach||1),.23,1);}b.passFrom=null;b.last=hit.id;b.target=null;b.lock=.095;hit.cool=.31;m.whoLast=hit.side;
   }else{own(m,hit);m.grace=hit.side===0?.67:.47;}
  }
 }
 if(Math.abs(b.x)>.18+pitch.x){
  const side=b.x>0?0:1,edge=b.x>0?pitch.x:-pitch.x,t=clamp((edge-oldx)/(b.x-oldx||1),0,1),gz=oldz+(b.z-oldz)*t,gy=oldy+(b.y-oldy)*t;
  if(Math.abs(Math.abs(gz)-pitch.goal)<.27&&gy<pitch.bar+.22||Math.abs(gy-pitch.bar)<.24&&Math.abs(gz)<pitch.goal+.12){
   if(b.owner===null){b.x=edge*.990;b.vx*=-.67;b.vz+=Math.sign(-gz)*1.25;b.vy*=.81;b.flight='deflect';b.target=null;return;}
  }
  if(Math.abs(gz)<pitch.goal-.21&&gy<pitch.bar-.17){m.net={at:m.t,dir:Math.sign(edge),z:gz,y:gy,power:clamp(Math.abs(b.vx),9,55)};m.goalBall={...b,y:Math.max(.23,gy),z:gz,x:edge+Math.sign(edge)*.23};m.score[side]++;const author=m.players[b.goalShot?.id??b.last], helper=b.flight==='shot'&&m.players[b.goalShot?.assistId];m.scoring.push({side,own:Boolean(author&&author.side!==side),player:author?.native||null,assistant:helper&&helper.id!==author?.id&&helper.side===side&&author?.side===side?helper.native:null,minute:Math.max(1,Math.min(90,Math.ceil(m.elapsed/m.cfg.duration*90)))});Objectives.goal(m,side,b);reset(m,1-side,null,'ГОЛ · '+(side===0?m.home.name:m.away.name).toUpperCase(),1.7);return;}
  if(m.n===3&&b.owner===null){b.x=edge*.981;b.vx*=-.84;b.vz*=.95;b.vy*=.8;b.flight='deflect';b.target=null;return;}
  const corner=m.whoLast!==side,s=corner?side:1-side;if(corner)m.corners[s]++;
  reset(m,s,{x:Math.sign(edge)*(corner?pitch.x-1.3:pitch.x-5),z:corner?Math.sign(b.z||1)*(pitch.z-1.5):0,gk:!corner},corner?'УГЛОВОЙ':'УДАР ОТ ВОРОТ');return;
 }
 if(Math.abs(b.z)>pitch.z+.18){
  if(m.n===3&&b.owner===null){b.z=Math.sign(b.z)*(pitch.z-.37);b.vz*=-.82;b.vx*=.93;b.vy*=.8;b.flight='deflect';b.target=null;return;}
  const side=1-m.whoLast;
  reset(m,side,{x:clamp(b.x,-pitch.x+5,pitch.x-5),z:Math.sign(b.z)*(pitch.z-1.4)},'АУТ');return;
 }
 if(m.cfg.assist&&!manualMove&&b.owner===null&&m.t-m.selectedAt>1.05&&b.target===null){
  const cp=m.players[m.active], np=nearest(m,0,b.x,b.z);
  if(Math.hypot(cp.x-b.x,cp.z-b.z)>Math.hypot(np.x-b.x,np.z-b.z)+7)m.active=np.id;
 }
}
const api={PlayerStats,Shootout,Season,Objectives,pitch,teams,stadiums,shapes,streetShapes,sevenShapes,arenas,getArena,cameraIds,diffs,cards,prices,KEY,initial,load,pack,equip,result,create,tick,action,clamp,reset,roster,line,changeLine,splitFormats,isPractice,resetDrill,drillCandidates,setDrillTaker,fieldRole,keeperTraits,keeperReach,expectedGoal,workRate,pressureOn,starLineups};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.LIGA=api;
})(typeof globalThis!=='undefined'?globalThis:this);
