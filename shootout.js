(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LigaShootout=api;})(globalThis,function(){
'use strict';
const create=()=>({turn:0,round:1,kicks:[[],[]],score:[0,0],winner:null,choice:0});
function add(s,goal){
 if(s.winner!==null)return false;
 const team=s.turn,k=s.kicks[team];
 k.push(Boolean(goal));s.score[team]+=Number(Boolean(goal));
 const [a,b]=s.score,[p,q]=s.kicks.map(x=>x.length);
 if(p<=5&&q<=5){if(a>b+5-q)s.winner=0;else if(b>a+5-p)s.winner=1;}
 if(p===q&&p>=5&&a!==b)s.winner=a>b?0:1;
 return true;
}
function next(s){if(s.winner!==null)return false;s.turn=1-s.turn;s.round=1+Math.min(s.kicks[0].length,s.kicks[1].length);s.choice=0;return true;}
return Object.freeze({create,add,next});
});
