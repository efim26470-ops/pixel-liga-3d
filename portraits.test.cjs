'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const portrait=require('./portraits.js');
const roster=require('./roster.js');
test('portrait renders an original face, kit and pixel silhouette for each stable identity',()=>{
 const cards=roster.extend();
 const chosen=cards.filter(x=>!x.baseId).slice(0,35);
 const art=chosen.map(c=>portrait.svg(c));
 assert.equal(new Set(art).size,art.length);
 assert(art.every(x=>x.startsWith('<svg ')&&x.endsWith('</svg>')&&x.includes('viewBox="0 0 64 64"')&&x.match(/<path/g).length>=20));
 assert(art.every((x,i)=>x===portrait.svg(chosen[i])));
});
test('promos use the exact same artwork as their base player',()=>{
 const cards=roster.extend();
 for(const special of cards.filter(c=>c.baseId))assert.equal(portrait.svg(special),portrait.svg(cards.find(c=>c.id===special.baseId)));
});
test('non-art card fields never inject markup or external refs',()=>{
 const hostile='<foreignObject><script>alert("x")</script></foreignObject>';
 const markup=portrait.svg({id:hostile,name:hostile,hair:hostile,build:hostile,foot:hostile});
 assert(!markup.includes('script'));assert(!markup.includes('foreignObject'));assert(!markup.includes('href'));
});
