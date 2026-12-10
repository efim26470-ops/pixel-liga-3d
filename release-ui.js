(function(root,factory){
 'use strict';
 const common=typeof module==='object'&&module.exports;
 const api=factory(common?require('./portraits.js'):root.LigaPortraits,common?require('./locale.js'):root.LigaLocale);
 if(common)module.exports=api;else root.LigaReleaseUI=api;
})(typeof globalThis==='undefined'?this:globalThis,function(Portraits,Locale){
 'use strict';
 const escape=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
 const shield='M8 13 32 6l24 7v23c0 11-11 19-24 23C19 55 8 47 8 36Z';
 const badges=Object.freeze({
  aurora:['#163d3b','#7ff7df',shield,'<path fill="none" stroke="#f4ffdc" stroke-width="2" d="M17 25q8-11 17-11m-2 4q8-6 14-4"/><path d="M14 42 26 24l8 10 5-7 12 15H14Zm12-7 4 2-4-7-5 8 5-3Z"/>'],
  volna:['#143b69','#80d7ff','M32 6 55 15v20c0 12-10 21-23 23C19 56 9 47 9 35V15Z','<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3.2" d="M17 33q7-11 16-6t14-7M17 42q7-10 16-5t14-7"/><path d="M32 14l3 4-3 4-3-4Z"/>'],
  zarya:['#661f3b','#ffad8b','M32 5 56 18v27L32 60 8 45V18Z','<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.6" d="M16 43h32M20 37a12 12 0 0 1 24 0M32 15v5m-13 3 3 4m20 0 3-4m-33 9 5 1m30 0 5-1"/><path d="M23 37a9 9 0 0 1 18 0Z"/>'],
  polus:['#342763','#e9d8ff','M32 5 53 12l6 19-6 18-21 11-21-11-6-18 6-19Z','<path d="m32 14 4.8 13.2L50 32l-13.2 4.8L32 50l-4.8-13.2L14 32l13.2-4.8Z"/><path fill="#342763" d="m32 25 7 7-7 7-7-7Z"/>'],
  iskra:['#543018','#ffde75','M20 6h24l12 12v23L44 56H20L8 41V18Z','<path d="M36 13 17 35h13l-2 16 19-25H34Z"/><path fill="none" stroke="currentColor" stroke-width="1.7" d="M44 16v8m-4-4h8M17 40v6m-3-3h6"/>'],
  orbit:['#4b2358','#fbafd6','M32 5 55 13 58 34 47 52 32 59 17 52 6 34 9 13Z','<circle cx="32" cy="31" r="11"/><ellipse fill="none" stroke="#fdf9dd" stroke-width="2.4" cx="32" cy="32" rx="19" ry="6" transform="rotate(-27 32 32)"/><circle cx="45" cy="17" r="2.4"/>']
 });
 const fallback=['#20362e','#d7fc8e',shield,'<path fill="none" stroke="currentColor" stroke-width="2.8" d="m16 33 16-14 16 14-16 13Z"/><path d="M29 29h6v7h-6Z"/>'];
 const hex=x=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x);
 function crest(team){
  const k=typeof team==='string'?team:team?.id;
  const [bg,ink,shell,glyph]=Object.hasOwn(badges,k)?badges[k]:fallback;
  const custom=team&&typeof team==='object'&&hex(team.alt);
  const fill=custom&&hex(team.home)?team.home:bg, light=custom?team.alt:ink;
  return '<svg class="clubCrest" viewBox="0 0 64 64" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" style="color:'+light+'">'+
   '<path d="'+shell+'" fill="'+fill+'" stroke="currentColor" stroke-width="2.5"/><path d="'+shell+'" fill="none" stroke="currentColor" stroke-width=".7" opacity=".58" transform="translate(4 4) scale(.875)"/>'+
   '<g fill="currentColor">'+glyph+'</g></svg>';
 }
 const rare=Object.freeze({elite:['Элита','Elite'],promo:['Промо','Promo'],icon:['Икона лиги','League Icon'],hidden:['Скрытый бриллиант','Hidden Gem'],diamond:['Скрытый бриллиант','Hidden Gem']});
 const statLabels=[['pace','СКР','PAC'],['shot','УД','SHO'],['pass','ПАС','PAS'],['dribble','ДРБ','DRI'],['defense','ЗАЩ','DEF'],['physical','ФИЗ','PHY']];
 const keepLabels=[['diving','НЫР','DIV','defense'],['handling','РУК','HAN','physical'],['kicking','ВЫБ','KIC','pass'],['reflexes','РЕФ','REF','dribble'],['speed','СКР','SPD','pace'],['positioning','ПОЗ','POS','defense']];
 const numeric=(x,otherwise='—')=>x!==null&&x!==''&&Number.isFinite(Number(x))?Math.max(1,Math.min(99,Math.round(Number(x)))):otherwise;
 function walkout(card,opts={}){
  if(!card||typeof card!=='object')return '';
  const lang=opts.lang==='en'?'en':'ru',en=lang==='en', tier=card.chase?'icon':(card.hiddenGem||card.gem)&&card.tier!=='promo'?'diamond':Object.hasOwn(rare,card.tier)?card.tier:'elite';
  const displayName=opts.name??(en?card.nameEn||Locale?.name(card.name,'en'):card.name);
  const label=(en?card.seriesEn:card.series)||rare[tier][en?1:0];
  const role=en?(Locale?.text(card.role,lang)??card.role):card.role;
  const key=card.role==='ВР'||card.role==='GK'?keepLabels:statLabels;
  const keeper=card.gk||card.profile?.gk||card.keeper||card.gkStats||{};
  return '<section class="walkout" data-tier="'+tier+'" data-series="'+escape(card.seriesId||'')+'"><div class="walkoutBeam" aria-hidden="true"></div>'+
   '<div class="walkoutPortrait" aria-hidden="true">'+(Portraits?.svg(card)||'')+'</div><div class="walkoutCopy">'+
   '<span class="walkoutKicker">'+(en?'PACK WALKOUT':'ВЫХОД ИЗ ПАКА')+'</span><span class="walkoutTier" data-no-translate>'+escape(label)+'</span>'+
   '<div class="walkoutLead"><span class="walkoutRate">'+numeric(card.rate)+' <small>'+escape(role)+'</small></span><h2 data-no-translate>'+escape(displayName)+'</h2></div>'+(opts.nation||'')+
   '<dl class="walkoutStats" data-no-translate>'+key.map(([k,a,b,other])=>'<div><dt>'+(en?b:a)+'</dt><dd>'+numeric(card[k]??keeper?.[k]??card[other])+'</dd></div>').join('')+'</dl>'+
   (opts.duplicate?'<p class="walkoutDupe">'+(en?'Duplicate · +25 coins':'Дубликат · +25 монет')+'</p>':'')+
   '</div></section>';
 }
 return Object.freeze({crest,walkout});
});
