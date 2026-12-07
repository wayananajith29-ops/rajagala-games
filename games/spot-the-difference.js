import {puzzle} from '../js/puzzle.js';
import {createScene,scenePositions,scenery} from '../js/observation.js';
import {node,rand,shuffle} from '../js/ui.js';
export function create(api){
  const root=puzzle(api),pair=node('div','scene-pair'),[name,art]=scenery[rand(0,scenery.length-1)];
  const positions=scenePositions(),objects=shuffle([...Array(18).keys()]);
  const goal=[5,6,8][api.difficulty],changes=new Set(shuffle([...Array(18).keys()]).slice(0,goal));
  const found=new Set();let hints=0,hint=-1,penalty=0;
  const limit=[65,76,90][api.difficulty];
  api.time(limit);
  const before=createScene({art,positions,objects,name:name+' original',onSelect:pick});
  const after=createScene({art,positions,objects,alterations:changes,name:name+' changed',onSelect:pick});
  for(const item of [before,after]){
    const box=node('div','scene-frame');box.append(item.svg);pair.append(box);
  }
  root.append(node('div','tile-text',name+' · Find what changed between the two scenes.'),pair);
  function render(){
    for(const {items} of [before,after])items.forEach((el,i)=>{el.classList.toggle('found',found.has(i));el.classList.toggle('hint',hint===i);});
    api.extra(found.size+'/'+goal+' differences · Hints '+hints+'/3');
  }
  function pick(i){
    if(!api.active()||found.has(i))return;
    if(changes.has(i)){
      found.add(i);hint=-1;api.score(found.size*80-hints*12);api.sound('correct');api.message('Difference found.');
      if(found.size===goal){api.score(found.size*80-hints*12+Math.max(0,125-Math.floor(api.elapsed())-penalty));api.finish(true,'Every visual difference was found.');}
    }else{
      penalty+=5;
      if(limit-penalty<=api.elapsed()&&!api.practice){api.finish(false,'Time ran out after incorrect selections.');return;}
      api.time(Math.max(0,limit-penalty));api.sound('wrong');api.message('Those features match. Five seconds deducted.');
    }
    render();
  }
  api.control('Hint',()=>{if(hints<3){hints++;hint=[...changes].find(i=>!found.has(i));render();api.message('Compare the marked feature in both scenes.');}});
  render();return {};
}
