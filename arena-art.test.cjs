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
test('new arena geometries are distinct and deep enough to enclose a short pitch',()=>{
 const field={x:22,z:14};
 const a=recorder(),d=recorder(),m=recorder(),s=recorder();
 A.street(a.d,{arena:{style:'alley'},field});
 A.street(d.d,{arena:{style:'dockyard'},field});
 A.stands(m.d,{arena:{style:'metro'},field});
 A.stands(s.d,{arena:{style:'summit'},field});
 for(const scene of [a,d,m,s]){assert(scene.ops.length>50);finite(scene.ops);}
 assert.notDeepEqual(a.ops,d.ops);assert.notDeepEqual(m.ops,s.ops);
});
test('full renderer produces finite geometry while switching angles, animating the referee and moving goal net',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const sandbox={LigaArenaArt:A};sandbox.window=sandbox;
 vm.runInNewContext(fs.readFileSync(require.resolve('./render.js'),'utf8'),sandbox);
 let count=0;const grad={addColorStop:()=>{}};
 const noop=(...args)=>{count++;finite(args);};
 const c={createLinearGradient:()=>grad,createRadialGradient:()=>grad};
 for(const fn of ['beginPath','moveTo','lineTo','fill','stroke','fillRect','closePath','clip','arc','save','restore','translate','scale','fillText'])c[fn]=noop;
 const d=new sandbox.Liga3D({width:1066,height:700,getContext:()=>c});
 const styles=['city','port','neon','court','dockyard','metro','summit','alley'];
 const base={sky:['#131847','#4a809b'],turf:['#245650','#3c7855'],trim:'#d49d79',accent:'#fde3ae',seats:'#4a6078'};
 for(const style of styles){
  const street=['court','dockyard','alley'].includes(style),n=street?3:5;
  const players=Array.from({length:2*n},(_,i)=>({id:i,skin:i%5,side:+(i>=n),x:(i-n)*3,z:(i%4-2)*3,dir:i>=n?Math.PI:0,vx:i%6,vz:3,slideAt:i===1?10:undefined,slideDir:.53,dive:i===2?10:undefined,diveDir:-1,jumpHeight:i===3?.65:0,sentOff:i===4,num:i+10,name:'A. Player',profile:{build:.87+i*.04,height:164+i*3,boots:'#6bbf94',hair:i%6},wiggle:i*.57,kick:i===0?10:undefined}));
  const m={arena:{...base,style,street},t:10.20,n,field:{x:street?22:39,z:street?14:24,goal:street?3.3:5.25,bar:street?2.4:3},cfg:{camera:'tv'},home:{home:'#1b7a89',alt:'#dfcca0',pattern:'chevron'},awayColor:'#b95652',active:0,players,ref:{x:3,z:-2,dir:.8,signal:'yellow',until:11},ball:{x:8,y:1,z:0,spin:4},net:{at:10,dir:1,z:.2,y:.6,power:33}};
  let prev;
  for(let i=0;i<4;i++){m.cfg.camera=['tv','high','close','end'][i];d.render(m,false,500+i*16);if(prev)assert(Math.hypot(d.eye.x-prev.x,d.eye.y-prev.y,d.eye.z-prev.z)<15);prev=d.eye;}
  d.render(m,true,610,'arenas');d.render(m,true,627,'kit');
  m.drill={type:'penalty',aim:-.5,shot:0,wait:0};
  for(let i=0;i<4;i++){m.cfg.camera=['tv','high','close','end'][i];d.render(m,false,645+i*16);}
  assert(d.queue.length===0);
 }
 assert(count>1000);
});
test('keeper loads before launch, reaches without a spine fold, lands, then recovers',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const sandbox={LigaArenaArt:A};sandbox.window=sandbox;
 vm.runInNewContext(fs.readFileSync(require.resolve('./render.js'),'utf8'),sandbox);
 const pose=sandbox.Liga3D.keeperPose,z=pose(-.01),load=pose(.12),push=pose(.27),land=pose(.51),recover=pose(.76),idle=pose(.97);
 assert.equal(z.turn,0);assert(load.push>.85);assert(push.reach>.9);assert(push.pivot>.16);
 assert(land.drop>.56);assert(land.pivot<.04);assert(recover.turn<land.turn&&recover.drop<land.drop);
 assert.equal(idle.turn,0);assert.equal(idle.drop,0);
 let prev=pose(0);
 for(let i=1;i<=200;i++){
  const p=pose(i*.005);finite(p);assert(p.turn<Math.PI*.35);
  for(const k of Object.keys(p))assert(Math.abs(p[k]-prev[k])<.10,k);
  prev=p;
 }
});
test('outfield, keeper and referee all produce both complete arms in every renderer entry pose',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const sandbox={LigaArenaArt:A};sandbox.window=sandbox;
 vm.runInNewContext(fs.readFileSync(require.resolve('./render.js'),'utf8'),sandbox);
 const grad={addColorStop:()=>{}};
 const noop=(...args)=>{finite(args);};
 const c={createLinearGradient:()=>grad,createRadialGradient:()=>grad};
 for(const fn of ['beginPath','moveTo','lineTo','fill','stroke','fillRect','closePath','clip','arc','save','restore','translate','scale','fillText'])c[fn]=noop;
 const d=new sandbox.Liga3D({width:1066,height:700,getContext:()=>c});
 const armChains=[], player=d.player.bind(d),limb=d.limb.bind(d);
 d.player=function(m,p,preview){
  const chain=[];d.limb=(...args)=>{
   // The connected arm chain uses the render's explicit sleeve/arm depth offset.
   if(args[8]===-.025){finite(args);chain.push(args);}
   limb(...args);
  };
  try{player(m,p,preview);}finally{d.limb=limb;}
  if(!p.sentOff&&!p.hidden)armChains.push({id:p.id,chain});
 };
 const arena={style:'city',sky:['#131847','#4a809b'],turf:['#245650','#3c7855'],trim:'#d49d79',accent:'#fde3ae',seats:'#4a6078'};
 const players=Array.from({length:10},(_,i)=>({id:i,slot:i%5,side:+(i>=5),gk:i%5===0,skin:i%5,x:(i-5)*3,z:(i%4-2)*3,dir:i>=5?Math.PI:0,vx:i%6,vz:3,num:i+10,name:'A. Player',profile:{build:.92,height:171,boots:'#6bbf94'},wiggle:i*.57}));
 const ref={x:3,z:-2,dir:.8,signal:'yellow',until:11};
 const m={arena,t:10.20,n:5,field:{x:39,z:24,goal:5.25,bar:3},cfg:{camera:'tv'},home:{home:'#1b7a89',alt:'#dfcca0',pattern:'chevron'},awayColor:'#b95652',active:4,players,ref,ball:{x:8,y:1,z:0,spin:4}};
 const scenarios=[
  {id:'match',patch:{},preview:false},
  {id:'menus',patch:{},preview:true,scene:'squad'},
  {id:'tutorial',patch:{drill:{type:'penalty',aim:-.5,shot:0,wait:0}},preview:false},
  {id:'celebrating',patch:{goalBall:{...m.ball},net:{at:9.78,dir:1,z:.2,y:.6,power:33}},preview:false},
  {id:'saving',patch:{},preview:false,players:players.map((p,i)=>i===0?{...p,dive:9.97,diveDir:-1}:p)}
 ];
 for(const item of scenarios){
  armChains.length=0;
  d.render({...m,...item.patch,players:item.players||players},item.preview,1200,item.scene||'play');
  assert(armChains.length>=5,item.id);
  for(const a of armChains){
   assert.equal(a.chain.length,8,`${item.id} player ${a.id}`);
   for(const [from,to] of a.chain)assert(Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)>.045, item.id+' id '+a.id+' length '+Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z));
   const p=a.chain[3][1],q=a.chain[7][1];assert(Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)>.16);
  }
  if(item.id==='celebrating'){
   const a=armChains.find(p=>p.id===4);
   assert(a.chain[3][1].y>players[4].profile.height/100,'raised arms visible for an outfield celebration');
  }
 }
});
test('refined perimeter geometry does not place opaque scenery inside the field',()=>{
 const field={x:39,z:24};const a=recorder();
 A.surround(a.d,{arena:{style:'city'},field});assert(a.ops.length>=22);
 for(const x of a.ops){
  if(x.method==='box'){
   const [,y,z,,h,d]=x.args;
   assert(Math.abs(z)-d/2>field.z,'opaque equipment must stay outside the touchline');
   assert(y+h<1.6,'dugout or tunnel should not obscure the match');
  }
 }
});
test('live menu routes have distinct animated worlds and low graphics actually cuts draw work',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
 const sandbox={LigaArenaArt:A};sandbox.window=sandbox;
 vm.runInNewContext(fs.readFileSync(require.resolve('./render.js'),'utf8'),sandbox);
 let count=0,xsum=0;const digest=()=>crypto.createHash('sha256');
 const grad={addColorStop:()=>{}};
 const noop=(...args)=>{count++;for(const a of args)if(typeof a==='number'){finite(a);xsum+=a;}};
 const c={createLinearGradient:()=>grad,createRadialGradient:()=>grad};
 for(const fn of ['beginPath','moveTo','lineTo','fill','stroke','fillRect','closePath','clip','arc','save','restore','translate','scale','fillText'])c[fn]=noop;
 const styles=new Set(),routes=['squad','club','clubLine','store','exchange','objectives','collection','kit'];
 const arena={style:'city',sky:['#131847','#4a809b'],turf:['#245650','#3c7855'],trim:'#d49d79',accent:'#fde3ae',seats:'#4a6078'};
 const players=Array.from({length:10},(_,i)=>({id:i,slot:i%5,side:+(i>=5),gk:i%5===0,skin:i%5,x:(i-5)*3,z:(i%4-2)*3,dir:i>=5?Math.PI:0,vx:i%6,vz:3,num:i+10,name:'A. Player',profile:{build:.92,height:171,boots:'#6bbf94'},wiggle:i*.57}));
 const m={arena,t:10.20,n:5,field:{x:39,z:24,goal:5.25,bar:3},cfg:{camera:'tv'},home:{home:'#1b7a89',alt:'#dfcca0',pattern:'chevron'},awayColor:'#b95652',active:4,players,ball:{x:8,y:1,z:0,spin:4}};
 const d=new sandbox.Liga3D({width:1066,height:700,getContext:()=>c});
 const draw=(name,t,low,preview)=>{
  count=xsum=0;m.cfg.graphics=low?'low':'high';d.render(m,preview,t,name);
  return [count,xsum];
 };
 for(const name of routes){
  const first=draw(name,1500,false,true),second=draw(name,2290,false,true),low=draw(name,1500,true,true);
  assert(first[0]>350,name);assert.notDeepEqual(first,second,name+' animates');
  assert(low[0]<first[0],name+' drops ornamentation in low mode');
  styles.add(digest().update(first.join(':')).digest('hex'));
 }
 assert.equal(styles.size,routes.length);
 assert(draw('play',1500,true,false)[0]<draw('play',1500,false,false)[0]);
});
