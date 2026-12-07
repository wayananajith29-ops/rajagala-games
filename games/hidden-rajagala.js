import {puzzle} from '../js/puzzle.js';
import {createScene,scenePositions,scenery,sceneryNames} from '../js/observation.js';
import {node,rand,shuffle} from '../js/ui.js';
export function create(api){
  const root=puzzle(api),frame=node('div','scene-frame'),list=node('div','targets'),caption=node('div','tile-text');
  const [name,art]=scenery[rand(0,scenery.length-1)],positions=scenePositions(),objects=shuffle([...Array(18).keys()]);
  const goal=[5,6,8][api.difficulty],target=new Set(shuffle([...Array(18).keys()]).slice(0,goal)),found=new Set();
  let score=0,hints=0,hint=-1,penalty=0;
  const scene=createScene({art,positions,objects,name,onSelect:find});
  frame.style.width='min(100%, 645px)';frame.append(scene.svg);caption.textContent=name;
  root.append(caption,list,frame);
  api.time([65,76,90][api.difficulty]);
  function render(){
    list.replaceChildren(...[...target].map(index=>node('span','target-label'+(found.has(index)?' done':''),sceneryNames[objects[index]])));
    scene.items.forEach((el,i)=>{el.classList.toggle('found',found.has(i));el.classList.toggle('hint',hint===i);});
    api.extra('Found '+found.size+'/'+goal+' · Hints '+hints+'/3');
  }
  function find(i){
    if(!api.active()||found.has(i))return;
    if(target.has(i)){
      found.add(i);hint=-1;score+=i>=0?70:0;api.score(score-penalty);api.sound('discovery');
      api.message(sceneryNames[objects[i]]+' discovered.');
      if(found.size===goal){api.score(score-penalty+Math.max(0,110-Math.ceil(api.elapsed())));api.finish(true,'You found every illustrated landmark.');}
    }else{penalty+=8;api.score(score-penalty);api.sound('wrong');api.message('Look for the objects on your checklist.');}
    render();
  }
  api.control('Hint',()=>{
    if(hints>=3)return;
    hint=[...target].find(i=>!found.has(i));hints++;penalty+=12;api.score(score-penalty);render();
    scene.items[hint]?.focus({preventScroll:true});
    api.message('Look for '+sceneryNames[objects[hint]]+' inside the outline.');
  });
  api.control('Zoom',()=>{frame.classList.toggle('zoom');});
  render();return {};
}
