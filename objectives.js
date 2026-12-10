(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LigaObjectives=api;})(globalThis,function(){
'use strict';
const spec=[
 ['debut','games',1,'Первый свисток','First whistle','Заверши матч','Finish a match','coins',350],
 ['score5','goals',5,'Пять в сетке','Five in the net','Забей 5 голов','Score 5 goals','pack',3],
 ['score25','goals',25,'Бомбардир','Goalscorer','Забей 25 голов','Score 25 goals','coins',2500],
 ['long2','long',2,'Издалека','From downtown','Забей 2 гола ударом из-за штрафной','Score twice from outside the box','pack',3],
 ['pass3','assisted',3,'Командная игра','Team play','Забей 3 гола в течение 5 секунд после передачи партнёра','Score 3 goals within 5 seconds of a teammate’s pass','coins',950],
 ['hat2','hats',2,'Два хет-трика','Hat-trick hero','Дважды забей 3 гола одним игроком за матч','Record a hat-trick in 2 matches','pack',3],
 ['win5','wins',5,'Победная серия','Winning ways','Выиграй 5 матчей','Win 5 matches','coins',1800],
 ['street4','street',4,'Король двора','Street royalty','Выиграй 4 матча в формате 3 × 3','Win 4 matches in 3-a-side','pack',3],
 ['clean3','clean',3,'Под замком','Under lock and key','Трижды выиграй, не пропустив ни одного гола','Win 3 matches without conceding','coins',1900],
 ['legend','goals',50,'Легенда трибун','Terrace legend','Забей 50 голов','Score 50 goals','player',1]
];
const tasks=Object.freeze(spec.map(([id,key,need,ru,en,desc,descEn,kind,amount])=>Object.freeze({id,key,need,ru,en,desc,descEn,kind,amount})));
const newKeys=['long','assisted','hats','street','clean'];
function load(v){const counts=Object.fromEntries(newKeys.map(k=>[k,Number.isFinite(v?.counts?.[k])?Math.floor(Math.min(1e8,Math.max(0,v.counts[k]))):0]));return {counts,claimed:Array.isArray(v?.claimed)?[...new Set(v.claimed.filter(k=>tasks.some(t=>t.id===k)))]:[]};}
const progress=(s,t)=>s.stats[t.key]??s.objectives.counts[t.key]??0;
function goal(m,side,ball){
 const shot=ball.goalShot;
 if(side!==0||ball.flight!=='shot'||shot?.side!==0)return;
 const e=m.goalLedger; e.long+=Number(shot.long);e.assisted+=Number(shot.assisted);
 e.scorers[shot.id]=(e.scorers[shot.id]||0)+1;
}
function record(s,m){
 const d=m.goalLedger||{},c=s.objectives.counts;
 c.long+=d.long||0;c.assisted+=d.assisted||0;c.hats+=Number(Object.values(d.scorers||{}).some(n=>n>=3));
 c.street+=Number(m.n===3&&m.score[0]>m.score[1]);c.clean+=Number(m.score[0]>m.score[1]&&m.score[1]===0);
}
const bands={score5:[[68,74],[74,79],[75,82]],long2:[[75,81],[78,84],[83,90]],hat2:[[78,84],[83,89],[87,93]],street4:[[74,81],[80,85],[84,91]]};
function claim(s,id,cards,rng=Math.random){
 const t=tasks.find(x=>x.id===id);
 if(!t||s.objectives.claimed.includes(id)||progress(s,t)<t.need)return null;
 const revealed=[];
 if(t.kind==='player'){const card=cards.find(c=>c.id==='objective-terrace-legend');if(!card)return null;revealed.push(card);}
 if(t.kind==='pack'){
  for(const [lo,hi] of bands[id]){const pool=cards.filter(c=>c.rate>=lo&&c.rate<=hi&&!c.rewardOnly&&!c.chase&&!revealed.includes(c));if(!pool.length)return null;revealed.push(pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))]);}
 }
 s.objectives.claimed.push(id);if(t.kind==='coins')s.coins+=t.amount;
 return {coins:t.kind==='coins'?t.amount:0,cards:revealed.map(card=>{const duplicate=s.owned.includes(card.id);if(duplicate)s.coins+=25;else s.owned.push(card.id);return {card,duplicate};})};
}
return Object.freeze({tasks,bands,load,progress,goal,record,claim});
});
