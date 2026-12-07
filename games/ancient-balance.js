import {forest,label,line,panel,particles,path,stone} from '../js/art.js';
import {clamp,rand} from '../js/ui.js';

export function centerOfMass(items,pivot=360){
  const weight=items.reduce((sum,p)=>sum+p.weight,0);
  return weight?items.reduce((sum,p)=>sum+(p.x-pivot)*p.weight,0)/weight:0;
}
export function create(api){
  const g=api.canvas(),dust=particles();
  const target=api.difficulty+2,tolerance=32-8*api.difficulty;
  let pieces=[],round=1,score=0,t=0,angle=0,risk=0,steady=0,selected=-1,pointer=null;
  const y=235, lanes=[112,194,277,360,443,526,608];
  const available=(i)=>lanes.filter(x=>!pieces.some((p,j)=>i!==j&&p.placed&&p.x===x));
  const snap=(x,i)=>available(i).reduce((a,b)=>Math.abs(a-x)<=Math.abs(b-x)?a:b);
  function setup(){
    pieces=Array.from({length:4+api.difficulty},(_,i)=>({weight:rand(1,5),x:125+i*94,placed:false,shape:i%3}));
    steady=0;risk=0;selected=-1;angle=0;
    api.extra('Challenge '+round+'/'+target);
    api.message('Place every stone. Use the indicated positions. Keep the beam steady for three seconds. Stone labels show weight.');
  }
  setup();api.time(90+api.difficulty*10);
  const select=n=>{selected=(selected+n+pieces.length)%pieces.length;};
  const move=dx=>{
    if(selected<0)selected=0;
    const p=pieces[selected];
    if(!p.placed){p.x=snap(360+Math.sign(dx)*83,selected);p.placed=true;return;}
    const options=available(selected).filter(x=>Math.sign(x-p.x)===Math.sign(dx));
    if(options.length)p.x=dx<0?options.at(-1):options[0];
  };
  api.control('Select stone',()=>select(1));api.control('Move left',()=>move(-32));api.control('Move right',()=>move(32));
  api.control('Return stone',()=>{if(selected>=0){pieces[selected].placed=false;steady=0;}});
  const placed=()=>pieces.filter(p=>p.placed);
  function update(dt){
    t+=dt;
    const used=placed(), all=used.length===pieces.length;
    const wind=api.difficulty===0?0:Math.sin(t*1.8)*[0,5,11][api.difficulty];
    const center=centerOfMass(used)+wind;
    angle+=(clamp(center/145,-.58,.58)-angle)*Math.min(1,dt*4);
    risk=all&&Math.abs(center)>95?risk+dt:Math.max(0,risk-dt*2);
    steady=all&&Math.abs(center)<=tolerance?steady+dt:0;
    if(risk>2){dust.burst(364,270,'#d8ad7b',24);api.finish(false,'The load was uneven and the replica beam collapsed.');return;}
    if(steady>=3){
      score+=100+Math.floor((tolerance-Math.abs(center))*2);api.score(score);api.sound('correct');
      if(round===target){api.finish(true,'All replica loads stayed balanced.');return;}
      round++;setup();
    }
    dust.update(dt);
  }
  function drawStone(p,x,top,i){
    const w=40+p.weight*4,h=22+p.weight*3;
    stone(g,x-w/2,top-h,w,h,['#ac8964','#8d7b61','#b39a75'][p.shape]);
    label(g,String(p.weight),x,top-h/2,{size:16,color:'#261a12'});
    if(i===selected){g.strokeStyle='#ffe0a2';g.lineWidth=2;g.strokeRect(x-w/2-3,top-h-3,w+6,h+6);}
  }
  function draw(){
    forest(g,'ruins',0,t);
    path(g,[[300,352],[360,235],[423,352]],'#7b674c','#c5a573',2);
    const used=placed();
    panel(g,32,24,260,63);label(g,'Stability',81,44,{size:16});
    const stability=1-clamp(Math.abs(centerOfMass(used))/140,0,1);
    g.fillStyle='#574233';g.fillRect(47,58,230,12);g.fillStyle=stability>.75?'#a6ba78':'#e8b36f';g.fillRect(47,58,230*stability,12);
    label(g,'Hold '+steady.toFixed(1)+' / 3 s',593,53,{size:20});
    g.save();g.translate(360,y);g.rotate(risk>2?angle*1.3:angle);g.translate(-360,-y);
    stone(g,80,y,560,18,'#a58358');
    for(const point of lanes)line(g,[[point,y+3],[point,y+13]],'#3a2b1f',2);
    pieces.forEach((p,i)=>{if(p.placed)drawStone(p,p.x,y,i);});
    g.restore();
    line(g,[[52,409],[668,409]],'#aa8660',3);
    pieces.forEach((p,i)=>{if(!p.placed)drawStone(p,125+i*94,408,i);});
    if(api.difficulty)label(g,'Wind '+(Math.sin(t*1.8)>=0?'→':'←'),580,85,{size:16});
    dust.draw(g);
  }
  return {countdown:3,update,draw,pause(){pointer=null;},key(k,d,r){
    if(!['arrowleft','arrowright',' ','backspace'].includes(k))return false;
    if(d&&!r){if(k===' ')select(1);else if(k==='backspace'){if(selected>=0)pieces[selected].placed=false;}else move(k==='arrowleft'?-24:24);}return true;
  },pointer(type,p){
    if(type==='down'){
      let match=-1;
      if(p.y>344){match=Math.round((p.x-125)/94);if(!pieces[match]||pieces[match].placed)match=-1;}
      else if(p.y<y+9&&p.y>y-140){
        const nearest=pieces.reduce((best,stone,i)=>stone.placed&&Math.abs(stone.x-p.x)<Math.min(34,best.dist)?{i,dist:Math.abs(stone.x-p.x)}:best,{i:-1,dist:Infinity});
        match=nearest.i;
      }
      if(match>=0)selected=match;
      if(selected>=0)pointer={x:p.x,y:p.y,match};
    }
    if(type==='move'&&pointer&&p.y>90&&p.y<318&&Math.hypot(p.x-pointer.x,p.y-pointer.y)>6){
      const item=pieces[selected];item.x=snap(p.x,selected);item.placed=true;
    }
    if(type==='up'&&pointer){
      if(p.y>90&&p.y<318){const item=pieces[selected];item.x=snap(p.x,selected);item.placed=true;}
      pointer=null;
    }
    if(type==='cancel')pointer=null;
  }};
}
