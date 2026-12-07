import {grid,neighbors,puzzle,tile} from '../js/puzzle.js';
import {maze,route} from './jungle-escape.js';
import {rand,shuffle} from '../js/ui.js';

const bit=d=>1<<d;
export const rotate=(mask,n=1)=>((mask<<n)|(mask>>(4-n)))&15;
export function waterPuzzle(n,rng=Math.random){
  const walls=maze(n,rng),end=n*n-1;
  const main=route(walls,n,0,end),network=new Set(main),target=Array(n*n).fill(0);
  function link(a,b){
    const d=neighbors(a,n).indexOf(b);
    target[a]|=bit(d);target[b]|=bit((d+2)%4);
  }
  for(let i=1;i<main.length;i++)link(main[i-1],main[i]);
  for(let i=0;i<n-2;i++){
    const edges=shuffle([...network],rng).flatMap(a=>neighbors(a,n).filter((b,d)=>b>=0&&!walls[a][d]&&!network.has(b)).map(b=>[a,b]));
    if(!edges.length)break;
    const [a,b]=edges[0];network.add(b);link(a,b);
  }
  for(let i=0;i<target.length;i++)if(!target[i])target[i]=[1,3,5,7,9,10][rand(0,5,rng)];
  const shuffled=target.map(mask=>rotate(mask,rand(0,3,rng)));
  if(validateWater(shuffled,n).solved){
    for(const i of main)if(target[i]!==15){shuffled[i]=rotate(target[i]);break;}
  }
  return {target,shuffled,network};
}
export function validateWater(masks,n){
  const wet=new Set([0]),leaks=new Set(),todo=[0],end=n*n-1;
  for(let i=0;i<todo.length;i++){
    const at=todo[i],edges=neighbors(at,n);
    for(let d=0;d<4;d++)if(masks[at]&bit(d)){
      const next=edges[d];
      if(next<0||!(masks[next]&bit((d+2)%4))){leaks.add(at);continue;}
      if(!wet.has(next)){wet.add(next);todo.push(next);}
    }
  }
  return {wet,leaks,solved:wet.has(end)&&leaks.size===0};
}
export function create(api){
  const root=puzzle(api),n=[4,5,6][api.difficulty],board=grid(root,n,'water-board'),setup=waterPuzzle(n),map=setup.shuffled;
  const limit=setup.network.size*3+5;
  let moves=0,hints=0,hint=-1;
  const cells=map.map((_,i)=>{
    const el=tile('',()=>{if(api.active())turn(i);});board.append(el);return el;
  });
  api.time([95,135,175][api.difficulty]);
  function render(){
    const {wet,leaks,solved}=validateWater(map,n);
    cells.forEach((el,i)=>{
      const color=wet.has(i)?'#b4e0d5':'#d0ad80';
      const ends=[[16,0],[32,16],[16,32],[0,16]];
      const names=['north','east','south','west'];
      const open=ends.map((_,d)=>d).filter(d=>map[i]&bit(d));
      el.innerHTML='<svg width="100%" height="100%" viewBox="0 0 32 32" aria-hidden="true"><g stroke="'+color+'" '+(wet.has(i)?'class="flow-lines"':'')+' stroke-width="4" stroke-linecap="round">'+open.map(d=>'<path d="M16 16L'+ends[d].join(' ')+'"/>').join('')+'</g><circle cx="16" cy="16" r="3" fill="'+color+'"/></svg>';
      if(i===0||i===map.length-1){const tag=document.createElement('small');tag.textContent=i===0?'Source':'Pond';el.append(tag);}
      el.classList.toggle('wet',wet.has(i));el.classList.toggle('leak',leaks.has(i));el.classList.toggle('hint',i===hint);
      el.setAttribute('aria-label',(i===0?'Source':i===map.length-1?'Pond':'Channel '+(i+1))+' opens '+open.map(d=>names[d]).join(', ')+(wet.has(i)?', carrying water':'')+(leaks.has(i)?', leak':''));
    });
    api.extra((limit-moves)+' rotations left · '+leaks.size+' leaks');
    return {solved,wet};
  }
  function turn(i){
    map[i]=rotate(map[i]);moves++;hint=-1;api.sound('click');
    const {solved,wet}=render();
    api.score(wet.size*12);
    if(solved){api.score(300+(limit-moves)*4-hints*8+Math.max(0,90-Math.floor(api.elapsed())));api.finish(true,'The source feeds the pond without leaks.');}
    else if(moves>=limit)api.finish(false,'The channel rotation limit was reached.');
  }
  api.control('Hint',()=>{
    hint=[...setup.network].find(i=>map[i]!==setup.target[i])??-1;
    if(hint<0){api.message('Check the water network again.');return;}
    hints++;
    const rotations=[1,2,3].find(n=>rotate(map[hint],n)===setup.target[hint]);
    api.message('Rotate the outlined channel '+rotations+' time'+(rotations===1?'':'s')+'.');render();
  });
  render();return {};
}
