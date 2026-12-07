import {explorer,forest,label,line,particles,path,stone,token} from '../js/art.js';
import {clamp,rand,shuffle} from '../js/ui.js';

export function buildRow(i,difficulty,rng=Math.random){
  const lanes=shuffle([0,1,2],rng);
  const blocked=i>3&&difficulty>0&&rng()<.34?2:1;
  return lanes.map((lane,order)=>({lane,type:order<blocked?'rock':order===blocked&&i%7===5?'shield':order===blocked?'token':'empty'})).filter(p=>p.type!=='empty');
}
export function create(api){
  const g=api.canvas(),gold=particles(),goal=[31,38,45][api.difficulty];
  let lane=1,visual=1,t=0,distance=0,next=150,sequence=0,points=0,combo=0,shield=0,dodge=0,downX=null;
  const rows=[];
  const move=n=>{lane=clamp(lane+n,0,2);};
  api.control('Left lane',()=>move(-1));api.control('Right lane',()=>move(1));
  const hud=()=>api.extra((shield>0?'Shield '+Math.ceil(shield)+'s · ':'')+'Tokens ×'+combo+' · Near misses '+dodge);
  hud();if(!api.endless)api.time(goal);
  const project=(l,z)=>{
    const scale=1-z;
    return {x:360+(l-1)*(29+137*scale),y:138+scale*scale*244,scale:.22+scale*.78};
  };
  function update(dt){
    t+=dt;shield=Math.max(0,shield-dt);
    distance+=(164+api.difficulty*21+Math.min(132,t*3.5))*dt;
    visual+=(lane-visual)*Math.min(1,dt*13);
    while(next-distance<650){rows.push({where:next,objects:buildRow(sequence++,api.difficulty),hit:false});next+=Math.max(195,260-api.difficulty*18-t*.6);}
    for(const row of rows){
      const depth=row.where-distance;
      if(!row.hit&&depth<11){
        row.hit=true;
        const object=row.objects.find(p=>p.lane===lane);
        if(object?.type==='rock'){
          if(shield>0){shield=0;api.sound('correct');api.message('Your shield absorbed the collision.');}
          else{api.finish(false,'The explorer hit a trail obstruction.');return;}
          combo=0;
        }else{
          if(object?.type==='token'){combo++;points+=25+combo*4;api.sound('discovery');gold.burst(project(lane,0).x,345,'#ffd689');}
          if(object?.type==='shield'){shield=8;points+=30;api.sound('discovery');}
          if(row.objects.some(p=>p.type==='rock'&&Math.abs(lane-p.lane)===1)){dodge++;points+=8;}
        }
        hud();
      }
    }
    while(rows[0]?.where-distance<-50)rows.shift();
    api.score(distance/13+points);gold.update(dt);
  }
  function draw(){
    forest(g,'forest',distance*.13,t);
    path(g,[[318,140],[402,140],[675,440],[45,440]],'#8d6849','#b58d63',2);
    path(g,[[334,140],[386,140],[613,440],[107,440]],'#a58057');
    for(let n=0;n<10;n++){
      const z=(n/10+(distance%100)/1000)%1;
      for(const l of [.5,1.5]){const a=project(l,1-z),b=project(l,1-z-.04);line(g,[[a.x,a.y],[b.x,b.y]],'#e3bd8b86',2);}
    }
    for(const row of [...rows].reverse()){
      const z=(row.where-distance)/650;
      if(z>1||z<-.1)continue;
      for(const ob of row.objects){
        if(row.hit&&ob.type!=='rock')continue;
        const {x,y,scale:s}=project(ob.lane,z);
        if(ob.type==='rock'){stone(g,x-31*s,y-38*s,62*s,38*s,'#665d47');line(g,[[x-25*s,y-34*s],[x+16*s,y-34*s]],'#738355',3*s);}
        else token(g,x,y-27*s,14*s,ob.type==='shield',t);
      }
    }
    const p=project(visual,0);
    if(shield>0){g.beginPath();g.ellipse(p.x,p.y-30,28,39,0,0,Math.PI*2);g.strokeStyle='#c7e5a8';g.lineWidth=2;g.stroke();}
    explorer(g,p.x,p.y,{scale:.97,t});gold.draw(g);
    if(shield>0)label(g,'Shield '+Math.ceil(shield)+'s',609,32,{size:19});
  }
  return {countdown:3,update,draw,timeout(){api.finish(true,'You completed the forest dash.');},key(k,d,r){if(['arrowleft','a','arrowright','d'].includes(k)){if(d&&!r)move(k==='arrowleft'||k==='a'?-1:1);return true;}},pointer(type,p){
    if(type==='down')downX=p.x;
    if(type==='up'&&downX!==null){if(Math.abs(p.x-downX)>30)move(Math.sign(p.x-downX));else if(p.x<250||p.x>470)move(p.x<360?-1:1);downX=null;}
    if(type==='cancel')downX=null;
  },pause(){downX=null;}};
}
