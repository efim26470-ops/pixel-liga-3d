'use strict';
(function(root,factory){
 const portraits=factory();
 if(typeof module==='object'&&module.exports)module.exports=portraits;
 else root.LigaPortraits=portraits;
})(typeof globalThis==='undefined'?this:globalThis,function(){
 const skins=[
  ['#f3bf98','#df9a74','#9d5d4c','#663f39'],
  ['#e7ab78','#be7657','#794634','#512d31'],
  ['#bc7f60','#965a49','#5d382e','#3e2831'],
  ['#93634f','#784b42','#50343a','#312532'],
  ['#d69270','#af6656','#713f39','#482d38'],
  ['#efcca7','#d99e81','#a4675d','#663f45'],
  ['#a87a56','#825949','#57383b','#3c2736']
 ];
 const hair=[
  ['#292b3d','#424858','#171d2d'],['#33282d','#58434a','#231d2b'],
  ['#3b2b35','#624554','#2a202e'],['#9b6143','#c08355','#654438'],
  ['#ae8250','#d3ac69','#77583c'],['#253735','#46534a','#162629'],
  ['#5b3737','#895249','#402b37'],['#767985','#9d99a0','#4c5165']
 ];
 const shirts=[
  ['#31a895','#1d695d','#e3f6b6'],['#7961c7','#463a83','#dfd1fe'],
  ['#e86d68','#a03d4f','#ffe4b2'],['#4494cc','#285581','#c8ebf3'],
  ['#c5a447','#786034','#f8f2d0'],['#e083b0','#8c436c','#fbe3f0'],
  ['#8caa68','#516c46','#e6f4be'],['#c86d43','#794333','#ffe4c3'],
  ['#5c8ca4','#315368','#dce9f0']
 ];
 const hairShapes=[
  ['M12 16V10h3V7h5V5h20v2h5v3h5v13h-4v-5h-3v-4h-9v2H23v-2h-6v8h-4z','M18 9h20v2h-9v2H18z'],
  ['M12 17V11h4V8h4V6h5V4h13v2h5v3h5v4h3v10h-5V17h-5v-4h-8v2h-9v3h-6v6h-5z','M24 7h15v3H27v3h-7v-2h4z'],
  ['M12 14h2V9h5V5h4V3h8v2h4V3h6v4h5v4h4v11h-5v-5h-6v-2h-6v2h-7v-4h-8v9h-5z','M20 8h7V6h5v5h-5v2h-7zm16-1h5v4h4v3h-8z'],
  ['M13 16v-4h5V9h5V7h18v2h5v3h4v8h-3v-4h-4v-2H21v2h-4v5h-4z','M25 9h13v2H25z'],
  ['M12 19v-7h4V8h6V6h5V4h13v2h5v3h4v4h3v8h-4v-3h-7v-3h-7v4h-5v-3h-7v3h-4v5h-5z','M26 7h12v2h6v3h-12v3h-6v-3h-5v-2h5z'],
  ['M11 20v-6h3v-4h5V7h6V5h15v2h6v3h5v6h2v8h-7v-5h-5v-4H23v3h-5v6h-6zm0 5h3v9h-3zm39 0h3v9h-3z','M19 11h7V8h14v2h-4v2h-10v2h-7z']
 ];
 const eyeColors=['#31554a','#3e4253','#6b413a','#303443','#53674b','#755542'];
 function seed(input){let h=2166136261;for(const c of String(input).slice(0,128))h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0;}
 function svg(card={}){
  card=card||{};
  const key=card.baseId||card.personId||card.id||card.name||'starter';
  const choose=(tag,variants)=>variants[seed(key+'|'+tag)%variants.length];
  const [light,mid,shadow,deep]=choose('skin',skins);
  const [darkHair,hairLight,hairDark]=choose('haircolor',hair);
  const [shirt,trim,cuff]=choose('shirt',shirts);
  const eye=choose('eye',eyeColors), facial=seed(key+'|facial')%9;
  const hairstyle=Number.isInteger(card.hair)&&card.hair>=0&&card.hair<6?card.hair:seed(key+'|style')%6;
  const [hairOutline,hairHighlight]=hairShapes[hairstyle];
  const angular=seed(key+'|angular')%3, asym=seed(key+'|brow')%3-1;
  const beard=facial===1?'M17 33h4v6h3v3h16v-3h4v-6h4v8h-3v5h-5v3H24v-2h-5v-4h-2z':
   facial===2?'M26 40h12v2h2v4h-4v3h-8v-3h-4v-4h2z':
   facial===3?'M24 34h7v2h2v-2h8v3h-4v2H27v-1h-3z':'';
  const broad=Number.isFinite(card.build)&&card.build>=1.07;
  const crest=seed(key+'|crest')%3===0?'M44 53h7v5h-3v3h-2v-3h-2z':'M44 53h7v6h-2v2h-3v-2h-2z';
  // All output tokens are fixed artwork or chosen from internal palettes.
  // Caller data is never interpolated into markup or used as a URL.
  return '<svg class="playerPortrait" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false" shape-rendering="crispEdges">'+
   '<path fill="#121726" opacity=".27" d="M2 61v-4h3v-5h7v-3h11v-3h18v3h11v3h7v5h3v4z"/>'+
   '<path fill="'+trim+'" d="M3 64v-7h3v-4h5v-3h10v-2h5v3h12v-3h6v2h9v3h5v4h3v7z"/>'+
   '<path fill="'+shirt+'" d="'+(broad?'M4 61v-5h5v-4h10v-2h6v3h14v-3h7v2h10v4h4v5z':'M7 64v-8h4v-4h9v-2h5v3h14v-3h5v2h9v4h4v8z')+'"/>'+
   '<path fill="'+trim+'" d="M5 57h4v7H5zm50 0h4v7h-4zM15 61h5v3h-5zm29 0h5v3h-5z"/>'+
   '<path fill="'+cuff+'" d="M9 55h9v2h-4v2H9zm37 0h9v4h-5v-2h-4z"/>'+
   '<path fill="#eaf7ed" opacity=".72" d="'+crest+'"/>'+
   '<path fill="'+deep+'" d="M23 41h18v10h-3v5H26v-5h-3z"/>'+
   '<path fill="'+mid+'" d="M25 40h13v12h-2v2h-8v-2h-3z"/>'+
   '<path fill="'+cuff+'" d="M20 49h4v4h3v2h10v-2h4v-4h3v4h-3v3h-4v2H27v-2h-4v-3h-3z"/>'+
   '<path fill="'+shadow+'" d="M13 23h6v14h-5v-3h-3v-8h2zm33 0h6v3h2v8h-3v3h-5z"/>'+
   '<path fill="'+mid+'" d="M13 26h3v7h-3zm36 0h3v7h-3z"/>'+
   '<path fill="'+deep+'" d="M15 13h4V9h26v4h4v24h-2v5h-4v4h-5v3H25v-2h-6v-4h-3v-6h-1z"/>'+
   '<path fill="'+mid+'" d="M18 14h3v-3h22v3h3v23h-2v4h-4v4h-4v2h-9v-2h-5v-3h-3v-5h-1z"/>'+
   '<path fill="'+light+'" d="M19 15h7v-2h14v2h4v9h-5v5h'+(angular===2?'1':'3')+'v8h-4v4H26v-2h-5v-6h-2z"/>'+
   '<path fill="'+shadow+'" opacity=".60" d="M20 29h5v3h-5zm17 3h7v6h-4v-3h-3zM27 42h10v3H27z"/>'+
   '<path fill="'+hairDark+'" d="M13 15h5v14h-3v-7h-2zm33 0h4v7h-2v8h-2z"/>'+
   '<path fill="'+darkHair+'" d="'+hairOutline+'"/><path fill="'+hairLight+'" d="'+hairHighlight+'"/>'+
   '<path fill="'+hairDark+'" d="M20 '+(21+asym)+'h8v2h-8zm15 '+(21-asym)+'h8v2h-8z"/>'+
   '<path fill="#f3e7dd" d="M20 25h8v4h-8zm15 0h8v4h-8z"/>'+
   '<path fill="'+eye+'" d="M23 25h3v4h-3zm15 0h3v4h-3z"/>'+
   '<path fill="#fff6e8" d="M24 25h1v1h-1zm15 0h1v1h-1z"/>'+
   '<path fill="'+shadow+'" d="M29 26h2v5h-2zm-1 5h7v3h-2v1h-3v-1h-2z"/>'+
   '<path fill="'+light+'" d="M31 27h3v5h-3z"/>'+
   (beard?'<path fill="'+darkHair+'" opacity=".81" d="'+beard+'"/>':'')+
   '<path fill="'+deep+'" d="'+(facial===5?'M27 37h10v2H27zM25 38h3v1h-3zm11 0h3v1h-3z':'M27 37h10v2H27z')+'"/>'+
   '<path fill="'+light+'" opacity=".72" d="M29 40h6v2h-6z"/>'+
   (facial===4?'<path fill="#754238" opacity=".55" d="M22 30h1v1h-1zm3 1h1v1h-1zm13-1h1v1h-1zm3 1h1v1h-1z"/>':'')+
   '</svg>';
 }
 return Object.freeze({svg});
});
