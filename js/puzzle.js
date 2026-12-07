import {assetURL} from './assets.js';
import {button,icon,node} from './ui.js';
export const asset = id=>assetURL('thumbnails/'+id+'.svg');
export const tokenNames=['Stone carving','Lotus','Rock-cut pond','Leaf','Clay vessel','Inscription replica'];
export const tokenIcons=['carving','lotus','pond','leaf','pot','slab'];
export function puzzle(api){
  const root=node('div','puzzle');api.area.append(root);return root;
}
export function grid(root,cols,classes=''){
  const board=node('div','board '+classes);
  board.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';
  root.append(board);return board;
}
export function tile(label,onClick){
  const el=button('',onClick,'tile');
  el.setAttribute('aria-label',label);
  return el;
}
export function showIcon(el,kind){el.innerHTML=icon(kind);}
export function attachSwipe(board,api,callback){
  let start;
  board.addEventListener('pointerdown',e=>{
    if(!api.active()||e.button!==0)return;
    start={id:e.pointerId,x:e.clientX,y:e.clientY,index:Number(e.target.closest('[data-index]')?.dataset.index)};
  },{signal:api.signal});
  board.addEventListener('pointerup',e=>{
    if(!api.active()||start?.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.hypot(dx,dy)>17){
      const movement=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];
      callback(start.index,...movement);
    }
    start=null;
  },{signal:api.signal});
  board.addEventListener('pointercancel',()=>{start=null;},{signal:api.signal});
}
export function imageTile(element,src,item,n,rotation=0){
  element.replaceChildren();
  const art=node('span','piece-image');art.style.backgroundImage='url("'+src+'")';
  art.style.backgroundSize=(n*100)+'% '+(n*100)+'%';
  art.style.backgroundPosition=(item%n)*100/(n-1)+'% '+Math.floor(item/n)*100/(n-1)+'%';
  if(rotation)art.style.transform='rotate('+rotation*90+'deg)';
  const label=node('small','',String(item+1));element.append(art,label);
}
export function shuffleLoop(array,rng){
  for(let i=array.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[array[i],array[j]]=[array[j],array[i]];}
  return array;
}
export const neighbors=(id,n)=>[id>=n?id-n:-1,id%n<n-1?id+1:-1,id<n*(n-1)?id+n:-1,id%n>0?id-1:-1];
