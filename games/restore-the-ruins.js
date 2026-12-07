import {assetURL} from '../js/assets.js';
import {grid,imageTile,puzzle,tile} from '../js/puzzle.js';
import {node,rand,shuffle} from '../js/ui.js';
const themes=['Mahinda-associated stupa','Ancient refectory','Stone inscription replica','Rock-cut pond','Meditation cave','Stone pillar structure'];

export function create(api){
  const root=puzzle(api),label=node('div','tile-text'),layout=node('div','piece-layout');
  const n=api.difficulty===2?4:3,total=n*n;
  const selectTheme=node('select');selectTheme.setAttribute('aria-label','Reconstruction theme');
  themes.forEach((theme,i)=>{const option=node('option','',theme);option.value=i;selectTheme.append(option);});
  let theme=rand(0,themes.length-1);selectTheme.value=theme;
  root.append(label,selectTheme,layout);
  const slots=grid(layout,n,'restore-slots'),tray=grid(layout,n,'restore-tray'),preview=node('img','preview-art');
  slots.setAttribute('aria-label','Reconstruction grid');tray.setAttribute('aria-label','Fragment tray');
  preview.alt='Artistic illustration reference';preview.hidden=true;root.append(preview);
  let chosen=-1,placed=new Set(),rotations,order,moves=0;
  const asset=()=> assetURL('illustrations/reconstruction-'+theme+'.svg');
  const slotCells=Array.from({length:total},(_,i)=>{
    const cell=tile('Slot '+(i+1),()=>place(i));cell.dataset.slot=i;slots.append(cell);return cell;
  });
  const pieces=Array.from({length:total},(_,i)=>{
    const cell=tile('Fragment '+(i+1),()=>choose(i));cell.dataset.position=i;tray.append(cell);return cell;
  });
  function restartPuzzle(){
    chosen=-1;placed.clear();moves=0;
    rotations=Array.from({length:total},()=>rand(0,api.difficulty===0?1:3));
    order=shuffle([...Array(total).keys()]);preview.src=asset();preview.hidden=true;api.score(0);render();
  }
  function place(i){
    if(!api.active()||chosen<0||placed.has(i))return;
    moves++;
    if(chosen===i&&rotations[i]===0){
      placed.add(i);chosen=-1;api.sound('correct');api.score(placed.size*35);
      api.message('Fragment fitted.');
      if(placed.size===total){api.score(total*35+Math.max(0,180-Math.floor(api.elapsed())-moves));api.finish(true,'You restored the artistic reconstruction.');}
    }else{
      api.sound('wrong');api.message(chosen===i?'Rotate this fragment to line it up.':'Look for the slot with the matching number and image position.');
    }
    render();
  }
  function choose(position){if(api.active()&&!placed.has(order[position])){chosen=order[position];render();}}
  function rotate(){
    if(chosen<0)return;
    rotations[chosen]=(rotations[chosen]+1)%4;api.sound('click');render();
  }
  function render(){
    label.textContent=themes[theme]+' · Artistic educational illustration';
    slotCells.forEach((el,i)=>{
      el.classList.toggle('placed',placed.has(i));
      el.classList.toggle('blank',!placed.has(i));
      if(placed.has(i))imageTile(el,asset(),i,n);else el.replaceChildren(node('small','',String(i+1)));
      el.setAttribute('aria-label','Slot '+(i+1)+(placed.has(i)?', fitted':''));
    });
    pieces.forEach((el,position)=>{
      const i=order[position],done=placed.has(i);
      if(done)el.replaceChildren();else imageTile(el,asset(),i,n,rotations[i]);
      el.classList.toggle('blank',done);el.setAttribute('aria-pressed',String(i===chosen));el.disabled=done;
      el.setAttribute('aria-label','Fragment '+(i+1)+', rotation '+rotations[i]*90+' degrees');
    });
    api.extra('Fitted '+placed.size+'/'+total+' · '+moves+' attempts');
  }
  selectTheme.addEventListener('change',()=>{if(api.active()){theme=Number(selectTheme.value);restartPuzzle();}},{signal:api.signal});
  api.control('Rotate fragment',rotate);
  api.control('Reference',()=>{preview.hidden=!preview.hidden;});
  api.time([110,135,170][api.difficulty]);
  let drag;
  tray.addEventListener('pointerdown',e=>{
    const target=e.target.closest('[data-position]');if(!api.active()||!target||target.disabled||e.button!==0)return;
    drag=target;target.setPointerCapture(e.pointerId);choose(Number(target.dataset.position));
  },{signal:api.signal});
  tray.addEventListener('pointerup',e=>{
    if(!drag)return;
    const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');drag=null;
    if(slot&&slots.contains(slot))place(Number(slot.dataset.slot));
  },{signal:api.signal});
  tray.addEventListener('pointercancel',()=>{drag=null;},{signal:api.signal});
  restartPuzzle();
  return {key(k,d,r){if(k==='r'&&d&&!r){rotate();return true;}return false;},pause(){drag=null;}};
}
