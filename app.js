'use strict';
const M=window.LIGA,$=x=>document.getElementById(x);
let raw=null;try{raw=localStorage.getItem(M.KEY);}catch{}
const state=M.load(raw), C=window.LigaControls, R=window.LigaRoster, L=window.LigaLocale, Portrait=window.LigaPortraits, Music=window.LigaMusic, UI=window.LigaReleaseUI;
const music=Music.create();music.setList(state.music.list);music.setVolume(state.music.volume);
const tr=x=>L.text(x,state.lang), nameOf=p=>state.lang==='en'?(p.nameEn||L.name(p.name,'en')):p.name;
let keys=C.fresh(), capturing=null;
try{keys=C.load(localStorage.getItem(C.key));}catch{}
function saveKeys(){try{localStorage.setItem(C.key,JSON.stringify(keys));}catch{}}
const keyText=a=>keys[a].map(C.label).join(' / ');
function keyCaps(a){return keys[a].map(k=>'<kbd>'+esc(C.label(k))+'</kbd>').join(' / ');}
function updateHints(){
 $('desktopKeys').innerHTML=['up','down','left','right'].map(keyCaps).join(' · ')+' <span>движение</span> '+[['pass','пас / отбор'],['through','пас вразрез'],['cross','навес'],['slide','подкат'],['shot','удержать и отпустить: удар'],['run','рывок'],['switch','сменить игрока']].map(([a,l])=>'<span>'+keyCaps(a)+' '+l+'</span>').join('');
 $('pause').title=tr('Пауза')+' ('+keyText('pause')+')';L.apply($('desktopKeys'),state.lang);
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
const money=n=>new Intl.NumberFormat(state.lang==='en'?'en-US':'ru-RU').format(n);
const esc=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
const Season=M.Season, O=M.Objectives, bilingual=(ru,en)=>state.lang==='en'?en:ru;
function nationHtml(c,short=false){
 const n=R.nationInfo?.(c);if(!n)return '';
 const name=R.nationLabel(c,state.lang);
 return '<span class="cardNation" data-no-translate title="'+esc(name)+'"><span aria-hidden="true">'+esc(n.flag)+'</span> '+esc(short?n.code:name)+'</span>';
}
const roles=['ВР','ЗЩ','ПЗ','ПЗ','НП','НП','НП'];
let selectedSub=null,selectedSbc=new Set(),collectionTier='all',collectionPage=0,challengeId='bronze';
function save(){try{localStorage.setItem(M.KEY,JSON.stringify(state));}catch{}$('navcoins').textContent=money(state.coins);}
function toast(s){clearTimeout(toss);$('toast').hidden=false;$('toast').textContent=tr(s);toss=setTimeout(()=>$('toast').hidden=true,2400);}
function title(a,b){return '<div class="sectionTitle"><h2>'+esc(a)+'</h2><p>'+esc(b||'')+'</p></div>'}
function options(arr, val, name=x=>x.name){return arr.map((x,i)=>'<option value="'+i+'"'+(i===val?' selected':'')+'>'+esc(name(x))+'</option>').join('');}
function cardHtml(c,desc='',index=null,assigned=null){
 const attr=index===null?'data-profile="'+esc(c.id)+'"':'data-player="'+index+'"';
 return '<article class="futcard" data-rarity="'+esc(c.rarity||'Команда')+'" data-tier="'+esc(c.tier||'team')+'" data-series="'+esc(c.seriesTone||c.seriesId||'')+'"><button class="cardBody" '+attr+'><span class="ovr">'+c.rate+' <small class="role">'+esc(c.role)+'</small></span>'+(assigned?fitTag(c,assigned):'')+'<span class="face" aria-hidden="true">'+Portrait.svg(c)+'</span>'+nationHtml(c,true)+'<strong data-no-translate>'+esc(nameOf(c))+'</strong><small>'+esc(desc||(state.lang==='en'?c.seriesEn||c.rarityEn:c.series||c.rarity)||'Профиль игрока')+'</small></button></article>';
}
const navLink=(dest,label)=>'<button type="button" class="outline" data-go="'+dest+'">'+label+'</button>';
const mainTabs={modes:'Режимы',arenas:'Арены',matchSetup:'Параметры матча',training:'Тренировка',career:'Карьера тренера'};
const clubTabs={clubLine:'Состав клуба',store:'Магазин',collection:'Коллекция',exchange:'Испытания',objectives:'Задания',summit:'Турнир «Вершина»'};
const navPanel=items=>'<div class="tileNav">'+Object.entries(items).map(([k,v])=>'<button type="button" class="quickTile" data-go="'+k+'"><span>'+v+'</span><i aria-hidden="true">›</i></button>').join('')+'</div>';
const back=(where='play')=>'<div class="compactBack">'+navLink(where,'Назад')+'</div>';
const shapeKey=n=>n===3?'streetShape':n===7?'sevenShape':'shape';
const formats=(n)=>[3,5,7].map(x=>'<button type="button" class="outline" data-format="'+x+'" aria-pressed="'+(x===n)+'">'+x+' × '+x+'</button>').join('');
const statKeys=[['pace','Скорость'],['dribble','Дриблинг'],['shot','Удар'],['defense','Защита'],['pass','Пас'],['physical','Физика']];
const gkKeys=[['diving','Нырки'],['handling','Игра руками'],['kicking','Удары от ворот'],['reflexes','Рефлексы'],['speed','Скорость'],['positioning','Выбор позиции']];
function factsFor(c){return c.role==='ВР'?gkKeys.map(([k,a])=>[M.keeperTraits(c)[k],a]):statKeys.map(([k,a])=>[c[k],a]);}
function crest(team){return UI.crest(team);}
function teamStyle(team,kit){return {...team,id:kit?.crest||team.id,home:kit?.enabled?kit.main:team.home,alt:kit?.enabled?kit.second:team.alt};}
function fitTag(c,r){const v=R.roleFit(c,r);return '<span class="fitTag" title="'+tr('Рейтинг на позиции')+'">'+v+' <small>'+esc(r)+'</small></span>';}

function detailPanel(c){
 const detail=R.detailedStats?.(c), labels=R.detailGroups;
 if(!detail||!labels)return '';
 const local=label=>Array.isArray(label)?bilingual(label[0],label[1]):label&&typeof label==='object'?bilingual(label.ru||label.name,label.en||label.nameEn):label;
 return '<details class="detailStats"><summary>'+bilingual('Дополнительные характеристики','Detailed attributes')+'</summary><div class="detailColumns" data-no-translate>'+Object.entries(detail).map(([group,values])=>{
  if(!values||typeof values!=='object'||!Object.keys(values).length)return '';
  const label=labels[group]||{};
  return '<section><h3>'+esc(bilingual(label.name,label.nameEn)||group)+'</h3>'+Object.entries(values).map(([k,v])=>'<div><span>'+esc(local(label.keys?.[k])||k)+'</span><b>'+esc(v)+'</b></div>').join('')+'</section>';
 }).join('')+'</div></details>';
}
function biographyStats(c,primary){
 const P=M.PlayerStats;
 const club=state.kit.club==='Мой клуб'?bilingual('Мой клуб','My Club'):state.kit.club;
 const scopes=[['club',club],...M.teams.map(t=>[t.id,tr(t.name)])];
 const chosen=scopes.find(([id])=>id===primary)||scopes[0];
 const display=[chosen,...scopes.filter(([id])=>id!==chosen[0]&&P.read(state,c,id).played>0)];
 const lines=display.map(([id,label])=>{
  const stats=P.read(state,c,id);
  return '<section class="bioSeason" data-club="'+esc(id)+'"><h4>'+esc(label)+'</h4><dl>'+
   [['played','Матчи','Matches'],['goals','Голы','Goals'],['assists','Ассисты','Assists']].map(([key,ru,en])=>'<div data-stat="'+key+'"><dt>'+bilingual(ru,en)+'</dt><dd>'+money(stats[key])+'</dd></div>').join('')+'</dl></section>';
 }).join('');
 return '<section class="bioRecord" aria-label="'+bilingual('Статистика за клуб','Club record')+'" data-no-translate><h3>'+bilingual('Статистика за клуб','Club record')+'</h3>'+lines+'</section>';
}
function worldStarsNote(){
 return '<p class="worldStarsNote" data-no-translate>'+bilingual('Реальные футболисты. Рейтинги и иллюстрации созданы для игры; это не официальные карточки. ','Real players. Ratings and illustrations were made for this game; these are not official cards. ')+
  '<a href="'+esc(R.realPlayersSource)+'" target="_blank" rel="noopener noreferrer">'+bilingual('Имена: FIFA','Names: FIFA')+'</a></p>';
}
function profile(c,primary='club'){
 if(!c)return;
 const side=c.foot==='L'?'Левая':'Правая', body=c.build>1.085?'Мощное':c.build<.94?'Лёгкое':'Среднее';
 showDialog('<div class="profileTop"><span class="face" aria-hidden="true">'+Portrait.svg(c)+'</span><span class="kick">Профиль игрока</span><h2 data-no-translate>'+esc(nameOf(c))+'</h2><p>'+esc(c.role)+' · '+c.rate+' OVR</p>'+nationHtml(c)+(c.gem||c.hiddenGem?'<small class="gemLabel">Скрытый бриллиант</small>':'')+'</div>'+(c.real?worldStarsNote():'')+biographyStats(c,primary)+'<div class="playerStats">'+
 factsFor(c).map(([v,a])=>'<div><span>'+a+'</span><meter min="1" max="99" value="'+v+'"></meter><b>'+v+'</b></div>').join('')+
 '</div>'+(c.role==='ВР'?'':'<div class="roleBreakdown"><small>Рейтинг на позиции</small>'+['ЗЩ','ПЗ','НП'].map(r=>fitTag(c,r)).join('')+'</div>')+
 ((state.lang==='en'?c.archetypeNameEn:c.archetypeName)?'<p class="playerArchetype" data-no-translate>'+esc(state.lang==='en'?c.archetypeNameEn:c.archetypeName)+'</p>':'')+'<div class="profileFacts"><div><small>Рост</small><b>'+c.height+' <span>см</span></b></div><div><small>Телосложение</small><b>'+body+'</b></div><div><small>Рабочая нога</small><b>'+side+'</b></div><div><small>Слабая нога</small><b>'+c.weak+' / 5</b></div><div><small>Финты</small><b>'+c.skills+' / 5</b></div><div><small>Бутсы</small><i class="swatch" style="--b:'+c.boots+'"></i></div></div>'+detailPanel(c),[['Закрыть']]);
}
function switchTab(t){
 const allowed=['play','modes','arenas','matchSetup','training','squad','club','clubLine','store','collection','exchange','objectives','summit','career','kit','settings'];
 if(!allowed.includes(t))return;
 if(m)quit();tab=t;selectedSub=null;
 const navTab=Object.hasOwn(mainTabs,t)?'play':Object.hasOwn(clubTabs,t)?'club':t;
 document.querySelectorAll('.nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===navTab)));
 $('hero').hidden=t!=='play';render();window.scrollTo(0,0);
}
function displayArena(cfg){return M.getArena(cfg);}
function squadCard(c,idx,assigned=null){return '<div class="rosterDrop" data-drag="'+idx+'" draggable="true">'+cardHtml(c,'',idx,assigned)+'<button class="slotAction" data-pick="'+idx+'" aria-pressed="'+(idx===selectedSub)+'">'+(idx===selectedSub?'Выбран':'Поменять')+'</button></div>';}
const modeTile=(label,action,detail)=>'<button class="modeCard" data-mode="'+action+'"><b>'+label+'</b><span>'+detail+'</span></button>';
function packInfo(k,p){
 const until=p.endsAt??p.expiresAt??p.until??p.expires;const expiry=until==null?null:new Date(until).getTime();
 const disabled=state.coins<p.price||p.once&&state.freePack;
 return '<article class="packBox" data-tier="'+k+'" data-series="'+esc(p.seriesId||p.tone||'')+'"><span class="kick">'+p.count+' <span>карточки</span></span><h3>'+esc(state.lang==='en'?p.nameEn:p.name)+'</h3>'+(p.realOnly?worldStarsNote():'')+(p.highOdds?'<p class="packOddsSummary" data-no-translate>'+bilingual('Шанс хотя бы одной 90+ на весь пак: ','Chance of at least one 90+ per pack: ')+new Intl.NumberFormat(state.lang==='en'?'en-US':'ru-RU',{style:'percent',maximumFractionDigits:3}).format(p.highOdds.pack)+'</p>':'')+(p.roleName?'<small data-no-translate>'+esc(bilingual(p.roleName,p.roleNameEn))+'</small>':'')+(expiry?'<small class="storeExpiry"><span>В продаже до</span> <b data-expiry="'+expiry+'"></b></small>':'')+'<div class="odds">'+Object.entries(p.odds).map(([tier,o])=>'<span data-no-translate>'+esc(R.oddsLabel(tier,state.lang))+' <b>'+new Intl.NumberFormat(state.lang==='en'?'en-US':'ru-RU',{style:'percent',maximumFractionDigits:4}).format(o)+'</b></span>').join('')+'</div><button class="primary" data-pack="'+k+'" '+(disabled?'disabled':'')+'>'+(p.once?(state.freePack?'Уже открыт':'Бесплатно'):'◆ '+money(p.price))+'</button></article>';
}
function storePacks(){return [...Object.entries(R.packs).filter(([id])=>id!=='daily'),['daily',R.dailyPack()]];}
function updateExpiry(){
 if(tab!=='store')return;const now=Date.now();
 for(const x of document.querySelectorAll('[data-expiry]')){
  const until=Number(x.dataset.expiry),mins=Math.max(0,Math.ceil((until-now)/60000));x.textContent=mins===0?tr('Предложение истекло'):new Intl.DateTimeFormat(state.lang==='en'?'en-GB':'ru-RU',{hour:'2-digit',minute:'2-digit'}).format(until)+(mins<60?' · '+mins+(state.lang==='en'?' min':' мин'):'');
  if(!mins)x.closest('.packBox')?.querySelector('[data-pack]')?.setAttribute('disabled','');
 }
}
setInterval(updateExpiry,15000);
function rivalIds(tier,team,n){
 if(!tier||tier==='regular')return null;
 const chosen=new Set();
 return Array.from({length:n},(_,i)=>{
 const pool=M.cards.filter(c=>c.tier===tier&&(i===0?c.role==='ВР':c.role!=='ВР')&&!chosen.has(c.id));
 const c=pool[(team*3+i*5)%pool.length];if(c)chosen.add(c.id);return c?.id||null;
 });
}
function qualityControl(cfg){return '<label class="graphicsChoice" data-no-translate>'+bilingual('Качество 3D','3D quality')+'<select data-quality><option value="low" '+(cfg.graphics==='low'?'selected':'')+'>'+bilingual('Низкое · для слабых устройств','Low · slower devices')+'</option><option value="high" '+(cfg.graphics==='high'?'selected':'')+'>'+bilingual('Высокое · больше деталей','High · more detail')+'</option></select></label>';}
const cameraNames={tv:'Телетрансляция',high:'Общий план',close:'У поля',end:'Из-за ворот'};
function cameraSettings(cfg=state.config){
 return '<div class="cameraOptions"><label>Камера<select data-camera="camera">'+Object.entries(cameraNames).map(([v,l])=>'<option value="'+v+'" '+(cfg.camera===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
 '<label>Приближение<input data-camera="cameraZoom" type="range" min="0.8" max="1.2" step="0.05" value="'+cfg.cameraZoom+'"></label><label>Смещение камеры<input data-camera="cameraPan" type="range" min="-1" max="1" step="0.1" value="'+(cfg.cameraPan||0)+'"></label></div>';
}
const choiceText=p=>state.lang==='en'?p.nameEn:p.name;
const languagePicker=()=>'<label class="inlineField">Язык<select id="language"><option value="ru" '+(state.lang==='ru'?'selected':'')+'>Русский</option><option value="en" '+(state.lang==='en'?'selected':'')+'>English</option></select></label>';
function musicPanel(){
 const now=music.current();
 return '<div class="box musicPanel"><h2>Музыка</h2>'+languagePicker()+'<label>Плейлист<select id="musicList">'+Music.lists.map(l=>'<option value="'+l.id+'" '+(now.listId===l.id?'selected':'')+' data-no-translate>'+esc(choiceText(l))+'</option>').join('')+'</select></label>'+
 '<div class="panelActions"><button type="button" class="outline" id="musicToggle">'+(now.playing?'Выключить музыку':'Включить музыку')+'</button><button type="button" class="outline" id="musicNext">Следующий трек</button></div>'+
 '<label>Громкость<input id="musicVolume" type="range" min="0" max="1" step="0.05" value="'+now.volume+'"></label><small id="nowPlaying" data-no-translate>'+esc(choiceText(now.track))+'</small><small id="trackCredits" data-no-translate>'+trackCredits(now.track)+'</small><a class="quietLink" href="./MUSIC-LICENSES.txt" target="_blank" rel="noopener">Лицензии музыки</a></div>';
}
function trackCredits(track){
 if(!track?.artist)return '';
 const src=track.sourceUrl||track.source||track.sourcePage||track.creditUrl||'';
 const label=esc(track.artist)+' · '+esc(track.license||'');
 return /^https:\/\//.test(src)?'<a href="'+esc(src)+'" target="_blank" rel="noopener">'+label+'</a>':label;
}
function updateMusic(){
 const now=music.current();muted=!now.playing;$('sound').setAttribute('aria-pressed',String(now.playing));$('sound').setAttribute('aria-label',tr(now.playing?'Выключить звук':'Включить звук'));if($('musicToggle'))$('musicToggle').textContent=tr(now.playing?'Выключить музыку':'Включить музыку');
 if($('nowPlaying'))$('nowPlaying').textContent=choiceText(now.track);if($('trackCredits'))$('trackCredits').innerHTML=trackCredits(now.track);
}
if(music.onChange)music.onChange(updateMusic);
function takerSelect(type,opts,current){
 return '<label class="inlineField">'+(type==='penalty'?'Исполнитель пенальти':'Исполнитель штрафного')+'<select data-taker="'+type+'">'+opts.map(c=>'<option value="'+esc(c.id)+'" '+(current===c.id?'selected':'')+' data-no-translate>'+esc(nameOf(c))+' · '+c.shot+' '+(state.lang==='en'?'SHO':'УД')+'</option>').join('')+'</select></label>';
}
function takers(){return [...M.roster(M.teams[state.config.home]),...M.cards.filter(c=>state.owned.includes(c.id))];}
function seriesMarkup(x){
 const s=x.drill.series, en=state.lang==='en';
 const sudden=s.round>5;
 const left=Math.max(0,Math.max(s.kicks[0].length,s.kicks[1].length)-5);
 const limit=Math.max(5,s.kicks[0].length,s.kicks[1].length);
 const range=Array.from({length:limit-left},(_,i)=>left+i);
 return '<div class="seriesBoard" data-no-translate><div class="seriesStage">'+(sudden?bilingual('Дополнительные удары','Sudden death'):bilingual('Раунд ','Round ')+Math.min(5,s.round)+' / 5')+'</div>'+
  [0,1].map(side=>'<div class="seriesRow" data-current="'+(s.winner===null&&s.turn===side)+'"><b>'+bilingual(side===0?'Ты':'ИИ',side===0?'You':'CPU')+'</b><span class="seriesMarks">'+range.map(i=>{const outcome=s.kicks[side][i],status=outcome===undefined?bilingual('Ожидает','Pending'):outcome?bilingual('Гол','Scored'):bilingual('Не забит','Missed');
  return '<span class="seriesDot" data-outcome="'+String(outcome)+'" aria-label="'+(i+1)+': '+status+'" role="img">'+(outcome===undefined?'·':outcome?'✓':'×')+'</span>';}).join('')+'</span><strong>'+s.score[side]+'</strong></div>').join('')+'</div>';
}
let shootoutHudKey='';
function updateShootoutUI(){
 const d=m?.drill,s=d?.series, ui=$('shootoutBoard'),ctrl=$('keeperControls');
 const waiting=!!(s&&!m.ended&&!d.wait&&!d.shot&&s.turn===1);
 ui.hidden=!s;ctrl.hidden=!waiting;
 if(!s)return;
 const key=[s.turn,s.round,s.kicks[0].length,s.kicks[1].length,d.wait>0,s.choice,m.ended].join('/');
 if(key===shootoutHudKey)return;
 shootoutHudKey=key;ui.innerHTML=seriesMarkup(m);
 ctrl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.dive)===s.choice)));
 document.querySelector('.drillHint').textContent=s.turn===1?
  bilingual('Ты в воротах: выбери направление или нажми стрелку, затем кнопку удара.','You are in goal: pick a side, or use an arrow then Shoot.'):
  bilingual('Твой удар: прицелься и удержи кнопку удара для силы.','Your kick: aim, then hold Shoot to set the power.');
 const mobileShot=document.querySelector('.touch [data-act="shot"]');mobileShot.textContent=s.turn===1?bilingual('Сейв','Save'):bilingual('Удар','Shoot');
}
function matchStats(x){
 if(x.drill?.series)return seriesMarkup(x);
 if(x.drill)return '<div class="compactDrill"><span>Попытки</span> <b>'+x.drill.attempts+'</b> · <span>Голы</span> <b>'+x.drill.goals+'</b> · <span>Серия</span> <b>'+x.drill.streak+'</b></div>';
 const [h,a]=x.possession,total=h+a, home=total?Math.round(h/total*100):50;
 const f=new Intl.NumberFormat(state.lang==='en'?'en-US':'ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
 const pct=(nums,denom)=>nums.map((n,i)=>denom[i]?Math.round(100*n/denom[i])+'%':'0%');
 const rows=[['Ожидаемые голы (xG)',x.xg.map(y=>f.format(y))],['Владение',[home+'%',(100-home)+'%']],['Удары',x.shots],['Удары в створ',x.onTarget],['В створ, %',pct(x.onTarget,x.shots)],['Передачи',x.passes.map((n,i)=>x.complete[i]+'/'+n)],['Точность передач',pct(x.complete,x.passes)],['Отборы',x.wonTackles.map((n,i)=>n+'/'+x.tackles[i])],['Сейвы',x.saves],['Угловые',x.corners],['Фолы',x.fouls],['Жёлтые карточки',x.yellows],['Красные карточки',x.reds]];
 return '<table class="matchStats"><thead><tr><th data-no-translate>'+esc(x.home.abbr)+'</th><th>Статистика</th><th data-no-translate>'+esc(x.away.abbr)+'</th></tr></thead><tbody>'+rows.map(([name,[a,b]])=>'<tr><td>'+a+'</td><th scope="row">'+name+'</th><td>'+b+'</td></tr>').join('')+'</tbody></table>';
}
function report(x,label,gain,note){
 const g=new Intl.NumberFormat(state.lang==='en'?'en-US':'ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
 const bar=(a,l)=>{
  const denom=a[0]+a[1],left=denom?Math.round(a[0]/denom*100):50;
  return '<div class="metric"><header><span>'+g.format(a[0])+'</span><b>'+l+'</b><span>'+g.format(a[1])+'</span></header><div class="barTrack" aria-hidden="true"><i style="width:'+left+'%"></i><i style="width:'+(100-left)+'%"></i></div></div>';
 };
 return '<div class="scoreReport"><div class="reportHead"><span class="kick">'+(x.abandoned?'МАТЧ ПРЕРВАН':'МАТЧ ЗАВЕРШЁН')+'</span><h2>'+esc(label)+'</h2><div class="reportScore"><div>'+crest(teamStyle(x.home,x.cfg.kit))+'<strong data-no-translate>'+esc(x.home.name)+'</strong></div><b>'+x.score.join(' : ')+'</b><div>'+crest(x.away)+'<strong>'+esc(x.away.name)+'</strong></div></div></div>'+
  (x.scoring.length?'<ul class="scorerList" data-no-translate>'+x.scoring.map(e=>'<li>'+e.minute+'′ <b>'+esc(scorerText(e))+'</b> · '+esc(e.side===0?x.home.abbr:x.away.abbr)+(e.assistant?'<small> · '+bilingual('ассист: ','assist: ')+esc(nameOf(e.assistant))+'</small>':'')+'</li>').join('')+'</ul>':'')+'<div class="reportBars">'+bar(x.xg,'Ожидаемые голы (xG)')+'<p class="reportNote">xG — оценка качества моментов, а не фактические голы.</p></div>'+
  '<div class="reportGrid">'+matchStats(x)+'</div><p>'+(x.mode==='stars'?'':'◆ +'+money(gain)+' монет. ')+esc(note)+'</p></div>';
}
function render(){
 save();
 const p=$('page'),cfg=state.config,n=cfg.format;
 $('broadcastEdition').textContent=bilingual('ОБНОВЛЕНИЕ 11 / ЭФИР','UPDATE 11 / BROADCAST');
 const arena=displayArena(cfg), shape=M.splitFormats(cfg)[cfg[shapeKey(n)]], team=M.teams[cfg.home];
 document.querySelector('.shell').dataset.screen=tab;
 const captions={play:['ПРЯМОЙ ЭФИР',arena.name],modes:['ВЫХОД НА ПОЛЕ','Режимы'],arenas:['ВЫБОР СТАДИОНА',arena.name],matchSetup:['ПЕРЕД МАТЧЕМ',team.name],training:['ТРЕНИРОВОЧНЫЙ ЗАЛ','Тренировка'],squad:['ТАКТИЧЕСКАЯ ЗОНА',shape.name],kit:['ЭКИПИРОВКА',state.kit.club],club:['КЛУБНАЯ ВИТРИНА','Трофеи и коллекция'],clubLine:['КЛУБНАЯ ВИТРИНА','Состав клуба'],store:['КЛУБНАЯ ВИТРИНА','Магазин'],exchange:['КЛУБНАЯ ВИТРИНА','Испытания'],collection:['КЛУБНАЯ ВИТРИНА','Коллекция'],objectives:['КЛУБНАЯ ВИТРИНА',bilingual('Задания','Objectives')],summit:['КЛУБНАЯ ВИТРИНА',bilingual('Вершина','Summit')],career:[bilingual('ТРЕНЕРСКИЙ ШТАБ','MANAGER OFFICE'),bilingual('Карьера тренера','Manager Career')],settings:['ТРЕНИРОВОЧНЫЙ ЗАЛ','Твой стиль игры']};
 $('sceneType').textContent=tr(captions[tab][0]);$('sceneTitle').toggleAttribute('data-no-translate',tab==='kit');$('sceneTitle').textContent=tab==='kit'?captions[tab][1]:tr(captions[tab][1]);
 if(tab==='play'){
  p.innerHTML=navPanel(mainTabs);
 }else if(tab==='modes'){
  p.innerHTML=back()+title('Режимы','Выбери, во что сыграть.')+
   '<div class="modeGrid">'+modeTile('Быстрый матч','quick','Один матч против ИИ.')+(R.realPlayers?.length?modeTile(bilingual('Матч звёзд','World Stars Match'),'stars',bilingual('Реальные игроки, 5 × 5. Без покупки карточек.','Real players, 5 × 5. No cards needed.')):'')+modeTile('Уличный футбол','street','3 × 3, маленькие ворота и игра от бортов.')+modeTile('Кубок лиги','cup','Полуфинал и финал.')+modeTile('Серия пенальти','shootout','По пять ударов против ИИ. При ничьей — дополнительные пары.')+modeTile('Матч клуба','club','Испытай карточки на поле.')+'<button class="modeCard" data-go="summit"><b>Турнир «Вершина»</b><span>Пять побед подряд</span></button><button class="modeCard" data-go="career"><b>Карьера тренера</b><span>Трансферы, чемпионат и академия</span></button></div>';
 }else if(tab==='arenas'){
  const choices=n===3?M.arenas.street:M.arenas.standard;
  p.innerHTML=back()+title('Арены','Выбранная арена сразу появится в 3D.')+'<div class="chipRow">'+formats(n)+'</div><div class="stadiums">'+
   choices.map((a,i)=>'<button class="arenaCard" style="--a:'+a.accent+'" data-stadium="'+i+'" aria-pressed="'+(a===arena)+'"><span class="kick">'+a.era+'</span><strong>'+esc(a.name)+'</strong><p>'+esc(a.desc)+'</p></button>').join('')+'</div>';
 }else if(tab==='career'){
  p.innerHTML='<div id="careerRoot" data-no-translate></div>';
  if(window.LigaCareerUI)window.LigaCareerUI.render($('careerRoot'),{lang:state.lang});
 }else if(tab==='summit'){
  const d=state.summit;
  p.innerHTML=back('club')+'<section class="summitBoard" data-no-translate><header><span class="kick">'+bilingual('КЛУБНЫЙ ТУРНИР / 05 РАУНДОВ','CLUB TOURNAMENT / 05 ROUNDS')+'</span><h2>'+bilingual('Вершина','Summit')+'</h2><p>'+bilingual('Пять побед подряд. Сложность и рейтинг соперника растут. Ничья или поражение заканчивают попытку.','Win five in a row. Opponent rating and difficulty rise every round. A draw or loss ends the run.')+'</p></header><ol class="summitRounds">'+Season.rounds.map((r,i)=>'<li data-step="'+(i<d.step?'won':d.active&&i===d.step?'live':'future')+'"><b>0'+(i+1)+'</b><strong>'+esc(tr(M.diffs[r.diff].name))+'</strong><small>≈ '+r.rate+' OVR</small></li>').join('')+'</ol><div class="panelActions">'+
   (d.available&&!d.claimed?'<button class="primary" data-summit-claim>'+bilingual('Открыть призовой пак','Open prize pack')+'</button>':'')+
   '<button class="'+(d.available&&!d.claimed?'outline':'primary')+'" data-summit-start>'+(d.active?bilingual('Продолжить · раунд ','Resume · round ')+(d.step+1):bilingual('Начать турнир','Enter tournament'))+'</button>'+navLink('clubLine',bilingual('Состав клуба','Club Squad'))+'</div><p>'+ (d.claimed?bilingual('Призовой пак уже получен. Турнир можно переигрывать.','Prize pack claimed. You can play again.'):bilingual('Приз за первую победу: три эксклюзивные карточки «Вершина».','First title reward: three exclusive Summit cards.'))+'</p></section>';
 }else if(tab==='matchSetup'){
  p.innerHTML=back()+title('Параметры матча','Формат, команды и уровень ИИ.')+'<div class="box"><div class="chipRow">'+formats(n)+'</div><div class="form">'+
   '<label>Твоя команда<select data-conf="home">'+options(M.teams,cfg.home)+'</select></label><label>Соперник<select data-conf="away">'+options(M.teams,cfg.away)+'</select></label>'+
   '<label>Сложность<select data-conf="diff">'+options(M.diffs,cfg.diff)+'</select></label><label>Длительность<select data-conf="duration">'+[[90,'1:30'],[150,'2:30'],[240,'4:00']].map(([v,l])=>'<option value="'+v+'"'+(cfg.duration===v?' selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
   (n===3?'<label>Вратарь в 3 × 3<select data-setting="keeper"><option value="rush" '+(cfg.keeper==='rush'?'selected':'')+'>Подключается к атаке</option><option value="fixed" '+(cfg.keeper==='fixed'?'selected':'')+'>Остаётся в воротах</option></select></label>':'')+
   '<label>Состав соперника<select data-setting="rival">'+[['regular','Обычный состав'],['bronze','Бронзовые карточки'],['silver','Серебряные карточки'],['elite','Элитные карточки']].map(([v,l])=>'<option value="'+v+'" '+((cfg.rival||'regular')===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div>'+
   '<div class="panelActions">'+navLink('squad','Состав')+navLink('arenas','Арены')+'<button class="primary" data-mode="quick">Начать матч</button></div></div>';
 }else if(tab==='training'){
  p.innerHTML=back()+title('Тренировка','Свободная игра и стандарты без таймера.')+'<div class="modeGrid">'+
   modeTile('Свободная игра','practice','Потренируй пас, отбор и удар.')+modeTile('Серия пенальти','shootout','По пять ударов против ИИ. При ничьей — дополнительные пары.')+modeTile('Тренировка пенальти','penalty','Выбери угол белой стрелкой.')+modeTile('Штрафные','freekick','Подбери силу, чтобы перебросить стенку.')+'</div>'+
   '<div class="box form">'+takerSelect('penalty',takers(),state.drillTakers.penalty||takers()[4].id)+takerSelect('freekick',takers(),state.drillTakers.freekick||takers()[4].id)+'</div>';
 }else if(tab==='squad'){
  const roster=M.roster(team),list=M.line(state,n);
  p.innerHTML='<div class="clubHeading">'+crest(teamStyle(team,state.kit))+'</div>'+title('Состав','Перетащи карточку на другую или нажми «Поменять» у двух игроков.')+
    '<div class="box"><div class="form"><label>Команда<select data-conf="home">'+options(M.teams,cfg.home)+'</select></label><label>Схема<select data-conf="'+shapeKey(n)+'">'+options(M.splitFormats(cfg),cfg[shapeKey(n)])+'</select></label></div><p>'+esc(shape.desc)+'</p><div class="chipRow">'+formats(n)+'</div></div>'+
    '<h3>Старт</h3><div class="cardGrid rosterGrid">'+list.map((i,slot)=>squadCard(roster[i],i,M.fieldRole(shape,slot,n))).join('')+'</div><h3>Запас</h3><div class="cardGrid rosterGrid">'+roster.map((c,i)=>!list.includes(i)?squadCard(c,i):'').join('')+'</div>';
 }else if(tab==='club'){
  p.innerHTML='<div class="clubHeading">'+crest(teamStyle(team,state.kit))+'</div>'+title('Мой клуб','Собирай карточки, улучшай состав и проверяй его в матче.')+navPanel(clubTabs)+
   '<div class="box clubDesk"><span class="kick">◆ '+money(state.coins)+'</span><span>'+state.owned.length+' / '+M.cards.length+' <span>карточки</span></span><button class="primary" data-mode="club">Играть клубом</button></div>';
 }else if(tab==='clubLine'){
  const ids=new Set(state.owned), registered=M.cards.filter(c=>ids.has(c.id)).sort((a,b)=>b.rate-a.rate);
  const ownTeam=M.roster(team), line=M.line(state,n);
  const slots=state.slots.slice(0,n).map((id,i)=>M.cards.find(c=>c.id===id)||ownTeam[line[i]]||ownTeam[i]);
  const lane=(role)=>shape.points.map((_,i)=>i).filter(i=>M.fieldRole(shape,i,n)===role);
  const types=[['НП','Атака','Attack'],['ПЗ','Полузащита','Midfield'],['ЗЩ','Защита','Defence'],['ВР','Вратарь','Goalkeeper']];
  const layout=types.filter(([role])=>lane(role).length).map(([role,ru,en])=>'<div class="lineLane"><span data-no-translate>'+bilingual(ru,en)+'</span><div>'+lane(role).map(i=>{
   const card=slots[i], owned=registered.filter(c=>i===0?c.role==='ВР':c.role!=='ВР'), id=state.slots[i];
   return '<div class="fieldSlot" data-club-slot="'+i+'" draggable="true">'+cardHtml(card,id?'':'Основа',id?null:(line[i]??i),role)+
    '<label class="srOnly" for="clubSlot'+i+'">'+bilingual('Карточка позиции ','Card for slot ')+(i+1)+'</label><select id="clubSlot'+i+'" data-slot="'+i+'"><option value="">Основа</option>'+owned.map(c=>'<option value="'+esc(c.id)+'"'+(c.id===id?' selected':'')+' data-no-translate>'+esc(nameOf(c))+' · '+R.roleFit(c,role)+'</option>').join('')+'</select></div>';
  }).join('')+'</div></div>').join('');
  p.innerHTML=back('club')+title('Состав клуба',bilingual('Выбери карточку на позицию или перетащи полевого игрока в другую ячейку.','Choose a card for a slot or drag an outfield player to another slot.'))+
   '<section class="clubPitch"><header><b>'+esc(shape.name)+' · '+Math.round(Season.strength(slots))+' OVR</b><div class="chipRow">'+formats(n)+'</div></header>'+layout+'</section><div class="panelActions"><button class="primary" data-mode="club">Играть клубом</button>'+navLink('summit','Турнир «Вершина»')+'</div>';
 }else if(tab==='objectives'){
  const ready=O.tasks.filter(t=>O.progress(state,t)>=t.need&&!state.objectives.claimed.includes(t.id)).length;
  const summary=state.objectives.claimed.length+' / '+O.tasks.length;
  p.innerHTML=back('club')+'<section class="objectiveBoard" data-no-translate><header><span class="kick">'+bilingual('СЕЗОН 05 / ПРОГРЕСС','SEASON 05 / PROGRESS')+'</span><h2>'+bilingual('Задания клуба','Club objectives')+'</h2><p>'+bilingual('Задания засчитываются после сыгранного до конца матча. Тренировки не учитываются.','Objectives count after a completed match. Training does not count.')+'</p><div class="objectiveBadges"><b>'+summary+' '+bilingual('наград получено','claimed')+'</b><b>'+ready+' '+bilingual('готово забрать','ready to claim')+'</b></div></header><div class="objectiveGrid">'+O.tasks.map(t=>{
   const n=Math.min(O.progress(state,t),t.need), claimed=state.objectives.claimed.includes(t.id), id=t.id;
   const reward=t.kind==='coins'?'◆ '+money(t.amount):t.kind==='player'?bilingual('Эксклюзив · 88 OVR','Exclusive · 88 OVR'):bilingual('Набор · 3 карточки','Pack · 3 cards');
   const bands=O.bands[id]?.map(a=>a.join('–')).join(' / ');
   return '<article class="objective" data-done="'+claimed+'" data-ready="'+(!claimed&&n===t.need)+'"><span class="kick">'+reward+'</span><h3>'+esc(bilingual(t.ru,t.en))+'</h3><p>'+esc(bilingual(t.desc,t.descEn))+'</p>'+(bands?'<small>'+esc(bands)+' OVR</small>':'')+'<div class="objectiveMeter"><progress aria-label="'+esc(bilingual(t.ru,t.en))+'" value="'+n+'" max="'+t.need+'"></progress><b>'+n+' / '+t.need+'</b></div><button class="outline" type="button" data-claim="'+id+'" '+(n<t.need||claimed?'disabled':'')+'>'+(claimed?bilingual('Получено','Claimed'):bilingual('Забрать награду','Claim reward'))+'</button></article>';
  }).join('')+'</div></section>';
 }else if(tab==='store'){
  p.innerHTML=back('club')+title('Магазин','Только игровые монеты. Шансы указаны на одну карточку.')+'<div class="packGrid">'+storePacks().map(([k,v])=>packInfo(k,v)).join('')+'</div>';
 }else if(tab==='collection'){
  const ownedIds=new Set(state.owned),owned=M.cards.filter(c=>ownedIds.has(c.id)&&(collectionTier==='all'||c.tier===collectionTier)).sort((a,b)=>b.rate-a.rate);
  const pages=Math.max(1,Math.ceil(owned.length/48));collectionPage=M.clamp(collectionPage,0,pages-1);const visible=owned.slice(collectionPage*48,collectionPage*48+48);
  const pager=pages>1?'<div class="panelActions"><button class="outline" data-cpage="'+(collectionPage-1)+'" '+(collectionPage===0?'disabled':'')+'>Назад</button><span>'+(collectionPage+1)+' / '+pages+'</span><button class="outline" data-cpage="'+(collectionPage+1)+'" '+(collectionPage===pages-1?'disabled':'')+'>Далее</button></div>':'';
  p.innerHTML=back('club')+title('Коллекция',state.owned.length+' / '+M.cards.length)+
   '<label class="inlineField">Редкость<select id="tierFilter">'+[['all','Все'],['bronze','Бронза'],['silver','Серебро'],['gold','Золото'],['elite','Элита'],['promo','Промо']].map(([v,l])=>'<option value="'+v+'" '+(collectionTier===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
   (owned.length?'<div class="cardGrid">'+visible.map(c=>cardHtml(c)).join('')+'</div>'+pager:'<div class="box"><p>Здесь пока нет карточек.</p>'+navLink('store','Магазин')+'</div>');
 }else if(tab==='exchange'){
  const challenge=R.challenges[challengeId],eligible=M.cards.filter(c=>R.isChallengeEligible(state,challengeId,c));
  selectedSbc=new Set([...selectedSbc].filter(id=>eligible.some(c=>c.id===id)));
  p.innerHTML=back('club')+title('Испытания','Выбери одно из испытаний клуба.')+
    '<div class="challengePicker">'+Object.values(R.challenges).map(c=>'<button class="outline" data-challenge="'+c.id+'" aria-pressed="'+(c.id===challengeId)+'" data-no-translate>'+esc(state.lang==='en'?c.nameEn:c.name)+'</button>').join('')+'</div>'+
    '<div class="box"><p data-no-translate>'+esc(state.lang==='en'?challenge.descriptionEn:challenge.description)+'</p><p>Карточки в составе защищены. Сданные карточки исчезнут из коллекции.</p><div class="panelActions"><button class="primary" id="exchangeGo" '+(selectedSbc.size===challenge.count?'':'disabled')+'><span>Обменять</span> <b id="exchangeCount">'+selectedSbc.size+' / '+challenge.count+'</b></button></div></div>'+
    '<div class="cardGrid">'+eligible.map(c=>'<div>'+cardHtml(c)+'<label class="tradeCheck"><input type="checkbox" data-trade="'+c.id+'" '+(selectedSbc.has(c.id)?'checked':'')+'> <span>Выбрать</span></label></div>').join('')+'</div>';
 }else if(tab==='settings'){
  p.innerHTML=title('Настройки',bilingual('Язык, звук, производительность и управление.','Language, sound, performance and controls.'))+
   '<div class="settingsGrid">'+musicPanel()+'<div class="box graphicsPanel"><h2>'+bilingual('Графика','Graphics')+'</h2>'+qualityControl(cfg)+'<p>'+bilingual('Не влияет на физику, управление или рейтинг игрока.','Does not change physics, controls or player ratings.')+'</p>'+cameraSettings()+'</div></div>'+
   '<details class="settingsFold"><summary>'+tr('Управление')+'</summary>'+controlsPage()+'</details><details class="settingsFold"><summary>'+bilingual('Промокоды и сохранение','Promo codes and save data')+'</summary><div class="box inlineSettings"><form class="inlineField" id="promoForm"><label for="promoInput">Промокод</label><input id="promoInput" maxlength="24" autocomplete="off" placeholder="Введи код"><button class="outline">Применить</button></form><button class="outline danger" id="resetProgress" type="button">'+bilingual('Сбросить прогресс','Reset progress')+'</button></div></details>';

 }else if(tab==='kit'){
 const k=state.kit;
 p.innerHTML=title('Редактор формы','Твоя форма на поле и в меню')+
 '<div class="split"><div class="box"><h2>Форма и клуб</h2><p>Оригинальный комплект для команды хозяев. Можно вернуть стандартную форму одним переключателем.</p><div class="kitForm">'+
 '<label>Название клуба<input maxlength="22" data-kit="club" value="'+esc(k.club)+'"></label>'+
 '<label>Номер капитана<input type="number" min="1" max="99" data-kit="number" value="'+k.number+'"></label>'+
 '<label>Основной цвет<input type="color" data-kit="main" value="'+k.main+'"></label>'+
 '<label>Дополнительный цвет<input type="color" data-kit="second" value="'+k.second+'"></label>'+
 '<label>Рисунок<select data-kit="pattern">'+[['plain','Однотонная'],['stripe','Полоса'],['split','Пополам'],['hoops','Горизонтальные полосы'],['chevron','Шеврон'],['pins','Тонкие полосы']].map(([x,l])=>'<option value="'+x+'"'+(x===k.pattern?' selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
 '<label>Эмблема<select data-kit="crest"><option value="">По умолчанию</option>'+M.teams.map(x=>'<option value="'+x.id+'" '+(x.id===k.crest?'selected':'')+'>'+x.name+'</option>').join('')+'</select></label><label>На поле<select data-kit="enabled"><option value="yes"'+(k.enabled?' selected':'')+'>Своя форма</option><option value="no"'+(!k.enabled?' selected':'')+'>Исходная форма клуба</option></select></label></div><div class="panelActions"><button class="primary" id="kitApply">Применить свою форму</button></div></div>'+
 '<div class="box kitNote"><span class="kick">3D-ПРИМЕРОЧНАЯ</span><div class="kitCrest" id="kitCrest">'+crest(teamStyle(team,k))+'</div><h2 id="kitName" data-no-translate>'+esc(k.club)+'</h2><p>Справа вращается капитан в выбранной форме. Цвета и рисунок меняются сразу в 3D.</p></div></div>';
 }
 L.apply(p,state.lang);L.apply($('hero'),state.lang);updateExpiry();
}
function showDialog(html,actions,{semifinal=false,kind=''}={}){
 const x=$('dialog');x.dataset.kind=kind;$('dialogContent').innerHTML=html;$('dialogActions').replaceChildren();
 for(const [label,action] of actions){const b=document.createElement('button');b.textContent=label;b.className=$('dialogActions').children.length?'outline':'primary';
  b.onclick=()=>{x.close();action?.();};$('dialogActions').append(b);}
 L.apply(x,state.lang);x.dataset.stop=semifinal?'1':'0';if(!x.open)x.showModal();
}
function help(){showDialog('<h2>Управление</h2><p>'+['up','down','left','right'].map(a=>keyCaps(a)+' '+C.actions[a].toLowerCase()).join(' · ')+'</p><p>'+[['pass','пас / отбор'],['through','пас вразрез'],['cross','навес'],['slide','подкат'],['shot','удержать и отпустить для удара'],['run','рывок'],['switch','смена игрока'],['pause','пауза']].map(([a,l])=>keyCaps(a)+' '+l).join(' · ')+'. Вверх или вниз при ударе задаёт направление внутри ворот.</p><p>На телефоне есть экранные кнопки. В тренировке нет ограничения по времени, а монеты не начисляются.</p>',[['Понятно'],['Настроить клавиши',()=>switchTab('settings')]]);}
function setMode(k){
 if(!['quick','cup','club','summit','practice','street','penalty','freekick','shootout','stars'].includes(k))return;mode=k;if(k==='street')state.config.format=3;save();
 if(k==='cup'){cup={round:0,foe:state.config.away,final:(state.config.away+2)%M.teams.length};if(cup.final===state.config.home||cup.final===cup.foe)cup.final=(cup.final+1)%M.teams.length;if(cup.final===state.config.home||cup.final===cup.foe)cup.final=(cup.final+1)%M.teams.length;}
 else cup=null;
 if(k==='summit'&&!state.summit.active)return;
 start();
}
function start(){
 const n=mode==='street'?3:['penalty','freekick','shootout','stars'].includes(mode)?5:state.config.format;
 baseConfig={...state.config,lang:state.lang,drillTaker:state.drillTakers[mode==='shootout'?'penalty':mode],drillCards:[...state.owned],format:n,kit:{...state.kit},squad:M.line(state,n),slots:[...state.slots],mode};
 if(cup)baseConfig.away=cup.round===0?cup.foe:cup.final;
 if(mode==='practice')baseConfig.diff=1;
 const roleShape=M.splitFormats(baseConfig);
 if(mode==='summit'){
  const step=state.summit.step, tier=Season.rounds[step];if(!tier||!state.summit.active){switchTab('summit');return;}
  baseConfig.away=(baseConfig.home+step+1)%M.teams.length;
  baseConfig.summitRound=step;baseConfig.diff=tier.diff;
  const awayShape=roleShape[tier.diff>=4?1:0]||roleShape[0];
  baseConfig.awaySlots=Season.opponents(M.cards,Array.from({length:n},(_,i)=>M.fieldRole(awayShape,i,n)),tier.rate,baseConfig.away+step);
 }else if(mode==='club'&&state.config.rival==='regular'){
  const cardsById=new Map(M.cards.map(c=>[c.id,c]));
  const basePlayers=M.roster(M.teams[baseConfig.home]);
  const average=Season.strength(baseConfig.slots.slice(0,n).map((id,i)=>cardsById.get(id)||basePlayers[baseConfig.squad[i]]));
  const awayShape=roleShape[baseConfig.diff>=4?1:0]||roleShape[0];
  const target=M.clamp(Math.round(average-2+baseConfig.diff*1.25),64,94);
  baseConfig.awaySlots=Season.opponents(M.cards,Array.from({length:n},(_,i)=>M.fieldRole(awayShape,i,n)),target,baseConfig.away);
 }else baseConfig.awaySlots=rivalIds(state.config.rival,baseConfig.away,n);

 m=M.create(baseConfig);held.clear();touch.clear();shootAt=null;lastHud=0;lastDraw=0;lastTick=performance.now();
 document.body.classList.add('inMatch');document.body.classList.toggle('isDrill',Boolean(m.drill));document.body.classList.toggle('isShootout',Boolean(m.drill?.series));$('menu').hidden=true;$('match').hidden=false;$('same1').innerHTML=crest(teamStyle(m.home,m.cfg.kit))+'<span>'+esc(m.home.abbr)+'</span>';$('same2').innerHTML=crest(m.away)+'<span>'+esc(m.away.abbr)+'</span>';$('same1').style.setProperty('--team',m.home.home);$('same2').style.setProperty('--team',m.awayColor);
 $('matchArena').textContent=m.drill?tr(mode==='shootout'?'Серия пенальти':mode==='penalty'?'Пенальти':'Штрафные'):tr(m.arena.name)+(cup?' · '+tr(cup.round?'Финал':'Полуфинал'):mode==='summit'?' · '+bilingual('Раунд ','Round ')+(baseConfig.summitRound+1)+'/5':'');if(m.drill){$('same1').textContent=m.drill.series?bilingual('Ты','You'):tr('ГОЛ');$('same2').textContent=m.drill.series?bilingual('ИИ','CPU'):tr('УДАР');document.querySelector('.drillHint').textContent=state.lang==='en'?'Aim with the arrows · hold Shoot to add power':'Стрелки для прицеливания · удерживай кнопку удара для силы';}
 shownGoal=null;shootoutHudKey='';document.querySelector('.touch [data-act=shot]').textContent=bilingual('Удар','Shoot');fit();window.scrollTo(0,0);hud();game.render(m,false,performance.now());
}
function quit(){document.body.classList.remove('inMatch','isDrill','isShootout');m=null;shootAt=null;held.clear();touch.clear();$('match').hidden=true;$('menu').hidden=false;render();window.scrollTo(0,0);}
function fit(){
 for(const id of ['field','preview']){
  const c=$(id);if(!c.clientWidth||!c.clientHeight)continue;
  const scale=Math.min(1.44,window.devicePixelRatio||1,2048/c.clientWidth,1280/c.clientHeight)*(state.config.graphics==='low'?.72:1);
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
document.addEventListener('fullscreenchange',()=>{for(const id of ['fullscreen','matchFull']){$(id).title=tr(document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран');$(id).setAttribute('aria-label',$(id).title);}fit();});
function timeStr(){
 if(M.isPractice(m)){const e=Math.floor(m.elapsed);return String(Math.floor(e/60)).padStart(2,'0')+':'+String(e%60).padStart(2,'0');}
 const e=Math.floor(m.elapsed/m.cfg.duration*90*60);return String(Math.floor(e/60)).padStart(2,'0')+':'+String(e%60).padStart(2,'0');
}
function radar(){
 const c=$('radar').getContext('2d');const W=125,H=68;const to=(x,z)=>[W/2+x*55/m.field.x,H/2+z*30/m.field.z];
 c.fillStyle='#153e34';c.fillRect(0,0,W,H);c.strokeStyle='#8cc6ac';c.lineWidth=1;c.strokeRect(6.7,4.2,111.5,59.3);c.beginPath();c.moveTo(W/2,4);c.lineTo(W/2,63);c.stroke();c.beginPath();c.arc(W/2,H/2,9,0,Math.PI*2);c.stroke();for(const p of m.players){if(p.hidden)continue;const [x,y]=to(p.x,p.z);c.fillStyle=p.side===0?m.home.home:m.awayColor;c.fillRect(x-2,y-2,4,4);if(p.id===m.active){c.strokeStyle='#f9ffd9';c.strokeRect(x-3,y-3,6,6);}}
 const [x,y]=to(m.ball.x,m.ball.z);c.fillStyle='white';c.fillRect(x-1,y-1,2.6,2.6);
}
let shownGoal=null;
function scorerText(g){
 if(!g?.player)return bilingual('Автор не определён','Scorer unrecorded');
 return nameOf(g.player)+(g.own?bilingual(' (автогол)',' (own goal)'):'');
}
function hud(){
 $('score').textContent=m.score.join(' : ');$('clock').textContent=m.drill?.series?'PEN':timeStr();updateShootoutUI();
 const p=m.players[m.active];$('player').textContent=p.num+'  '+nameOf(p.profile).toUpperCase();$('possession').textContent=m.drill?(m.drill.series?m.drill.series.turn===0?bilingual('ТВОЙ УДАР','YOUR KICK'):bilingual('ТЫ В ВОРОТАХ','YOU ARE IN GOAL'):tr('Серия')+' '+m.drill.streak):tr(m.ball.owner===null?'МЯЧ В ИГРЕ':m.players[m.ball.owner].side===0?'МЯЧ У ТВОЕЙ КОМАНДЫ':'МЯЧ У СОПЕРНИКА');
 const stamina=$('stamina');stamina.value=p.stamina??1;stamina.classList.toggle('low',stamina.value<.39);stamina.title=bilingual('Выносливость','Stamina');stamina.setAttribute('aria-label',stamina.title);
 $('power').value=shootAt!==null?M.clamp((performance.now()-shootAt)/720,.08,1):0;
 const scorer=m.scoring.at(-1), scoring=Boolean(m.goalBall&&scorer&&!m.ended);
 $('banner').hidden=!m.message||m.ended;
 if(shownGoal!==(scoring?scorer:null)||!scoring){
  shownGoal=scoring?scorer:null;$('banner').classList.toggle('scorerBanner',scoring);
  const c=scorer?.player;
  if(scoring&&c)$('banner').innerHTML='<span class="goalPortrait">'+Portrait.svg(c)+'</span><div><small>'+bilingual('ГОЛ','GOAL')+' · '+scorer.minute+'′ · '+c.rate+' OVR</small><strong>'+esc(scorerText(scorer))+'</strong>'+nationHtml(c,true)+'</div>';
  else $('banner').textContent=tr(m.message);
 }
 const tag=$('latestScorer');tag.hidden=!scorer;tag.textContent=scorer?scorer.minute+'′ '+scorerText(scorer):'';

 radar();
}
function end(){
 if(!m||m.endShown)return;m.endShown=true;shootAt=null;
 if(m.drill?.series){
  const won=m.drill.series.winner===0;beep(won?'goal':'pass');
  showDialog('<section class="seriesResult" data-no-translate><span class="kick">'+bilingual('СЕРИЯ ПЕНАЛЬТИ','PENALTY SHOOTOUT')+'</span><h2>'+bilingual(won?'Ты выиграл!':'ИИ выиграл',won?'You won!':'CPU wins')+'</h2><p class="seriesFinal">'+m.score.join(' : ')+'</p>'+seriesMarkup(m)+'</section>',[[bilingual('Сыграть снова','Play again'),()=>setMode('shootout')],['В меню',quit]],{semifinal:true,kind:'shootout'});return;
 }
 const [a,b]=m.score;let prize=0,note=m.mode==='stars'? bilingual('Товарищеский матч: прогресс клуба не меняется.','Exhibition: no impact on club progress.'):'',next=null;
 if(m.abandoned){if(m.mode==='summit'){state.summit.active=false;save();}showDialog(report(m,'Счёт на момент остановки',0,m.mode==='summit'?bilingual('После выхода серия закончена.','Leaving ends your run.') : ''),[['В меню',quit]],{semifinal:true,kind:'report'});return;}
 if(cup){
  if(a>b&&cup.round===0){note='Полуфинал пройден. Следующий матч — финал.';next=['В финал',()=>{cup.round=1;start();}];}
  else if(a>b&&cup.round===1){state.stats.cups++;prize=350;note='Кубок твой! Премия за титул включена.';}
  else if(a===b){note='Ничья. Чтобы продолжить кубок, переиграй этот матч.';next=['Переиграть',start];}
  else note='Кубок завершён. Можно начать новый турнир.';
 }
 if(m.mode==='summit'){
  const outcome=Season.advance(state,m);
  const back=()=>switchTab('summit');
  if(outcome==='next'){note=bilingual('Раунд пройден. Соперник станет сильнее.','Round won. The next opponent is stronger.');next=[bilingual('Следующий раунд','Next round'),start];}
  else if(outcome==='win'){note=bilingual('Пять побед! Призовой пак ждёт в турнире.','Five wins! Your prize pack is in the tournament hub.');prize=500;next=[bilingual('К турниру','Tournament hub'),back];}
  else{note=bilingual('Попытка завершена. Начни новый турнир, чтобы попробовать снова.','Run ended. Start a new tournament to try again.');next=[bilingual('К турниру','Tournament hub'),back];}
 }
 const gain=M.result(state,m,prize);save();beep(a>b?'goal':'pass');
 const label=a>b?'ПОБЕДА':a<b?'ПОРАЖЕНИЕ':'НИЧЬЯ';
 showDialog(report(m,label,gain,note),next?[next,['В меню',quit]]:[['В меню',quit],['Ещё матч',()=>setMode(mode)]],{semifinal:true,kind:'report'});
}
function paused(){
 if(!m||m.ended||$('dialog').open)return;m.paused=true;shootAt=null;held.clear();touch.clear();
 const selected=m.drill&&!m.drill.shot&&!m.drill.wait&&m.drill.series?.turn!==1?takerSelect(m.drill.type,M.drillCandidates(m),m.drill.taker):'';
 showDialog('<h2>Пауза</h2><p data-no-translate>'+esc(m.home.name)+' '+m.score.join(' : ')+' '+esc(m.away.name)+' · '+timeStr()+'</p>'+
   matchStats(m)+selected+cameraSettings(m.cfg)+qualityControl(m.cfg),
   [['Продолжить',()=>{m.paused=false;}],...(m.drill?(m.drill.series?[]:[['Повторить попытку',()=>{m.paused=false;M.resetDrill(m);}]]) :[['Завершить матч',()=>{
    m.paused=true;showDialog('<h2>Завершить матч?</h2><p>Покажу отчёт, монеты за незавершённый матч не начисляются.</p>',[['Завершить матч',()=>{m.abandoned=true;m.ended=true;m.paused=false;end();}],['Назад',()=>{m.paused=false;paused();}]]);
   }]]),...(m.mode==='summit'?[]:[['В меню',quit]])]);
}
function beep(kind){
 if(muted)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});
 const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();osc.type='triangle';osc.connect(gain);gain.connect(audio.destination);osc.frequency.setValueAtTime(kind==='whistle'?1350:kind==='goal'?420:kind==='shot'?185:270,t);
 osc.frequency.exponentialRampToValueAtTime(kind==='whistle'?1170:kind==='goal'?780:92,t+.13);gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+.16);osc.start();osc.stop(t+.17);}catch{}
}
const has=g=>touch.has(g)||keys[g].some(k=>held.has(k));
function inputs(){return{x:Number(has('right'))-Number(has('left')),z:Number(has('down'))-Number(has('up')),sprint:has('run')};}
function goAction(kind){if(!m||m.paused||m.ended||$('dialog').open)return;const d=inputs();const value=kind==='shot'?Math.max(.24,(performance.now()-(shootAt??performance.now()))/670):0;if(M.action(m,kind,d.x,d.z,value))beep(kind);if(kind==='shot')shootAt=null;}
$('keeperControls').addEventListener('click',e=>{
 const b=e.target.closest('button[data-dive]');const d=m?.drill;
 if(!b||!d?.series||d.series.turn!==1||m.paused||m.ended||d.wait||d.shot)return;
 d.series.choice=Number(b.dataset.dive);if(M.action(m,'shot'))beep('shot');hud();
});
function shootStart(){if(m&&!m.paused&&!m.ended&&m.phase==='play'&&!m.drill?.shot)shootAt=performance.now();}
document.addEventListener('keydown',e=>{
 if(capturing!==null&&$('dialog').open){
  if(e.code==='Tab')return;
  e.preventDefault();if(e.repeat)return;
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing){$('keyStatus').textContent=tr('Выбери одну клавишу без сочетаний.');return;}
  const result=C.set(keys,capturing,e.code);
  if(result.error){$('keyStatus').textContent=tr(result.error);return;}
  const action=capturing;capturing=null;keys=result.map;saveKeys();held.clear();
  $('dialog').close();updateHints();render();$('page').querySelector('[data-bind="'+action+'"]')?.focus();
  toast('Клавиша сохранена');return;
 }
 if(!m||m.ended||$('dialog').open||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
 const action=C.owner(keys,e.code);if(!action)return;
 e.preventDefault();held.add(e.code);if(e.repeat)return;
 if(action==='pause'){paused();return;}
 if(['pass','through','cross','slide','switch'].includes(action))goAction(action);if(action==='shot')shootStart();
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
$('hero').addEventListener('click',e=>{if(e.target.id==='instant')setMode('quick');if(e.target.id==='practice')switchTab('training');});
$('page').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.bind)capture(b.dataset.bind);
 if(b.dataset.cpage!==undefined){collectionPage=Number(b.dataset.cpage);render();return;}
 if(b.dataset.profile)profile(M.cards.find(c=>c.id===b.dataset.profile));
 if(b.dataset.player!==undefined){const t=M.teams[state.config.home];profile(M.roster(t)[Number(b.dataset.player)],tab==='clubLine'?'club':t.id);}
 if(b.dataset.pick!==undefined){
  const k=Number(b.dataset.pick);
  if(selectedSub===null)selectedSub=k;else if(selectedSub===k)selectedSub=null;
  else{swapLine(selectedSub,k);return;}render();
 }
 if(b.dataset.format){state.config.format=Number(b.dataset.format);selectedSub=null;render();}
 if(b.id==='musicToggle'){if(music.current().playing)music.pause();else music.play().then(ok=>{if(!ok)toast('Звук недоступен');});updateMusic();}
 if(b.id==='musicNext'){music.next();updateMusic();}
 if(b.dataset.challenge&&R.challenges[b.dataset.challenge]){challengeId=b.dataset.challenge;selectedSbc.clear();render();return;}
 if(b.id==='exchangeGo'&&selectedSbc.size===R.challenges[challengeId].count){
  showDialog('<h2>Подтвердить обмен</h2><p>Выбранные карточки уйдут из коллекции.</p>',[['Обменять',()=>{
   const reward=R.exchangeChallenge(state,challengeId,[...selectedSbc],M.cards.filter(c=>!c.rewardOnly));
   if(!reward){toast('Обмен недоступен');return;}
   selectedSbc.clear();render();beep('goal');showDialog('<h2>Новая карточка</h2><div class="cardGrid">'+cardHtml(reward)+'</div>',[['Готово']]);
  }],['Отмена']]);
 }
 if(b.id==='resetKeys'){keys=C.fresh();saveKeys();updateHints();render();$('resetKeys').focus();toast('Стандартные клавиши восстановлены');}
 if(b.dataset.mode)setMode(b.dataset.mode);
 if(b.dataset.go)switchTab(b.dataset.go);
 if(b.dataset.stadium!==undefined){state.config[state.config.format===3?'streetArena':'stadium']=Number(b.dataset.stadium);render();toast('Арена выбрана');}
 if(b.id==='kitApply'){state.kit.enabled=true;render();toast('Своя форма включена');}
 if(b.hasAttribute('data-summit-start')){Season.enter(state);save();setMode('summit');return;}
 if(b.hasAttribute('data-summit-claim')){const got=Season.collect(state,M.cards);if(got){render();beep('goal');showDialog('<h2 data-no-translate>'+bilingual('Набор «Вершина»','Summit Pack')+'</h2><div class="cardGrid reveal">'+got.map(c=>cardHtml(c)).join('')+'</div>',[['Готово'],['В коллекцию',()=>switchTab('collection')]]);}return;}
 if(b.id==='resetProgress'){confirmReset();return;}
 if(b.dataset.claim){
  const earned=O.claim(state,b.dataset.claim,M.cards);if(!earned)return;
  render();beep('goal');
  if(earned.cards.length)showDialog('<h2 data-no-translate>'+bilingual('Награда клуба','Club reward')+'</h2><div class="cardGrid reveal">'+earned.cards.map(v=>cardHtml(v.card,v.duplicate?'Дубликат · +25':'')).join('')+'</div>',[['Готово'],['В коллекцию',()=>switchTab('collection')]]);
  else showDialog('<h2 data-no-translate>'+bilingual('Награда клуба','Club reward')+'</h2><p class="objectiveCoins" data-no-translate>+ ◆ '+money(earned.coins)+'</p>',[['Готово']]);
  return;
 }
 if(b.dataset.pack){
  const got=M.pack(state,b.dataset.pack);if(!got){render();toast('Набор недоступен');return;}
  const featured=got.slice().sort((a,b)=>b.card.rate-a.card.rate);
  const rare=featured.slice().sort((a,b)=>b.card.rate-a.card.rate).find(x=>!x.duplicate&&(x.card.chase||x.card.tier==='promo'||x.card.tier==='elite'&&x.card.rate>=90));
  render();beep('goal');
  let packPage=0;
  const results=()=>{
   const huge=got.length>25, page=huge?featured.slice(packPage*20,(packPage+1)*20):got;
   const newCards=got.filter(v=>!v.duplicate).length;
   const edit=inc=>()=>{packPage+=inc;results();};
   const actions=[['Готово'],...(huge&&packPage>0?[[bilingual('Предыдущие 20','Previous 20'),edit(-1)]]:[]),...(huge&&(packPage+1)*20<got.length?[[bilingual('Следующие 20','Next 20'),edit(1)]]:[]),['В коллекцию',()=>switchTab('collection')]];
   const summary=huge?'<p data-no-translate>'+newCards+' / '+got.length+' '+bilingual('новых · страница ','new · page ')+(packPage+1)+' / '+Math.ceil(got.length/20)+'</p>':'<p>В коллекцию попали новые карточки. Дубликаты возвращают монеты.</p>';
   showDialog('<h2>Набор открыт</h2>'+summary+'<div class="cardGrid reveal">'+page.map(v=>cardHtml(v.card,v.duplicate?'Дубликат · +25':'')).join('')+'</div>',actions);
  };
  if(rare)showDialog(UI.walkout(rare.card,{lang:state.lang,name:nameOf(rare.card),duplicate:false,nation:nationHtml(rare.card)}),[['Показать весь набор',results]],{kind:'walkout'});else results();
 }
});
$('page').addEventListener('change',e=>{
 const t=e.target,d=t.dataset,val=t.value;
 if(t.id==='language'){state.lang=val==='en'?'en':'ru';applyLanguage();render();return;}
 if(t.id==='musicList'){state.music.list=val;music.setList(val);save();updateMusic();return;}
 if(d.taker){state.drillTakers[d.taker]=val;save();return;}
 if(d.camera){setCameraInput(t);return;}
 if(t.hasAttribute('data-quality')){setQuality(t.value);return;}
 if(t.id==='tierFilter'){collectionTier=val;collectionPage=0;render();return;}
 if(d.trade){
  if(t.checked&&selectedSbc.size>=R.challenges[challengeId].count){t.checked=false;return;}
  if(t.checked)selectedSbc.add(d.trade);else selectedSbc.delete(d.trade);
  $('exchangeCount').textContent=selectedSbc.size+' / '+R.challenges[challengeId].count;$('exchangeGo').disabled=selectedSbc.size!==R.challenges[challengeId].count;
 }
 if(d.setting){state.config[d.setting]=val;render();if(d.setting==='graphics')fit();return;}
 if(t.id==='assist'){state.config.assist=t.checked;save();}
 if(d.conf){selectedSub=null;const n=Number(val);state.config[d.conf]=n;if(state.config.home===state.config.away){if(d.conf==='home')state.config.away=(n+1)%6;else state.config.home=(n+1)%6;}render();}
 if(d.slot!==undefined){M.equip(state,Number(d.slot),val||null);render();}
 if(d.kit){const k=state.kit;if(d.kit==='enabled')k.enabled=val==='yes';else if(d.kit==='number')k.number=M.clamp(Number(val)||9,1,99);else if(d.kit==='club')k.club=val.trim().slice(0,22)||'Мой клуб';else k[d.kit]=val;$('sceneTitle').textContent=k.club;$('kitName').textContent=k.club;if($('kitCrest'))$('kitCrest').innerHTML=crest(teamStyle(M.teams[state.config.home],k));save();}
});
document.querySelector('.nav').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)switchTab(b.dataset.tab);});
$('home').onclick=()=>m?paused():switchTab('play');$('pause').onclick=paused;$('help').onclick=help;
$('sound').onclick=async()=>{if(music.current().playing)music.pause();else await music.play();muted=!music.current().playing;$('sound').setAttribute('aria-pressed',String(!muted));$('sound').setAttribute('aria-label',tr(muted?'Включить звук':'Выключить звук'));if(!muted)beep('pass');updateMusic();};
$('dialog').addEventListener('cancel',e=>{if(capturing!==null||$('dialog').dataset.stop==='1'){e.preventDefault();return;}if(m)m.paused=false;});
$('dialog').addEventListener('close',()=>{if(m?.paused)m.paused=false;});
function setQuality(v){state.config.graphics=v==='low'?'low':'high';if(m)m.cfg.graphics=state.config.graphics;else if(prev)prev.cfg.graphics=state.config.graphics;fit();save();}
function setCameraInput(t){const k=t.dataset.camera,v=k==='camera'?t.value:Number(t.value);state.config[k]=v;if(m)m.cfg[k]=v;save();}
$('page').addEventListener('input',e=>{const t=e.target;if(t.id==='musicVolume'){state.music.volume=Number(t.value);music.setVolume(state.music.volume);save();}
 if(t.dataset.camera&&t.type==='range')setCameraInput(t);
});
$('dialogContent').addEventListener('input',e=>{if(e.target.dataset.camera&&e.target.type==='range')setCameraInput(e.target);});
$('dialogContent').addEventListener('change',e=>{
 const d=e.target.dataset;if(d.camera)setCameraInput(e.target);
 if(e.target.hasAttribute('data-quality'))setQuality(e.target.value);
 if(d.taker&&m?.drill&&M.setDrillTaker(m,e.target.value)){state.drillTakers[d.taker]=e.target.value;save();hud();}
});
function applyLanguage(){L.apply(document,state.lang);updateHints();}
function confirmReset(){
 showDialog('<h2>'+bilingual('Сбросить прогресс?','Reset progress?')+'</h2><p>'+bilingual('Коллекция, монеты, задания, турнир и карьера будут удалены в этом браузере. Язык, управление и настройки графики останутся.','Your collection, coins, objectives, tournament and career will be deleted from this browser. Language, controls and graphics will stay.')+'</p>',[
  ['Отмена'],[bilingual('Удалить прогресс','Delete progress'),()=>{
   const fresh=M.initial();const keep={lang:state.lang,music:{...state.music},config:{...state.config}};Object.assign(state,fresh,keep);
   try{window.LigaCareerUI?.reset?.();if(window.LigaCareer?.KEY)localStorage.removeItem(window.LigaCareer.KEY);}catch{}
   collectionPage=0;selectedSbc.clear();render();toast(bilingual('Прогресс сброшен','Progress reset'));
  }]
 ]);
}
function swapLine(from,to){
 selectedSub=null;const ok=M.changeLine(state,state.config.format,from,to);
 render();toast(ok?'Состав обновлён':'Менять можно только совместимые позиции.');
}
let dragged=null;
$('page').addEventListener('dragstart',e=>{
 const k=e.target.closest('[data-drag],[data-club-slot]');if(!k||!['squad','clubLine'].includes(tab))return;
 dragged=Number(k.dataset.drag??k.dataset.clubSlot);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(dragged));k.classList.add('dragging');
});
$('page').addEventListener('dragover',e=>{if(dragged!==null&&e.target.closest('[data-drag],[data-club-slot]')){e.preventDefault();e.dataTransfer.dropEffect='move';}});
$('page').addEventListener('drop',e=>{
 const k=e.target.closest('[data-drag],[data-club-slot]');if(dragged===null||!k)return;e.preventDefault();
 const src=dragged,dst=Number(k.dataset.drag??k.dataset.clubSlot);dragged=null;
 if(tab==='clubLine'){if(src===dst||src===0||dst===0)return;[state.slots[src],state.slots[dst]]=[state.slots[dst],state.slots[src]];render();return;}
 swapLine(src,dst);
});
$('page').addEventListener('dragend',()=>{dragged=null;$('page').querySelector('.dragging')?.classList.remove('dragging');});
$('page').addEventListener('submit',e=>{
 if(e.target.id!=='promoForm')return;e.preventDefault();
 const code=$('promoInput').value.trim().toUpperCase(),before=state.coins;
 if(R.redeem(state,code)){save();$('promoInput').value='';toast((state.lang==='en'?'Coins added: ':'Начислено монет: ')+money(state.coins-before));}
 else toast(state.redeemedCodes.includes(code)||code===R.code&&state.testRedeemed?'Код уже использован':'Промокод не найден');
});
$('dialogContent').addEventListener('click',e=>{
 const b=e.target.closest('[data-profile]');if(b)profile(M.cards.find(c=>c.id===b.dataset.profile));
});
function frame(t){
 const dt=Math.min(.10,Math.max(0,(t-lastTick)/1000));lastTick=t;
 if(m&&!document.hidden){
  if(!m.ended){const a=m.score[0]+m.score[1],f=m.fouls[0]+m.fouls[1];const n=Math.max(1,Math.ceil(dt*120)), move=inputs();for(let i=0;i<n;i++)M.tick(m,dt/n,move);if(a!==m.score[0]+m.score[1])beep('goal');if(f!==m.fouls[0]+m.fouls[1])beep('whistle');}
  if(t-lastDraw>(m.cfg.graphics==='low'?30:13)){lastDraw=t;game.render(m,false,t);}
  if(t-lastHud>74){lastHud=t;hud();}
  if(m.ended)end();
 }else if(!m&&!document.hidden&&t-lastDraw>(state.config.graphics==='low'?46:29)){
  lastDraw=t;const cfg=state.config,order=M.line(state,cfg.format),k=tab+':'+JSON.stringify(cfg)+':'+JSON.stringify(state.kit)+':'+order.join(',')+':'+(tab==='clubLine'?state.slots.join(','):'');
  if(k!==previewKey){previewKey=k;prev=M.create({...cfg,squad:order,slots:state.slots,kit:{...state.kit,enabled:tab==='kit'||state.kit.enabled},mode:tab==='clubLine'?'club':'practice'});if(prev.players[prev.n-1])prev.players[prev.n-1].x=0;if(prev.players[prev.n*2-2])prev.players[prev.n*2-2].x=9;prev.ball.x=1;prev.ball.z=0;}
  prev.t=t/1000;preview.render(prev,true,t,tab==='matchSetup'?'squad':tab);
 }
 requestAnimationFrame(frame);
}
render();applyLanguage();fit();requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js?v=11').catch(()=>{}));
