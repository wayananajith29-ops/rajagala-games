import {puzzle} from '../js/puzzle.js';
import {button,icon,node,shuffle} from '../js/ui.js';

const bins=['Inscriptions','Pottery','Architectural fragments','Stone tools','Modern objects'];
const replicas=[
  ['Inscribed stone slab',0,'slab','A carved stone inscription bears deliberately made marks.'],
  ['Lettered rock fragment',0,'mark2','Archaeologists study the marks alongside the rock’s location and context.'],
  ['Carved text panel',0,'mark1','Text on stone can offer evidence about the people who used a site.'],
  ['Clay jar',1,'pot','Pottery is made by shaping and firing clay.'],
  ['Fired clay rim',1,'pot','The rim can help researchers estimate a vessel’s shape.'],
  ['Ceramic bowl fragment',1,'pond','A curved fired-clay fragment can belong to a larger vessel.'],
  ['Column capital',2,'carving','A capital is the top part of a column.'],
  ['Weathered stair block',2,'carving','A shaped block may form part of a constructed stairway.'],
  ['Stone doorway jamb',2,'slab','A jamb is a vertical side of a doorway.'],
  ['Worked stone blade',3,'tool','Deliberately shaped edges can distinguish a blade from an ordinary stone.'],
  ['Flaked scraper',3,'tool','A worked edge can preserve clues about how a tool was formed.'],
  ['Rounded grinding stone',3,'pond','Grinding can leave recognizable wear on a stone surface.'],
  ['Plastic bottle cap',4,'compass','A plastic bottle cap is a modern object.'],
  ['Aluminum drink pull tab',4,'lock','An aluminum pull tab is modern material.'],
  ['Modern printed ticket',4,'slab','A printed visitor ticket is a modern item.']
];
export function create(api){
  const root=puzzle(api),target=api.difficulty+2,perRound=[5,5,6][api.difficulty];
  let round=1,count=0,correct=0,errors=0,combo=0,score=0,current,deck=[],waiting=0,drag=null;
  const replica=button('',()=>api.message('Select a category for the illustrated replica.'),'replica');
  const bar=node('div','sort-bins'),note=node('p','tile-text','Sort virtual replicas. Leave real finds where they are.');
  bins.forEach((name,index)=>{
    const control=button((index+1)+'. '+name,()=>classify(index));control.dataset.bin=index;bar.append(control);
  });
  root.append(replica,bar,note);
  api.time([67,85,100][api.difficulty]);
  function newRound(){
    deck=shuffle(replicas).slice(0,perRound);count=0;next();
  }
  function next(){
    current=deck[count];
    replica.innerHTML=icon(current[2]);replica.append(node('span','',current[0]));
    api.extra('Round '+round+'/'+target+' · Correct '+correct+' · Errors '+errors+'/5');
  }
  function classify(index){
    if(!api.active()||waiting)return;
    if(index===current[1]){
      correct++;combo++;score+=26+combo*4;api.score(score);
      note.textContent='Correct. '+current[3];api.sound('correct');
    }else{
      errors++;combo=0;note.textContent='Category: '+bins[current[1]]+'. '+current[3];api.sound('wrong');
      if(errors>=5){api.finish(false,'Five replicas were placed in the wrong category.');return;}
    }
    waiting=.68;
  }
  function update(dt){
    if(!waiting)return;
    waiting=Math.max(0,waiting-dt);if(waiting)return;
    count++;
    if(count>=perRound){
      if(round===target){
        api.score(score+Math.max(0,95-Math.floor(api.elapsed())));
        api.finish(true,'You classified '+correct+' virtual replicas correctly.');return;
      }
      round++;newRound();
    }else next();
  }
  replica.addEventListener('pointerdown',e=>{
    if(!api.active()||e.button!==0)return;drag=e.pointerId;replica.setPointerCapture(e.pointerId);
  },{signal:api.signal});
  replica.addEventListener('pointerup',e=>{
    if(drag!==e.pointerId)return;drag=null;
    const rest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-bin]');
    if(rest&&bar.contains(rest))classify(Number(rest.dataset.bin));
  },{signal:api.signal});
  replica.addEventListener('pointercancel',()=>{drag=null;},{signal:api.signal});
  newRound();
  return {update,key(k,d,r){if(/^[1-5]$/.test(k)){if(d&&!r)classify(Number(k)-1);return true;}return false;},pause(){drag=null;}};
}
