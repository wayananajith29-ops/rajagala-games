import {asset,grid,imageTile,neighbors,puzzle,tile} from '../js/puzzle.js';
import {node,rand} from '../js/ui.js';
const images=[['Forest shrine','restore-the-ruins'],['Mountain trail','mountain-climber'],['Hidden pond','hidden-rajagala'],['Forest flight','rajagala-bird']];
export function scramble(n,steps,rng=Math.random){
  const arr=[...Array(n*n).keys()];let blank=arr.length-1,prev=-1;
  for(let i=0;i<steps;i++){
    const options=neighbors(blank,n).filter(x=>x>=0&&x!==prev);
    const to=options[rand(0,options.length-1,rng)];
    [arr[blank],arr[to]]=[arr[to],arr[blank]];prev=blank;blank=to;
  }
  if(arr.every((v,i)=>v===i)){
    const to=neighbors(blank,n).find(x=>x>=0);
    [arr[blank],arr[to]]=[arr[to],arr[blank]];
  }
  return arr;
}
export function create(api){
  const root=puzzle(api),n=api.difficulty+3,empty=n*n-1;
  const choose=node('select');choose.setAttribute('aria-label','Puzzle illustration');
  for(const [label,name] of images){const option=node('option','',label);option.value=name;choose.append(option);}
  root.append(choose);
  const board=grid(root,n,'sliding-board');
  const preview=node('img','preview-art');preview.alt='Completed illustration preview';preview.hidden=true;root.append(preview);
  let arrangement,blank,turns=0;
  const cells=Array.from({length:n*n},(_,i)=>{const el=tile('',()=>{if(api.active())move(i);});board.append(el);return el;});
  function start(){
    arrangement=scramble(n,[14,28,46][api.difficulty]);blank=arrangement.indexOf(empty);turns=0;api.score(0);preview.src=asset(choose.value);render();
  }
  function render(){
    for(const [i,el] of cells.entries()){
      const value=arrangement[i];
      el.classList.toggle('blank',value===empty);
      if(value===empty)el.replaceChildren();else imageTile(el,asset(choose.value),value,n);
      el.setAttribute('aria-label',value===empty?'Empty space':'Tile '+(value+1)+', position '+(i+1));
    }
    api.extra(turns+' moves · '+n+' × '+n);
  }
  function move(i){
    if(!neighbors(blank,n).includes(i))return;
    [arrangement[blank],arrangement[i]]=[arrangement[i],arrangement[blank]];blank=i;turns++;api.sound('click');
    const positions=arrangement.reduce((sum,value,index)=>sum+(value===index?1:0),0);
    api.score(positions*8);render();
    if(positions===n*n){api.score(300+Math.max(0,220-turns*2-Math.floor(api.elapsed())));api.finish(true,'You restored the illustrated landscape in '+turns+' moves.');}
  }
  choose.addEventListener('change',()=>{preview.src=asset(choose.value);render();},{signal:api.signal});
  api.control('Preview',()=>{preview.hidden=!preview.hidden;});
  api.time([110,165,230][api.difficulty]);
  const dirs=['arrowup','arrowright','arrowdown','arrowleft'];
  start();
  return {key(k,d,r){const dir=dirs.indexOf(k);if(dir<0)return false;if(d&&!r){const to=neighbors(blank,n)[dir];if(to>=0)move(to);}return true;}};
}
