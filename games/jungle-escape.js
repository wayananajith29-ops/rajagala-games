import {attachSwipe,grid,puzzle,showIcon,tile,neighbors} from '../js/puzzle.js';
import {shuffle} from '../js/ui.js';
export function maze(n,rng=Math.random){
  const walls=Array.from({length:n*n},()=>[true,true,true,true]);
  const visited=new Set([0]),stack=[0];
  while(stack.length){
    const at=stack.at(-1),edges=neighbors(at,n);
    const direction=shuffle([0,1,2,3],rng).find(d=>edges[d]!==-1&&!visited.has(edges[d]));
    if(direction===undefined){stack.pop();continue;}
    const to=edges[direction];walls[at][direction]=false;walls[to][(direction+2)%4]=false;visited.add(to);stack.push(to);
  }
  return walls;
}
export function route(walls,n,start,target){
  const queue=[start],prev=new Map([[start,-1]]);
  for(let i=0;i<queue.length&&!prev.has(target);i++){
    const at=queue[i];
    neighbors(at,n).forEach((to,d)=>{if(to>=0&&!walls[at][d]&&!prev.has(to)){prev.set(to,at);queue.push(to);}});
  }
  const result=[];
  if(prev.has(target))for(let x=target;x!==-1;x=prev.get(x))result.unshift(x);
  return result;
}
export function create(api){
  const root=puzzle(api),n=[6,8,9][api.difficulty],map=maze(n),board=grid(root,n,'maze-board');
  const end=n*n-1,best=route(map,n,0,end).length-1,landmarks=new Set([n+1,n*Math.floor(n/2)+2,end-2]);
  const found=new Set();let current=0,moves=0,hint=-1,hints=0;
  const cells=map.map((edges,i)=>{
    const el=tile('Forest cell',()=>{const d=neighbors(current,n).indexOf(i);if(api.active()&&d>=0)walk(d);});
    el.dataset.index=i;el.dataset.wall=edges.map(Number).join('');
    edges.forEach((closed,index)=>{el.style[['borderTopColor','borderRightColor','borderBottomColor','borderLeftColor'][index]]=closed?'#b79964':'#324d35';});
    board.append(el);return el;
  });
  const nav=['Up','Right','Down','Left'];
  nav.forEach((s,i)=>api.control(s,()=>walk(i)));
  api.control('Hint',()=>{
    if(hints>=3){api.message('All three hints used.');return;}
    const answer=route(map,n,current,end);
    hint=answer[1]??-1;hints++;render();api.message('An outlined tile shows your next step.');
  });
  attachSwipe(board,api,(_id,x,y)=>walk(y===-1?0:x===1?1:y===1?2:3));
  api.time([75,100,130][api.difficulty]);
  function walk(d){
    if(map[current][d]){api.sound('wrong');return;}
    current=neighbors(current,n)[d];moves++;hint=-1;
    if(landmarks.has(current)&&!found.has(current)){found.add(current);api.sound('discovery');api.message('Trail landmark recorded.');}
    api.score(moves+found.size*35);
    if(current===end){api.score(250+Math.max(0,180-(moves-best)*5-hints*18)+found.size*35);api.finish(true,'Checkpoint reached in '+moves+' steps. Shortest route: '+best+'.');}
    render();
  }
  function render(){
    cells.forEach((el,i)=>{
      const visible=api.difficulty<2||Math.abs(i%n-current%n)+Math.abs(Math.floor(i/n)-Math.floor(current/n))<=2||i===end;
      el.classList.toggle('fog',!visible);
      el.classList.toggle('selected',i===current);el.classList.toggle('hint',i===hint);
      const symbol=i===current?'user':i===end?'pin':visible&&landmarks.has(i)?'leaf':null;
      if(el.dataset.symbol!==(symbol||'')){if(symbol)showIcon(el,symbol);else el.replaceChildren();el.dataset.symbol=symbol||'';}
      el.setAttribute('aria-label',i===current?'Explorer position':i===end?'Visitor checkpoint':'Row '+(Math.floor(i/n)+1)+', column '+(i%n+1));
    });
    api.extra(moves+' steps · '+found.size+' landmarks');
  }
  render();
  const keys=[['arrowup','w'],['arrowright','d'],['arrowdown','s'],['arrowleft','a']];
  return {key(k,d,r){const dir=keys.findIndex(pair=>pair.includes(k));if(dir<0)return false;if(d&&!r)walk(dir);return true;}};
}
