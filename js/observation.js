import {asset, tokenIcons,tokenNames} from './puzzle.js';

const ns='http://www.w3.org/2000/svg';
export const scenery=[['Forest terraces','restore-the-ruins'],['Mountain pass','mountain-climber'],['Shaded pond','hidden-rajagala']];
export const sceneryNames=['Fern','Bird','Pond stone','Trail marker','Clay shard','Branch','Lantern','Water leaf','Standing stone','Pebbles','Trail sign','Tree hollow','Lotus','Bark etching','Seedpod','Stone carving','Leaf cluster','Inscription replica'];
const shapes=[
 '<path d="M-11 8Q0-12 13-10M-7 1q-7-12 1-11m4 6q-4-11 6-10m-7 11q12-6 12 1m-4-7q9-6 12-1" stroke="#a0a76f" stroke-width="3" fill="none"/>',
 '<path d="M-15-3Q-8-9 0 0Q9-8 16-4Q9 2 0 5Q-7 3-15-3Z" fill="#d0a15f" stroke="#6a4f33" stroke-width="1.4"/>',
 '<path d="M-13 6-10-6 4-10 13-2 12 7Z" fill="#88866b" stroke="#c2aa77" stroke-width="1.5"/>',
 '<path d="M-8 9V-11L11-8 7 2-8 1" fill="#b48755" stroke="#efc287" stroke-width="1.7"/>',
 '<path d="M-12-7h24L7 10H0l-6-5Z" fill="#b47655" stroke="#e4ad79" stroke-width="1.5"/>',
 '<path d="M-14 7 13-6M-2 0-5-9M5-3l8 5" stroke="#98734f" fill="none" stroke-linecap="round" stroke-width="4"/>',
 '<path d="M-7-9h14l4 16-5 3H-6l-5-3Z" fill="#d7a15b" stroke="#f0c78a" stroke-width="1.5"/>',
 '<path d="M-13 1Q-7-12 10-6Q13 4 4 9Q-5 11-13 1Zm5 3 13-7" fill="#7e884b" stroke="#d0bb78" stroke-width="1.2"/>',
 '<path d="m-8-11 17 1 3 21-21-1Z" fill="#a78e63" stroke="#e4bf85" stroke-width="1.2"/>',
 '<path d="m-14 6 4-7 8 1 1 5 4-9 9 4 1 6Z" fill="#8c785a" stroke="#c7ad85" stroke-width="1.5"/>',
 '<path d="M-6 11V-11h15l8 5-8 4H-6" fill="#a87849" stroke="#e6bb81" stroke-width="1.2"/>',
 '<ellipse rx="9" ry="13" fill="#453522" stroke="#a4845c" stroke-width="2"/><path d="M-4-8Q-8 4-2 8" fill="none" stroke="#d0a46d"/>',
 '<path d="M0 9Q-13 7-14-3Q-7-3 0 5Q-5-3 0-10Q5-3 0 5Q7-3 14-3Q13 7 0 9Z" fill="#bb8790" stroke="#f0c0a0" stroke-width="1.3"/>',
 '<path d="m-12 2 5-8 5 8 5-8 6 8 4-7" fill="none" stroke="#d6a06d" stroke-width="2.5"/>',
 '<path d="M-9 4Q-13-7 4-9Q13-6 7 5Q0 13-9 4Z" fill="#9f7651" stroke="#dab580" stroke-width="2"/>',
 '<path d="M-14 9h28v-6H9v-6H5v-7H-5v7h-4v6h-5Z" fill="#b69c76" stroke="#e9c18b" stroke-width="1"/>',
 '<path d="M-8 8Q-16-4-5-8Q1-6 0 5Q2-9 14-8Q16 0 3 7Q1 11-8 8Z" fill="#799055" stroke="#b7ad74" stroke-width="1.5"/>',
 '<path d="m-13-8 23-3 4 19-26 3Z" fill="#948164" stroke="#d1b184" stroke-width="1.4"/><path d="M-7 0h13m-12 5 7-1" fill="none" stroke="#e5c393" stroke-width="1.3"/>'
];
export function scenePositions(rng=Math.random){
  const columns=6, rows=3;
  return Array.from({length:columns*rows},(_,i)=>({
    x:43+i%columns*78+(rng()-.5)*20,
    y:57+Math.floor(i/columns)*83+(rng()-.5)*23
  }));
}
export function createScene({art,positions,objects,alterations=new Set(),name,onSelect}){
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 480 270');
  svg.setAttribute('role','group');svg.setAttribute('aria-label',name);
  const image=document.createElementNS(ns,'image');image.setAttribute('href',asset(art));image.setAttribute('width','480');image.setAttribute('height','270');
  svg.append(image);
  const items=positions.map(({x,y},i)=>{
    const group=document.createElementNS(ns,'g');group.setAttribute('transform','translate('+x+' '+y+')');
    group.setAttribute('role','button');group.setAttribute('tabindex','0');group.dataset.spot=i;
    const changed=alterations.has(i),symbol=objects[i];
    group.setAttribute('aria-label',sceneryNames[changed?(symbol+5)%shapes.length:symbol]+', row '+(1+Math.floor(i/6))+', column '+(1+i%6));
    group.innerHTML='<circle cx="0" cy="0" r="18" class="spot-hit"/><g opacity=".88" transform="scale('+(changed?'1.22':'.93')+')">'+shapes[changed?(symbol+5)%shapes.length:symbol]+'</g>';
    svg.append(group);
    group.addEventListener('click',()=>onSelect(i));
    group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(i);}});
    return group;
  });
  svg.addEventListener('click',e=>{if(!e.target.closest('[data-spot]'))onSelect(-1);});
  return {svg,items};
}
