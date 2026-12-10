(function(root,factory){
 'use strict';const u=factory(typeof module==='object'&&module.exports?require('./career.js'):root.LigaCareer,root);
 if(typeof module==='object'&&module.exports)module.exports=u;else root.LigaCareerUI=u;
})(globalThis,function(C,root){
 'use strict';
 const strings={
  lineup:['Стартовый состав','Starting XI'],lineupHint:['Назначь игроков на позиции или доверь выбор тренеру. Сыгранность падает вне родной позиции, а уставшие игроки снижают рейтинг.','Pick each starter or leave a slot on Auto. Out-of-position players reduce chemistry, and fatigue lowers ratings.'],
  formation:['Схема','Formation'],chemistry:['Сыгранность','Chemistry'],fitness:['Готовность','Fitness'],manual:['Ручной выбор','Manual'],auto:['Авто','Auto'],autoReset:['Сбросить состав и исключения','Reset Picks and Exclusions'],
  outOfPos:['Не своя позиция','Out of Position'],nativeRole:['Родная позиция','Natural Position'],bench:['Ротация и исключения','Rotation and Exclusions'],exclude:['Исключить','Exclude'],restore:['Вернуть в выбор','Make Available'],excluded:['Исключён','Excluded'],available:['Доступен','Available'],startRecord:['В основе','Starts'],xiSlot:['Позиция в стартовом составе','Starting XI Slot'],fallback:['Нет подходящего игрока','No Eligible Player'],est:['Ожидаемые голы (xG)','Expected Goals (xG)'],
  lineupFailed:['Неподходящая позиция или слишком мало доступных игроков.','Incompatible position or too few eligible players.'],
  career:['Карьера тренера','Manager Career'],intro:['Выбери вымышленный клуб и проведи его через сезон. Матчи рассчитываются, а не играются на поле.','Choose a fictional club and guide it through the season. Matches are simulated, not played on the pitch.'],seasons:['Две лиги · 40 клубов','Two leagues · 40 clubs'],
  setup:['Выбери клуб','Choose a club'],start:['Начать карьеру','Start Career'],head:['Управляй клубом','Run your club'],overview:['Обзор','Overview'],standings:['Таблица','Standings'],calendar:['Календарь','Calendar'],squad:['Состав','Squad'],transfers:['Трансферы','Transfers'],academy:['Академия','Academy'],manage:['Управление карьерой','Manage Career'],
  clubCalendar:['Матчи клуба','Club Fixtures'],leagueCalendar:['Матчи лиги','League Fixtures'],season:['Сезон','Season'],round:['Тур','Matchday'],next:['Следующий матч','Next Match'],last:['Последний матч','Last Match'],nextWeek:['Сыграть тур','Simulate Matchday'],simFive:['Сыграть 5 туров','Simulate 5 Matchdays'],simRest:['До конца сезона','Simulate to Season End'],nextSeason:['Новый сезон','Start Next Season'],active:['Текущий сезон','Current Season'],finished:['Сезон завершён','Season Complete'],tableTotals:['Итог сезона','Season Results'],
  league:['Лига','League'],club:['Клуб','Club'],position:['Место','Position'],played:['И','P'],wins:['В','W'],draws:['Н','D'],losses:['П','L'],goalDiff:['РМ','GD'],points:['О','Pts'],goals:['Мячи','Goals'],
  match:['Матч','Fixture'],home:['Дома','Home'],away:['Выезд','Away'],date:['Дата','Date'],result:['Счёт','Score'],future:['Предстоит','Upcoming'],all:['Все позиции','All Positions'],
  finance:['Трансферный бюджет','Transfer Budget'],strength:['Рейтинг стартовых 11','Starting XI Rating'],players:['Игроки','Players'],player:['Игрок','Player'],age:['Возраст','Age'],rating:['Рейтинг','Rating'],potential:['Потенциал','Potential'],price:['Цена','Price'],balance:['Бюджет','Budget'],deal:['Действие','Action'],
  plan:['Тактика','Tactics'],balanced:['Баланс','Balanced'],press:['Прессинг','High Press'],counter:['Контратаки','Counterattack'],planHint:['Тактика и рейтинг состава влияют на симуляцию.','Tactics and squad strength affect simulations.'],
  GK:['ВР','GK'],DF:['ЗЩ','DF'],MF:['ПЗ','MF'],FW:['НП','FW'],
  market:['Рынок игроков','Transfer Market'],marketHint:['Можно покупать игроков из обеих лиг. У продавца останется минимум 14 игроков и два вратаря.','Buy from either league. Selling clubs must retain at least 14 players and two goalkeepers.'],order:['Сортировка','Sort by'],affordable:['Сначала доступные','Affordable first'],sortedRating:['По рейтингу','Highest rating'],sortedPotential:['По потенциалу','Highest potential'],search:['Найти игрока или клуб','Search player or club'],buy:['Купить','Buy'],sell:['Продать','Sell'],confirm:['Подтвердить','Confirm'],cancel:['Отмена','Cancel'],dealTitle:['Подтвердить сделку','Confirm Deal'],atClub:['Клуб игрока','Player Club'],sales:['Предложение','Offer'],noBuyer:['Нет предложения','No Offer'],noBudget:['Не хватает бюджета','Insufficient Budget'],noSpace:['Состав заполнен','Squad Full'],noResults:['По этому запросу ничего нет.','No results match your filters.'],
  academyHint:['Новые выпускники приходят каждый сезон. Игроки до 23 лет улучшают рейтинг в рамках потенциала.','New academy candidates arrive each season. Players aged 23 or under can improve up to their potential.'],prospects:['Выпускники','Academy Prospects'],development:['Развитие','Development'],develop:['Тренировать +1','Train +1'],promote:['Подписать','Promote'],unavailable:['Недоступно','Unavailable'],trainHint:['Четыре тура между тренировками одного игрока.','A player needs four matchdays between training sessions.'],
  log:['Последние операции','Recent Transactions'],noLog:['Пока операций нет.','No transactions yet.'],history:['Прошлые сезоны','Season History'],noHistory:['Первый сезон ещё идёт.','The first season is still in progress.'],eventMatch:['Доход за матч','Match Income'],eventBuy:['Покупка','Purchase'],eventSell:['Продажа','Sale'],eventAcademy:['Подписание из академии','Academy Signing'],eventTraining:['Тренировка','Training'],eventSeason:['Премия за сезон','Season Prize'],
  clear:['Удалить карьеру','Delete Career'],clearTitle:['Удалить это сохранение?','Delete This Save?'],clearBody:['Календарь, составы и операции карьеры удалятся. Остальные режимы и клубная коллекция останутся.','Career fixtures, squads and transactions will be deleted. Other modes and your card collection stay intact.'],saved:['Карьера сохраняется в этом браузере.','Career progress is saved in this browser.'],volatile:['Браузер блокирует сохранение; прогресс временный.','Browser storage is blocked; progress is temporary.'],reset:['Карьера удалена.','Career deleted.'],done:['Готово','Done'],changed:['Сохранено','Saved'],failed:['Не получилось. Проверь бюджет и размер состава.','Action unavailable. Check your budget and squad size.'],more:['Ещё игроки','Show More'],empty:['Нет доступных игроков.','No eligible players.']
 };
 const esc=x=>String(x??'').replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'})[k]);
 const mounts=new WeakMap();
 let s=null,opened=false,saveOK=true,route='overview',filter={role:'all',order:'affordable',q:'',limit:24},viewLeague=null,calendarScope='clubCalendar',pickedRound=null,choice='metro-1',pending=null,message='';
 const names=['overview','standings','calendar','lineup','squad','transfers','academy','manage'];
 let lang='ru';
 const tr=k=>strings[k]?.[lang==='en'?1:0]||k;
 const name=o=>o?.[lang]??'';
 const club=id=>C.clubLookup[id];
 const fmt=n=>new Intl.NumberFormat(lang==='en'?'en-GB':'ru-RU',{style:'currency',currency:'EUR',notation:'compact',maximumFractionDigits:2}).format(n);
 const date=d=>new Intl.DateTimeFormat(lang==='en'?'en-GB':'ru-RU',{day:'2-digit',month:'short',timeZone:'UTC'}).format(d);
 const year=y=>y+'/'+String(y+1).slice(-2);
 const ley=id=>C.leagues.find(x=>x.id===id);
 const option=(value,label,selected)=>'<option value="'+esc(value)+'" '+(value===selected?'selected':'')+'>'+esc(label)+'</option>';
 const badge=c=>'<span aria-hidden="true" class="career-crest" style="--cc:'+c.color+'">'+esc(c.en.split(' ').map(w=>w[0]).slice(0,3).join(''))+'</span>';
 const clubName=id=>badge(club(id))+'<span>'+esc(name(club(id)))+'</span>';
 function get(){if(opened)return;opened=true;try{s=C.load(root.localStorage.getItem(C.KEY));}catch{saveOK=false;}if(s){viewLeague=club(s.clubId).league;choice=s.clubId;}}
 function save(){try{if(s)root.localStorage.setItem(C.KEY,JSON.stringify(s));else root.localStorage.removeItem(C.KEY);saveOK=true;}catch{saveOK=false;}}
 function btn(k,action,value=null,disabled=false){return '<button type="button" class="career-action" data-c-act="'+esc(action)+'"'+(value===null?'':' data-c-value="'+esc(value)+'"')+(disabled?' disabled':'')+'>'+esc(tr(k))+'</button>';}
 const section=(k,detail='')=>'<div class="career-subhead"><h3>'+esc(tr(k))+'</h3>'+(detail?'<p>'+esc(tr(detail))+'</p>':'')+'</div>';
 function options(values,selected,f=tr){return values.map(x=>option(x,f(x),selected)).join('');}
 function empty(k='empty'){return '<p class="career-empty">'+esc(tr(k))+'</p>';}
 function picker(){
  let groups='';
  for(const l of C.leagues){
   groups+='<fieldset class="career-league"><legend>'+esc(name(l))+'</legend><div class="career-teams">'+C.clubs.filter(x=>x.league===l.id).map(c=>'<button type="button" data-c-act="pick" data-c-value="'+c.id+'" aria-pressed="'+(choice===c.id)+'" class="career-team">'+badge(c)+'<span>'+esc(name(c))+'<small>'+c.rating+' · '+esc(fmt(c.budget))+'</small></span></button>').join('')+'</div></fieldset>';
  }
  return '<div class="career-title"><span>'+tr('seasons')+'</span><h2>'+tr('career')+'</h2><p>'+tr('intro')+'</p></div><div class="career-pickbar">'+clubName(choice)+btn('start','create')+'</div>'+groups;
 }
 function rowScore(f){return f?.score?f.score.join(' : '):null;}
 function fixtureCard(f,title){
  if(!f)return '';
  return '<article class="career-fixture"><span class="career-muted">'+esc(tr(title))+' · '+esc(date(f.date))+'</span><div class="career-fixture-teams"><span>'+clubName(f.home)+'</span><b>'+esc(rowScore(f)??'– : –')+'</b><span>'+clubName(f.away)+'</span></div></article>';
 }
 function standings(){
  const rows=C.standings(s,viewLeague);
  return section('standings')+'<div class="career-filters"><label>'+tr('league')+' <select data-c-filter="league">'+C.leagues.map(l=>option(l.id,name(l),viewLeague)).join('')+'</select></label></div>'+
   '<div class="career-scroll"><table class="career-table"><thead><tr><th scope="col">#</th><th scope="col">'+tr('club')+'</th>'+['played','wins','draws','losses','goalDiff','points'].map(k=>'<th scope="col">'+tr(k)+'</th>').join('')+'</tr></thead><tbody>'+
   rows.map(r=>'<tr '+(r.club.id===s.clubId?'class="career-own"':'')+'><td>'+r.position+'</td><th scope="row"><span class="career-club">'+clubName(r.club.id)+'</span></th><td>'+r.p+'</td><td>'+r.w+'</td><td>'+r.d+'</td><td>'+r.l+'</td><td>'+(r.gd>0?'+':'')+r.gd+'</td><td><strong>'+r.pts+'</strong></td></tr>').join('')+
   '</tbody></table></div>';
 }
 function calendar(){
  const current=pickedRound??Math.min(C.ROUNDS,s.round+1), league=calendarScope==='leagueCalendar';
  const items=league?C.roundFixtures(s,current,viewLeague):C.calendar(s);
  const scope='<div class="career-filters"><label>'+tr('calendar')+' <select data-c-filter="scope">'+options(['clubCalendar','leagueCalendar'],calendarScope)+'</select></label>'+
   (league?'<label>'+tr('league')+' <select data-c-filter="league">'+C.leagues.map(l=>option(l.id,name(l),viewLeague)).join('')+'</select></label><label>'+tr('round')+' <select data-c-filter="round">'+Array.from({length:C.ROUNDS},(_,i)=>option(i+1,i+1,current)).join('')+'</select></label>':'')+'</div>';
  return section('calendar')+scope+'<div class="career-scroll"><table class="career-table career-calendar"><thead><tr><th scope="col">#</th><th scope="col">'+tr('date')+'</th><th scope="col">'+tr('home')+'</th><th scope="col">'+tr('away')+'</th><th scope="col">'+tr('result')+'</th></tr></thead><tbody>'+
   items.map(f=>'<tr '+(f.round===s.round+1?'class="career-own"':'')+'><td>'+f.round+'</td><td>'+esc(date(f.date))+'</td><td><span class="career-club">'+clubName(f.home)+'</span></td><td><span class="career-club">'+clubName(f.away)+'</span></td><td>'+esc(rowScore(f)??'—')+'</td></tr>').join('')+
   '</tbody></table></div>';
 }
 function profileCard(p,details='',action=''){
  return '<article class="career-card" data-role="'+esc(p.role)+'"><div class="career-card-code"><span class="career-role">'+esc(tr(p.role))+'</span><strong>'+p.rating+'</strong></div><h4>'+esc(name(p))+'</h4><div class="career-card-meta"><small>'+tr('age')+' <b>'+p.age+'</b></small><small>'+tr('potential')+' <b>'+p.potential+'</b></small></div>'+details+action+'</article>';
 }
 function lineup(){
  const xi=C.lineup(s),metrics=C.teamMetrics(s),picked=new Set(xi.map(x=>x.player?.id)),excluded=new Set(s.excluded);
  const own=C.squad(s).sort((a,b)=>a.role.localeCompare(b.role)||b.rating-a.rating);
  const summary='<div class="career-kpis"><div><small>'+tr('strength')+'</small><strong>'+metrics.rating.toFixed(1)+'</strong></div><div><small>'+tr('chemistry')+'</small><strong>'+metrics.chemistry+' / 100</strong></div><div><small>'+tr('fitness')+'</small><strong>'+metrics.fitness+'%</strong></div></div>';
  const formation='<div class="career-filters career-lineup-controls"><label>'+tr('formation')+' <select data-c-filter="formation">'+Object.entries(C.formations).map(([id,f])=>option(id,f.name,s.formation)).join('')+'</select></label>'+btn('autoReset','autoReset')+'</div>';
  const slots='<div class="career-lineup">'+xi.map((entry,i)=>{
   const p=entry.player, role=entry.slot, eligible=own.filter(x=>!excluded.has(x.id)&&(x.role==='GK')===(role==='GK')).sort((a,b)=>Number(b.role===role)-Number(a.role===role)||b.rating-a.rating);
   const detail=p?'<small>'+esc(name(p))+' · '+esc(tr(entry.fit?'nativeRole':'outOfPos'))+' · <b>'+entry.fitness+'%</b></small>':'<small>'+tr('fallback')+'</small>';
   const value=entry.manual?p.id:'';
   return '<div class="career-lineup-slot" data-fit="'+(entry.fit?'yes':'no')+'"><span class="career-role">'+tr(role)+'</span><label><span class="career-a11y">'+tr('xiSlot')+' '+(i+1)+'</span><select data-c-filter="starter" data-c-slot="'+i+'">'+option('',tr('auto'),value)+eligible.map(x=>option(x.id,name(x)+' · '+tr(x.role)+' '+x.rating,value)).join('')+'</select>'+detail+'</label><strong>'+Math.round(entry.effective)+'</strong></div>';
  }).join('')+'</div>';
  const reserves=own.sort((a,b)=>Number(picked.has(a.id))-Number(picked.has(b.id))||b.rating-a.rating);
  const bench='<details class="career-bench"'+(excluded.size?' open':'')+'><summary>'+tr('bench')+' · '+reserves.length+'</summary>'+
   '<div class="career-bench-list">'+reserves.map(p=>'<div class="career-bench-row" data-excluded="'+(excluded.has(p.id)?'yes':'no')+'"><span class="career-role">'+tr(p.role)+'</span><span>'+esc(name(p))+' <b>'+p.rating+'</b><small>'+C.condition(s,p.id)+'% · '+(picked.has(p.id)?tr('lineup')+' · ':'')+tr('startRecord')+' '+C.gamesStarted(s,p.id)+'</small></span>'+btn(excluded.has(p.id)?'restore':'exclude','exclude',p.id)+'</div>').join('')+'</div></details>';
  return section('lineup','lineupHint')+summary+formation+slots+bench;
 }
 function squad(){
  const residents=C.squad(s).sort((a,b)=>['GK','DF','MF','FW'].indexOf(a.role)-['GK','DF','MF','FW'].indexOf(b.role)||b.rating-a.rating);
  return section('squad')+'<div class="career-actions">'+btn('lineup','route','lineup')+'</div><p class="career-muted">'+residents.length+' / '+C.MAX+' '+esc(tr('players'))+'</p><div class="career-cards">'+residents.map(p=>{
   const offer=C.saleOffer(s,p.id);
   return profileCard(p,offer?'<p class="career-line">'+esc(name(offer.club))+' · <b>'+esc(fmt(offer.price))+'</b></p>':'',btn(offer?'sell':'noBuyer','sellAsk',p.id,!offer));
  }).join('')+'</div>';
 }
 function market(){
  const q=filter.q.trim().toLocaleLowerCase(lang);
  const items=C.market(s,filter.role,filter.order).filter(x=>!q||[x.player.ru,x.player.en,x.club.ru,x.club.en].some(v=>v.toLocaleLowerCase(lang).includes(q)));
  const full=C.squad(s).length>=C.MAX;
  const opts='<div class="career-filters"><label>'+tr('position')+' <select data-c-filter="role">'+options(['all','GK','DF','MF','FW'],filter.role)+'</select></label><label>'+tr('order')+' <select data-c-filter="order">'+options(['affordable','rating','potential'],filter.order,x=>tr(({rating:'sortedRating',potential:'sortedPotential'})[x]||x))+'</select></label><label>'+tr('search')+' <input type="search" data-c-filter="search" maxlength="50" value="'+esc(filter.q)+'"></label></div>';
  if(!items.length)return section('market','marketHint')+opts+empty('noResults');
  return section('market','marketHint')+opts+'<div class="career-cards">'+items.slice(0,filter.limit).map(x=>{
   return profileCard(x.player,'<p class="career-line">'+esc(name(x.club))+' · <b>'+esc(fmt(x.price))+'</b></p>',btn(full?'noSpace':x.affordable?'buy':'noBudget','buyAsk',x.club.id+':'+x.player.id,full||!x.affordable));
  }).join('')+'</div>'+(items.length>filter.limit?'<div class="career-more">'+btn('more','more')+'</div>':'');
 }
 function academy(){
  const full=C.squad(s).length>=C.MAX,money=C.budget(s),prospects=C.academy(s),youth=C.squad(s).filter(x=>x.age<=23&&x.rating<x.potential).sort((a,b)=>b.potential-a.potential);
  return section('academy','academyHint')+'<h4 class="career-group">'+tr('prospects')+'</h4>'+(prospects.length?'<div class="career-cards">'+prospects.map(x=>profileCard(x.player,'<p class="career-line">'+esc(fmt(x.price))+'</p>',btn(full?'noSpace':money>=x.price?'promote':'noBudget','promote',x.player.id,full||money<x.price))).join('')+'</div>':empty())+
   '<h4 class="career-group">'+tr('development')+'</h4><p class="career-muted">'+tr('trainHint')+'</p>'+
   (youth.length?'<div class="career-cards">'+youth.map(p=>{const f=C.trainingCost(s,p.id);return profileCard(p,f===null?'':'<p class="career-line">'+esc(fmt(f))+'</p>',btn(f===null?'unavailable':money<f?'noBudget':'develop','develop',p.id,f===null||f>money));}).join('')+'</div>':empty());
 }
 function overview(){
  const f=C.calendar(s),pressed=s.round===C.ROUNDS,p=C.standings(s).find(x=>x.club.id===s.clubId),next=f[s.round];
  const preview=next?'<p class="career-muted">'+esc(tr('est'))+' · '+C.expected(s,next.home,next.away).map(x=>new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2}).format(x)).join(' : ')+'</p>':'';
  return section('overview')+'<div class="career-kpis"><div><small>'+tr('finance')+'</small><strong>'+esc(fmt(C.budget(s)))+'</strong></div><div><small>'+tr('position')+'</small><strong>'+p.position+' / 20</strong></div><div><small>'+tr('strength')+'</small><strong>'+Math.round(C.clubStrength(s,s.clubId))+'</strong></div></div>'+
   '<div class="career-fixtures">'+fixtureCard(next,'next')+fixtureCard(f[s.round-1],'last')+'</div>'+preview+
   (pressed?'<div class="career-actions"><strong>'+tr('finished')+'</strong> '+btn('nextSeason','nextSeason',null,s.season>=C.START+30)+'</div>':
    '<div class="career-actions">'+btn('nextWeek','advance')+btn('simFive','five')+btn('simRest','endAsk')+'</div>')+
   '<div class="career-actions">'+btn('lineup','route','lineup')+'</div><div class="career-tactic"><label>'+tr('plan')+' <select data-c-filter="tactic">'+options(C.tactics,s.tactic)+'</select></label><p class="career-muted">'+tr('planHint')+'</p></div>';
 }
 function operations(){
  const events={match:'eventMatch',buy:'eventBuy',sell:'eventSell',academy:'eventAcademy',training:'eventTraining',season:'eventSeason'};
  return section('manage')+'<p class="career-muted">'+tr(saveOK?'saved':'volatile')+'</p>'+section('log')+
   (s.ledger.length?'<div class="career-ledger">'+s.ledger.slice(0,15).map(l=>{
    const p=l.id?C.viewPlayer(s,l.id):null;
    return '<div><span>'+tr(events[l.type]||'log')+(p?' · '+esc(name(p)):'')+' <small>'+esc(year(l.season))+' · '+tr('round')+' '+l.round+'</small></span><b data-way="'+(l.amount>0?'plus':'minus')+'">'+esc(fmt(l.amount))+'</b></div>';
   }).join('')+'</div>':empty('noLog'))+section('history')+
   (s.past.length?'<div class="career-ledger">'+s.past.map(p=>'<div><span>'+esc(year(p.season))+'</span><b>'+tr('position')+' '+p.position+' · '+tr('points')+' '+p.pts+'</b></div>').join('')+'</div>':empty('noHistory'))+
   '<div class="career-actions career-danger">'+btn('clear','clearAsk')+'</div>';
 }
 function confirmation(){
  if(!pending)return '';
  let label='dealTitle',note='';
  if(pending.type==='clear'){label='clearTitle';note=tr('clearBody');}
  else if(pending.type==='end'){label='simRest';note=tr('round')+' '+(s.round+1)+'–'+C.ROUNDS;}
  else {
   const p=C.viewPlayer(s,pending.id), from=club(pending.from);
   if(p&&from)note=name(p)+' · '+name(from)+' · '+fmt(pending.amount);
  }
  return '<aside class="career-confirm" role="alert" tabindex="-1"><div><h4>'+tr(label)+'</h4><p>'+esc(note)+'</p></div><div class="career-actions">'+btn(pending.type==='clear'?'clear':'confirm','confirm')+btn('cancel','cancel')+'</div></aside>';
 }
 const pages={overview,standings,calendar,lineup,squad,transfers:market,academy,manage:operations};
 function content(){
  if(!s)return picker();
  const c=club(s.clubId);
  return '<div class="career-title"><span>'+tr('career')+' · '+esc(name(ley(c.league)))+'</span><h2>'+clubName(c.id)+'</h2><p>'+tr('season')+' '+year(s.season)+' · '+tr('round')+' '+s.round+'/'+C.ROUNDS+'</p></div><nav class="career-nav" aria-label="'+esc(tr('career'))+'">'+names.map(k=>'<button type="button" data-c-act="route" data-c-value="'+k+'" '+(route===k?'aria-current="page"':'')+'>'+esc(tr(k))+'</button>').join('')+'</nav>'+confirmation()+'<div class="career-page">'+pages[route]()+'</div>';
 }
 function paint(container,focus=null){
  container.innerHTML='<section class="career" data-no-translate lang="'+lang+'">'+content()+'<p class="career-status" role="status">'+esc(message?tr(message):tr(saveOK?'saved':'volatile'))+'</p></section>';
  if(focus)container.querySelector(focus)?.focus();
 }
 function handle(container,action,value){
  let target=null,modified=false,success=false;message='';
  if(action==='pick'&&!s&&club(value)){choice=value;target='[data-c-value="'+value+'"]';}
  else if(action==='create'&&!s){s=C.create(choice);viewLeague=club(choice).league;route='overview';modified=true;success=true;target='[data-c-value=overview]';}
  else if(!s)return;
  else if(action==='route'&&Object.hasOwn(pages,value)){route=value;pending=null;target='[data-c-value="'+value+'"]';}
  else if(action==='advance'||action==='five'){
   const n=action==='five'?5:1;for(let i=0;i<n;i++)if(C.advance(s))success=true;
   modified=true;target='[data-c-act='+action+']';
  } else if(action==='autoReset'){C.autoLineup(s);success=true;modified=true;target='[data-c-act=autoReset]';}
  else if(action==='exclude'){
   const ok=C.exclude(s,value);if(ok)save();message=ok?'changed':'lineupFailed';paint(container,'[data-c-value="'+value+'"]');return;
  } else if(action==='endAsk'){pending={type:'end'};target='.career-confirm';}
  else if(action==='nextSeason'){success=C.seasonNext(s);modified=true;if(success)pickedRound=null;}
  else if(action==='clearAsk'){pending={type:'clear'};target='.career-confirm';}
  else if(action==='cancel'){pending=null;}
  else if(action==='more'){filter.limit+=24;target='[data-c-act=more]';}
  else if(action==='buyAsk'){
   const [from,id]=value.split(':'),p=C.viewPlayer(s,id);
   if(p&&club(from)){pending={type:'buy',id,from,amount:C.price(p)};target='.career-confirm';}
  } else if(action==='sellAsk'){const offer=C.saleOffer(s,value);if(offer){pending={type:'sell',id:value,from:offer.club.id,amount:offer.price};target='.career-confirm';}}
  else if(action==='promote'||action==='develop'){success=(action==='promote'?C.promote:C.develop)(s,value);modified=true;}
  else if(action==='confirm'&&pending){
   const d=pending;pending=null;
   if(d.type==='clear'){reset();paint(container);return;}
   if(d.type==='buy')success=C.buy(s,d.from,d.id);
   if(d.type==='sell')success=C.sell(s,d.id);
   if(d.type==='end'){while(s.round<C.ROUNDS)C.advance(s);success=true;}
   modified=true;
  }
  if(modified){if(success)save();message=success?'changed':'failed';}
  paint(container,target);
 }
 function reset(){opened=true;pending=null;choice='metro-1';s=null;route='overview';viewLeague=null;calendarScope='clubCalendar';pickedRound=null;filter={role:'all',order:'affordable',q:'',limit:24};save();message='reset';}
 function render(container,opts={}){
  if(!container||!C)return;
  get();lang=opts.lang==='en'?'en':'ru';
  if(!mounts.has(container)){
   const listener=e=>{const b=e.target.closest?.('[data-c-act]');if(!b||!b.closest('.career'))return;handle(container,b.dataset.cAct,b.dataset.cValue);};
   const onChange=e=>{
    const t=e.target,key=t.dataset?.cFilter;if(!key||!t.closest('.career')||!s)return;
    if(key==='league'&&ley(t.value))viewLeague=t.value;
    else if(key==='scope'&&['clubCalendar','leagueCalendar'].includes(t.value))calendarScope=t.value;
    else if(key==='round'&&Number(t.value)>=1&&Number(t.value)<=C.ROUNDS)pickedRound=Number(t.value);
    else if(key==='formation'){if(C.setFormation(s,t.value))save();}
    else if(key==='starter'){
     const idx=Number(t.dataset.cSlot),ok=C.pickStarter(s,idx,t.value||null);if(ok)save();
     message=ok?'changed':'lineupFailed';paint(container,'[data-c-slot="'+idx+'"]');return;
    }
    else if(key==='tactic'&&C.tactics.includes(t.value)){s.tactic=t.value;save();}
    else if(key==='role')filter.role=t.value;
    else if(key==='search')filter.q=t.value.slice(0,50);
    else if(key==='order')filter.order=t.value;
    filter.limit=24;paint(container,'[data-c-filter='+key+']');
   };
   const submit=e=>{if(e.target?.closest?.('.career'))e.preventDefault();};
   const keys=e=>{if(e.key==='Enter'&&e.target.dataset?.cFilter==='search'){e.preventDefault();onChange(e);}};
   container.addEventListener('click',listener);container.addEventListener('change',onChange);container.addEventListener('submit',submit);container.addEventListener('keydown',keys);
   mounts.set(container,true);
  }
  paint(container);
 }
 return Object.freeze({render,reset});
});
