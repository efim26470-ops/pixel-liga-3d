(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LigaPlayerStats=api;})(globalThis,function(){
'use strict';
const fields=['played','goals','assists'], zero=Object.freeze({played:0,goals:0,assists:0});
const clubModes=new Set(['club','summit']), idPattern=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,80}$/;
const safe=id=>typeof id==='string'&&idPattern.test(id)&&!['constructor','prototype'].includes(id);
function key(p){const id=p?.baseId||p?.personId||p?.id;return safe(id)?id:null;}
function scope(m){return clubModes.has(m.mode)?'club':m.home?.id;}
function load(raw,scopes){
 const out=Object.create(null);
 for(const id of scopes){
  if(!safe(id)||!raw||!Object.hasOwn(raw,id)||!raw[id]||typeof raw[id]!=='object')continue;
  const ledger=Object.create(null);
  for(const [k,v] of Object.entries(raw[id]).slice(0,3500)){
   if(!safe(k)||!v||typeof v!=='object')continue;
   const row=Object.fromEntries(fields.map(f=>[f,Number.isFinite(v[f])?Math.max(0,Math.min(1e8,Math.floor(v[f]))):0]));
   if(row.played)ledger[k]=row;
  }
  out[id]=ledger;
 }
 return out;
}
function read(s,p,scope){const id=key(p);return id&&safe(scope)?s.playerStats?.[scope]?.[id]||zero:zero;}
function record(s,m){
 const team=scope(m);
 if(!safe(team)||!Array.isArray(m.players)||!m.ended||m.abandoned||m.drill||m.mode==='practice')return false;
 const entered=new Set(m.players.filter(p=>p.side===0).map(p=>key(p.native||p.profile)).filter(Boolean));
 const ledger=(s.playerStats??=Object.create(null))[team]??=Object.create(null);
 for(const id of entered){const row=ledger[id]??={...zero}; row.played++;}
 for(const event of m.scoring||[]){
  if(event.side!==0||event.own)continue;
  const scorer=key(event.player), assistant=key(event.assistant);
  if(!entered.has(scorer))continue;
  ledger[scorer].goals++;
  if(assistant!==scorer&&entered.has(assistant))ledger[assistant].assists++;
 }
 return true;
}
return Object.freeze({key,scope,load,read,record});
});
