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
 const ruTier={bronze:'Бронза',silver:'Серебро',gold:'Золото',elite:'Элита',promo:'Промо'};
 const enTier={bronze:'Bronze',silver:'Silver',gold:'Gold',elite:'Elite',promo:'Promo'};
 const tierFor={Бронза:'bronze',Серебро:'silver',Золото:'gold',Элита:'elite',Промо:'promo'};
 const roles=['ВР','ЗЩ','ПЗ','НП'];
 const roleAlt={GK:'ВР',DEF:'ЗЩ',MID:'ПЗ',ATT:'НП',FW:'НП',ST:'НП',DF:'ЗЩ',MF:'ПЗ',CB:'ЗЩ',CM:'ПЗ'};
 const letters={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
 const translit=name=>String(name||'').replace(/[а-яё]/gi,c=>{const s=letters[c.toLowerCase()];return s&&c===c.toUpperCase()?s[0].toUpperCase()+s.slice(1):s;});
 const bootsPalette=['#f5f3e8','#28262a','#f7a868','#dd3f64','#98dec7','#a4aaff','#ffce46','#62a5f8','#cf70e0','#c8eb5c'];
 const traits={
  'ВР':{height:185,build:1.04,pace:-10,dribble:-12,shot:-23,defense:10,pass:-6,physical:5},
  'ЗЩ':{height:179,build:1.03,pace:-3,dribble:-7,shot:-12,defense:8,pass:-1,physical:7},
  'ПЗ':{height:172,build:.94,pace:1,dribble:7,shot:0,defense:-4,pass:8,physical:-4},
  'НП':{height:173,build:.97,pace:6,dribble:5,shot:8,defense:-10,pass:-2,physical:1}
 };
 function profile(card={}){
  const key=String(card.baseId||card.id||card.name||'liga'),role=roleAlt[card.role]||card.role||'ПЗ',t=traits[role]||traits['ПЗ'];
  const rate=bounded(Number.isFinite(card.rate)?card.rate:75,1,99);
  const height=bounded(Number.isFinite(card.height)?card.height:t.height+pick(key,'height',19),158,207);
  const buildRaw=t.build+(pick(key,'mass',29)-14)/100+(height-180)*.0015;
  const build=Number(clamp(Number.isFinite(card.build)?card.build:buildRaw,.83,1.22).toFixed(2));
  const get=(k,mod=0)=>bounded(Number.isFinite(card[k])?card[k]:rate+t[k]+pick(key,k,17)-8+mod,1,99);
  const stars=(k,d)=>bounded(Number.isFinite(card[k])?card[k]:d,1,5);
  return {...card,role,rate,height,build,nameEn:card.nameEn||translit(card.name),
   foot:card.foot==='L'||card.foot==='R'?card.foot:pick(key,'foot',10)<3?'L':'R',
   skills:stars('skills',2+pick(key,'skills',3)+(rate>85?1:0)-(role==='ВР'?1:0)),
   weak:stars('weak',2+pick(key,'weak',3)+(rate>86?1:0)),
   pace:get('pace',(1.02-build)*17),dribble:get('dribble',(1.02-build)*16),shot:get('shot'),
   defense:get('defense'),pass:get('pass'),physical:get('physical',(build-.95)*24+(height-179)*.13),
   boots:/^#[0-9a-f]{6}$/i.test(card.boots||'')?card.boots:bootsPalette[pick(key,'boots',bootsPalette.length)],
   hair:Number.isFinite(card.hair)?bounded(card.hair,0,5):pick(key,'hair',6)
  };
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
 const packs=Object.freeze({
  starter:Object.freeze({id:'starter',name:'Стартовый',nameEn:'Starter',price:0,count:4,once:true,odds:Object.freeze({bronze:.7,silver:.3})}),
  bronze:Object.freeze({id:'bronze',name:'Бронзовый',nameEn:'Bronze',price:90,count:3,once:false,odds:Object.freeze({bronze:.72,silver:.28})}),
  silver:Object.freeze({id:'silver',name:'Серебряный',nameEn:'Silver',price:180,count:3,once:false,odds:Object.freeze({bronze:.10,silver:.72,gold:.18})}),
  gold:Object.freeze({id:'gold',name:'Золотой',nameEn:'Gold',price:380,count:3,once:false,odds:Object.freeze({silver:.23,gold:.62,elite:.15})}),
  promo:Object.freeze({id:'promo',name:'Ночной промо-набор',nameEn:'Night Series',price:720,count:3,once:false,odds:Object.freeze({gold:.624,elite:.27,promo:.105,icon:.001})})
 });
 const given=['Артём','Карл','Жоау','Лео','Идрис','Арно','Айден','Робин','Саша','Крис','Максим','Омар','Юсуф','Егор','Чхве','Фабиан','Гриша','Мэйсон','Ману','Аарон','Артус','Пепе','Ноэль','Саид','Томас','Тимур','Вилли','Марк','Франсис','Хуго','Семён','Денис','Анри'];
 const surnames=['Ким','Санти','Рей','Уинтер','Андерс','Бенуа','Навас','Стейн','Харт','Роса','Марич','Вега','Воронов','Вейл','Дорн','Сильва','Чжан','Край','Хаддад','Карим','Карлсен','Леруа','Фонт','Ромеро','Чен','Ортега','Норин','Бланко','Круз','Роллан','Марин'];
 function make(card,tier){
  return profile({...card,tier,rarity:ruTier[tier],rarityEn:enTier[tier]});
 }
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
   const boosted=Object.fromEntries(['pace','dribble','shot','defense','pass','physical'].map(s=>[s,Math.min(99,baseCard[s]+boost)]));
   const boostedStars=['skills','weak'].map(s=>Math.min(5,baseCard[s]+1));
   base.push(make({...baseCard,...boosted,id:'night-'+baseCard.id,baseId:baseCard.id,
    rate:Math.min(97,baseCard.rate+boost),skills:boostedStars[0],weak:boostedStars[1],
    series:'Ночная лига',seriesEn:'Night Series'},'promo'));
  }
  const legend=base.find(c=>c.id==='e1')||eligible.find(c=>c.role==='НП')||eligible[0];
  const legendBoost=Object.fromEntries(['pace','dribble','shot','defense','pass','physical'].map(s=>[s,Math.min(99,legend[s]+12)]));
  base.push(make({...legend,...legendBoost,id:'icon-'+legend.id,baseId:legend.id,rate:99,skills:5,weak:5,
   series:'Икона лиги',seriesEn:'League Icon',chase:true},'promo'));
  return base;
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
 function openPack(state,kind,cards,rng=Math.random){
  const p=Object.hasOwn(packs,kind)?packs[kind]:null;
  if(!p||!Array.isArray(state?.owned)||!Number.isFinite(state.coins)||state.coins<p.price||p.once&&state.freePack)return null;
  const pools=Object.fromEntries(['bronze','silver','gold','elite','promo','icon'].map(t=>[t,cards.filter(c=>t==='icon'?c.chase===true:c.tier===t&&!c.chase)]));
  if(Object.keys(p.odds).some(t=>pools[t].length===0))return null;
  const got=[];
  for(let i=0;i<p.count;i++){
   const tier=pickTier(p.odds,roll(rng)),pool=pools[tier];
   const available=pool.filter(c=>!got.some(g=>g.card.id===c.id));
   // The special 99 pool may contain only one player. Repeat rolls of that
   // tiny pool in a single pack count as duplicates and earn the normal refund.
   const draw=available.length?available:pool,card=draw[Math.floor(roll(rng)*draw.length)];
   got.push({card,duplicate:state.owned.includes(card.id)||got.some(g=>g.card.id===card.id)});
  }
  state.coins-=p.price;
  if(p.once)state.freePack=true;
  for(const {card,duplicate} of got)if(duplicate)state.coins+=25;else state.owned.push(card.id);
  return got;
 }
 function exchange(state,ids,cards,rng=Math.random){
  if(!Array.isArray(ids)||ids.length!==10||new Set(ids).size!==10||!Array.isArray(state?.owned))return null;
  const byId=new Map(cards.map(c=>[c.id,c]));
  const equipped=new Set([...(state.slots||[]),...(state.streetSlots||[]),...(state.clubBench||[])]);
  if(ids.some(id=>!state.owned.includes(id)||equipped.has(id)||!['bronze','silver'].includes(byId.get(id)?.tier)))return null;
  const gold=cards.filter(c=>c.tier==='gold'),newGold=gold.filter(c=>!state.owned.includes(c.id)),pool=newGold.length?newGold:gold;
  if(!pool.length)return null;
  const card=pool[Math.floor(roll(rng)*pool.length)],used=new Set(ids);
  state.owned=state.owned.filter(id=>!used.has(id));
  if(!state.owned.includes(card.id))state.owned.push(card.id);
  else if(Number.isFinite(state.coins))state.coins+=25;
  return card;
 }
 const code='LIGA-TEST',testCoins=6500;
 function redeem(state,value){
  if(state?.testRedeemed||String(value||'').trim().toUpperCase()!==code||!Number.isFinite(state?.coins))return false;
  state.testRedeemed=true;state.coins+=testCoins;return true;
 }
 return Object.freeze({profile,bench,extend,packs,openPack,exchange,redeem,code,testCoins,roles,translit});
});
