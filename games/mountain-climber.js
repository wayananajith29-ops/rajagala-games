import {explorer,forest,label,line,particles,path,stone} from '../js/art.js';
import {clamp,rand} from '../js/ui.js';

export function create(api){
  const g=api.canvas(),dust=particles();
  const count=[9,12,15][api.difficulty],levels=[{x:345,y:392,w:260,m:0}];
  for(let i=1;i<=count;i++){
    const last=levels.at(-1),x=clamp(last.x+(last.x<350?1:-1)*rand(60,124),105,615);
    levels.push({x,y:last.y-(63+api.difficulty*4),w:i===count?165:135-api.difficulty*12,m:i%4===0?14+api.difficulty*5:0,thorn:i%4===2});
  }
  let x=345,y=392,vy=0,t=0,camera=0,on=0,peak=0,checkpoint=0,lives=3,held=0;
  const xOf=(p,index)=>p.x+Math.sin(t*1.5+index)*p.m;
  const hud=()=>api.extra('Ledges '+peak+'/'+count+' · Retries '+Math.max(0,lives-1));
  hud();api.time([75,85,95][api.difficulty]);
  const leap=()=>{if(on!==-1){on=-1;vy=-440;api.sound('jump');}};
  api.control('Left',()=>{held=-1;},()=>{if(held===-1)held=0;});
  api.control('Right',()=>{held=1;},()=>{if(held===1)held=0;});
  api.control('Jump',leap);
  function reset(){
    lives--;api.sound('wrong');hud();
    if(!lives){api.finish(false,'The climbing trail is out of retries.');return;}
    on=checkpoint;x=xOf(levels[on],on);y=levels[on].y;vy=0;api.message('Trail checkpoint restored.');
  }
  function update(dt){
    const previousX=on>=0?xOf(levels[on],on):0;
    t+=dt;
    const movement=held+(api.keys.has('arrowright')||api.keys.has('d')?1:0)-(api.keys.has('arrowleft')||api.keys.has('a')?1:0);
    x=clamp(x+clamp(movement,-1,1)*228*dt+(on>=0?xOf(levels[on],on)-previousX:0),20,700);
    if(on>=0&&Math.abs(x-xOf(levels[on],on))>levels[on].w*.51)on=-1;
    if(on<0){
      const prev=y;vy+=860*dt;y+=vy*dt;
      if(vy>0)for(let i=levels.length-1;i>=0;i--){
        const p=levels[i],center=xOf(p,i);
        if(prev<=p.y&&y>=p.y&&Math.abs(x-center)<p.w*.52){
          on=i;y=p.y;vy=0;dust.burst(x,p.y+camera,'#d0b283',5);
          if(i>peak){peak=i;if(i%4===0)checkpoint=i;api.score(peak*75);hud();api.sound('correct');}
          if(i===count){api.finish(true,'You reached the summit of the fictional trail.');return;}
          break;
        }
      }
    }
    if(on>=0&&levels[on].thorn&&x>xOf(levels[on],on)+levels[on].w*.24)reset();
    if(y+camera>470)reset();
    camera+=(Math.max(0,285-y)-camera)*Math.min(dt*7,1);
    dust.update(dt);
  }
  function draw(){
    forest(g,'mountain',camera*.17,t);
    levels.forEach((p,i)=>{
      const py=p.y+camera;if(py<-20||py>460)return;
      const cx=xOf(p,i);
      stone(g,cx-p.w/2,py,p.w,19,i===count?'#b59a6a':'#8d8262');
      line(g,[[cx-p.w*.47,py+2],[cx+p.w*.47,py+2]],'#657553',4);
      if(p.thorn)for(let j=0;j<4;j++)path(g,[[cx+p.w*.23+j*5,py],[cx+p.w*.26+j*5,py-16],[cx+p.w*.29+j*5,py]],'#4e653d','#35462d');
      if(i%4===0||i===count){line(g,[[cx-25,py],[cx-25,py-31]],'#57442e',3);path(g,[[cx-24,py-29],[cx-2,py-22],[cx-24,py-15]],i===count?'#f6d284':'#cc9d62');}
    });
    explorer(g,x,y+camera,{t:held||api.keys.size?t:0,air:on<0,reverse:held<0||api.keys.has('arrowleft')});
    label(g,'Summit trail',620,35,{size:19});dust.draw(g);
  }
  return {countdown:3,update,draw,pause(){held=0;},key(k,d,r){if(k===' '||k==='arrowup'||k==='w'){if(d&&!r)leap();return true;}return ['arrowleft','arrowright','a','d'].includes(k);}};
}
