import {brahmi} from '../data/brahmi.js';
import {forest,label,panel,particles,stone,line} from '../js/art.js';
import {clamp,rand} from '../js/ui.js';

export function create(api){
  const g=api.canvas(),stars=particles();
  const marks=brahmi.map(letter=>new Path2D(letter.path));
  function letter(id,x,y,scale){
    g.save();g.translate(x,y);g.scale(scale,scale);g.fillStyle='#f2cc8d';g.fill(marks[id]);g.restore();
  }
  const goal=[11,15,19][api.difficulty],types=[3,4,6][api.difficulty];
  let x=360,t=0,spawn=0,marked=0,target=rand(0,types-1),combo=0,errors=0,points=0;
  const falling=[];
  const hud=()=>api.extra('Caught '+marked+'/'+goal+' · Mistakes '+errors+'/5');
  hud();api.time([65,66,72][api.difficulty]);
  const lesson=()=>api.message('Match '+brahmi[target].name+' ('+brahmi[target].code+'). Standard Brahmi letterform. Historic inscriptions exhibit regional variants.');
  lesson();
  const shift=n=>{x=clamp(x+n,54,666);};
  api.control('Left',()=>shift(-64));api.control('Right',()=>shift(64));
  function update(dt){
    t+=dt;spawn-=dt;
    if(api.keys.has('arrowleft')||api.keys.has('a'))shift(-dt*365);
    if(api.keys.has('arrowright')||api.keys.has('d'))shift(dt*365);
    if(spawn<=0){spawn=Math.max(.53,1.01-api.difficulty*.09-t*.005);falling.push({x:rand(55,665),y:-20,type:falling.length===0||Math.random()<.53?target:rand(0,types-1),rate:rand(106,141)+api.difficulty*15});}
    for(let i=falling.length-1;i>=0;i--){
      const p=falling[i];p.y+=dt*(p.rate+t*1.15);
      if(p.y<373) continue;
      if(p.y<401&&Math.abs(p.x-x)<51){
        falling.splice(i,1);
        if(p.type===target){
          marked++;combo++;points+=10+(combo-1)*2;api.score(points);api.sound('correct');stars.burst(p.x,367,'#f9d38c');
          if(marked%4===0){target=(target+rand(1,types-1))%types;lesson();}
          if(marked>=goal){hud();api.finish(true,'You filled the discovery tray with matching marks.');return;}
        }else{
          errors++;combo=0;api.sound('wrong');stars.burst(p.x,367,'#d8916e');
          if(errors>=5){hud();api.finish(false,'Too many different marks entered the tray.');return;}
        }
        hud();
      }else if(p.y>433){if(p.type===target)combo=0;falling.splice(i,1);}
    }
    stars.update(dt);
  }
  function draw(){
    forest(g,'ruins',t*7,t);
    for(const p of falling){stone(g,p.x-20,p.y-20,40,38,'#745536');letter(p.type,p.x,p.y,1.15);}
    panel(g,254,12,212,64);label(g,'Match '+brahmi[target].name,348,40,{size:18});letter(target,429,41,1.35);
    stone(g,x-50,386,100,20,'#ac8151');line(g,[[x-51,378],[x-47,389],[x+47,389],[x+51,378]],'#e0b27a',4);
    if(combo>1)label(g,'Combo ×'+combo,580,46,{size:19});
    stars.draw(g);
  }
  return {countdown:3,update,draw,key:k=>['arrowleft','arrowright','a','d'].includes(k),pointer(type,p){if(type==='down'||type==='move')x=clamp(p.x,54,666);}};
}
