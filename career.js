/* Fictional manager simulator. Independent of Pixel Liga's Match / Club saves. */
(function(root,factory){
 'use strict';const career=factory();
 if(typeof module==='object'&&module.exports)module.exports=career;else root.LigaCareer=career;
})(globalThis,function(){
 'use strict';
 const KEY='pixel-liga.career.v1', START=2027, ROUNDS=38, MIN=14, MAX=25;
 const SEED_RU=['Аврора','Речной Маяк','Столичный Атлетик','Северный Экспресс','Новый Ритм','Форпост','Купол','Технический','Каменный Мост','Парк Лиги','Огни Арки','Форум','Невская Звезда','Бастион','Штрих','Локомотив Квартала','Олимп Рощи','Медный Клуб','Этажи','Классика','Песочный Берег','Прибой','Дальний Док','Солёный Ветер','Сапфир','Южная Искра','Маяк Семи Волн','Рыжий Порт','Острова','Штормовой','Верфь','Залив 04','Гавань','Песчаный Утёс','Каскад','Чайка Полдня','Устье','Синий Пирс','Якорь','Южные Фонари'];
 const SEED_EN=['Aurora','River Beacon','Metro Athletic','North Express','New Rhythm','Outpost','Dome FC','Technical FC','Stonebridge','League Park','Arc Lights','Forum','Neva Star','Bastion','Touchline','District Rail','Grove Olympic','Copper Club','High Rise','Classica','Sand Coast','Surf','Far Dock','Salt Wind','Sapphire','South Spark','Seven Waves','Rust Port','Isles','Stormgate','Shipyard','Bay 04','Harbor','Sandcliff','Cascade','Noon Gull','Estuary','Blue Pier','Anchor','South Lanterns'];
 const first=['Марк|Mark','Павел|Pavel','Ноа|Noah','Эрик|Erik','Эли|Eli','Уго|Hugo','Сэм|Sam','Кай|Kai','Рико|Rico','Лука|Luka','Лео|Leo','Арман|Arman','Артём|Artem','Алекс|Alex','Рен|Ren','Сото|Soto','Иван|Ivan','Тео|Theo','Карим|Karim','Саид|Said','Роман|Roman','Юн|Yoon','Алан|Alan','Матео|Mateo','Лион|Lion'];
 const last=['Круз|Cruz','Дюран|Duran','Норд|Nord','Белл|Bell','Парра|Parra','Рудин|Rudin','Скоу|Skou','Морено|Moreno','Орлов|Orlov','Айрес|Aires','Браун|Brown','Фонт|Font','Юн|Yoon','Вейн|Wayne','Парк|Park','Даль|Dahl','Бланк|Blanc','Ким|Kim','Рейс|Reis','Харт|Hart','Коста|Costa','Левин|Levin','Соло|Solo','Бергер|Berger','Торрес|Torres','Ренар|Renard','Миллер|Miller','Грин|Green','Мело|Melo','Киселёв|Kiselev','Вук|Vuk','Дюваль|Duval','Вега|Vega','Сильва|Silva'];
 const roles=['GK','GK','GK','DF','DF','DF','DF','DF','DF','MF','MF','MF','MF','MF','FW','FW','FW','FW','FW'];
 const LEAGUES=Object.freeze([{id:'metro',ru:'Столичная лига',en:'Metro League'},{id:'coast',ru:'Береговая лига',en:'Coastal League'}]);
 const TACTICS=Object.freeze(['balanced','press','counter']);
 const FORMATIONS=Object.freeze({
  '433':Object.freeze({name:'4–3–3',roles:Object.freeze(['GK','DF','DF','DF','DF','MF','MF','MF','FW','FW','FW']),attack:.10,defense:0}),
  '442':Object.freeze({name:'4–4–2',roles:Object.freeze(['GK','DF','DF','DF','DF','MF','MF','MF','MF','FW','FW']),attack:.02,defense:.11}),
  '352':Object.freeze({name:'3–5–2',roles:Object.freeze(['GK','DF','DF','DF','MF','MF','MF','MF','MF','FW','FW']),attack:.14,defense:-.11})
 });
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function seed(s){let x=2166136261;for(const c of String(s))x=Math.imul(x^c.charCodeAt(0),16777619);return x>>>0;}
 function number(s,n){return seed(s)%n;}
 function rng(s){let v=seed(s)||1234567;return()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return(v>>>0)/4294967296;};}
 const clubs=Object.freeze(SEED_RU.map((ru,i)=>{
  const group=Math.floor(i/20),ix=i%20,league=LEAGUES[group].id,id=league+'-'+(ix+1);
  const rating=68+Math.round((19-ix)*.62)+number(id+'power',5)-2;
  const budget=Math.round((8.5+(rating-65)*.78+number(id+'budget',5)*.8)*100)*10000;
  return Object.freeze({id,league,ru,en:SEED_EN[i],rating,budget,color:['#63d6bf','#e39a8b','#e6ce74','#8eabef','#c6a5ea','#edb277'][i%6]});
 }));
 const clubLookup=Object.fromEntries(clubs.map(c=>[c.id,c]));
 const originalRosters={},originalPlayers={};
 function player(id,role,age,rating,potential,baseYear,youth=false){
  const [ruF,enF]=first[number(id+'name',first.length)].split('|'),[ruL,enL]=last[number(id+'last',last.length)].split('|');
  return Object.freeze({id,ru:ruF+' '+ruL,en:enF+' '+enL,role,age,rating,potential,baseYear,youth});
 }
 for(const c of clubs)originalRosters[c.id]=Object.freeze(roles.map((role,i)=>{
  const id=c.id+'-p'+(i+1),age=18+number(id+'age',17);
  const rating=clamp(c.rating+number(id+'rate',13)-6+(i<14?0:-2),52,89);
  const pot=Math.max(rating,clamp(rating+(age<24?5+number(id+'potential',12):number(id+'potential',4)),55,94));
  originalPlayers[id]=player(id,role,age,rating,pot,START);return id;
 }));
 const youthFor=id=>{
  const m=/^academy-(metro|coast)-(\d{1,2})-(\d{4})-([0-3])$/.exec(id);if(!m||!clubLookup[m[1]+'-'+m[2]])return null;
  const baseYear=Number(m[3]),i=Number(m[4]),r=['GK','DF','MF','FW'][i],rating=57+number(id+'rate',12),potential=75+number(id+'pot',18);
  if(baseYear<START||baseYear>START+30)return null;
  return player(id,r,16+number(id+'age',3),rating,Math.max(rating+6,potential),baseYear,true);
 };
 const lookPlayer=id=>originalPlayers[id]||youthFor(String(id));
 const rosterIds=(s,c)=>s.rosters[c]||originalRosters[c]||[];
 const clampMoney=x=>Math.round(clamp(Number(x)||0,0,5000000000));
 function create(clubId){
  if(!clubLookup[clubId])return null;
  return {version:1,clubId,season:START,round:0,tactic:'balanced',formation:'433',starters:Array(11).fill(null),excluded:[],fitness:{},appearances:{},budgets:{},rosters:{},boosts:{},training:{},runs:[],ledger:[],past:[],last:null};
 }
 function load(raw){
  if(typeof raw!=='string')return null;try{
   const obj=JSON.parse(raw);if(!obj||obj.version!==1||!clubLookup[obj.clubId])return null;
   const s=create(obj.clubId);
   s.season=clamp(Math.round(Number(obj.season)||START),START,START+30);
   s.tactic=TACTICS.includes(obj.tactic)?obj.tactic:s.tactic;
   for(const c of clubs)if(Number.isFinite(obj.budgets?.[c.id]))s.budgets[c.id]=clampMoney(obj.budgets[c.id]);
   const accepted=new Set();
   for(const c of clubs){
    const ids=obj.rosters?.[c.id];
    if(!Array.isArray(ids)||ids.length<MIN||ids.length>MAX)continue;
    const valid=ids.every(i=>typeof i==='string'&&lookPlayer(i)&&!accepted.has(i));
    if(valid&&new Set(ids).size===ids.length&&ids.filter(i=>lookPlayer(i)?.role==='GK').length>=2){
     s.rosters[c.id]=ids;ids.forEach(x=>accepted.add(x));
    }
   }
   for(const c of clubs)if(!s.rosters[c.id]&&originalRosters[c.id].some(x=>accepted.has(x)))return null; // Reject encroachment into an untouched club.
   if(typeof obj.formation==='string'&&Object.hasOwn(FORMATIONS,obj.formation))s.formation=obj.formation;
   const ours=new Set(rosterIds(s,s.clubId)), formation=FORMATIONS[s.formation], picked=new Set();
   if(Array.isArray(obj.starters))s.starters=s.starters.map((_,i)=>{
    const id=obj.starters[i],p=ours.has(id)?lookPlayer(id):null;
    if(!p||picked.has(id)||!fitSlot(p.role,formation.roles[i]))return null;
    picked.add(id);return id;
   });
   if(Array.isArray(obj.excluded)){
    for(const id of obj.excluded)if(ours.has(id)&&!s.excluded.includes(id)&&!picked.has(id)&&eligibleExclusion(s,id))s.excluded.push(id);
   }
   for(const id of ours){
    if(Number.isFinite(obj.fitness?.[id]))s.fitness[id]=clamp(Math.round(obj.fitness[id]),35,100);
    if(Number.isFinite(obj.appearances?.[id]))s.appearances[id]=clamp(Math.round(obj.appearances[id]),0,ROUNDS);
   }
   for(const [id,delta] of Object.entries(obj.boosts||{}))if(lookPlayer(id)&&Number.isFinite(delta))s.boosts[id]=clamp(Math.floor(delta),0,99);
   for(const [id,week] of Object.entries(obj.training||{}))if(lookPlayer(id)&&Number.isFinite(week))s.training[id]=clamp(Math.floor(week),0,(START+30)*100+ROUNDS);
   const max=clamp(Math.round(Number(obj.round)||0),0,ROUNDS),games=Array.isArray(obj.runs)?obj.runs:[];
   for(let i=0;i<max;i++){
    const r=games[i];if(!Array.isArray(r)||r.length!==clubs.length/2||r.some(p=>!Array.isArray(p)||p.length!==2||p.some(x=>!Number.isInteger(x)||x<0||x>99)))break;
    s.runs.push(r.map(pair=>pair.slice()));
   }
   s.round=s.runs.length;
   if(s.round){
    const games=fixtures(s.round),index=games.findIndex(x=>x.includes(s.clubId)),[home,away]=games[index];
    s.last={round:s.round,home,away,score:s.runs[s.round-1][index]};
   }
   s.ledger=(Array.isArray(obj.ledger)?obj.ledger:[]).slice(0,30).filter(x=>x&&Number.isFinite(x.amount)&&typeof x.type==='string'&&Number.isInteger(x.round)&&Number.isInteger(x.season)).map(x=>({type:x.type,id:typeof x.id==='string'&&lookPlayer(x.id)?x.id:null,amount:clamp(x.amount,-5000000000,5000000000),season:x.season,round:x.round}));
   s.past=(Array.isArray(obj.past)?obj.past:[]).slice(0,10).filter(x=>x&&Number.isInteger(x.season)&&Number.isInteger(x.position)&&x.position>=1&&x.position<=20&&Number.isInteger(x.pts)).map(x=>({season:x.season,position:x.position,pts:x.pts}));
   return s;
  }catch{return null;}
 }
 function pairings(league){
  const round=clubs.filter(c=>c.league===league).map(c=>c.id), out=[];
  for(let week=0;week<19;week++){
   const games=[];
   for(let i=0;i<10;i++){
    const L=round[i],R=round[19-i],rev=i===0?week%2:(week+i)%2;
    games.push(rev?[R,L]:[L,R]);
   }
   out.push(games);round.splice(1,0,round.pop());
  }
  return out.concat(out.map(g=>g.map(([a,b])=>[b,a])));
 }
 const calendars=Object.fromEntries(LEAGUES.map(l=>[l.id,pairings(l.id)]));
 function fixtures(round,league){
  if(!Number.isInteger(round)||round<1||round>ROUNDS)return [];
  return league?calendars[league]?.[round-1]||[]:LEAGUES.flatMap(l=>calendars[l.id][round-1]);
 }
 function date(season,round){
  const d=new Date(Date.UTC(season,7,9+(round-1)*7+(round>19?14:0)));
  d.setUTCDate(d.getUTCDate()+(6-d.getUTCDay()+7)%7);return d;
 }
 const budget=(s,id=s.clubId)=>s.budgets[id]??clubLookup[id]?.budget??0;
 function squad(s,c=s.clubId){return rosterIds(s,c).map(id=>viewPlayer(s,id)).filter(Boolean);}
 function viewPlayer(s,id){
  const p=lookPlayer(id);if(!p)return null;
  return {...p,rating:Math.min(p.potential,p.rating+(s.boosts[id]||0)),age:p.age+Math.max(0,s.season-p.baseYear)};
 }
 const fitSlot=(actual,expected)=>(actual==='GK')===(expected==='GK');
 function formationInfo(s){return FORMATIONS[s.formation]||FORMATIONS['433'];}
 function eligibleExclusion(s,id){
  const pool=squad(s).filter(p=>p.id!==id&&!(s.excluded||[]).includes(p.id));
  return pool.filter(p=>p.role==='GK').length>=1&&pool.filter(p=>p.role!=='GK').length>=10;
 }
 function exclude(s,id){
  if(!rosterIds(s,s.clubId).includes(id))return false;
  const found=s.excluded.indexOf(id);
  if(found!==-1){s.excluded.splice(found,1);return true;}
  if(!eligibleExclusion(s,id))return false;
  s.excluded.push(id);s.starters=s.starters.map(x=>x===id?null:x);return true;
 }
 function pickStarter(s,slot,id){
  if(!Number.isInteger(slot)||slot<0||slot>=11)return false;
  if(id===null){s.starters[slot]=null;return true;}
  const p=rosterIds(s,s.clubId).includes(id)?lookPlayer(id):null,roles=formationInfo(s).roles;
  if(!p||s.excluded.includes(id)||!fitSlot(p.role,roles[slot]))return false;
  const old=s.starters.indexOf(id),out=s.starters[slot];
  if(old>=0&&old!==slot)s.starters[old]=out;
  s.starters[slot]=id;return true;
 }
 function setFormation(s,id){
  if(!Object.hasOwn(FORMATIONS,id))return false;
  if(s.formation!==id){s.formation=id;s.starters=Array(11).fill(null);}
  return true;
 }
 function autoLineup(s){s.starters=Array(11).fill(null);s.excluded=[];return true;}
 const condition=(s,id)=>s.fitness?.[id]??100;
 const gamesStarted=(s,id)=>s.appearances?.[id]??0;
 function lineup(s,id=s.clubId){
  const own=id===s.clubId,shape=own?formationInfo(s):FORMATIONS['433'];
  const players=squad(s,id).filter(p=>!own||!(s.excluded||[]).includes(p.id)),used=new Set();
  const out=shape.roles.map((slot,i)=>{
   const p=own&&s.starters?.[i]?players.find(x=>x.id===s.starters[i]&&fitSlot(x.role,slot)&&!used.has(x.id)):null;
   if(p)used.add(p.id);
   return {slot,player:p,manual:!!p};
  });
  const val=(p,slot)=>p.rating-(p.role===slot?0:8)-(own?(100-condition(s,p.id))*.21:0);
  for(const entry of out)if(!entry.player){
   const best=players.filter(p=>!used.has(p.id)&&fitSlot(p.role,entry.slot)).sort((a,b)=>val(b,entry.slot)-val(a,entry.slot)||a.id.localeCompare(b.id))[0]||null;
   if(best){entry.player=best;used.add(best.id);}
  }
  return out.map(({slot,player,manual})=>({slot,player,manual,fit:player?.role===slot,fitness:player&&own?condition(s,player.id):100,effective:player?val(player,slot):44}));
 }
 function teamMetrics(s,id=s.clubId){
  const xi=lineup(s,id), avg=seq=>seq.reduce((n,x)=>n+x.effective,0)/seq.length;
  const familiar=s.round?xi.reduce((a,x)=>a+Math.min(1,gamesStarted(s,x.player?.id)/Math.min(s.round,6)),0)/11:.42;
  const mismatch=xi.filter(x=>!x.fit).length, own=id===s.clubId;
  const chemistry=own?Math.round(clamp(78+18*familiar-mismatch*5,25,99)):89;
  return {rating:avg(xi),chemistry,fitness:Math.round(xi.reduce((n,x)=>n+x.fitness,0)/xi.length),
   attack:avg(xi.filter(x=>x.slot==='FW'))*.68+avg(xi.filter(x=>x.slot==='MF'))*.32,
   defense:avg(xi.filter(x=>x.slot==='DF'))*.72+avg(xi.filter(x=>x.slot==='GK'))*.28};
 }
 function clubStrength(s,id){return teamMetrics(s,id).rating;}
 function poisson(lambda,random){
  const limit=Math.exp(-clamp(lambda,.17,4.2));let product=1,n=0;
  while(product>limit&&n<12){product*=Math.max(Number.MIN_VALUE,random());n++;}
  return n-1;
 }
 function expected(s,home,away,metrics=null){
  const a=metrics?.[home]||teamMetrics(s,home),b=metrics?.[away]||teamMetrics(s,away);
  const ownHome=home===s.clubId,ownAway=away===s.clubId,own=ownHome?a:ownAway?b:null,other=ownHome?b:a;
  const tactical=s.tactic,shape=formationInfo(s);
  let homeMean=1.48+(a.attack-b.defense)*.050+(a.rating-b.rating)*.021+(a.chemistry-b.chemistry)*.007;
  let awayMean=1.29+(b.attack-a.defense)*.050+(b.rating-a.rating)*.021+(b.chemistry-a.chemistry)*.007;
  if(own){
   let attack=shape.attack,defense=shape.defense;
   if(tactical==='press'){attack+=.23+(own.fitness-84)*.012;defense-=.11+(100-own.fitness)*.005;}
   if(tactical==='counter'){attack+=other.attack>=own.attack?.19:.035;defense+=.17;}
   if(ownHome){homeMean+=attack;awayMean-=defense;}else{awayMean+=attack;homeMean-=defense;}
  }
  return [clamp(homeMean,.17,4.2),clamp(awayMean,.17,4.2)];
 }
 function simulation(s,home,away,round,metrics){
  const draw=rng('fixture|'+s.season+'|'+round+'|'+home+'|'+away),[a,b]=expected(s,home,away,metrics);
  return [poisson(a,draw),poisson(b,draw)];
 }
 function rotateCondition(s,xi){
  const used=new Set(xi.map(x=>x.player?.id)),stress=s.tactic==='press'?10:s.tactic==='counter'?5:7;
  for(const id of rosterIds(s,s.clubId)){
   if(used.has(id)){
    const p=lookPlayer(id),load=p.role==='GK'?2:stress;
    s.fitness[id]=clamp(condition(s,id)-load,45,100);
    s.appearances[id]=gamesStarted(s,id)+1;
   }else s.fitness[id]=clamp(condition(s,id)+13,45,100);
  }
 }
 function mutateCash(s,id,amount){s.budgets[id]=clampMoney(budget(s,id)+amount);}
 function journal(s,type,amount,id=null){s.ledger.unshift({type,id,amount,season:s.season,round:s.round});if(s.ledger.length>30)s.ledger.length=30;}
 function advance(s){
  if(!s||s.round>=ROUNDS)return null;
  const round=s.round+1,f=fixtures(round),xi=lineup(s),metrics=Object.fromEntries(clubs.map(c=>[c.id,teamMetrics(s,c.id)]));
  const scores=f.map(([a,b])=>simulation(s,a,b,round,metrics)),i=f.findIndex(x=>x.includes(s.clubId));
  rotateCondition(s,xi);
  s.runs.push(scores);s.round=round;
  const [home,away]=f[i],score=scores[i], [a,b]=home===s.clubId?score:[score[1],score[0]];
  const reward=(home===s.clubId?175000:110000)+(a>b?65000:a===b?35000:0);
  mutateCash(s,s.clubId,reward);journal(s,'match',reward);
  s.last={round,home,away,score};return s.last;
 }
 function standings(s,league=clubLookup[s.clubId].league){
  if(!calendars[league])return [];
  const map=Object.fromEntries(clubs.filter(c=>c.league===league).map(c=>[c.id,{club:c,p:0,w:0,d:0,l:0,gf:0,ga:0,gd:0,pts:0}]));
  const offset=league==='coast'?10:0;
  for(let r=1;r<=s.round;r++)fixtures(r,league).forEach(([a,b],i)=>{
   const [x,y]=s.runs[r-1][offset+i],h=map[a],v=map[b];
   for(const [t,gf,ga] of [[h,x,y],[v,y,x]]){
    t.p++;t.gf+=gf;t.ga+=ga;t.gd=t.gf-t.ga;t.w+=Number(gf>ga);t.d+=Number(gf===ga);t.l+=Number(gf<ga);t.pts=3*t.w+t.d;
   }
  });
  return Object.values(map).sort((a,b)=>b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||a.club.id.localeCompare(b.club.id)).map((r,i)=>({...r,position:i+1}));
 }
 function seasonNext(s){
  if(s.round<ROUNDS||s.season>=START+30)return false;
  const ranks=LEAGUES.flatMap(l=>standings(s,l.id));
  const own=ranks.find(r=>r.club.id===s.clubId);
  s.past.unshift({season:s.season,position:own.position,pts:own.pts});if(s.past.length>10)s.past.length=10;
  for(const x of ranks){const prize=(21-x.position)*340000+1500000;mutateCash(s,x.club.id,prize);if(x.club.id===s.clubId)journal(s,'season',prize);}
  s.season++;s.round=0;s.runs=[];s.last=null;s.fitness={};s.appearances={};return true;
 }
 function roundFixtures(s,round,league){
  if(!calendars[league])return [];
  const offset=league==='coast'?10:0;
  return fixtures(round,league).map(([home,away],i)=>({round,home,away,date:date(s.season,round),score:s.runs[round-1]?.[offset+i]||null}));
 }
 function calendar(s,id=s.clubId){
  const group=clubLookup[id]?.league;if(!group)return [];
  const offset=group==='coast'?10:0;
  return Array.from({length:ROUNDS},(_,ix)=>{
   const round=ix+1,f=calendars[group][ix],j=f.findIndex(p=>p.includes(id)),[home,away]=f[j];
   return {round,home,away,date:date(s.season,round),score:s.runs[ix]?.[offset+j]||null};
  });
 }
 function price(p){
  const x=Math.max(0,p.rating-49),up=Math.max(0,p.potential-p.rating),age=p.age;
  const demand=p.role==='FW'?1.14:p.role==='GK'?.83:1;
  const base=(350000+x*x*15600+up*up*9400)*demand*(age>=31?.65:age<23?1.13:1);
  return Math.max(300000,Math.round(base/50000)*50000);
 }
 function canDepart(s,c,id){
  const ids=rosterIds(s,c),p=lookPlayer(id);
  if(!p||ids.length<=MIN||!ids.includes(id))return false;
  const others=ids.filter(x=>x!==id).map(lookPlayer),after=others.filter(x=>c!==s.clubId||!s.excluded.includes(x.id));
  return others.filter(x=>x?.role==='GK').length>=2&&after.filter(x=>x?.role!=='GK').length>=10&&after.some(x=>x?.role==='GK');
 }
 function market(s,role='all',sort='affordable'){
  const offers=[];
  for(const c of clubs)if(c.id!==s.clubId)for(const id of rosterIds(s,c.id)){
   const p=viewPlayer(s,id);if(!p||(role!=='all'&&p.role!==role)||!canDepart(s,c.id,id))continue;
   const cost=price(p);offers.push({club:c,player:p,price:cost,affordable:cost<=budget(s)});
  }
  return offers.sort((a,b)=>sort==='rating'?b.player.rating-a.player.rating||a.price-b.price:sort==='potential'?b.player.potential-a.player.potential||a.price-b.price:a.price-b.price||b.player.rating-a.player.rating);
 }
 function buy(s,from,id){
  if(!clubLookup[from]||from===s.clubId||rosterIds(s,s.clubId).length>=MAX||!canDepart(s,from,id))return false;
  const p=viewPlayer(s,id),cost=price(p);if(!Number.isFinite(cost)||budget(s)<cost||rosterIds(s,s.clubId).includes(id))return false;
  s.rosters[from]=rosterIds(s,from).filter(x=>x!==id);s.rosters[s.clubId]=[...rosterIds(s,s.clubId),id];
  mutateCash(s,s.clubId,-cost);mutateCash(s,from,cost);journal(s,'buy',-cost,id);return true;
 }
 function saleOffer(s,id){
  if(!canDepart(s,s.clubId,id))return null;
  const p=viewPlayer(s,id),value=Math.round(price(p)*.71/50000)*50000;
  const buyers=clubs.filter(c=>c.id!==s.clubId&&rosterIds(s,c.id).length<MAX&&budget(s,c.id)>=value);
  if(!buyers.length)return null;
  const c=buyers[number(id+'offer'+s.season+'-'+s.round,buyers.length)];
  return {club:c,price:value};
 }
 function sell(s,id){
  const b=saleOffer(s,id);if(!b)return false;
  s.rosters[s.clubId]=rosterIds(s,s.clubId).filter(x=>x!==id);
  s.starters=s.starters.map(x=>x===id?null:x);s.excluded=s.excluded.filter(x=>x!==id);delete s.fitness[id];delete s.appearances[id];
  s.rosters[b.club.id]=[...rosterIds(s,b.club.id),id];
  mutateCash(s,s.clubId,b.price);mutateCash(s,b.club.id,-b.price);journal(s,'sell',b.price,id);return true;
 }
 function academy(s){
  return Array.from({length:4},(_,i)=>'academy-'+s.clubId+'-'+s.season+'-'+i).filter(id=>!clubs.some(c=>rosterIds(s,c.id).includes(id))).map(id=>{
   const player=viewPlayer(s,id);
   return {player,price:120000+Math.round((player.potential-75)*1.5)*10000};
  });
 }
 function promote(s,id){
  const x=academy(s).find(y=>y.player.id===id);
  if(!x||rosterIds(s,s.clubId).length>=MAX||budget(s)<x.price)return false;
  s.rosters[s.clubId]=[...rosterIds(s,s.clubId),id];mutateCash(s,s.clubId,-x.price);journal(s,'academy',-x.price,id);return true;
 }
 function trainingCost(s,id){
  const p=viewPlayer(s,id);if(!p||!rosterIds(s,s.clubId).includes(id)||p.age>23||p.rating>=p.potential)return null;
  const previous=s.training[id]||0,serial=s.season*100+s.round;
  if(previous&&Math.floor(previous/100)===s.season&&serial-previous<4)return null;
  return 95000+Math.max(0,p.rating-56)*6000;
 }
 function develop(s,id){
  const cost=trainingCost(s,id);if(cost===null||budget(s)<cost)return false;
  s.boosts[id]=(s.boosts[id]||0)+1;s.training[id]=s.season*100+s.round;
  mutateCash(s,s.clubId,-cost);journal(s,'training',-cost,id);return true;
 }
 return Object.freeze({KEY,START,ROUNDS,MIN,MAX,clubs,clubLookup,leagues:LEAGUES,tactics:TACTICS,formations:FORMATIONS,create,load,fixtures,date,budget,squad,viewPlayer,clubStrength,teamMetrics,expected,lineup,pickStarter,setFormation,exclude,autoLineup,condition,gamesStarted,advance,standings,seasonNext,calendar,roundFixtures,price,market,buy,sell,saleOffer,academy,promote,trainingCost,develop});
});
