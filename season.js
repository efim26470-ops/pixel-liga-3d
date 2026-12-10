(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LigaSeason=api;})(globalThis,function(){
'use strict';
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const rounds=Object.freeze([{diff:1,rate:73},{diff:2,rate:78},{diff:3,rate:83},{diff:4,rate:88},{diff:5,rate:92}].map(Object.freeze));
const ids=Object.freeze(['summit-stopper','summit-anchor','summit-striker']);
function load(v){const step=Number.isInteger(v?.step)?clamp(v.step,0,5):0;return {step,active:step<5&&v?.active===true,available:v?.available===true,won:Number.isInteger(v?.won)?clamp(v.won,0,1e6):0,claimed:v?.claimed===true};}
function enter(s){if(s.summit.active)return false;s.summit.step=0;s.summit.active=true;return true;}
function advance(s,m){
 const d=s.summit;if(!d.active||m.mode!=='summit'||m.cfg?.summitRound!==d.step||!m.ended||m.abandoned||m.summitSettled)return null;
 m.summitSettled=true;
 if(m.score[0]<=m.score[1]){d.active=false;return 'out';}
 if(++d.step<rounds.length)return 'next';
 d.active=false;d.won++;if(!d.claimed)d.available=true;return 'win';
}
function collect(s,cards){
 const d=s.summit;if(!d.available||d.claimed)return null;
 const pack=ids.map(id=>cards.find(c=>c.id===id));if(pack.some(x=>!x))return null;
 d.available=false;d.claimed=true;
 for(const c of pack)if(!s.owned.includes(c.id))s.owned.push(c.id);return pack;
}
function strength(profiles){return profiles.reduce((sum,c)=>sum+(c?.rate||68),0)/Math.max(1,profiles.length);}
function opponents(cards,roles,target,key=0){
 const used=new Set();
 return roles.map((role,i)=>{
  const candidates=cards.filter(c=>!c.rewardOnly&&!c.chase&&c.role===role&&!used.has(c.baseId||c.id));
  candidates.sort((a,b)=>Math.abs(a.rate-target)-Math.abs(b.rate-target));
  const next=candidates[((key+17)*19+i*11)%Math.min(18,candidates.length)];if(next)used.add(next.baseId||next.id);return next?.id||null;
 });
}
function tuned(p,isClub){
 if(!isClub)return p;
 const soft=(n,limit=84)=>n>limit?limit+(n-limit)*.58:n;
 const keys=['pace','shot','pass','dribble','defense','physical'],s={...p};
 for(const k of keys)s[k]=soft(p[k]);
 if(p.gk)s.gk=Object.fromEntries(Object.entries(p.gk).map(([k,v])=>[k,soft(v,87)]));return s;
}
return Object.freeze({rounds,ids,load,enter,advance,collect,strength,opponents,tuned});
});
