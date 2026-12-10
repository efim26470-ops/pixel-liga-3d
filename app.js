'use strict';
const M=window.LIGA,$=x=>document.getElementById(x);
let raw=null;try{raw=localStorage.getItem(M.KEY);}catch{}
const state=M.load(raw), C=window.LigaControls;
let keys=C.fresh(), capturing=null;
try{keys=C.load(localStorage.getItem(C.key));}catch{}
function saveKeys(){try{localStorage.setItem(C.key,JSON.stringify(keys));}catch{}}
const keyText=a=>keys[a].map(C.label).join(' / ');
function keyCaps(a){return keys[a].map(k=>'<kbd>'+esc(C.label(k))+'</kbd>').join(' / ');}
function updateHints(){
 $('desktopKeys').innerHTML=['up','down','left','right'].map(keyCaps).join(' · ')+' <span>движение</span> '+[['pass','пас / отбор'],['shot','удержать и отпустить: удар'],['run','рывок'],['switch','сменить игрока']].map(([a,l])=>'<span>'+keyCaps(a)+' '+l+'</span>').join('');
 $('pause').title='Пауза ('+keyText('pause')+')';
}
function controlsPage(){
 return title('Управление','Настрой клавиатуру под себя. Экранные кнопки не меняются.')+
 '<div class="box keysBox"><label class="assist"><span><strong>Помощь управления</strong><small>Игрок идёт навстречу пасу, при защите подбирается ближайший. Удары проще направлять.</small></span><input id="assist" type="checkbox" '+(state.config.assist?'checked':'')+'></label><h2>Клавиатура</h2><p>Нажми на назначение, затем на нужную клавишу. Настройки сохраняются в этом браузере.</p>'+
 Object.entries(C.actions).map(([a,l])=>'<div class="bindRow"><span>'+l+'</span><button type="button" class="outline bindKey" data-bind="'+a+'" aria-label="'+l+': '+esc(keyText(a))+'">'+keyCaps(a)+'</button></div>').join('')+
 '<div class="panelActions"><button type="button" class="outline" id="resetKeys">Сбросить клавиши</button></div></div>';
}
function capture(action){
 capturing=action;
 showDialog('<h2>'+esc(C.actions[action])+'</h2><p>Нажми новую клавишу.</p><p id="keyStatus" role="status"></p>',[['Отмена',()=>{capturing=null;$('page').querySelector('[data-bind="'+action+'"]')?.focus();}]]);
}
const preview=new Liga3D($('preview')), game=new Liga3D($('field'));
let tab='play',m=null,prev=null,previewKey='',lastTick=performance.now(),lastDraw=0,lastHud=0,mode='quick',cup=null,baseConfig=null,shootAt=null,toss,muted=true,audio;
const held=new Set(), touch=new Set();
const fmt=new Intl.NumberFormat('ru-RU'), money=n=>fmt.format(n);
const esc=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
const roles=['ВР','ЗЩ','ЗЩ/ПЗ','ПЗ','НП'];
function save(){try{localStorage.setItem(M.KEY,JSON.stringify(state));}catch{}$('navcoins').textContent=money(state.coins);}
function toast(s){clearTimeout(toss);$('toast').hidden=false;$('toast').textContent=s;toss=setTimeout(()=>$('toast').hidden=true,2400);}
function title(a,b){return '<div class="sectionTitle"><h2>'+esc(a)+'</h2><p>'+esc(b||'')+'</p></div>'}
function options(arr, val, name=x=>x.name){return arr.map((x,i)=>'<option value="'+i+'"'+(i===val?' selected':'')+'>'+esc(name(x))+'</option>').join('');}
function cardHtml(c,desc=''){return '<article class="futcard" data-rarity="'+c.rarity+'"><div class="ovr">'+c.rate+' <span class="role">'+c.role+'</span></div><strong>'+esc(c.name)+'</strong><small>'+esc(desc||c.rarity)+'</small></article>';}
function switchTab(t){
 if(m)quit();tab=t;
 document.querySelectorAll('.nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===t)));
 $('hero').hidden=t!=='play';render();window.scrollTo(0,0);
}
function render(){
 save();
 const p=$('page'),cfg=state.config;
 document.querySelector('.shell').dataset.screen=tab;
 const captions={play:['ПРЯМОЙ ЭФИР',M.stadiums[cfg.stadium].name],squad:['ТАКТИЧЕСКАЯ ЗОНА',M.teams[cfg.home].name+' · '+M.shapes[cfg.shape].name],kit:['ЭКИПИРОВКА',state.kit.club],club:['КЛУБНАЯ ВИТРИНА','Трофеи и коллекция'],settings:['ТРЕНИРОВОЧНЫЙ ЗАЛ','Твой стиль игры']};
 $('sceneType').textContent=captions[tab][0];$('sceneTitle').textContent=captions[tab][1];
 if(tab==='play'){
 p.innerHTML=title('Выбери режим','Три режима · оригинальные клубы')+
 '<div class="modeGrid">'+[
  ['quick','Быстрый матч','Один матч против ИИ. Настрой команды, сложность и арену.'],
  ['cup','Кубок лиги','Полуфинал и финал. За победу в кубке — премия.'],
  ['club','Матч клуба','Карточки из коллекции выходят на поле вместо стартовых игроков.']
 ].map(([k,a,b],i)=>'<button class="modeCard" data-mode="'+k+'"><span class="kick">РЕЖИМ 0'+(i+1)+'</span><b>'+a+'</b><span>'+b+'</span></button>').join('')+'</div>'+
 title('Стадионы','Арену можно поменять перед каждым матчем')+
 '<div class="stadiums">'+M.stadiums.map((a,i)=>'<button class="arenaCard" style="--a:'+a.accent+'" data-stadium="'+i+'" aria-pressed="'+(cfg.stadium===i)+'"><span class="kick">'+a.era+'</span> <span class="sel">'+(cfg.stadium===i?'ВЫБРАН':'')+'</span><strong>'+a.name+'</strong><p>'+a.desc+'</p></button>').join('')+'</div>'+
 '<div class="box split"><div><h2>Параметры матча</h2><p>Хозяева — команда под твоим управлением. Состав и форму можно менять отдельно.</p><div class="panelActions"><button class="outline" data-go="squad">Состав</button><button class="outline" data-go="kit">Кастомизация</button></div></div><div class="form">'+
 '<label>Твоя команда<select data-conf="home">'+options(M.teams,cfg.home)+'</select></label>'+
 '<label>Соперник<select data-conf="away">'+options(M.teams,cfg.away)+'</select></label>'+
 '<label>Сложность<select data-conf="diff">'+options(M.diffs,cfg.diff)+'</select></label>'+
 '<label>Длительность<select data-conf="duration">'+[[90,'1:30'],[150,'2:30'],[240,'4:00']].map(([n,l])=>'<option value="'+n+'"'+(cfg.duration===n?' selected':'')+'>'+l+'</option>').join('')+'</select></label></div></div>';
 }else if(tab==='squad'){
 const team=M.teams[cfg.home], shape=M.shapes[cfg.shape];
 p.innerHTML=title('Стартовая пятёрка','Схема и порядок полевых игроков')+'<div class="split"><div class="box"><h2>'+team.name+'</h2><p>Вратарь закреплён в воротах. Переставляй остальных, чтобы менять их роль на поле.</p>'+
 state.squad.map((idx,i)=>'<div class="row"><small class="pos">'+roles[i]+'</small><strong>'+esc(team.squad[idx][0])+'</strong><small>'+team.squad[idx][2]+' OVR</small>'+
 (i===0?'<small>Вратарь</small>':'<select aria-label="Игрок в позиции '+(i+1)+'" data-order="'+i+'">'+team.squad.slice(1).map(([name,n,power],j)=>'<option value="'+(j+1)+'"'+(j+1===idx?' selected':'')+'>'+esc(name)+' · '+power+'</option>').join('')+'</select>')+'</div>').join('')+'</div>'+
 '<div class="box"><h2>Тактика</h2><p>'+shape.desc+'</p><div class="form"><label>Схема<select data-conf="shape">'+options(M.shapes,cfg.shape)+'</select></label>'+
 '<label>Команда<select data-conf="home">'+options(M.teams,cfg.home)+'</select></label></div>'+formation(shape)+'<div class="panelActions"><button class="primary" data-mode="quick">Начать матч</button></div></div></div>';
 }else if(tab==='club'){
 p.innerHTML=title('Мой клуб','Монеты за матчи · без реальных платежей')+
 '<div class="split"><div class="box"><h2>Пакам — поле</h2><p>Открывай наборы за монеты из матчей. В каждом 3 карточки. Дубликат автоматически превращается в 25 монет.</p><div class="clubStat">◆ '+money(state.coins)+' · ПОБЕД '+state.stats.wins+' · КУБКОВ '+state.stats.cups+'</div>'+
 '<div class="panelActions"><button class="outline" data-pack="silver" '+(state.coins<M.prices.silver?'disabled':'')+'>Серебро · 180</button><button class="primary" data-pack="gold" '+(state.coins<M.prices.gold?'disabled':'')+'>Золото · 380</button></div><p>Шанс редкости на карточку: серебряный набор — 18% золота. Золотой — 15% элиты, 62% золота.</p></div>'+
 '<div class="box"><h2>Состав клуба</h2><p>Карточки заменяют игроков основы только в режиме «Матч клуба».</p>'+
 state.slots.map((id,i)=>{const c=M.cards.find(x=>x.id===id);const owned=M.cards.filter(c=>state.owned.includes(c.id)&&(i===0?c.role==='ВР':c.role!=='ВР'));return '<div class="row"><small class="pos">'+roles[i]+'</small><strong>'+esc(c?c.name:'Основа')+'</strong><small>'+(c?c.rate+' OVR':'—')+'</small><select aria-label="Карточка в позиции '+(i+1)+'" data-slot="'+i+'"><option value="">Основа</option>'+owned.map(c=>'<option value="'+c.id+'"'+(c.id===id?' selected':'')+'>'+esc(c.name)+' · '+c.rate+'</option>').join('')+'</select></div>';}).join('')+
 '<div class="panelActions"><button class="primary" data-mode="club">Играть клубом</button></div></div></div>'+
 '<div class="box" style="margin-top:10px"><h2>Коллекция · '+state.owned.length+' / '+M.cards.length+'</h2>'+
 (state.owned.length?'<div class="cardGrid">'+M.cards.filter(c=>state.owned.includes(c.id)).map(c=>cardHtml(c)).join('')+'</div>':'<p>Пока пусто. На стартовые монеты можно открыть первый набор.</p>')+'</div>';
 }else if(tab==='settings'){
 p.innerHTML=controlsPage();
 }else if(tab==='kit'){
 const k=state.kit;
 p.innerHTML=title('Редактор формы','Твоя форма на поле и в меню')+
 '<div class="split"><div class="box"><h2>Форма и клуб</h2><p>Оригинальный комплект для команды хозяев. Можно вернуть стандартную форму одним переключателем.</p><div class="kitForm">'+
 '<label>Название клуба<input maxlength="22" data-kit="club" value="'+esc(k.club)+'"></label>'+
 '<label>Номер капитана<input type="number" min="1" max="99" data-kit="number" value="'+k.number+'"></label>'+
 '<label>Основной цвет<input type="color" data-kit="main" value="'+k.main+'"></label>'+
 '<label>Дополнительный цвет<input type="color" data-kit="second" value="'+k.second+'"></label>'+
 '<label>Рисунок<select data-kit="pattern">'+[['plain','Однотонная'],['stripe','Полоса'],['split','Пополам'],['hoops','Горизонтальные полосы']].map(([x,l])=>'<option value="'+x+'"'+(x===k.pattern?' selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
 '<label>На поле<select data-kit="enabled"><option value="yes"'+(k.enabled?' selected':'')+'>Своя форма</option><option value="no"'+(!k.enabled?' selected':'')+'>Исходная форма клуба</option></select></label></div><div class="panelActions"><button class="primary" id="kitApply">Применить свою форму</button></div></div>'+
 '<div class="box kitNote"><span class="kick">3D-ПРИМЕРОЧНАЯ</span><h2 id="kitName">'+esc(k.club)+'</h2><p>Справа вращается капитан в выбранной форме. Цвета и рисунок меняются сразу в 3D.</p></div></div>';
 }
}
function formation(shape){
 const pts=shape.points.map(([x,z],i)=>'<circle cx="'+(100+x*2.15)+'" cy="'+(55+z*2)+'" r="6" fill="'+(i===0?'#ffd18d':'#d8ff87')+'"/>').join('');
 return '<svg viewBox="0 0 200 110" style="width:100%;max-height:160px;margin-top:12px" aria-label="Схема расстановки"><rect x="7" y="6" width="186" height="98" rx="8" fill="#225953" stroke="#77a796"/><path d="M100 6v98M7 27h27v56H7M193 27h-27v56h27" fill="none" stroke="#9cccbc"/><circle cx="100" cy="55" r="17" stroke="#9cccbc" fill="none"/>'+pts+'</svg>';
}
function showDialog(html,actions,{semifinal=false}={}){
 const x=$('dialog');$('dialogContent').innerHTML=html;$('dialogActions').replaceChildren();
 for(const [label,action] of actions){const b=document.createElement('button');b.textContent=label;b.className=$('dialogActions').children.length?'outline':'primary';
  b.onclick=()=>{x.close();action?.();};$('dialogActions').append(b);}
 x.dataset.stop=semifinal?'1':'0';if(!x.open)x.showModal();
}
function help(){showDialog('<h2>Управление</h2><p>'+['up','down','left','right'].map(a=>keyCaps(a)+' '+C.actions[a].toLowerCase()).join(' · ')+'</p><p>'+[['pass','пас / отбор'],['shot','удержать и отпустить для удара'],['run','рывок'],['switch','смена игрока'],['pause','пауза']].map(([a,l])=>keyCaps(a)+' '+l).join(' · ')+'. Вверх или вниз при ударе задаёт направление внутри ворот.</p><p>На телефоне есть экранные кнопки. В тренировке нет ограничения по времени, а монеты не начисляются.</p>',[['Понятно'],['Настроить клавиши',()=>switchTab('settings')]]);}
function setMode(k){
 if(!['quick','cup','club','practice'].includes(k))return;mode=k;
 if(k==='cup'){cup={round:0,foe:state.config.away,final:(state.config.away+2)%M.teams.length};if(cup.final===state.config.home||cup.final===cup.foe)cup.final=(cup.final+1)%M.teams.length;if(cup.final===state.config.home||cup.final===cup.foe)cup.final=(cup.final+1)%M.teams.length;}
 else cup=null;
 start();
}
function start(){
 baseConfig={...state.config,kit:{...state.kit},squad:[...state.squad],slots:[...state.slots],mode};
 if(cup)baseConfig.away=cup.round===0?cup.foe:cup.final;
 if(mode==='practice')baseConfig.diff=0;
 m=M.create(baseConfig);held.clear();touch.clear();shootAt=null;lastHud=0;lastDraw=0;lastTick=performance.now();
 document.body.classList.add('inMatch');$('menu').hidden=true;$('match').hidden=false;$('same1').textContent=m.home.abbr;$('same2').textContent=m.away.abbr;$('same1').style.background=m.home.home;$('same2').style.background=m.awayColor;
 $('matchArena').textContent=m.arena.name+(cup?' · '+(cup.round?'Финал':'Полуфинал'):'');
 fit();window.scrollTo(0,0);hud();game.render(m,false,performance.now());
}
function quit(){document.body.classList.remove('inMatch');m=null;shootAt=null;held.clear();touch.clear();$('match').hidden=true;$('menu').hidden=false;render();window.scrollTo(0,0);}
function fit(){
 for(const id of ['field','preview']){
  const c=$(id);if(!c.clientWidth||!c.clientHeight)continue;
  const scale=Math.min(1.34,window.devicePixelRatio||1,1740/c.clientWidth,1120/c.clientHeight);
  const w=Math.round(c.clientWidth*scale),h=Math.round(c.clientHeight*scale);
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
 }
}
const ro=new ResizeObserver(fit);ro.observe($('pitchBox'));ro.observe(document.querySelector('.world'));window.addEventListener('resize',fit);
async function full(){
 try{
  if(document.fullscreenElement){await document.exitFullscreen();return;}
  if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();return;}
  if(document.documentElement.webkitRequestFullscreen){document.documentElement.webkitRequestFullscreen();return;}
 }catch{}
 toast('Игра уже занимает всё окно. Для режима без панели браузера открой её с домашнего экрана.');
}
$('fullscreen').onclick=$('matchFull').onclick=full;
document.addEventListener('fullscreenchange',()=>{for(const id of ['fullscreen','matchFull']){$(id).title=document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран';$(id).setAttribute('aria-label',$(id).title);}fit();});
function timeStr(){
 if(m.mode==='practice'){const e=Math.floor(m.elapsed);return String(Math.floor(e/60)).padStart(2,'0')+':'+String(e%60).padStart(2,'0');}
 const e=Math.floor(m.elapsed/m.cfg.duration*90*60);return String(Math.floor(e/60)).padStart(2,'0')+':'+String(e%60).padStart(2,'0');
}
function radar(){
 const c=$('radar').getContext('2d');const W=125,H=68;const to=(x,z)=>[W/2+x*1.44,H/2+z*1.24];
 c.fillStyle='#153e34';c.fillRect(0,0,W,H);c.strokeStyle='#8cc6ac';c.lineWidth=1;c.strokeRect(6.7,4.2,111.5,59.3);c.beginPath();c.moveTo(W/2,4);c.lineTo(W/2,63);c.stroke();c.beginPath();c.arc(W/2,H/2,9,0,Math.PI*2);c.stroke();for(const p of m.players){const [x,y]=to(p.x,p.z);c.fillStyle=p.side===0?m.home.home:m.awayColor;c.fillRect(x-2,y-2,4,4);if(p.id===m.active){c.strokeStyle='#f9ffd9';c.strokeRect(x-3,y-3,6,6);}}
 const [x,y]=to(m.ball.x,m.ball.z);c.fillStyle='white';c.fillRect(x-1,y-1,2.6,2.6);
}
function hud(){
 $('score').textContent=m.score.join(' : ');$('clock').textContent=timeStr();
 const p=m.players[m.active];$('player').textContent=p.num+'  '+p.name.toUpperCase();$('possession').textContent=m.ball.owner===null?'МЯЧ В ИГРЕ':m.players[m.ball.owner].side===0?'МЯЧ У ТВОЕЙ КОМАНДЫ':'МЯЧ У СОПЕРНИКА';
 $('power').value=shootAt!==null?M.clamp((performance.now()-shootAt)/720,.08,1):0;
 $('banner').hidden=!m.message||m.ended;$('banner').textContent=m.message;
 radar();
}
function end(){
 if(!m||m.endShown)return;m.endShown=true;shootAt=null;
 const [a,b]=m.score;let prize=0,note='',next=null;
 if(cup){
  if(a>b&&cup.round===0){note='Полуфинал пройден. Следующий матч — финал.';next=['В финал',()=>{cup.round=1;start();}];}
  else if(a>b&&cup.round===1){state.stats.cups++;prize=350;note='Кубок твой! Премия за титул включена.';}
  else if(a===b){note='Ничья. Чтобы продолжить кубок, переиграй этот матч.';next=['Переиграть',start];}
  else note='Кубок завершён. Можно начать новый турнир.';
 }
 const gain=M.result(state,m,prize);save();beep(a>b?'goal':'pass');
 const label=a>b?'ПОБЕДА':a<b?'ПОРАЖЕНИЕ':'НИЧЬЯ';
 showDialog('<span class="kick">МАТЧ ЗАВЕРШЁН</span><h2>'+label+' · '+a+' : '+b+'</h2><p>'+esc(m.home.name)+' / '+esc(m.away.name)+'</p><p>Удары: '+m.shots.join(' : ')+' · Владение '+Math.round(m.possession[0]/Math.max(1,m.possession[0]+m.possession[1])*100)+'%</p><p>◆ +'+money(gain)+' монет. '+esc(note)+'</p>',next?[next,['В меню',quit]]:[['В меню',quit],['Ещё матч',()=>setMode(mode)]],{semifinal:true});
}
function paused(){
 if(!m||m.ended||$('dialog').open)return;m.paused=true;shootAt=null;held.clear();touch.clear();
 showDialog('<h2>Пауза</h2><p>'+esc(m.home.name)+' '+m.score.join(' : ')+' '+esc(m.away.name)+' · '+timeStr()+'</p>',[['Продолжить',()=>{m.paused=false;}],['Другой ракурс',()=>{m.cfg.camera=m.cfg.camera==='high'?'tv':'high';m.paused=false;}],['В меню',quit]]);
}
function beep(kind){
 if(muted)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});
 const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();osc.type='triangle';osc.connect(gain);gain.connect(audio.destination);osc.frequency.setValueAtTime(kind==='goal'?420:kind==='shoot'?185:270,t);
 osc.frequency.exponentialRampToValueAtTime(kind==='goal'?780:92,t+.13);gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+.16);osc.start();osc.stop(t+.17);}catch{}
}
const has=g=>touch.has(g)||keys[g].some(k=>held.has(k));
function inputs(){return{x:Number(has('right'))-Number(has('left')),z:Number(has('down'))-Number(has('up')),sprint:has('run')};}
function goAction(kind){if(!m||m.paused||m.ended||$('dialog').open)return;const d=inputs();const value=kind==='shot'?Math.max(.24,(performance.now()-(shootAt??performance.now()))/670):0;if(M.action(m,kind,d.x,d.z,value))beep(kind);if(kind==='shot')shootAt=null;}
function shootStart(){if(m&&!m.paused&&!m.ended&&m.phase==='play')shootAt=performance.now();}
document.addEventListener('keydown',e=>{
 if(capturing!==null&&$('dialog').open){
  if(e.code==='Tab')return;
  e.preventDefault();if(e.repeat)return;
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing){$('keyStatus').textContent='Выбери одну клавишу без сочетаний.';return;}
  const result=C.set(keys,capturing,e.code);
  if(result.error){$('keyStatus').textContent=result.error;return;}
  const action=capturing;capturing=null;keys=result.map;saveKeys();held.clear();
  $('dialog').close();updateHints();render();$('page').querySelector('[data-bind="'+action+'"]')?.focus();
  toast('Клавиша сохранена');return;
 }
 if(!m||m.ended||$('dialog').open||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
 const action=C.owner(keys,e.code);if(!action)return;
 e.preventDefault();held.add(e.code);if(e.repeat)return;
 if(action==='pause'){paused();return;}
 if(action==='pass')goAction('pass');if(action==='shot')shootStart();if(action==='switch')goAction('switch');
});
document.addEventListener('keyup',e=>{
 const active=held.delete(e.code);if(active&&keys.shot.includes(e.code)&&shootAt!==null){e.preventDefault();goAction('shot');}
});
window.addEventListener('blur',()=>{held.clear();touch.clear();shootAt=null;});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&m&&!m.paused&&!m.ended){paused();}});
for(const b of document.querySelectorAll('[data-held], [data-act="shot"]')){
 const start=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);if(b.dataset.held)touch.add(b.dataset.held);else shootStart();b.classList.add('held');};
 const stop=e=>{if(b.dataset.held)touch.delete(b.dataset.held);else if(e.type==='pointerup'&&shootAt!==null)goAction('shot');else shootAt=null;b.classList.remove('held');};
 b.addEventListener('pointerdown',start);b.addEventListener('pointerup',stop);b.addEventListener('pointercancel',stop);b.addEventListener('lostpointercapture',stop);
}
for(const b of document.querySelectorAll('[data-act]:not([data-act=shot])'))b.onclick=()=>goAction(b.dataset.act);
$('hero').addEventListener('click',e=>{if(e.target.id==='instant')setMode('quick');if(e.target.id==='practice')setMode('practice');});
$('page').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.bind)capture(b.dataset.bind);
 if(b.id==='resetKeys'){keys=C.fresh();saveKeys();updateHints();render();$('resetKeys').focus();toast('Стандартные клавиши восстановлены');}
 if(b.dataset.mode)setMode(b.dataset.mode);
 if(b.dataset.go)switchTab(b.dataset.go);
 if(b.dataset.stadium!==undefined){state.config.stadium=Number(b.dataset.stadium);render();toast(M.stadiums[state.config.stadium].name+' выбрана');}
 if(b.id==='kitApply'){state.kit.enabled=true;render();toast('Своя форма включена');}
 if(b.dataset.pack){
  const got=M.pack(state,b.dataset.pack);if(!got)return;
  render();beep('goal');showDialog('<h2>Набор открыт</h2><p>В коллекцию попали новые карточки. Дубликаты возвращают монеты.</p><div class="cardGrid">'+got.map(v=>cardHtml(v.card,v.duplicate?'Дубликат · +25':v.card.rarity)).join('')+'</div>',[['В коллекцию']]);
 }
});
$('page').addEventListener('change',e=>{
 const t=e.target,d=t.dataset,val=t.value;
 if(t.id==='assist'){state.config.assist=t.checked;save();}
 if(d.conf){const n=Number(val);state.config[d.conf]=n;if(state.config.home===state.config.away){if(d.conf==='home')state.config.away=(n+1)%6;else state.config.home=(n+1)%6;}render();}
 if(d.order){const a=Number(d.order),next=Number(val),b=state.squad.indexOf(next),old=state.squad[a];if(a>0&&b>0){state.squad[a]=next;state.squad[b]=old;render();toast('Состав обновлён');}}
 if(d.slot!==undefined){M.equip(state,Number(d.slot),val||null);render();}
 if(d.kit){const k=state.kit;if(d.kit==='enabled')k.enabled=val==='yes';else if(d.kit==='number')k.number=M.clamp(Number(val)||9,1,99);else if(d.kit==='club')k.club=val.trim().slice(0,22)||'Мой клуб';else k[d.kit]=val;$('sceneTitle').textContent=k.club;$('kitName').textContent=k.club;save();}
});
document.querySelector('.nav').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)switchTab(b.dataset.tab);});
$('home').onclick=()=>m?paused():switchTab('play');$('pause').onclick=paused;$('help').onclick=help;
$('sound').onclick=()=>{muted=!muted;$('sound').setAttribute('aria-pressed',String(!muted));$('sound').setAttribute('aria-label',(muted?'Включить':'Выключить')+' звук');if(!muted)beep('pass');};
$('dialog').addEventListener('cancel',e=>{if(capturing!==null||$('dialog').dataset.stop==='1'){e.preventDefault();return;}if(m)m.paused=false;});
$('dialog').addEventListener('close',()=>{if(m?.paused)m.paused=false;});
function frame(t){
 const dt=Math.min(.10,Math.max(0,(t-lastTick)/1000));lastTick=t;
 if(m&&!document.hidden){
  if(!m.ended){const a=m.score[0]+m.score[1];const n=Math.max(1,Math.ceil(dt*120)), move=inputs();for(let i=0;i<n;i++)M.tick(m,dt/n,move);if(a!==m.score[0]+m.score[1])beep('goal');}
  if(t-lastDraw>13){lastDraw=t;game.render(m,false,t);}
  if(t-lastHud>74){lastHud=t;hud();}
  if(m.ended)end();
 }else if(!m&&!document.hidden&&t-lastDraw>29){
  lastDraw=t;const cfg=state.config,k=tab+':'+JSON.stringify(cfg)+':'+JSON.stringify(state.kit)+':'+state.squad.join(',');
  if(k!==previewKey){previewKey=k;prev=M.create({...cfg,squad:state.squad,kit:{...state.kit,enabled:tab==='kit'||state.kit.enabled},mode:'practice'});prev.players[4].x=0;prev.players[8].x=9;prev.ball.x=1;prev.ball.z=0;}
  prev.t=t/1000;preview.render(prev,true,t,tab);
 }
 requestAnimationFrame(frame);
}
updateHints();render();fit();requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
