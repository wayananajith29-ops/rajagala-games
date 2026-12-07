import {forest,label,particles,stone} from '../js/art.js';
import {clamp} from '../js/ui.js';

export function overlap(a,b){const left=Math.max(a.x,b.x),right=Math.min(a.x+a.w,b.x+b.w);return {x:left,w:Math.max(0,right-left)};}
export function create(api){
  const g=api.canvas(),chips=particles(),target=[9,12,15][api.difficulty];
  const stack=[{x:241,w:238}],h=28,base=365;
  let x=28,w=238,t=0,direction=1,combo=0,total=0,camera=0;
  const fragments=[];
  const hud=()=>api.extra('Height '+(stack.length-1)+(api.endless?'':'/'+target)+(combo?' · Perfect ×'+combo:''));
  hud();
  function place(){
    const prev=stack.at(-1),align=Math.abs(x-prev.x),joint=overlap({x,w},prev);
    const y=base-stack.length*h+camera;
    if(joint.w<7){api.finish(false,'The stone missed the stack.');return;}
    if(align<=[10,8,6][api.difficulty]){
      combo++;total+=35+Math.min(combo,8)*8;stack.push({...prev});chips.burst(prev.x+prev.w/2,y,'#ffdd9a');api.sound('correct');
    }else{
      if(x<joint.x)fragments.push({x,w:joint.x-x,y,vx:-78,vy:-42});
      else fragments.push({x:joint.x+joint.w,w:x+w-joint.x-joint.w,y,vx:78,vy:-42});
      combo=0;total+=14+Math.round(18*joint.w/w);stack.push(joint);api.sound('click');
    }
    w=stack.at(-1).w;direction*=-1;x=direction===1?22:698-w;
    api.score(total);hud();
    if(!api.endless&&stack.length-1>=target)api.finish(true,'You finished your replica stone tower.');
  }
  api.control('Place stone',place);
  function update(dt){
    t+=dt;const speed=132+api.difficulty*30+Math.min(225,stack.length*11);
    x+=direction*dt*speed;
    if(x<20||x+w>700){direction*=-1;x=clamp(x,20,700-w);}
    const desired=Math.max(0,stack.length*h-235);camera+=(desired-camera)*Math.min(1,dt*6);
    for(const f of fragments){f.x+=f.vx*dt;f.vy+=520*dt;f.y+=f.vy*dt;}
    while(fragments[0]?.y>490)fragments.shift();
    chips.update(dt);
  }
  function draw(){
    forest(g,['ruins','mountain','night'][api.difficulty],camera*.26,t);
    stack.forEach((p,i)=>{
      const y=base-i*h+camera;
      if(y<444&&y>-35)stone(g,p.x,y,p.w,h,['#aa895f','#94765a','#b79770'][i%3]);
    });
    for(const f of fragments)stone(g,f.x,f.y,f.w,h,'#80694e');
    stone(g,x,base-stack.length*h+camera,w,h,'#c29a65');
    if(combo>1)label(g,'Perfect ×'+combo,614,42,{size:20});
    chips.draw(g);
  }
  return {countdown:3,update,draw,key(k,d,r){if(k===' '){if(d&&!r)place();return true;}},pointer(type){if(type==='down')place();}};
}
