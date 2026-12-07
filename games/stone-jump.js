import {explorer,forest,label,line,panel,particles,stone} from '../js/art.js';
import {clamp,rand} from '../js/ui.js';

export function create(api){
  const g=api.canvas(),splash=particles(),goal=[6,8,10][api.difficulty];
  const stones=[{x:115,width:96,phase:0,amplitude:0}];
  for(let i=1;i<=goal;i++)stones.push({x:stones[i-1].x+rand(110,163),width:86-api.difficulty*11-i*1.2,phase:i*1.1,amplitude:i%3?0:10+api.difficulty*6});
  let index=0,x=115,y=335,vy=0,vx=0,t=0,camera=0,holding=false,charge=0,flight=false,combo=0,points=0,lives=3,checkpoint=0;
  const center=(s,time=t)=>s.x+Math.sin(time*1.8+s.phase)*s.amplitude;
  const setHud=()=>api.extra('Stones '+index+'/'+goal+' · Retries '+Math.max(0,lives-1));
  setHud();
  const start=()=>{if(!flight&&!holding){holding=true;charge=0;}};
  const stop=()=>{if(!holding)return;holding=false;flight=true;vy=-300;vx=(50+charge*170)/.8;api.sound('jump');};
  api.control('Hold to jump',start,stop);
  api.message('Hold to charge, then release. The small notch shows the distance to the next stone.');
  function update(dt){
    t+=dt;
    if(holding)charge=Math.min(1,charge+dt*.98);
    if(!flight)x=center(stones[index]);
    if(flight){
      x+=vx*dt;vy+=750*dt;y+=vy*dt;
      if(vy>0&&y>=335){
        const next=stones[index+1],error=Math.abs(x-center(next));flight=false;y=335;
        if(error<=next.width*.48){
          index++;if(index%3===0)checkpoint=index;
          combo=error<12?combo+1:0;points+=1+(combo>1?combo-1:0);api.score(points);api.sound('correct');
          if(index>=goal){setHud();api.finish(true,'You crossed the fictional stream trail.');return;}
        }else{
          splash.burst(x,350,'#b2d6c2',16);combo=0;lives--;api.sound('wrong');
          if(lives===0){setHud();api.finish(false,'The stream crossing is out of retries.');return;}
          index=checkpoint;x=center(stones[index]);api.message('Splash! Restarting from stone '+(checkpoint+1)+'.');
        }
        setHud();
      }
    }
    camera+=(Math.max(0,x-190)-camera)*Math.min(1,dt*7);splash.update(dt);
  }
  function draw(){
    forest(g,'river',camera*.32,t);
    g.fillStyle='#42645b';g.fillRect(0,351,720,89);
    for(let i=0;i<20;i++){const a=(i*87-camera*.4+t*25+4000)%740-10,b=355+i%7*12;line(g,[[a,b],[a+22+i%5*5,b]],i%2?'#72988b':'#a2a58a77',1.4);}
    for(const s of stones){const bx=center(s)-camera;stone(g,bx-s.width*.5,335,s.width,20,'#9a8e6e');}
    explorer(g,x-camera,y,{scale:1.02,t:0,air:flight});
    if(!flight){
      panel(g,34,32,235,52);label(g,'Jump charge',95,49,{size:16});
      g.fillStyle='#564030';g.fillRect(45,60,210,11);g.fillStyle='#e9ba6e';g.fillRect(45,60,210*charge,11);
      const ideal=clamp((center(stones[index+1]??stones[index],t+.8)-x-50)/170,0,1);
      line(g,[[45+ideal*210,57],[45+ideal*210,74]],'#fff0c4',2);
      if(combo>1)label(g,'Combo ×'+combo,590,56,{size:21});
    }
    splash.draw(g);
  }
  return {countdown:3,update,draw,pause(){holding=false;charge=0;},key(k,d,r){if(k===' '){if(d&&!r)start();if(!d)stop();return true;}},pointer(type){if(type==='down')start();if(type==='up')stop();if(type==='cancel')holding=false;}};
}
