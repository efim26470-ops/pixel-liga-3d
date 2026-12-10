(function(root,factory){
 const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;
 else root.LigaControls=value;
})(globalThis,function(){
 'use strict';
 const added=new Set(['cross','through','slide']);
 const key='pixel-liga.controls.v1';
 const actions=Object.freeze({
  up:'Вверх',down:'Вниз',left:'Влево',right:'Вправо',pass:'Пас / отбор',
  shot:'Удар',cross:'Навес',through:'Пас вразрез',slide:'Подкат',run:'Рывок',switch:'Смена игрока',pause:'Пауза'
 });
 const defaults=Object.freeze(Object.fromEntries(Object.entries({
  up:['KeyW','ArrowUp'],down:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],
  right:['KeyD','ArrowRight'],pass:['KeyJ'],shot:['KeyK'],cross:['KeyO'],through:['KeyI'],slide:['KeyU'],run:['KeyL','ShiftLeft','ShiftRight'],
  switch:['Space'],pause:['Escape']
 }).map(([action,codes])=>[action,Object.freeze(codes)])));
 const allowed=c=>typeof c==='string'&&/^(Key[A-Z]|Digit[0-9]|Numpad(?:[0-9]|Add|Subtract|Multiply|Divide|Decimal|Enter)|Arrow(?:Up|Down|Left|Right)|Shift(?:Left|Right)|Space|Enter|Escape|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash)$/.test(c);
 const label=c=>({Space:'Пробел',Escape:'Esc',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'Левый Shift',ShiftRight:'Правый Shift',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Backquote:'`',Comma:',',Period:'.',Slash:'/'})[c]??c.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ');
 const fresh=()=>Object.fromEntries(Object.entries(defaults).map(([a,ks])=>[a,[...ks]]));
 const owner=(map,code)=>Object.keys(actions).find(a=>map[a].includes(code));
 function set(map,action,code){
  if(!Object.hasOwn(actions,action)||!allowed(code))return {error:'Эту клавишу нельзя назначить.'};
  const other=owner(map,code);
  if(other&&other!==action)return {error:'Клавиша уже назначена: '+actions[other]+'.'};
  return {map:{...map,[action]:[code]}};
 }
 function load(raw){
  const map=fresh();let data;
  try{data=JSON.parse(raw);}catch{return map;}
  if(!data||typeof data!=='object')return map;
  const used=new Set();
  // Choose valid replacements first, then fill unmodified actions with their defaults.
  const proposals={};
  for(const a of Object.keys(actions)){
   const v=data[a];
   if(Array.isArray(v)&&v.length===1&&allowed(v[0]))proposals[a]=v[0];
  }
  for(const a of Object.keys(actions)){
   const candidate=proposals[a];
   if(!candidate)continue;
   const defaultOwner=owner(defaults,candidate);
   if(defaultOwner&&defaultOwner!==a&&!proposals[defaultOwner]&&!added.has(defaultOwner))continue;
   if(used.has(candidate))continue;
   map[a]=[candidate];used.add(candidate);
  }
  // A pre-upgrade custom key takes precedence over a newly introduced default.
  for(const a of added)if(!proposals[a]&&map[a].some(k=>used.has(k))){
   const all=new Set(Object.entries(map).filter(([b])=>a!==b).flatMap(([,ks])=>ks));
   const replacement=['Digit1','Digit2','Digit3','KeyB','KeyN','KeyM'].find(k=>!all.has(k));
   if(replacement)map[a]=[replacement];
  }
  // Reject malformed saves rather than risking duplicate bindings or unreachable actions.
  return new Set(Object.values(map).flat()).size===Object.values(map).flat().length?map:fresh();
 }
 return Object.freeze({key,actions,fresh,label,owner,load,set});
});
