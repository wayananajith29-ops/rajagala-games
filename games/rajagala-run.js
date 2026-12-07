import {explorer,forest,line,particles,path,stone,token} from '../js/art.js';
import {rand} from '../js/ui.js';

export function gapFor(speed,type,difficulty){return Math.max(250,speed*(type==='branch'?1.32:1.12)+70-difficulty*10);}
export function create(api){
  const g=api.canvas(),dust=particles(),hero=137,ground=354;
  const goal=[36,43,50][api.difficulty];let y=ground,dy=0,t=0,distance=0,next=535,points=0,tokenCount=0,duck=0,held=false,pointerStart=null;
  const hazards=[];
  const jump=()=>{if(y>=ground-1){dy=-410;duck=0;api.sound('jump');dust.burst(hero,ground,'#dcc090',4);}};
  const crouch=()=>{duck=.56;};
  api.control('Jump',jump);api.control('Hold to duck',()=>{held=true;crouch();},()=>{held=false;});
  if(!api.endless)api.time(goal);
  api.extra('Tokens 0');
  function update(dt){
    t+=dt;duck=Math.max(0,duck-dt);
    if(y<ground||dy<0){dy+=865*dt;y=Math.min(ground,y+dy*dt);if(y===ground)dy=0;}
    const speed=179+api.difficulty*26+Math.min(156,t*3.45);
    distance+=speed*dt;
    while(next-distance<820){
      const type=Math.random()<.46?'branch':'root';
      hazards.push({x:next,type,token:true});
      next+=gapFor(speed,type,api.difficulty)+rand(0,105);
    }
    const low=(held||duck>0||api.keys.has('arrowdown')||api.keys.has('s'))&&y===ground;
    for(const p of hazards){
      const x=p.x-distance;
      if(Math.abs(x-hero)<(p.type==='branch'?29:25)){
        const collision=p.type==='root'?y>ground-32:!low&&y>ground-100;
        if(collision){api.finish(false,p.type==='root'?'Jump over the exposed roots.':'Duck under the low branches.');return;}
      }
      const ty=p.type==='root'?ground-83:ground-14;
      if(p.token&&Math.hypot(x-hero-30,ty-(low?y-12:y-30))<29){p.token=false;points+=65;tokenCount++;api.extra('Tokens '+tokenCount);api.sound('discovery');dust.burst(hero,ty,'#ffd689');}
    }
    while(hazards[0]?.x-distance<-90)hazards.shift();
    api.score(distance/14+points);dust.update(dt);
  }
  function draw(){
    forest(g,Math.floor(t/18)%2?'night':'forest',distance*.35,t);
    path(g,[[0,ground],[720,ground],[720,440],[0,440]],'#705238');
    line(g,[[0,ground],[720,ground]],'#ba9163',4);
    for(let i=0;i<34;i++){const x=((i*71-distance*.9)%755+755)%755,y=370+i%7*11;line(g,[[x,y],[x+9+i%5,y-2]],'#ae82545b',1);}
    for(const p of hazards){
      const x=p.x-distance;
      if(x<-100||x>790)continue;
      if(p.type==='root'){stone(g,x-21,ground-24,45,25,'#806243');line(g,[[x-28,ground],[x-12,ground-14],[x+3,ground-20],[x+25,ground-2]],'#513d29',7);}
      else{line(g,[[x-31,ground-39],[x+12,ground-53],[x+65,ground-63]],'#55412d',13);line(g,[[x+26,ground-54],[x+55,ground-92]],'#655035',5);}
      if(p.token)token(g,x+30,p.type==='root'?ground-83:ground-14,10,false,t);
    }
    explorer(g,hero,y,{t,air:y<ground,duck:(held||duck>0||api.keys.has('arrowdown')||api.keys.has('s'))&&y===ground});dust.draw(g);
  }
  return {countdown:3,update,draw,timeout(){api.finish(true,'You completed the forest trail round.');},pause(){held=false;pointerStart=null;},key(k,d,r){if(k===' '||k==='arrowup'){if(d&&!r)jump();return true;}return k==='arrowdown'||k==='s';},pointer(type,p){
    if(type==='down')pointerStart=p;
    if(type==='move'&&pointerStart&&p.y-pointerStart.y>27){crouch();pointerStart=null;}
    if(type==='up'&&pointerStart){if(p.y-pointerStart.y>24)crouch();else jump();pointerStart=null;}
    if(type==='cancel')pointerStart=null;
  }};
}
