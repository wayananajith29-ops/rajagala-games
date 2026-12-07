import {bird,column,forest,particles,token,line} from '../js/art.js';
import {clamp,rand} from '../js/ui.js';

export function create(api){
  const g=api.canvas(),dust=particles();
  const x=145,goal=[7,9,11][api.difficulty];
  let y=205,vy=0,t=0,scroll=0,passed=0,tokens=0,ended=false,nextX=440;
  const pillars=[];
  const gap=[184,159,140][api.difficulty];
  const spawn=()=>{const last=pillars.at(-1);const center=clamp((last?.center??214)+rand(-66,66),108+gap*.2,340-gap*.2);pillars.push({x:nextX,center,passed:false,token:true});nextX+=239;};
  for(let i=0;i<4;i++)spawn();
  api.extra('Gates 0 / '+goal+(api.endless?' · Endless':''));
  const flap=()=>{vy=-235;api.sound('jump');};
  api.control('Flap',flap);
  function update(dt){
    if(ended)return;
    t+=dt;vy+=585*dt;y+=vy*dt;
    scroll+=(142+api.difficulty*14+Math.min(82,passed*4))*dt;
    for(const p of pillars){
      const px=p.x-scroll,top=p.center-gap/2,bottom=p.center+gap/2;
      if(x+12>px+2&&x-13<px+56&&(y-10<top||y+10>bottom)){ended=true;api.finish(false,'The bird brushed a forest pillar.');return;}
      if(p.token&&Math.hypot(x-px-27,y-p.center)<24){p.token=false;tokens++;dust.burst(x,y,'#ffd78b');api.sound('discovery');}
      if(!p.passed&&px+57<x-14){
        p.passed=true;passed++;api.extra('Gates '+passed+(api.endless?'':' / '+goal)+' · Tokens '+tokens);
        api.score(passed+tokens*2);
        if(!api.endless&&passed>=goal){ended=true;api.finish(true,'You guided the bird through the forest corridor.');return;}
      }
    }
    if(pillars[0].x-scroll<-65){pillars.shift();spawn();}
    if(y<8||y>426){ended=true;api.finish(false,'Keep the bird inside the forest corridor.');}
    api.score(passed+tokens*2);dust.update(dt);
  }
  function draw(){
    forest(g,'forest',scroll*.35,t);
    for(const p of pillars){
      const px=p.x-scroll;if(px>735||px<-60)continue;
      const top=p.center-gap/2,bottom=p.center+gap/2;
      column(g,px,0,58,top);column(g,px,bottom,58,440-bottom);
      line(g,[[px,top-4],[px+58,top-4]],'#596749',5);line(g,[[px,bottom+3],[px+58,bottom+3]],'#667655',5);
      if(p.token)token(g,px+27,p.center,12,false,t);
    }
    bird(g,x,y,t,clamp(vy/550,-.34,.67));dust.draw(g);
  }
  return {countdown:3,update,draw,key(key,down,repeat){if(key===' '||key==='arrowup'){if(down&&!repeat)flap();return true;}},pointer(type){if(type==='down')flap();}};
}
