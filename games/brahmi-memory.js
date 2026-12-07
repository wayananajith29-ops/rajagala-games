import {brahmi} from '../data/brahmi.js';
import {grid,puzzle,showIcon,tile,tokenIcons,tokenNames} from '../js/puzzle.js';
import {shuffle} from '../js/ui.js';
const explanations=[
  'Carved stone survives in many forms at Rajagala.','The lotus is used here as an illustrated matching motif.','Some Rajagala ponds were cut into natural rock.',
  'Forest conservation is part of protecting the site.','Pottery fragments can help archaeologists study daily life.','The marks in this game are illustrative, with no assigned translations.'
];
export function create(api){
  const pairs=[6,8,12][api.difficulty],layout=[4,4,6][api.difficulty],root=puzzle(api),board=grid(root,layout,'memory-board');
  const symbols=shuffle([...Array(pairs).keys(),...Array(pairs).keys()]);
  let first=-1,second=-1,found=0,moves=0,combo=0,score=0,wait=0;
  const solved=new Set();
  const cells=symbols.map((_,i)=>{const el=tile('Face-down card '+(i+1),()=>{if(api.active())open(i);});board.append(el);return el;});
  api.time([78,95,125][api.difficulty]);
  function render(){
    cells.forEach((el,i)=>{
      const reveal=i===first||i===second||solved.has(i),id=symbols[i];
      const kind=reveal?(tokenIcons[id]||'mark'+(id-6)):'compass';
      if(el.dataset.kind!==kind){
        if(reveal&&id>=6)el.innerHTML='<span class="icon" aria-hidden="true"><svg viewBox="-14 -14 28 28"><path fill="currentColor" d="'+brahmi[id-6].path+'"/></svg></span>';
        else showIcon(el,kind);
        el.dataset.kind=kind;el.classList.remove('flip');if(reveal){void el.offsetWidth;el.classList.add('flip');}
      }
      el.classList.toggle('matched',solved.has(i));el.classList.toggle('selected',reveal);
      el.setAttribute('aria-label',reveal?(tokenNames[id]||'Brahmi letter '+brahmi[id-6].name)+(solved.has(i)?', matched':''):'Face-down card '+(i+1));
      el.setAttribute('aria-disabled',String(solved.has(i)));
    });
    api.extra('Pairs '+found+'/'+pairs+' · '+moves+' turns');
  }
  function open(i){
    if(wait||i===first||solved.has(i))return;
    if(first<0){first=i;render();return;}
    second=i;moves++;wait=.66;render();
  }
  function update(dt){
    if(wait<=0)return;
    wait=Math.max(0,wait-dt);if(wait)return;
    if(symbols[first]===symbols[second]){
      solved.add(first);solved.add(second);found++;combo++;score+=35+combo*5;api.score(score);api.sound('correct');
      api.message(explanations[symbols[first]]||'Brahmi letter '+brahmi[symbols[first]-6].name+' · '+brahmi[symbols[first]-6].code+'.');
      if(found===pairs){api.score(score+Math.max(0,120-Math.floor(api.elapsed())));api.finish(true,'Every pair matched in '+moves+' turns.');}
    }else{combo=0;api.sound('wrong');}
    first=second=-1;render();
  }
  render();return {update};
}
