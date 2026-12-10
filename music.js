'use strict';
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.LigaMusic=api;
})(typeof globalThis==='undefined'?this:globalThis,function(root){
 const license='CC BY 4.0', licenseUrl='https://creativecommons.org/licenses/by/4.0/';
 const kSource=isrc=>'https://incompetech.com/music/royalty-free/index.html?isrc='+isrc;
 const sSource=slug=>'https://www.scottbuckley.com.au/library/'+slug+'/';
 const tracks=[
  ['elementary','Elementary','Scott Buckley',sSource('elementary')],
  ['dream-culture','Dream Culture','Kevin MacLeod',kSource('USUAN1300046')],
  ['life-is','Life Is','Scott Buckley',sSource('life-is')],
  ['floating-cities','Floating Cities','Kevin MacLeod',kSource('USUAN1600018')],
  ['lobby','Lobby Time','Kevin MacLeod',kSource('USUAN1600054')],
  ['airport-lounge','Airport Lounge','Kevin MacLeod',kSource('USUAN1100806')],
  ['local-forecast','Local Forecast - Slower','Kevin MacLeod',kSource('USUAN1300011')],
  ['nonstop','Nonstop','Kevin MacLeod',kSource('USUAN1600042')],
  ['brain-dance','Brain Dance','Kevin MacLeod',kSource('USUAN2300006')],
  ['zigzag','ZigZag','Kevin MacLeod',kSource('USUAN1600049')],
  ['cloud-dancer','Cloud Dancer','Kevin MacLeod',kSource('USUAN2300007')],
  ['skyscraper','Skyscraper','JMHBM', 'https://freemusicarchive.org/music/beat-mekanik/single/skyscraper/'],
  ['outrun','Outrun','JMHBM', 'https://freemusicarchive.org/music/beat-mekanik/euphoria/outrun/'],
  ['night-drive','Night Drive','1000 Handz', 'https://freemusicarchive.org/music/1000-handz/cc-by-free-to-use-synthwave-instrumentals/night-drive-4/'],
  ['fun-indie','Fun Upbeat Indie Rock','Music for Creators', 'https://freemusicarchive.org/music/fretbound/single/fun-upbeat-indie-rock/'],
  ['i-feel-you','I Feel You','Kevin MacLeod',kSource('USUAN1100841')],
  ['riptide','Riptide','Kevin MacLeod',kSource('USUAN1100095')]
 ].map(([id,name,artist,source])=>Object.freeze({id,name,nameEn:name,artist,source,sourceUrl:source,license,licenseUrl,src:'./music-'+id+'.mp3'}));
 const lists=Object.freeze([
  ['kickoff','К дню матча','Kickoff',[7,8,9,10]],
  ['night','Тихий вечер','Quiet Evening',[0,1,2,3]],
  ['garage','Лаунж и джаз','Lounge & Jazz',[4,5,6]],
  ['arena','День матча','Matchday Mix',[1,6,3,5,0,4,2]],
  ['synthwave','Синтвейв','Synthwave',[11,12,13]],
  ['indie','Инди-рок','Indie Rock',[14,15,16]]
 ].map(([id,name,nameEn,order])=>Object.freeze({id,name,nameEn,tracks:Object.freeze(order.map(i=>tracks[i]))})));
 const credits=Object.freeze(tracks);
 function create(o={}){
  const w=o.window||root, Audio=o.Audio||w.Audio, doc=o.document||w.document;
  const subscribers=new Set(), failed=new Set();
  let idx=0,song=0,a=null,vol=.38,wants=false,playing=false,disposed=false,visInstalled=false,epoch=0,loaded='';
  const list=()=>lists[idx], track=()=>list().tracks[song];
  const current=()=>({list:list(),track:track(),listId:list().id,trackId:track().id,playing,volume:vol,available:!!Audio&&!disposed});
  function emit(){const snap=current();for(const f of subscribers)try{f(snap);}catch{}}
  function onChange(f){if(typeof f!=='function')return ()=>{};subscribers.add(f);return ()=>subscribers.delete(f);}
  function volume(){if(a)try{a.volume=vol*.82;}catch{}}
  function audio(){
   if(a)return a;
   a=new Audio();a.preload='none';a.loop=false;volume();
   a.addEventListener('ended',ended);a.addEventListener('error',onError);
   if(doc?.addEventListener&&!visInstalled){doc.addEventListener('visibilitychange',visibility);visInstalled=true;}
   return a;
  }
  function stop(){
   epoch++;
   playing=false;
   if(a)try{a.pause();}catch{}
  }
  async function start(){
   if(!Audio||disposed||!wants||doc?.hidden)return false;
   let id=++epoch;
   try{
    const x=audio(),t=track();
    if(loaded!==t.id){loaded=t.id;x.src=t.src;}
    volume();
    await x.play();
    if(id!==epoch||disposed||!wants)return false;
    playing=true;failed.delete(t.id);emit();return true;
   }catch(e){
    if(id===epoch){playing=false;wants=false;emit();}
    return false;
   }
  }
  function change(index,resetFailures){
   stop();
   if(resetFailures)failed.clear();
   song=index;loaded='';
   emit();
   if(wants&&!doc?.hidden)void start();
   return current();
  }
  function ended(){if(wants&&!disposed)change((song+1)%list().tracks.length,true);}
  function onError(){
   if(!wants||disposed||!loaded)return;
   failed.add(track().id);
   let i=song;
   for(let j=0;j<list().tracks.length;j++){
    i=(i+1)%list().tracks.length;
    if(!failed.has(list().tracks[i].id)){change(i,false);return;}
   }
   wants=false;stop();emit();
  }
  function visibility(){
   if(doc.hidden){stop();emit();}
   else if(wants){void start();}
  }
  function setList(id){
   const n=lists.findIndex(s=>s.id===id);if(n<0)return false;if(n===idx)return true;
   idx=n;change(0,true);
   return true;
  }
  function next(){return change((song+1)%list().tracks.length,true);}
  function setVolume(value){if(Number.isFinite(value))vol=Math.max(0,Math.min(1,value));volume();emit();return vol;}
  async function play(){if(!Audio||disposed)return false;wants=true;return playing||await start();}
  function pause(){wants=false;stop();emit();return current();}
  async function dispose(){
   pause();disposed=true;
   if(visInstalled)doc.removeEventListener('visibilitychange',visibility);
   subscribers.clear();
   if(a){a.removeEventListener('ended',ended);a.removeEventListener('error',onError);a.removeAttribute('src');a.load?.();}
  }
  return Object.freeze({setList,play,pause,next,setVolume,current,status:current,onChange,dispose});
 }
 return Object.freeze({lists,credits,create});
});
