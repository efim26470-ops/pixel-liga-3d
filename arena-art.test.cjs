const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('./arena-art.js');
function recorder(){
 const ops=[];const d={eye:{x:12,y:9,z:22}};
 for(const method of ['box','rect','light','poly'])d[method]=(...args)=>ops.push({method,args});
 return {d,ops};
}
function finite(v){if(typeof v==='number')assert(Number.isFinite(v));if(v&&typeof v==='object')for(const x of Object.values(v))finite(x);}
test('street venues create different geometric sets and are bounded in draw calls',()=>{
 const field={x:22,z:14};
 const a=recorder(),b=recorder();
 A.street(a.d,{arena:{style:'court'},field});
 A.street(b.d,{arena:{style:'dockyard'},field});
 for(const x of [a,b]){
  assert(x.ops.length>160&&x.ops.length<550,x.ops.length);
  finite(x.ops);
 }
 assert.notDeepEqual(a.ops,b.ops);
 assert(a.ops.some(x=>x.method==='box'&&x.args.includes('#744f4d')),'court has brick boundary');
 assert(b.ops.some(x=>x.method==='box'&&x.args.includes('#996850')),'dock has loading crane');
});
test('classic architecture and scaled kit markings are real world-space primitives',()=>{
 const scenes=['city','port','neon'].map(style=>{
  const a=recorder();A.stands(a.d,{arena:{style}});
  assert(a.ops.length>10&&a.ops.length<100);finite(a.ops);
  return a.ops;
 });
 assert.equal(new Set(scenes.map(x=>JSON.stringify(x))).size,3);
 const a=recorder();
 assert(A.kit(a.d,{x:2,z:5,dir:Math.PI/2,visualScale:1.2,visualBuild:.92},'#fff','#333','chevron'));
 assert.equal(a.ops.length,4);finite(a.ops);
 assert(a.ops.every(x=>x.method==='poly'&&x.args[0].length===4));
 assert.equal(A.kit(a.d,{x:0,z:0},'#fff','#333','plain'),false);
});
