'use strict';
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.LigaMusic=api;
})(typeof globalThis==='undefined'?this:globalThis,function(root){
 // Original step-sequences for Pixel Liga. No recorded audio or sample downloads.
 const lists=[
  {id:'night',name:'Ночной синт',nameEn:'Night Synth',tracks:[
   {id:'blue-hour',name:'Синий час',nameEn:'Blue Hour',bpm:92,roots:[45,41,48,43],minor:[1,0,0,0],melody:[['5:0','8:3','11:7','15:12'],['2:7','6:4','9:0','14:11'],['3:7','7:2','10:4','13:9'],['1:12','5:7','12:2']]},
   {id:'last-train',name:'Последний поезд',nameEn:'Last Train',bpm:101,roots:[40,45,43,47],minor:[1,1,0,1],melody:[['1:12','7:7','10:10','13:15'],['3:12','6:9','12:3'],['2:2','6:7','9:12','15:14'],['0:15','4:14','8:7','10:3','14:0']]}
  ]},
  {id:'garage',name:'Уличный гэридж',nameEn:'Street Garage',tracks:[
   {id:'underpass',name:'Под эстакадой',nameEn:'Underpass',bpm:131,roots:[42,45,40,47],minor:[1,0,1,1],melody:[['1:0','3:7','7:10','11:3','14:12'],['0:4','5:7','9:11','12:12'],['2:0','5:3','10:10','15:7'],['2:7','4:10','7:14','13:3']]},
   {id:'late-shift',name:'Поздняя смена',nameEn:'Late Shift',bpm:126,roots:[43,46,41,48],minor:[1,0,1,1],melody:[['3:7','5:10','10:14','15:3'],['1:7','4:4','7:11','11:2'],['2:3','7:7','9:12','14:10'],['0:7','5:15','8:3','12:14','14:10']]}
  ]},
  {id:'arena',name:'Свет стадиона',nameEn:'Arena Lights',tracks:[
   {id:'tunnel',name:'Выход из тоннеля',nameEn:'Through the Tunnel',bpm:115,roots:[38,46,41,43],minor:[1,0,0,1],melody:[['0:7','4:12','7:15','11:17','14:14'],['0:4','6:12','9:7','13:4'],['2:7','5:12','8:16','13:14'],['0:10','3:7','8:15','12:12']]},
   {id:'after-whistle',name:'После свистка',nameEn:'After the Whistle',bpm:121,roots:[45,48,50,43],minor:[1,0,1,0],melody:[['2:3','4:7','8:15','11:17','14:19'],['1:12','6:9','10:7','13:4'],['0:7','4:10','8:15','12:17'],['0:16','4:14','9:11','13:7','15:2']]}
  ]}
 ];
 for(const list of lists){
  for(const t of list.tracks){
   t.melody=t.melody.map(seq=>Object.freeze(seq.map(x=>Object.freeze(x.split(':').map(Number)))));
   Object.freeze(t.melody);Object.freeze(t.minor);Object.freeze(t.roots);Object.freeze(t);
  }
  Object.freeze(list.tracks);Object.freeze(list);
 }
 Object.freeze(lists);
 const midi=n=>440*Math.pow(2,(n-69)/12);
 const bars=16,trackSteps=bars*16;
 function create(o={}){
  const w=o.window||root,AC=o.AudioContext||w.AudioContext||w.webkitAudioContext;
  const doc=o.document||w.document,ring=o.setInterval||w.setInterval.bind(w),unring=o.clearInterval||w.clearInterval.bind(w);
  const subscribers=new Set(),voices=new Set();
  let ctx=null,master=null,noise=null,timer=null,visHandler=null;
  let idx=0,song=0,step=0,at=0,yes=false,vol=.38,request=0,disposed=false,suspended=false;
  const list=()=>lists[idx], track=()=>list().tracks[song];
  const current=()=>({list:list(),track:track(),listId:list().id,trackId:track().id,playing:yes,volume:vol,available:!!AC&&!disposed});
  function emit(){const snap=current();for(const f of subscribers)try{f(snap);}catch{}}
  function onChange(f){if(typeof f!=='function')return ()=>{};subscribers.add(f);return ()=>subscribers.delete(f);}
  function level(on,t=.045){
   if(!master)return;
   try{master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(on?vol*.82:.00001,ctx.currentTime,t);}catch{}
  }
  function audio(){
   if(ctx)return ctx;
   ctx=new AC();
   master=ctx.createGain();master.gain.value=.00001;
   if(ctx.createDynamicsCompressor){
    const c=ctx.createDynamicsCompressor();c.threshold.value=-16;c.knee.value=12;c.ratio.value=3;c.attack.value=.012;c.release.value=.15;
    master.connect(c);c.connect(ctx.destination);
   }else master.connect(ctx.destination);
   const length=Math.floor(ctx.sampleRate*.32);
   noise=ctx.createBuffer(1,length,ctx.sampleRate);
   const data=noise.getChannelData(0);let seed=0x9E3779B9|0;
   for(let i=0;i<length;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;data[i]=(seed>>>0)/2147483648-1;}
   return ctx;
  }
  function voice(src,t,stopAt,g,bpf){
   voices.add(src);
   src.onended=()=>{voices.delete(src);try{src.disconnect();g.disconnect();bpf?.disconnect();}catch{}};
   src.start(t);src.stop(stopAt);
  }
  function gain(t,attack,dur,amp,decay=1){
   const g=ctx.createGain();g.gain.setValueAtTime(.00001,t);
   g.gain.linearRampToValueAtTime(amp,t+attack);
   g.gain.exponentialRampToValueAtTime(Math.max(.00002,amp*decay),t+attack+dur*.56);
   g.gain.exponentialRampToValueAtTime(.00001,t+attack+dur);
   g.connect(master);return g;
  }
  function tone(n,t,d,amp,kind='sine',attack=.015,decay=.54,cut=0){
   if(voices.size>=64)return;
   const src=ctx.createOscillator(),g=gain(t,attack,d,amp,decay);
   src.type=kind;src.frequency.setValueAtTime(midi(n),t);
   if(cut){
    const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;f.Q.value=.4;
    src.connect(f);f.connect(g);voice(src,t,t+attack+d+.006,g,f);
   }else{src.connect(g);voice(src,t,t+attack+d+.006,g);}
  }
  function drum(type,t,amp){
   if(voices.size>=64)return;
   if(type==='kick'){
    const src=ctx.createOscillator(),g=gain(t,.006,.21,amp,.28);
    src.frequency.setValueAtTime(127,t);src.frequency.exponentialRampToValueAtTime(43,t+.13);
    src.connect(g);voice(src,t,t+.227,g);return;
   }
   const hat=type==='hat',d=type==='open'?.145:hat?.039:.123,src=ctx.createBufferSource(),g=gain(t,.004,d,amp,.28);
   src.buffer=noise;
   const f=ctx.createBiquadFilter();f.type=type==='snare'?'bandpass':'highpass';f.frequency.value=hat?6550:type==='open'?5200:2100;f.Q.value=type==='snare'?.52:.16;
   src.connect(f);f.connect(g);voice(src,t,t+d+.010,g,f);
  }
  function draw(t,k){
   const a=track(),family=list().id,col=(k>>4)%4,round=(k>>6)%4,x=k%16;
   const base=a.roots[col],third=a.minor[col]?3:4,beat=60/a.bpm;
   const pulse=round!==0||k>=32;
   const soft=family==='night',street=family==='garage';
   const kick=soft?[0,8,11]:street?[0,6,10,14]:[0,4,8,12,15];
   if(kick.includes(x)&&pulse)drum('kick',t,soft?.12:street?.15:.145);
   if([4,12].includes(x)&&pulse){drum('snare',t,soft?.055:street?.084:.071);if(street)drum('snare',t+.013,.033);}
   if([2,6,10,14].includes(x)||(street&&x%2===1&&round%2))drum((x===14&&round>0)?'open':'hat',t,soft?.024:street?.045:.033);
   const bass=soft?[0,6,8,13]:street?[0,3,7,10,13]:[0,4,6,8,11,14];
   if(bass.includes(x)){
    const lift=x>=12?((col%2===0)?7:12):x===6?12:0;
    tone(base-12+lift,t,beat*(x===0?.81:.41),soft?.082:.095,street?'triangle':'sine',.018,.57);
    if(!soft)tone(base+lift,t+.005,beat*.28,.018,'triangle',.012,.56,420);
   }
   if((soft&&x===0)||(!soft&&[0,7,11].includes(x))){
    const voicing=[0,third,7,soft?14:a.minor[col]?10:11];
    if(col%2)voicing[0]=12;
    const d=beat*(soft?3.48:x===0?1.13:.46);
    for(let i=0;i<voicing.length;i++)tone(base+12+voicing[i],t+i*.018,d,soft?.015:street?.015:.021,soft?'sine':street?'triangle':'sawtooth',soft?.145:.022,.6,soft?0:family==='arena'?820:1400);
   }
   const notes=a.melody[col];
   for(const [tick,n] of notes)if(tick===x&&(round!==0||x%2===0||soft)){
    const octave=round===2&&x>7?12:0,nn=base+24+n+octave;
    tone(nn,t,beat*(soft?.56:street?.32:.43),soft?.037:.044,soft?'sine':'triangle',.018,.45,soft?0:4800);
    if(x%3===0)tone(nn,t+beat*.66,beat*.32,.012,'sine',.02,.47);
   }
  }
  function clearVoices(){
   if(!ctx)return;
   // Stop future scheduled hits and let the currently audible short envelope fade out.
   for(const src of voices){try{src.stop(ctx.currentTime+.060);}catch{}}
  }
  function advance(){
   song=(song+1)%list().tracks.length;step=0;emit();
  }
  function schedule(){
   if(!yes||suspended||!ctx||ctx.state!=='running')return;
   const t=ctx.currentTime;if(at<t-.12)at=t+.025;
   for(let i=0;i<6&&at<t+.135;i++){
    const a=track(),unit=60/a.bpm/4;
    if(step>=trackSteps){advance();continue;}
    const swing=(list().id==='garage'?.19:list().id==='night'?.13:0);
    draw(at,step);at+=unit*(step%2===0?1+swing:1-swing);step++;
   }
  }
  function stopTimer(){if(timer!==null){unring(timer);timer=null;}}
  function startTimer(){
   if(timer===null){at=ctx.currentTime+.034;schedule();timer=ring(schedule,25);}
  }
  function visibility(){
   if(!yes||!ctx)return;
   if(doc.hidden){suspended=true;stopTimer();level(false);clearVoices();}
   else{suspended=false;level(true);startTimer();}
  }
  function setList(id){
   const n=lists.findIndex(s=>s.id===id);if(n<0)return false;if(n===idx)return true;
   idx=n;song=0;step=0;
   if(ctx){clearVoices();at=ctx.currentTime+.088;}
   emit();return true;
  }
  function next(){
   if(ctx){clearVoices();at=ctx.currentTime+.088;}
   advance();return current();
  }
  function setVolume(value){
   if(Number.isFinite(value))vol=Math.max(0,Math.min(1,value));
   level(yes&&!suspended);emit();return vol;
  }
  async function play(){
   if(!AC||disposed)return false;
   if(yes)return true;
   const id=++request;
   try{
    audio();
    if(ctx.state!=='running')await ctx.resume();
    if(id!==request||disposed||ctx.state!=='running')return false;
    yes=true;suspended=!!doc?.hidden;
    if(doc?.addEventListener&&!visHandler){visHandler=visibility;doc.addEventListener('visibilitychange',visHandler);}
    if(!suspended){level(true);startTimer();}
    emit();return true;
   }catch{return false;}
  }
  function pause(){
   request++;yes=false;stopTimer();level(false,.026);clearVoices();emit();return current();
  }
  async function dispose(){
   pause();disposed=true;
   if(visHandler)doc.removeEventListener('visibilitychange',visHandler);
   subscribers.clear();
   if(ctx?.close)try{await ctx.close();}catch{}
  }
  return Object.freeze({setList,play,pause,next,setVolume,current,status:current,onChange,dispose});
 }
 return Object.freeze({lists,create});
});
