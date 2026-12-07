import {forest,glyph,label,line,oval,panel,particles,path} from '../js/art.js';
import {clamp,node,rand,seeded,shuffle} from '../js/ui.js';

const items=[
  ['Clay vessel replica','Vessel shape and surface marks help specialists study how pottery was made.'],
  ['Inscription replica','Record an inscription’s location and condition before interpreting its marks.'],
  ['Stone tool replica','A worked edge can help a specialist distinguish a stone tool from an unworked stone.'],
  ['Architectural fragment','A fragment’s original position can help archaeologists understand a building.']
];
export function create(api){
  const g=api.canvas(),dust=particles();
  const cols=36,rows=19,cell=18,ox=36,oy=57;
  const required=api.difficulty===2?4:3;
  const chosen=shuffle(items).slice(0,required);
  const finds=chosen.map(([name,info],i)=>({name,info,x:6+(i%2)*17+rand(0,5),y:3+Math.floor(i/2)*8+rand(0,3),done:false,cleared:0,total:0}));
  const board=Array.from({length:cols*rows},(_,id)=>{
    const x=id%cols,y=Math.floor(id/cols);
    const find=finds.findIndex(p=>((x-p.x)/4)**2+((y-p.y)/3)**2<1);
    if(find>=0)finds[find].total++;
    return {x,y,find,layer:2+(api.difficulty===2&&(x+y)%3===0?1:0),damage:false};
  });
  const detail=node('div','excavation-info');const progress=node('progress','','');progress.max=required;progress.value=0;
  const result=node('span','',' Replicas uncovered 0 / '+required);
  detail.append(progress,result);api.area.append(detail);
  let size=2,x=360,y=180,dragging=false,step=0,discovered=0,damage=0,t=0;
  api.time([85,95,105][api.difficulty]);api.extra('Carefulness 100%');
  const sizeButtons=[['Small brush',1],['Medium brush',2],['Wide brush',3]].map(([text,n])=>api.control(text,()=>{
    size=n;for(const [el,sz] of sizeButtons)el.setAttribute('aria-pressed',String(sz===size));
  })).map((el,i)=>[el,i+1]);
  sizeButtons[1][0].setAttribute('aria-pressed','true');
  const rng=seeded(960);const specks=board.map(()=>[rng(),rng(),rng()]);
  function brush(px,py){
    const gx=Math.floor((px-ox)/cell),gy=Math.floor((py-oy)/cell);
    const radius=[0,1.15,1.9,3.05][size];
    for(let j=Math.max(0,gy-3);j<=Math.min(rows-1,gy+3);j++)for(let i=Math.max(0,gx-3);i<=Math.min(cols-1,gx+3);i++){
      if(Math.hypot(i-gx,j-gy)>radius)continue;
      const c=board[j*cols+i];
      if(c.layer===0)continue;
      if(c.find>=0&&c.layer===1&&size===3&&!c.damage){c.damage=true;damage++;api.extra('Carefulness '+Math.max(0,100-damage*3)+'%');}
      c.layer--;
      if(c.find>=0&&c.layer===0)finds[c.find].cleared++;
    }
    for(const find of finds)if(!find.done&&find.cleared>=find.total*.79){
      find.done=true;discovered++;
      const bonus=Math.max(0,90-Math.floor(api.elapsed()));
      api.score(Math.max(0,discovered*140-damage*5)+(discovered===required?bonus:0));
      api.sound('discovery');api.message(find.name+' · '+find.info);progress.value=discovered;result.textContent=' Replicas uncovered '+discovered+' / '+required;
      dust.burst(px,py,'#f8d08e',12);
    }
    if(discovered===required)api.finish(true,'Replica collection: '+finds.map(find=>find.name).join(', ')+'. Carefulness '+Math.max(0,100-damage*3)+'%.');
  }
  const brushNow=()=>brush(x,y);
  api.control('Brush here',()=>{dragging=true;brushNow();},()=>{dragging=false;});
  function update(dt){
    t+=dt;step-=dt;
    x=clamp(x+((api.keys.has('arrowright')?1:0)-(api.keys.has('arrowleft')?1:0))*177*dt,ox,ox+cols*cell-1);
    y=clamp(y+((api.keys.has('arrowdown')?1:0)-(api.keys.has('arrowup')?1:0))*177*dt,oy,oy+rows*cell-1);
    if((dragging||api.keys.has(' '))&&step<=0){step=.1;brushNow();if(!api.reducedMotion())dust.burst(x,y,'#c49165',3);}
    dust.update(dt);
  }
  function draw(){
    forest(g,'soil',0,t);panel(g,24,46,672,366,'#362a20');
    for(const [i,p] of board.entries()){
      const [a,b,c]=specks[i],px=ox+p.x*cell,py=oy+p.y*cell;
      g.fillStyle=p.layer===0?(p.find>=0?'#c19765':'#584333'):p.layer===1?(a>.5?'#855936':'#976743'):p.layer===2?(a>.55?'#a2754e':'#af8056'):'#be8d63';
      g.fillRect(px,py,cell+1,cell+1);
      oval(g,px+b*cell,py+c*cell,1.1+b,1.1,'#51342455');
      if(p.find>=0&&p.layer>0&&a>.72)line(g,[[px+2,py+13],[px+5,py+6],[px+11,py+8]],'#e5bb805f',1.2);
    }
    for(const [i,p] of finds.entries())if(p.done){
      const px=ox+(p.x+.5)*cell,py=oy+(p.y+.5)*cell;
      oval(g,px,py,49,30,'#b28055','#e9c693');
      if(i%2)glyph(g,i,px,py,2.3);
      else{path(g,[[px-14,py-22],[px+13,py-22],[px+8,py-13],[px+25,py+18],[px-22,py+18],[px-8,py-13]],'#b66444','#f1be83',2);line(g,[[px-16,py+5],[px+17,py+5]],'#f1c58a',2);}
    }
    g.beginPath();g.arc(x,y,10+size*8,0,Math.PI*2);g.strokeStyle='#ffdc9c';g.lineWidth=2;g.stroke();
    label(g,'Excavation squares',360,24,{size:20});dust.draw(g);
  }
  return {update,draw,pause(){dragging=false;},key(k){return k===' '||k.startsWith('arrow');},pointer(type,p){
    if(type==='down'){x=p.x;y=p.y;dragging=true;brushNow();}
    if(type==='move'&&dragging){x=p.x;y=p.y;}
    if(type==='up'||type==='cancel')dragging=false;
  }};
}
