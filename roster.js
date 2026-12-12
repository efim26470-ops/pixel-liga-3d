'use strict';
(function(root,factory){
 const roster=factory();
 if(typeof module==='object'&&module.exports)module.exports=roster;
 else root.LigaRoster=roster;
})(typeof globalThis==='undefined'?this:globalThis,function(){
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 const bounded=(n,lo,hi)=>clamp(Math.round(n),lo,hi);
 const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0;};
 const pick=(key,tag,n)=>hash(key+'|'+tag)%n;
 // The league's entirely fictional footballers receive independent, seeded
 // nationalities. Identity, not position/edition/OVR/name spelling, seeds it.
 const nationList=Object.freeze([
  ['AR','Аргентина','Argentina',7],['AT','Австрия','Austria',2],['AU','Австралия','Australia',2],
  ['BE','Бельгия','Belgium',4],['BR','Бразилия','Brazil',8],['CA','Канада','Canada',3],
  ['CH','Швейцария','Switzerland',3],['CL','Чили','Chile',3],['CO','Колумбия','Colombia',4],
  ['CR','Коста-Рика','Costa Rica',2],['CZ','Чехия','Czechia',3],['DE','Германия','Germany',7],
  ['DK','Дания','Denmark',3],['EC','Эквадор','Ecuador',3],['EG','Египет','Egypt',3],
  ['ES','Испания','Spain',7],['FI','Финляндия','Finland',2],['FR','Франция','France',8],
  ['GB','Великобритания','United Kingdom',7],['GH','Гана','Ghana',3],['GR','Греция','Greece',3],
  ['HR','Хорватия','Croatia',4],['IE','Ирландия','Ireland',2],['IT','Италия','Italy',7],
  ['JP','Япония','Japan',5],['KR','Южная Корея','South Korea',4],['MA','Марокко','Morocco',4],
  ['MX','Мексика','Mexico',5],['NG','Нигерия','Nigeria',4],['NL','Нидерланды','Netherlands',6],
  ['NO','Норвегия','Norway',3],['NZ','Новая Зеландия','New Zealand',1],['PE','Перу','Peru',2],
  ['PL','Польша','Poland',4],['PT','Португалия','Portugal',6],['RO','Румыния','Romania',2],
  ['RS','Сербия','Serbia',4],['RU','Россия','Russia',7],['SE','Швеция','Sweden',4],
  ['SN','Сенегал','Senegal',3],['TR','Турция','Türkiye',4],['UA','Украина','Ukraine',4],
  ['US','США','United States',5],['UY','Уругвай','Uruguay',4],['ZA','ЮАР','South Africa',2]
 ]);
 const toFlag=code=>String.fromCodePoint(...[...code].map(c=>0x1F1E6+c.charCodeAt(0)-65));
 const nations=Object.freeze(Object.fromEntries(nationList.map(([code,name,nameEn])=>[code,Object.freeze({code,name,nameEn,flag:toFlag(code)})])));
 const nationalityPool=nationList.flatMap(([code,_ru,_en,w])=>Array(w).fill(code));
 const fallbackNation=Object.freeze({code:'',name:'Не указана',nameEn:'Unspecified',flag:''});
 function normalizeNation(value){const code=typeof value==='string'?value.trim().toUpperCase():'';return Object.hasOwn(nations,code)?code:'';}
 function nationality(card){
  const supplied=normalizeNation(card?.nation);
  if(supplied)return supplied;
  const person=card?.baseId||card?.personId||card?.id||card?.name||'liga';
  return nationalityPool[pick(person,'nationality-v7',nationalityPool.length)];
 }
 function nationInfo(cardOrCode){
  if(typeof cardOrCode==='string')return nations[normalizeNation(cardOrCode)]||fallbackNation;
  return cardOrCode&&typeof cardOrCode==='object'?nations[nationality(cardOrCode)]:fallbackNation;
 }
 function nationLabel(cardOrCode,lang='ru'){const n=nationInfo(cardOrCode);return lang==='en'?n.nameEn:n.name;}
 const ruTier={bronze:'Бронза',silver:'Серебро',gold:'Золото',elite:'Элита',promo:'Промо'};
 const enTier={bronze:'Bronze',silver:'Silver',gold:'Gold',elite:'Elite',promo:'Promo'};
 const tierFor={Бронза:'bronze',Серебро:'silver',Золото:'gold',Элита:'elite',Промо:'promo'};
 const roles=['ВР','ЗЩ','ПЗ','НП'];
 const roleAlt={GK:'ВР',DEF:'ЗЩ',MID:'ПЗ',ATT:'НП',FW:'НП',ST:'НП',DF:'ЗЩ',MF:'ПЗ',CB:'ЗЩ',LB:'ЗЩ',RB:'ЗЩ',CM:'ПЗ',CDM:'ПЗ',CAM:'ПЗ',CF:'НП',LW:'НП',RW:'НП'};
 const letters={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
 const translit=name=>String(name||'').replace(/[а-яё]/gi,c=>{const s=letters[c.toLowerCase()];return s&&c===c.toUpperCase()?s[0].toUpperCase()+s.slice(1):s;});
 const bootsPalette=['#f5f3e8','#28262a','#f7a868','#dd3f64','#98dec7','#a4aaff','#ffce46','#62a5f8','#cf70e0','#c8eb5c'];
 const traits={
  'ВР':{height:185,build:1.04,pace:-10,dribble:-12,shot:-23,defense:10,pass:-6,physical:5},
  'ЗЩ':{height:179,build:1.03,pace:-3,dribble:-7,shot:-12,defense:8,pass:-1,physical:7},
  'ПЗ':{height:172,build:.94,pace:1,dribble:7,shot:0,defense:-4,pass:8,physical:-4},
  'НП':{height:173,build:.97,pace:6,dribble:5,shot:8,defense:-10,pass:-2,physical:1}
 };
 const statKeys=Object.freeze(['pace','dribble','shot','defense','pass','physical']);
 const keeperKeys=Object.freeze(['diving','handling','kicking','reflexes','speed','positioning']);
 const roleName=v=>roleAlt[v]||(roles.includes(v)?v:'ПЗ');
 const avg=(stats,keys)=>Math.round(keys.reduce((n,k)=>n+stats[k],0)/keys.length);
 const rating=card=>{const keyList=roleName(card?.role)==='ВР'?keeperKeys:statKeys;const group=keyList===keeperKeys?card?.gk:card;return keyList.every(k=>Number.isFinite(group?.[k]))?avg(group,keyList):profile(card||{}).rate;};
 // Calibrate generated profiles without reducing a specialist to six similar
 // numbers. Higher/lower stats keep their relative advantage when possible.
 function center(stats,keys,target,desiredSum){
  const copy={...stats};
  if(!Number.isFinite(target))return copy;
  const goal=Number.isFinite(desiredSum)?desiredSum:bounded(target,1,99)*keys.length;
  let delta=goal-keys.reduce((n,k)=>n+copy[k],0);
  while(delta){
   const sign=Math.sign(delta);
   const options=keys.filter(k=>sign>0?copy[k]<99:copy[k]>1);
   if(!options.length)break;
   const move=Math.max(1,Math.floor(Math.abs(delta)/options.length))*sign;
   for(const k of options){
    const shift=sign*Math.min(Math.abs(move),Math.abs(delta),sign>0?99-copy[k]:copy[k]-1);
    copy[k]+=shift;delta-=shift;
    if(!delta)break;
   }
  }
  return copy;
 }
 function profile(card={},targetRate){
  const key=String(card.baseId||card.id||card.name||'liga'),role=roleName(card.role),t=traits[role];
  const rate=bounded(Number.isFinite(card.rate)?card.rate:75,1,99);
  const height=bounded(Number.isFinite(card.height)?card.height:t.height+pick(key,'height',19),158,207);
  const buildRaw=t.build+(pick(key,'mass',29)-14)/100+(height-180)*.0015;
  const build=Number(clamp(Number.isFinite(card.build)?card.build:buildRaw,.83,1.22).toFixed(2));
  const get=(k,mod=0)=>bounded(Number.isFinite(card[k])?card[k]:rate+t[k]+pick(key,k,17)-8+mod,1,99);
  const stars=(k,d)=>bounded(Number.isFinite(card[k])?card[k]:d,1,5);
  const stats={pace:get('pace',(1.02-build)*17),dribble:get('dribble',(1.02-build)*16),shot:get('shot'),
   defense:get('defense'),pass:get('pass'),physical:get('physical',(build-.95)*24+(height-179)*.13)};
  const keeperMod={diving:4+(height-184)*.17,handling:4+(build-.98)*9,kicking:2,reflexes:8-(build-1)*13,speed:-13-(height-180)*.45,positioning:6};
  const keep=Object.fromEntries(keeperKeys.map(k=>[k,bounded(Number.isFinite(card.gk?.[k])?card.gk[k]:rate+keeperMod[k]+pick(key,'keeper-'+k,15)-7,1,99)]));
  const fieldValues=role==='ВР'?stats:center(stats,statKeys,Number.isFinite(targetRate)?targetRate:statKeys.every(k=>Number.isFinite(card[k]))?null:rate);
  const gk=role==='ВР'?center(keep,keeperKeys,Number.isFinite(targetRate)?targetRate:keeperKeys.every(k=>Number.isFinite(card.gk?.[k]))?null:rate):undefined;
  const out={...card,...fieldValues,role,height,build,nation:nationality(card),nameEn:card.nameEn||translit(card.name),
   foot:card.foot==='L'||card.foot==='R'?card.foot:pick(key,'foot',10)<3?'L':'R',
   skills:stars('skills',2+pick(key,'skills',3)+(rate>85?1:0)-(role==='ВР'?1:0)),
   weak:stars('weak',2+pick(key,'weak',3)+(rate>86?1:0)),
   boots:/^#[0-9a-f]{6}$/i.test(card.boots||'')?card.boots:bootsPalette[pick(key,'boots',bootsPalette.length)],
   hair:Number.isFinite(card.hair)?bounded(card.hair,0,5):pick(key,'hair',6)
  };
  if(gk)out.gk=gk;else delete out.gk;
  out.rate=rating(out);
  return out;
 }
 const requirements={
  'ЗЩ':['defense','physical','pace'], 'ПЗ':['pass','dribble','physical'], 'НП':['shot','pace','dribble']
 };
 function onRole(card,requested){
  const p=profile(card), to=roleName(requested||p.role), from=p.role;
  if(to===from)return {...p,nativeRole:from,baseRate:p.rate,rolePenalty:0};
  let result;
  if(to==='ВР'){
   const raw={diving:p.defense-31,handling:p.dribble-28,kicking:p.pass-19,reflexes:p.pace-24,
    speed:p.pace-11,positioning:p.defense-25};
   result=profile({...p,role:to,gk:Object.fromEntries(keeperKeys.map(k=>[k,bounded(raw[k],1,99)]))});
  }else{
   const needs=requirements[to], expected=p.rate,core=needs.reduce((n,k)=>n+p[k],0)/needs.length;
   const distance=Math.abs(roles.indexOf(from)-roles.indexOf(to));
   const penalty=from==='ВР'?9:bounded((distance===1?4:7)+(expected-core)*.23,1,13);
   const tuned=Object.fromEntries(statKeys.map(k=>[k,bounded(p[k]-penalty+(needs.includes(k)?-1:1),1,99)]));
   result=profile({...p,...tuned,role:to});
  }
  return {...result,nativeRole:from,baseRate:p.rate,rolePenalty:Math.max(0,p.rate-result.rate)};
 }
 function roleFit(card,requested){return onRole(card,requested).rate;}
 const detailGroup=(name,nameEn,rows)=>Object.freeze({name,nameEn,keys:Object.freeze(Object.fromEntries(rows.map(([k,a,b])=>[k,Object.freeze([a,b])])) )});
 const detailGroups=Object.freeze({
  pace:detailGroup('Скорость','Pace',[
   ['acceleration','Разгон','Acceleration'],['sprintSpeed','Скорость рывка','Sprint speed']
  ]),
  shot:detailGroup('Удары','Shooting',[
   ['positioning','Выбор позиции','Attacking positioning'],['finishing','Завершение','Finishing'],
   ['shotPower','Сила удара','Shot power'],['longShots','Дальние удары','Long shots'],
   ['volleys','Удары с лёта','Volleys'],['penalties','Пенальти','Penalties']
  ]),
  pass:detailGroup('Передачи','Passing',[
   ['vision','Видение поля','Vision'],['crossing','Навесы','Crossing'],
   ['freeKickAccuracy','Точность штрафных','Free-kick accuracy'],['shortPassing','Короткий пас','Short passing'],
   ['longPassing','Длинный пас','Long passing'],['curve','Подкрутка','Curve']
  ]),
  dribble:detailGroup('Дриблинг','Dribbling',[
   ['agility','Ловкость','Agility'],['balance','Баланс','Balance'],
   ['reactions','Реакция','Reactions'],['ballControl','Приём мяча','Ball control'],
   ['dribbling','Обводка','Dribbling'],['composure','Хладнокровие','Composure']
  ]),
  defense:detailGroup('Оборона','Defending',[
   ['interceptions','Перехваты','Interceptions'],['headingAccuracy','Игра головой','Heading accuracy'],
   ['defensiveAwareness','Выбор позиции','Defensive awareness'],['standingTackle','Отбор','Standing tackle'],
   ['slidingTackle','Подкат','Sliding tackle']
  ]),
  physical:detailGroup('Физика','Physical',[
   ['jumping','Прыжок','Jumping'],['stamina','Выносливость','Stamina'],
   ['strength','Сила','Strength'],['aggression','Напор','Aggression']
  ]),
  goalkeeping:detailGroup('Вратарская игра','Goalkeeping',[
   ['diving','Прыжок за мячом','Diving'],['handling','Фиксация мяча','Handling'],
   ['kicking','Ввод ногой','Kicking'],['reflexes','Рефлексы','Reflexes'],
   ['speed','Скорость выхода','Speed'],['positioning','Игра на позиции','Positioning'],
   ['closeRange','Сейвы в упор','Close-range saves'],['highClaims','Выходы на навес','High claims'],
   ['oneOnOnes','Выходы один на один','One-on-ones'],['throwAccuracy','Точность броска','Throw accuracy'],
   ['footwork','Работа ног','Footwork']
  ])
 });
 const detailStyles={
  shotstopper:{closeRange:12,oneOnOnes:3,highClaims:-3,throwAccuracy:-11,footwork:-4},
  sweeper:{closeRange:-4,oneOnOnes:13,highClaims:-5,throwAccuracy:1,footwork:8},
  safepair:{closeRange:3,oneOnOnes:-3,highClaims:15,throwAccuracy:-9,footwork:-5},
  distributor:{closeRange:-9,oneOnOnes:-4,highClaims:-3,throwAccuracy:16,footwork:7},
  enforcer:{standingTackle:8,slidingTackle:7,interceptions:-6,defensiveAwareness:-5,strength:14,aggression:8,stamina:-12,jumping:-4},
  ballplayer:{longPassing:13,shortPassing:5,curve:-4,crossing:-9,headingAccuracy:6,slidingTackle:-7},
  fullback:{acceleration:7,sprintSpeed:-7,crossing:12,freeKickAccuracy:-8,longPassing:2,shortPassing:-9,stamina:13,strength:-10},
  reader:{interceptions:13,defensiveAwareness:6,headingAccuracy:-6,slidingTackle:-8},
  orchestrator:{vision:13,longPassing:10,shortPassing:6,crossing:-7,freeKickAccuracy:-9,curve:-10,composure:9,agility:-7},
  engine:{stamina:18,strength:-7,jumping:-5,aggression:-6,shortPassing:7,freeKickAccuracy:-7},
  artist:{agility:12,dribbling:9,ballControl:7,balance:4,composure:-11,reactions:-9,acceleration:8,sprintSpeed:-8},
  anchor:{defensiveAwareness:11,interceptions:10,slidingTackle:-8,headingAccuracy:-5,longPassing:8,crossing:-8,curve:-5},
  poacher:{positioning:12,finishing:11,longShots:-13,penalties:-7,shotPower:-4,volleys:3},
  speedster:{acceleration:12,sprintSpeed:-12,dribbling:9,agility:12,composure:-11,balance:-4,finishing:7,shotPower:-5},
  target:{shotPower:10,volleys:8,longShots:-9,penalties:-8,headingAccuracy:13,interceptions:-7,standingTackle:-4,strength:14,stamina:-9,agility:-10,balance:9},
  secondstriker:{finishing:7,penalties:7,positioning:6,shotPower:-9,longShots:-5,vision:10,shortPassing:8,crossing:-8}
 };
 const detailCache=new WeakMap();
 function detailedStats(card){
  const valid=card&&typeof card==='object', cached=valid&&detailCache.get(card);
  if(cached)return cached;
  const p=profile(valid?card:{}), seedKey=String(p.baseId||p.personId||p.id||p.name||'liga');
  const role=p.role, rare=p.chase===true, style=detailStyles[p.archetype]||{};
  const specialized=Object.keys(style).length>0;
  // Physique contributes a modest directional bias rather than stacking a
  // free advantage: strengths shift points away from a different skill.
  const height=(p.height-180)*.29, body=(p.build-1)*38;
  const physicalBias={acceleration:-body*.43,sprintSpeed:body*.43,
   agility:-body*.90-height*.40,balance:body*.78-height*.27,jumping:height*.86-body*.23,
   strength:body+height*.56,stamina:-body*.68-height*.22,headingAccuracy:height*.88,
   highClaims:height*.95+body*.32,footwork:-height*.35-body*.35};
  const fieldBias={
   'ВР':{longPassing:5,crossing:-8,freeKickAccuracy:-7,defensiveAwareness:5,slidingTackle:-6},
   'ЗЩ':{headingAccuracy:5,standingTackle:4,interceptions:3,penalties:-3,vision:-3},
   'ПЗ':{vision:6,shortPassing:5,longPassing:3,finishing:-4,positioning:-4},
   'НП':{positioning:5,finishing:4,volleys:5,defensiveAwareness:-4,slidingTackle:-4}
  }[role];
  const eliteWeak={
   pace:['acceleration','sprintSpeed'],shot:['penalties','volleys','longShots'],
   pass:['freeKickAccuracy','crossing','longPassing'],dribble:['balance','composure'],
   defense:['slidingTackle','headingAccuracy'],physical:['stamina','aggression']
  };
  const out={};
  for(const g of statKeys){
   const keys=Object.keys(detailGroups[g].keys),anchor=p[g], weak=eliteWeak[g];
   const explicitWeak=anchor>=87&&!rare&&weak[pick(seedKey,'detail-weak-'+g,weak.length)];
   const details=Object.fromEntries(keys.map(k=>{
    const seedSwing=pick(seedKey,'detail:'+g+':'+k,17)-8;
    const deviation=(style[k]||0)+(physicalBias[k]||0)+(fieldBias[k]||0)+seedSwing*(specialized?.65:1)
      -(explicitWeak===k?7:0);
    return [k,bounded(anchor+deviation,1,99)];
   }));
   // Preserve the closest integer total whose rounded mean matches the
   // headline. Near the upper cap, that still allows a 98 and a 99 to
   // contribute to 99 pace (98.5), without changing the catalog's OVR.
   const n=keys.length,raw=keys.reduce((sum,k)=>sum+details[k],0);
   const low=Math.max(n,Math.ceil(n*(anchor-.5))),high=Math.min(n*99,Math.ceil(n*(anchor+.5))-1);
   out[g]=Object.freeze(center(details,keys,anchor,clamp(raw,low,high)));
  }
  if(p.gk){
   const stat=p.gk;
   const mix=(entries)=>entries.reduce((n,[v,w])=>n+v*w,0);
   const goals={
    closeRange:mix([[stat.reflexes,.66],[stat.diving,.34]]),
    highClaims:mix([[stat.handling,.55],[stat.positioning,.45]]),
    oneOnOnes:mix([[stat.speed,.29],[stat.diving,.28],[stat.reflexes,.43]]),
    throwAccuracy:mix([[stat.kicking,.43],[stat.handling,.45],[stat.positioning,.12]]),
    footwork:mix([[stat.speed,.37],[stat.reflexes,.37],[stat.kicking,.26]])
   };
   out.goalkeeping=Object.freeze({...stat,...Object.fromEntries(Object.entries(goals).map(([k,v])=>[k,
    bounded(v+(style[k]||0)+(physicalBias[k]||0)+pick(seedKey,'detail-keeper:'+k,13)-6,1,99)]))});
  }
  const frozen=Object.freeze(out);
  if(valid)detailCache.set(card,frozen);
  return frozen;
 }
 function detailValue(card,group,key){
  const value=detailedStats(card)?.[group]?.[key];
  return Number.isFinite(value)?value:null;
 }
 // Public recomputation used by menus and reward cards. Additional keeper
 // attributes such as high claims are not part of the six standard GK stats.
 function summarizeDetails(details,position){
  const role=roleName(position),summary={role};
  for(const g of statKeys){
   const keys=Object.keys(detailGroups[g].keys),group=details?.[g];
   if(!keys.every(k=>Number.isFinite(group?.[k])))return null;
   summary[g]=avg(group,keys);
  }
  if(role==='ВР'){
   const source=details?.goalkeeping;
   if(!keeperKeys.every(k=>Number.isFinite(source?.[k])))return null;
   summary.gk=Object.fromEntries(keeperKeys.map(k=>[k,source[k]]));
   summary.rate=avg(summary.gk,keeperKeys);
  }else summary.rate=avg(summary,statKeys);
  return summary;
 }
 function ratingFromDetails(card){
  const p=profile(card||{});
  return summarizeDetails(detailedStats(card),p.role)?.rate??p.rate;
 }
 const reserves={
  aurora:['Глеб Мамонов','Демьян Светлов','Энрике Нуньес','Никита Чернов'],
  volna:['Антон Ольхов','Давид Ортега','Арман Ким','Рико Фонт'],
  zarya:['Егор Дымов','Руслан Ельцов','Марк Ланге','Матеус Роса'],
  polus:['Эрик Даль','Михаил Грин','Павел Юрген','Данило Вук'],
  iskra:['Рубен Сильва','Алексей Новак','Сэм Браун','Тьяго Мело'],
  orbit:['Юн Пэк','Анри Дюваль','Адриан Марек','Иван Буров']
 };
 function bench(team){
  const key=String(team?.id||'liga'),used=new Set((team?.squad||[]).map(r=>r[1])),names=reserves[key]||reserves.aurora;
  return names.map((name,i)=>{
   let num=[13,16,19,21][i];while(used.has(num))num++;used.add(num);
   return [name,num,68+pick(key,'reserve'+i,15),roles[i]];
  });
 }
 // A separate roll for the 99 pool keeps the chase card as rare as advertised even when adding promos.
 const series=Object.freeze({
  night:Object.freeze({id:'night',name:'Ночная лига',nameEn:'Night Series',color:'#a284ff',tone:'violet'}),
  ember:Object.freeze({id:'ember',name:'Пламенный кубок',nameEn:'Ember Cup',color:'#ff6d55',tone:'ember'}),
  aurora:Object.freeze({id:'aurora',name:'Северное сияние',nameEn:'Northern Lights',color:'#4ee6d0',tone:'aurora'}),
  street:Object.freeze({id:'street',name:'Уличные звёзды',nameEn:'Street Stars',color:'#ebbc65',tone:'amber'}),
  captain:Object.freeze({id:'captain',name:'Капитанская серия',nameEn:'Captain Series',color:'#8ac5ff',tone:'blue'}),
  icon:Object.freeze({id:'icon',name:'Икона лиги',nameEn:'League Icon',color:'#ffe5a0',tone:'icon'})
 });
 function edition(name){
  return Object.values(series).find(x=>x.name===name);
 }
 const ratingBands=Object.freeze({
  '72–76':Object.freeze([72,76]),'77–82':Object.freeze([77,82]),'83–86':Object.freeze([83,86]),
  '84–87':Object.freeze([84,87]),'88–91':Object.freeze([88,91]),
  '92–94':Object.freeze([92,94]),'92–95':Object.freeze([92,95]),'92–93':Object.freeze([92,93]),'94–96':Object.freeze([94,96]),
  '49–69':Object.freeze([49,69]),'70–79':Object.freeze([70,79]),'80–84':Object.freeze([80,84]),
  '85–89':Object.freeze([85,89]),'90–94':Object.freeze([90,94]),'95–96':Object.freeze([95,96])
 });
 function oddsLabel(band,lang='ru'){
  if(Object.hasOwn(ratingBands,band))return band+(lang==='en'?' OVR':' РЕЙТ');
  const labels=lang==='en'?enTier:ruTier;
  return band==='icon'?(lang==='en'?'99 Icon':'Икона 99'):Object.hasOwn(labels,band)?labels[band]:String(band);
 }
 function definition(id,name,nameEn,price,count,odds,extras={}){
  return Object.freeze({id,name,nameEn,price,count,once:false,odds:Object.freeze(odds),...extras});
 }
 const seriesPack=(id,price,odds)=>definition(id,series[id].name,series[id].nameEn,price,4,odds,{
  series:id,seriesId:id,color:series[id].color,tone:series[id].tone
 });
 function bulkPack(count,price,uncommon,strong,standout,top,rare){
  const slot=top+rare;
  const odds={'49–69':1-uncommon-strong-standout-slot,'70–79':uncommon,'80–84':strong,'85–89':standout,'90–94':top,'95–96':rare};
  const highOdds=Object.freeze({threshold:90,slot,pack:-Math.expm1(count*Math.log1p(-slot))});
  return definition('bulk'+count,'Большой набор · '+count,'Bulk Pack · '+count,price,count,odds,
   {ratingPack:true,bulk:true,highOdds});
 }
 const realPlayersSource='https://www.fifa.com/en/articles/voting-open-mens-11';
 const realPlayersSources=Object.freeze([realPlayersSource,'https://www.fifa.com/en/the-best-fifa-football-awards/2025/articles/voting-closed']);
 // Name, nationality and broad position from FIFA's 2025 nominee lists.
 // Overall, play style, attributes and portraits are original game designs.
 const realPlayerRows=[
  ['donnarumma','Джанлуиджи Доннарумма','Gianluigi Donnarumma','IT','ВР',90,'shotstopper'],
  ['courtois','Тибо Куртуа','Thibaut Courtois','BE','ВР',90,'safepair'],
  ['alisson','Алисон Бекер','Alisson Becker','BR','ВР',88,'sweeper'],
  ['van-dijk','Вирджил ван Дейк','Virgil van Dijk','NL','ЗЩ',90,'enforcer'],
  ['hakimi','Ашраф Хакими','Achraf Hakimi','MA','ЗЩ',89,'fullback'],
  ['pacho','Вильян Пачо','Willian Pacho','EC','ЗЩ',86,'reader'],
  ['nuno-mendes','Нуну Мендеш','Nuno Mendes','PT','ЗЩ',88,'fullback'],
  ['bellingham','Джуд Беллингем','Jude Bellingham','GB','ПЗ',91,'engine'],
  ['pedri','Педри','Pedri','ES','ПЗ',90,'orchestrator'],
  ['vitinha','Витинья','Vitinha','PT','ПЗ',89,'orchestrator'],
  ['palmer','Коул Палмер','Cole Palmer','GB','ПЗ',88,'artist'],
  ['yamal','Ламин Ямаль','Lamine Yamal','ES','НП',91,'artist'],
  ['dembele','Усман Дембеле','Ousmane Dembélé','FR','НП',92,'speedster'],
  ['mbappe','Килиан Мбаппе','Kylian Mbappé','FR','НП',93,'speedster'],
  ['kane','Харри Кейн','Harry Kane','GB','НП',90,'poacher'],
  ['salah','Мохамед Салах','Mohamed Salah','EG','НП',91,'secondstriker'],
  ['raphinha','Рафинья','Raphinha','BR','НП',90,'secondstriker']
 ];
 const staticPacks=Object.freeze({
  starter:definition('starter','Стартовый','Starter',0,4,{bronze:.7,silver:.3},{once:true}),
  bronze:definition('bronze','Бронзовый','Bronze',90,3,{bronze:.72,silver:.28}),
  silver:definition('silver','Серебряный','Silver',180,3,{bronze:.10,silver:.72,gold:.18}),
  gold:definition('gold','Золотой','Gold',380,3,{silver:.23,gold:.62,elite:.15}),
  promo:definition('promo','Охота за иконой','Chase the Icon',720,3,{gold:.624,elite:.27,promo:.105,icon:.001}),
  night:seriesPack('night',580,{silver:.10,gold:.59,elite:.19,promo:.12}),
  ember:seriesPack('ember',680,{gold:.58,elite:.25,promo:.17}),
  aurora:seriesPack('aurora',780,{gold:.52,elite:.26,promo:.22}),
  scouting:definition('scouting','Пак скаута','Scouting Pack',260,6,{bronze:.42,silver:.48,gold:.10}),
  elite:definition('elite','Элитный','Elite Pack',940,4,{gold:.53,elite:.42,promo:.05}),
  bronzePlus:definition('bronzePlus','Бронзовый плюс','Bronze Plus',160,5,{bronze:.74,silver:.25,gold:.01}),
  silverPlus:definition('silverPlus','Серебряный плюс','Silver Plus',315,5,{silver:.72,gold:.26,elite:.02}),
  goldPrime:definition('goldPrime','Премиум-золото','Gold Prime',650,5,{gold:.74,elite:.24,promo:.02}),
  scouting72:definition('scouting72','Скаутинг 72–86','Scouting 72–86',415,5,{'72–76':.57,'77–82':.34,'83–86':.09},{ratingPack:true}),
  rated84:definition('rated84','Игроки 84–95','Players 84–95',895,4,{'84–87':.57,'88–91':.35,'92–95':.08},{ratingPack:true}),
  rated88:definition('rated88','Элитный резерв 88–96','Elite Reserves 88–96',1280,4,{'88–91':.71,'92–93':.25,'94–96':.04},{ratingPack:true}),
  keepers:definition('keepers','Вратарская школа','Goalkeeper Academy',530,4,{silver:.45,gold:.40,elite:.15},{role:'ВР',roleName:'Только вратари',roleNameEn:'Goalkeepers only'}),
  bulk50:bulkPack(50,2900,.230,.025,.0028,.00030,.00002),
  bulk60:bulkPack(60,3450,.244,.029,.0031,.00036,.00003),
  bulk70:bulkPack(70,4050,.252,.037,.0038,.00045,.00004),
  bulk100:bulkPack(100,5600,.270,.043,.0045,.00055,.00006),
  worldStars:definition('worldStars','Мировые звёзды','World Stars',1850,1,{'84–87':.20,'88–91':.72,'92–94':.08},
   {ratingPack:true,realOnly:true,color:'#67c9eb',tone:'world-stars'})
 });
 function dailyPack(date=new Date()){
  const timestamp=+new Date(date), day=Math.floor((Number.isFinite(timestamp)?timestamp:Date.now())/86400000);
  const rotation=['night','ember','aurora'];
  const choice=staticPacks[rotation[(day%rotation.length+rotation.length)%rotation.length]];
  return Object.freeze({...choice,id:'daily',name:'Пак дня · '+choice.name,nameEn:'Daily Pack · '+choice.nameEn,
   price:Math.round(choice.price*.76/5)*5, sourceId:choice.id,utcKey:new Date(day*86400000).toISOString().slice(0,10),
   endsAt:new Date((day+1)*86400000).toISOString()});
 }
 const packs=Object.freeze({...staticPacks,get daily(){return dailyPack();}});
 function getPack(id,date){return id==='daily'?dailyPack(date):Object.hasOwn(staticPacks,id)?staticPacks[id]:null;}
 const given=['Артём','Карл','Жоау','Лео','Идрис','Арно','Айден','Робин','Саша','Крис','Максим','Омар','Юсуф','Егор','Чхве','Фабиан','Гриша','Мэйсон','Ману','Аарон','Артус','Пепе','Ноэль','Саид','Томас','Тимур','Вилли','Марк','Франсис','Хуго','Семён','Денис','Анри'];
 const surnames=['Ким','Санти','Рей','Уинтер','Андерс','Бенуа','Навас','Стейн','Харт','Роса','Марич','Вега','Воронов','Вейл','Дорн','Сильва','Чжан','Край','Хаддад','Карим','Карлсен','Леруа','Фонт','Ромеро','Чен','Ортега','Норин','Бланко','Круз','Роллан','Марин'];
 const extraGiven=given.concat(['Мирон','Теодор','Артур','Борис','Адам','Филип','Ленни','Эмиль','Хотаро','Джулиан','Данте','Рашид','Амир','Венсан','Марсель','Нико','Лукас','Рами','Пабло','Серхио','Диего','Лука','Маркос','Иван','Пьер','Мика','Рауль','Юрий','Ринат','Феликс','Леннарт','Патрик','Дамир','Акира','Том','Такуми','Густав','Лоран','Нилан','Али']);
 const extraSurnames=surnames.concat(['Аш','Бруно','Келлер','Грей','Винчи','Бриан','Мацуда','Даль','Сото','Дуарте','Солер','Грант','Рейд','Тан','Брук','Бек','Рот','Ларссон','Штайнер','Деккер','Моретти','Таварес','Тернер','Норден','Фрост','Лауд','Фигероа','Вук','Осава','Нэш','Дельгадо','Баррос','Нова','Мостовой','Куросава','Белов','Саари','Коста','Раск','Волдан']);
 const archetypes=Object.freeze({
  'ВР':[
   {id:'shotstopper',name:'Реакция на линии',nameEn:'Shot stopper',bias:[10,5,-11,13,-13,-4],height:4},
   {id:'sweeper',name:'Вратарь-либеро',nameEn:'Sweeper keeper',bias:[-3,-8,6,3,14,-4],height:-5},
   {id:'safepair',name:'Надёжные руки',nameEn:'Safe hands',bias:[1,15,-9,2,-14,5],height:3},
   {id:'distributor',name:'Розыгрыш от ворот',nameEn:'Distributor',bias:[-6,1,16,-7,7,-11],height:-3}
  ],
  'ЗЩ':[
   {id:'enforcer',name:'Стоппер',nameEn:'Stopper',bias:[-9,-6,-12,16,-5,16],height:6,build:.08},
   {id:'ballplayer',name:'Начинает атаки',nameEn:'Ball-playing defender',bias:[-6,1,-7,9,13,-10],height:0},
   {id:'fullback',name:'Латераль',nameEn:'Wing-back',bias:[14,8,-12,7,3,-20],height:-5,build:-.06},
   {id:'reader',name:'Читает игру',nameEn:'Interceptor',bias:[3,-7,-15,19,3,-3],height:-1}
  ],
  'ПЗ':[
   {id:'orchestrator',name:'Диспетчер',nameEn:'Playmaker',bias:[-7,7,-1,-8,19,-10],height:-3},
   {id:'engine',name:'Мотор',nameEn:'Box-to-box',bias:[6,-3,-5,2,-2,2],height:2,build:.05},
   {id:'artist',name:'Мастер дриблинга',nameEn:'Dribble artist',bias:[9,17,5,-16,3,-18],height:-5,build:-.08},
   {id:'anchor',name:'Опорник',nameEn:'Holding midfielder',bias:[-5,-4,-12,12,4,5],height:5}
  ],
  'НП':[
   {id:'poacher',name:'Завершитель',nameEn:'Poacher',bias:[7,4,17,-20,-7,-1],height:0},
   {id:'speedster',name:'Рывок за спину',nameEn:'Speedster',bias:[20,10,3,-18,-9,-6],height:-6,build:-.08},
   {id:'target',name:'Столб',nameEn:'Target forward',bias:[-11,-9,13,-7,-2,16],height:7,build:.09},
   {id:'secondstriker',name:'Второй форвард',nameEn:'Second striker',bias:[3,9,5,-16,10,-11],height:-1}
  ]
 });
 function academyProfile(id,name,role,rate,index){
  const special=archetypes[role][pick(id,'archetype',archetypes[role].length)];
  const gem=rate<=76&&pick(id,'gem',7)===0&&['speedster','fullback','artist','shotstopper','orchestrator'].includes(special.id);
  const kp=role==='ВР', keys=kp?keeperKeys:statKeys;
  const biases=special.bias.map((d,i)=>d+(gem&&(d===Math.max(...special.bias)||i===0&&!kp)?13:0));
  const stats=Object.fromEntries(keys.map((k,i)=>[k,bounded(rate+biases[i]+pick(id,'flair-'+k,13)-6,1,99)]));
  const t=traits[role],height=t.height+pick(id,'registry-height',18)+special.height;
  return {id,name,role,rate,height,build:t.build+(pick(id,'registry-build',23)-11)/100+(special.build||0),archetype:special.id,
   archetypeName:special.name,archetypeNameEn:special.nameEn,
   ...(gem?{gem:true}:{}),
   ...(index%13===0&&special.id!=='target'?{weak:3+pick(id,'gemweak',3)}:{}),
   ...(kp?{gk:stats}:stats)};
 }
 function make(card,tier){
  const theme=tier==='promo'&&(series[card.seriesId]||edition(card.series));
  return profile({...card,tier,rarity:ruTier[tier],rarityEn:enTier[tier],
   ...(theme?{seriesId:theme.id,seriesColor:theme.color,seriesTone:theme.tone}:{})},card.rate);
 }
 const realPlayers=Object.freeze(realPlayerRows.map(([slug,name,nameEn,nation,role,rate,style],i)=>{
  const id='real-'+slug, card=academyProfile(id,name,role,rate,i);
  const archetype=archetypes[role].find(x=>x.id===style);
  const group=role==='ВР'?keeperKeys:statKeys;
  const values=archetype?Object.fromEntries(group.map((key,j)=>[key,bounded(rate+archetype.bias[j]+pick(id,'world-form:'+key,9)-4,1,99)])):{};
  return Object.freeze(make({...card,...(role==='ВР'?{gk:values}:values),id,name,nameEn,nation,role,rate,real:true,
   series:'Мировые звёзды',seriesEn:'World Stars',seriesTone:'world-stars',seriesColor:'#67c9eb',
   archetype:archetype?.id||card.archetype,archetypeName:archetype?.name||card.archetypeName,
   archetypeNameEn:archetype?.nameEn||card.archetypeNameEn},rate>=88?'elite':'gold'));
 }));
 function extend(original=[]){
  const base=original.map(c=>make(c,tierFor[c.rarity]||c.tier||'gold')),used=new Set(base.map(c=>c.name));
  const counts={bronze:28,silver:28,gold:24,elite:14};
  const minima={bronze:53,silver:68,gold:80,elite:88},spans={bronze:15,silver:12,gold:8,elite:7};
  for(const [tier,count] of Object.entries(counts))for(let i=0;i<count;i++){
   const id=tier+'-'+String(i+1).padStart(2,'0');
   let n=0,name='';
   do {name=given[pick(id,'name'+n,given.length)]+' '+surnames[pick(id,'surname'+n,surnames.length)];n++;}
   while(used.has(name)&&n<=50);
   if(used.has(name))name+=' '+(i+1);
   used.add(name);
   base.push(make({id,name,role:roles[(i+(tier==='silver'?1:0))%4],rate:minima[tier]+pick(id,'rate',spans[tier])},tier));
  }
  const eligible=base.filter(c=>c.tier==='gold'||c.tier==='elite'),selected=eligible.filter((_,i)=>i%4===0).slice(0,12);
  for(const baseCard of selected){
   const boost=baseCard.tier==='elite'?3:7;
   const boosted=Object.fromEntries(statKeys.map(s=>[s,Math.min(99,baseCard[s]+boost)]));
   const boostedStars=['skills','weak'].map(s=>Math.min(5,baseCard[s]+1));
   base.push(make({...baseCard,...boosted,id:'night-'+baseCard.id,baseId:baseCard.id,
    rate:Math.min(97,baseCard.rate+boost),skills:boostedStars[0],weak:boostedStars[1],
    series:'Ночная лига',seriesEn:'Night Series'},'promo'));
  }
  const legend=base.find(c=>c.id==='e1')||eligible.find(c=>c.role==='НП')||eligible[0];
  const legendBoost=Object.fromEntries(statKeys.map(s=>[s,Math.min(99,legend[s]+12)]));
  base.push(make({...legend,...legendBoost,id:'icon-'+legend.id,baseId:legend.id,rate:99,skills:5,weak:5,
   series:'Икона лиги',seriesEn:'League Icon',chase:true},'promo'));
  // Keep the entire earlier generation above untouched, including its order
  // and name de-duplication, so existing saved players keep their identity.
  const expansion={
   bronze:{count:33,first:29,min:49,span:19},
   silver:{count:31,first:29,min:67,span:13},
   gold:{count:29,first:25,min:79,span:10},
   elite:{count:24,first:15,min:88,span:9}
  };
  const academy=[];
  for(const [tier,{count,first,min,span}] of Object.entries(expansion))for(let i=0;i<count;i++){
   const id=tier+'-'+String(first+i).padStart(2,'0');
   let n=0,name='';
   do {name=given[pick(id,'new-name'+n,given.length)]+' '+surnames[pick(id,'new-surname'+n,surnames.length)];n++;}
   while(used.has(name)&&n<=80);
   if(used.has(name))name+=' '+(first+i);
   used.add(name);
   const person=make({id,name,role:roles[(i+(tier==='bronze'?0:1))%4],rate:min+pick(id,'academyrate',span)},tier);
   const specialty=person.role==='ВР'?['defense','pass']:person.role==='ЗЩ'?['physical','defense']:person.role==='ПЗ'?['pass','dribble']:['shot','pace'];
   const k=specialty[pick(id,'specialist',specialty.length)], adjustment=3+pick(id,'boost',5);
   person[k]=Math.min(99,person[k]+adjustment);
   const tuned=make(person,tier);base.push(tuned);if(tier==='gold'||tier==='elite')academy.push(tuned);
  }
  for(const [i,c] of academy.filter((_,i)=>i%4===0).entries()){
   const defenseTheme=c.role==='ВР'||c.role==='ЗЩ',style=i%2===0?'street':'captain';
   const peaks=defenseTheme?['defense','physical']:style==='street'?['dribble','pace']:['pass','shot'];
   const boosted=Object.fromEntries(statKeys.map(s=>[s,Math.min(99,c[s]+(peaks.includes(s)?9:4))]));
   base.push(make({...c,...boosted,id:style+'-'+c.id,baseId:c.id,rate:Math.min(98,c.rate+(c.tier==='gold'?8:4)),
    skills:Math.min(5,c.skills+(defenseTheme?0:1)),weak:Math.min(5,c.weak+1),
    series:style==='street'?'Уличные звёзды':'Капитанская серия',
    seriesEn:style==='street'?'Street Stars':'Captain Series'},'promo'));
  }
  // Append generation three after legacy cards; do not resize the arrays or
  // change generation order used to assign their saved names.
  const pyramid={
   bronze:{count:427,first:62,min:49,span:19},
   silver:{count:475,first:60,min:67,span:13},
   gold:{count:514,first:54,min:79,span:10},
   elite:{count:346,first:39,min:88,span:9}
  };
  const promoCandidates=[];
  for(const [tier,{count,first,min,span}] of Object.entries(pyramid))for(let i=0;i<count;i++){
   const id=tier+'-'+String(first+i).padStart(3,'0'),role=roles[(i+(tier==='bronze'?1:0))%4];
   let attempt=0,name='';
   do {name=extraGiven[pick(id,'future-first'+attempt,extraGiven.length)]+' '+extraSurnames[pick(id,'future-last'+attempt,extraSurnames.length)];attempt++;}
   while(used.has(name)&&attempt<=256);
   if(used.has(name))name+=' '+(first+i);
   used.add(name);
   const person=make(academyProfile(id,name,role,min+pick(id,'registry-rate',span),i),tier);
   base.push(person);if(person.tier==='gold'||person.tier==='elite')promoCandidates.push(person);
  }
  for(const [theme,slot] of [['night',0],['ember',1],['aurora',2]])for(const role of roles){
   const bunch=promoCandidates.filter(c=>c.role===role&&c.rate>=81&&pick(c.id,'special-event',3)===slot)
    .sort((a,b)=>pick(a.id,theme+'-appearance',2147483647)-pick(b.id,theme+'-appearance',2147483647)).slice(0,14);
   for(const c of bunch){
    const focus={night:['defense','pass','physical'],ember:['pace','shot','physical'],aurora:['dribble','pace','pass']}[theme];
    const gkFocus={night:['handling','positioning'],ember:['diving','reflexes'],aurora:['kicking','speed']}[theme];
    const target=Math.min(98,c.rate+(c.tier==='gold'?7:4));
    const boosts=Object.fromEntries(statKeys.map(k=>[k,Math.min(99,c[k]+(focus.includes(k)?10:3))]));
    const mag=c.gk?{gk:Object.fromEntries(keeperKeys.map(k=>[k,Math.min(99,c.gk[k]+(gkFocus.includes(k)?11:3))]))}:{};
    base.push(make({...c,...boosts,...mag,id:theme+'-'+c.id,baseId:c.id,rate:target,seriesId:theme,
     series:series[theme].name,seriesEn:series[theme].nameEn,skills:Math.min(5,c.skills+(theme==='aurora'?1:0)),weak:Math.min(5,c.weak+1)},'promo'));
   }
  }
  return [...base,...realPlayers];
 }
 function roll(rng){
  const x=Number(rng());
  return Number.isFinite(x)?clamp(x,0,1-Number.EPSILON):0;
 }
 function pickTier(odds,value){
  let sum=0;
  for(const [tier,n] of Object.entries(odds)){sum+=n;if(value<sum)return tier;}
  return Object.keys(odds).at(-1);
 }
 function openPack(state,kind,cards,rng=Math.random,date){
  const p=getPack(kind,date);
  if(!p||!Array.isArray(state?.owned)||!Number.isFinite(state.coins)||state.coins<p.price||p.once&&state.freePack)return null;
  const pools=Object.fromEntries(Object.keys(p.odds).map(t=>{
   const range=ratingBands[t];
   return [t,cards.filter(c=>{
    if(Boolean(p.realOnly)!==Boolean(c.real))return false;
    if(p.role&&c.role!==p.role)return false;
    if(range)return c.tier!=='promo'&&!c.chase&&c.rate>=range[0]&&c.rate<=range[1];
    if(t==='icon')return c.chase===true;
    return c.tier===t&&!c.chase&&(t!=='promo'||!p.series||c.seriesId===p.series);
   })];
  }));
  if(Object.keys(p.odds).some(t=>pools[t].length===0))return null;
  const got=[],owned=new Set(state.owned),seen=new Set(),available=Object.fromEntries(Object.entries(pools).map(([k,v])=>[k,v.slice()]));
  for(let i=0;i<p.count;i++){
   const tier=pickTier(p.odds,roll(rng)),pool=pools[tier],remaining=available[tier];
   const next=roll(rng),card=remaining.length?remaining.splice(Math.floor(next*remaining.length),1)[0]:pool[Math.floor(next*pool.length)];
   // Card selection within a band is without replacement until that band
   // runs out (possible for the single-icon pool), but band odds never move.
   got.push({card,duplicate:owned.has(card.id)||seen.has(card.id)});
   seen.add(card.id);
  }
  state.coins-=p.price;
  if(p.once)state.freePack=true;
  let refund=0;
  for(const {card,duplicate} of got)if(duplicate)refund+=25;else state.owned.push(card.id);
  state.coins+=refund;
  return got;
 }
 const challenges=Object.freeze(Object.fromEntries([
  {id:'bronze',name:'Открытие сезона',nameEn:'Season Kickoff',description:'Обменяй 4 бронзовых карточки на серебряного игрока.',descriptionEn:'Exchange 4 bronze cards for a silver player.',count:4,tiers:['bronze'],rewardTier:'silver'},
  {id:'silver',name:'Вторая лига',nameEn:'Second Division',description:'Обменяй 6 серебряных карточек на золотого игрока.',descriptionEn:'Exchange 6 silver cards for a gold player.',count:6,tiers:['silver'],rewardTier:'gold'},
  {id:'gold',name:'Золотой состав',nameEn:'Golden Lineup',description:'Обменяй 7 золотых карточек на элитного игрока.',descriptionEn:'Exchange 7 gold cards for an elite player.',count:7,tiers:['gold'],rewardTier:'elite'},
  {id:'elite',name:'Ночной финал',nameEn:'Night Final',description:'Обменяй 5 элитных карточек на промо-игрока. Икона 99 не входит в награду.',descriptionEn:'Exchange 5 elite cards for a promo player. The 99 Icon is not in this reward.',count:5,tiers:['elite'],rewardTier:'promo'},
  {id:'special',name:'Сухой матч',nameEn:'Clean Sheet',description:'Обменяй 2 золотых или элитных вратарей и 3 защитников тех же редкостей на промо-защитника или вратаря.',descriptionEn:'Exchange 2 gold or elite goalkeepers and 3 defenders of those tiers for a promo keeper or defender.',count:5,tiers:['gold','elite'],roles:['ВР','ЗЩ'],roleCounts:{'ВР':2,'ЗЩ':3},rewardTier:'promo',rewardRoles:['ВР','ЗЩ'],choose:chosen=>chosen.filter(c=>c.role==='ВР').length===2},
  {id:'classic',name:'Классический обмен',nameEn:'Classic Exchange',description:'Обменяй любые 10 бронзовых и серебряных карточек на золотую.',descriptionEn:'Exchange any 10 bronze and silver cards for a gold player.',count:10,tiers:['bronze','silver'],rewardTier:'gold'}
 ].map(c=>[c.id,Object.freeze({...c,tiers:Object.freeze(c.tiers),eligible:c2=>!!c2&&c.tiers.includes(c2.tier)&&(!c.roles||c.roles.includes(c2.role))})])));
 const protectedIds=state=>new Set(['slots','streetSlots','sevenSlots','clubBench'].flatMap(k=>Array.isArray(state[k])?state[k]:[]));
 function isChallengeEligible(state,id,card){
  const c=Object.hasOwn(challenges,id)?challenges[id]:null;
  return !!(c&&c.eligible(card)&&Array.isArray(state?.owned)&&state.owned.includes(card.id)&&!protectedIds(state).has(card.id));
 }
 function exchangeChallenge(state,id,ids,cards,rng=Math.random){
  const challenge=Object.hasOwn(challenges,id)?challenges[id]:null;
  if(!challenge||!Array.isArray(ids)||ids.length!==challenge.count||new Set(ids).size!==ids.length||!Array.isArray(state?.owned)||!Array.isArray(cards))return null;
  const byId=new Map(cards.map(c=>[c.id,c])),selected=ids.map(id=>byId.get(id));
  if(!selected.every(card=>isChallengeEligible(state,id,card))||challenge.choose&&!challenge.choose(selected))return null;
  const reward=cards.filter(c=>c.tier===challenge.rewardTier&&!c.chase&&!c.real&&(!challenge.rewardRoles||challenge.rewardRoles.includes(c.role))),owned=new Set(state.owned);
  const candidates=reward.filter(c=>!owned.has(c.id)),pool=candidates.length?candidates:reward;
  if(!pool.length)return null;
  const card=pool[Math.floor(roll(rng)*pool.length)],used=new Set(ids);
  state.owned=state.owned.filter(id=>!used.has(id));
  if(!state.owned.includes(card.id))state.owned.push(card.id);
  else if(Number.isFinite(state.coins))state.coins+=25;
  return card;
 }
 function exchange(state,ids,cards,rng=Math.random){return exchangeChallenge(state,'classic',ids,cards,rng);}
 const code='LIGA-TEST',testCoins=6500,promoCodes=Object.freeze({
  [code]:testCoins,'LIGA-KICKOFF':2500,'LIGA-STREET':5000,'LIGA-NIGHT':10000,
  'LIGA-START8':1500,'LIGA-CLUB8':2400,'LIGA-SUMMIT8':3600,'LIGA-SCOUT':12000,'LIGA-EMBER':18000,'LIGA-AURORA':24000
 });
 function redeem(state,value){
  const cleaned=String(value||'').trim().toUpperCase();
  if(!Object.hasOwn(promoCodes,cleaned)||!Number.isFinite(state?.coins)||(cleaned===code&&state.testRedeemed))return false;
  const already=Array.isArray(state.redeemedCodes)?state.redeemedCodes.filter(c=>Object.hasOwn(promoCodes,c)):[];
  if(already.includes(cleaned))return false;
  state.redeemedCodes=[...new Set(already),cleaned];if(cleaned===code)state.testRedeemed=true;
  state.coins+=promoCodes[cleaned];return true;
 }
 return Object.freeze({profile,statKeys,keeperKeys,rating,roleFit,onRole,detailGroups,detailedStats,detailValue,summarizeDetails,ratingFromDetails,bench,extend,realPlayers,realPlayersSource,realPlayersSources,nations,nationInfo,nationLabel,series,packs,getPack,dailyPack,ratingBands,oddsLabel,openPack,challenges,exchangeChallenge,isChallengeEligible,exchange,redeem,promoCodes,code,testCoins,roles,translit});
});
