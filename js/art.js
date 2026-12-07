import {clamp,seeded} from './ui.js';
export const palette={gold:'#f2c475',stone:'#9a805b',cream:'#f6dfb5',shadow:'#322719',green:'#526041',leaf:'#718056'};
const W=720,H=440;
export function path(g,points,fill,stroke,width=1) {
  g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.closePath();
  if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
}
export function line(g,points,color,width=2) {
  g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);
  g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke();
}
export function oval(g,x,y,rx,ry,color,stroke) {
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=color;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke();}
}
export function label(g,txt,x,y,{size=20,color=palette.cream,align='center',weight=700}={}){
  g.fillStyle=color;g.font=weight+' '+size+'px "DM Sans",Arial,sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(txt,x,y);
}
export function panel(g,x,y,w,h,color='#2b1f16e8'){
  g.beginPath();g.roundRect(x,y,w,h,8);g.fillStyle=color;g.fill();g.strokeStyle='#bb945d';g.lineWidth=1;g.stroke();
}
export function stone(g,x,y,w,h,shade='#8f7655'){
  if(w<=1||h<=1)return;
  const edge=Math.min(7,w/5,h/3);
  path(g,[[x+edge,y],[x+w-edge,y],[x+w,y+edge],[x+w-2,y+h-edge],[x+w-edge,y+h],[x+edge,y+h],[x,y+h-edge],[x,y+edge]],shade,'#443a2a',1.2);
  line(g,[[x+edge,y+3],[x+w-edge,y+3]],'#e5c4989c',1.2);
  line(g,[[x+edge,y+h-3],[x+w-edge,y+h-3]],'#4a3928a0',1.2);
  if(w>27&&h>18)line(g,[[x+w*.31,y+h*.27],[x+w*.46,y+h*.39],[x+w*.42,y+h*.6]],'#69574196',1);
}
export function column(g,x,y,w,h){
  if(h<=4)return;
  for(let offset=0;offset<h;offset+=34)stone(g,x,y+offset,w,Math.min(34,h-offset),offset%68?'#807759':'#988460');
}
export function token(g,x,y,r=11,shield=false,t=0){
  const width=r*(.7+.3*Math.abs(Math.cos(t*5)));
  oval(g,x,y,width,r,shield?'#6a9769':'#d8983f','#ffe0a1');
  oval(g,x,y,Math.max(2,width-3),r-3,shield?'#447259':'#825a32');
  path(g,[[x,y-r*.55],[x+width*.35,y],[x,y+r*.55],[x-width*.35,y]],shield?'#d2e4b6':'#ffd885');
}
export function explorer(g,x,y,{scale=1,t=0,duck=false,air=false,reverse=false}={}){
  g.save();g.translate(x,y);g.scale(reverse?-scale:scale,scale);
  oval(g,0,3,17,3,'#221a1266');
  const stride=air?7:Math.sin(t*17)*10;
  if(duck){line(g,[[-7,-11],[-14,0],[1,0]],'#362d23',6);line(g,[[2,-11],[14,0]],'#3c3023',6);}
  else {line(g,[[-5,-22],[-7-stride*.4,-11],[-4+stride,0]],'#382e26',6);line(g,[[5,-22],[6+stride*.3,-11],[4-stride,0]],'#493c2b',6);}
  g.save();if(duck){g.translate(3,-10);g.rotate(.95);g.translate(0,20);}
  path(g,[[-10,-43],[10,-43],[11,-23],[-10,-21]],'#b47b47','#4f3625');
  stone(g,-15,-40,12,19,'#5e6544');
  line(g,[[9,-40],[15,-32],[19,-35]],'#c29362',5);
  oval(g,2,-49,8,9,'#d6a471','#573c28');
  oval(g,2,-54,13,3,'#4c3728');
  stone(g,-6,-59,15,6,'#73553a');
  oval(g,6,-49,1.3,1.2,'#2e251c');
  g.restore();g.restore();
}
export function bird(g,x,y,t,angle){
  g.save();g.translate(x,y);g.rotate(angle);
  path(g,[[-13,0],[-30,-1],[-22,8],[-31,13],[-9,10]],'#b67941','#68462d');
  oval(g,0,0,19,13,'#dd9a4c','#795033');oval(g,5,5,12,7,'#f3c97a');
  g.save();g.translate(-3,1);g.rotate(Math.sin(t*24)*.8);
  path(g,[[7,-1],[-12,-9],[-27,-16],[-16,5],[-7,11]],'#8f5234','#dcab6a');g.restore();
  path(g,[[17,-1],[28,3],[17,7]],'#f5d48a');
  oval(g,11,-5,3,3,'#30271a');oval(g,12,-6,1,1,'#fff1d0');g.restore();
}
export function glyph(g,id,x,y,s=1,color='#f2cc8d'){
  const marks=[
    [[-11,10],[0,-11],[11,10],null,[-7,3],[7,3]],
    [[-11,-8],[-11,9],[11,9],[11,-8],null,[0,-11],[0,8]],
    [[-10,8],[-9,-2],[-4,-8],[5,-8],[10,-3],[10,6],[3,10],[-2,7],[-2,-9]],
    [[-11,-8],[-7,0],[0,4],[7,0],[11,-8],null,[0,4],[0,12]],
    [[-12,4],[-4,-3],[4,-3],[12,4],[4,10],[-4,10],[-12,4],null,[0,-4],[0,12]],
    [[-10,10],[-10,-10],[10,10],[10,-10]]
  ];
  g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle=color;g.lineWidth=2.5;g.lineCap='round';g.lineJoin='round';g.beginPath();
  let start=true;
  for(const p of marks[id%marks.length]){if(!p){start=true;continue;}if(start){g.moveTo(...p);start=false;}else g.lineTo(...p);}
  g.stroke();g.restore();
}
const terrainCache=new Map();
function terrain(kind){
  if(terrainCache.has(kind))return terrainCache.get(kind);
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d'),rng=seeded(1906+kind.charCodeAt(0));
  const combos={forest:['#b29b6c','#3a4e39','#263729'],river:['#b4bc96','#4e6b53','#344a3e'],mountain:['#d0ad77','#71785a','#44523e'],night:['#796b78','#455257','#293a37'],ruins:['#b19265','#5a6246','#3a4031'],soil:['#a78256','#64513b','#34291e']};
  const [sky,mid,low]=combos[kind]||combos.forest;
  const grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,sky);grad.addColorStop(1,low);g.fillStyle=grad;g.fillRect(0,0,W,H);
  const glow=g.createRadialGradient(491,85,3,491,85,145);glow.addColorStop(0,'#f8dda376');glow.addColorStop(1,'#ffca6800');g.fillStyle=glow;g.fillRect(0,0,W,H);
  for(let layer=0;layer<4;layer++){
    const points=[[-20,H]];
    for(let x=-20;x<=760;x+=20)points.push([x,165+layer*44+Math.sin(x/84+layer)*36+rng()*36]);
    points.push([760,H]);
    g.globalAlpha=.25+layer*.17;path(g,points,layer===3?low:mid);g.globalAlpha=1;
  }
  for(let i=0;i<49;i++){
    const x=rng()*W,y=320+rng()*115,s=.3+rng()*.8;
    g.save();g.translate(x,y);g.scale(s,s);
    path(g,[[-4,16],[-5,-67],[-24,-82],[-6,-77],[-7,-111],[2,-114],[3,-63],[23,-81],[14,-64],[5,-48],[7,16]],i%3?low:mid);
    for(let j=0;j<4;j++)oval(g,-17+j*13,-103+(j%2)*10,13+j%2*4,8,'#3f533c');
    g.restore();
  }
  for(let i=0;i<260;i++){
    g.fillStyle=i%8?'#241d151e':'#f9d49c44';g.fillRect(rng()*W,rng()*H,1+rng()*4,1);
  }
  terrainCache.set(kind,c);return c;
}
export function forest(g,kind='forest',offset=0,t=0){
  g.drawImage(terrain(kind),0,0);
  const x=-(offset%137);
  for(let i=0;i<7;i++){
    const k=x+i*137,y=H-8+(i%2)*12;
    path(g,[[k-12,y],[k-3,y-58],[k+5,y-70],[k+1,y-36],[k+19,y-58],[k+8,y-24],[k+17,y]],'#2d4130');
    path(g,[[k+23,y],[k+46,y-34],[k+40,y-9],[k+67,y-24],[k+54,y]],'#4d5b3b');
  }
  for(let i=0;i<9;i++){
    const x=(i*97+t*(9+i%3)+20)%W,y=47+i*31+Math.sin(t+i)*8;
    oval(g,x,y,1.5,1.1,'#f9d8878c');
  }
}
export function particles(max=45) {
  const items=Array.from({length:max},()=>({life:0}));
  let cursor=0;
  return {
    burst(x,y,color,count=8){
      for(let i=0;i<count;i++){
        const p=items[cursor++%max];p.x=x;p.y=y;p.color=color;p.dx=(Math.random()-.5)*170;p.dy=-20-Math.random()*140;p.life=.28+Math.random()*.48;p.size=1+Math.random()*3;
      }
    },
    update(dt){for(const p of items)if(p.life>0){p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=190*dt;p.life-=dt;}},
    draw(g){for(const p of items)if(p.life>0){g.globalAlpha=clamp(p.life*2,0,1);oval(g,p.x,p.y,p.size,p.size*.78,p.color);}g.globalAlpha=1;}
  };
}
