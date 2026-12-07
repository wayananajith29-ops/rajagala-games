import {attachSwipe,grid,puzzle,showIcon,tile,tokenIcons,tokenNames,neighbors} from '../js/puzzle.js';
import {rand} from '../js/ui.js';

export function matches(board,n){
  const groups=[];
  for(let i=0;i<n*n;i++){
    const value=board[i];if(value<0)continue;
    if(i%n===0||value!==board[i-1]){
      let end=i+1;while(end<n*n&&end%n!==0&&board[end]===value)end++;
      if(end-i>=3)groups.push(Array.from({length:end-i},(_,j)=>i+j));
    }
    if(i<n||value!==board[i-n]){
      let end=i+n;while(end<n*n&&board[end]===value)end+=n;
      if((end-i)/n>=3)groups.push(Array.from({length:(end-i)/n},(_,j)=>i+j*n));
    }
  }
  return groups;
}
export function validSwap(board,n){
  for(let i=0;i<board.length;i++)for(const j of neighbors(i,n).slice(1,3)){
    if(j<0||board[i]===board[j])continue;
    [board[i],board[j]]=[board[j],board[i]];
    const ok=matches(board,n).some(line=>line.includes(i)||line.includes(j));
    [board[i],board[j]]=[board[j],board[i]];
    if(ok)return [i,j];
  }
  return null;
}
export function freshBoard(n,rng=Math.random){
  for(;;){
    const board=Array.from({length:n*n},(_,i)=>-1);
    for(let i=0;i<board.length;i++){
      const forbidden=[];
      if(i%n>=2&&board[i-1]===board[i-2])forbidden.push(board[i-1]);
      if(i>=n*2&&board[i-n]===board[i-n*2])forbidden.push(board[i-n]);
      const available=tokenIcons.map((_,index)=>index).filter(index=>!forbidden.includes(index));
      board[i]=available[rand(0,available.length-1,rng)];
    }
    if(validSwap(board,n))return board;
  }
}
export function create(api){
  const root=puzzle(api),n=api.difficulty===2?8:7,board=grid(root,n,'match-board');
  let map=freshBoard(n),special=new Set(),selected=-1,hint=[],score=0,moves=[18,17,15][api.difficulty],delay=0,combo=0,dropped=new Set(),pending=null,swipeAt=-Infinity;
  const goal=[430,630,880][api.difficulty];
  const colors=['#36604a','#744c59','#365565','#645b33','#7a4a38','#585274'];
  const cells=map.map((_,i)=>{
    const el=tile(tokenNames[map[i]],()=>{if(api.active()&&performance.now()>swipeAt+170)select(i);});
    el.dataset.index=i;board.append(el);return el;
  });
  function render(){
    cells.forEach((el,i)=>{
      const material=map[i];
      if(el.dataset.material!==String(material)){if(material>=0)showIcon(el,tokenIcons[material]);else el.replaceChildren();el.dataset.material=String(material);}
      el.style.background=material<0?'#241913':colors[material];
      el.setAttribute('aria-label',(tokenNames[material]||'Empty')+', row '+(Math.floor(i/n)+1)+', column '+(i%n+1)+(special.has(i)?', special tile':''));
      el.setAttribute('aria-pressed',String(i===selected));
      el.classList.toggle('special',special.has(i));el.classList.toggle('hint',hint.includes(i));
      el.classList.toggle('drop',dropped.has(i));
    });
    api.extra(moves+' moves · Goal '+goal+(combo>1?' · Cascade ×'+combo:''));
  }
  function swap(a,b){
    if(delay>0||pending||!neighbors(a,n).includes(b))return;
    const specialA=special.has(a),specialB=special.has(b);
    [map[a],map[b]]=[map[b],map[a]];
    const groups=matches(map,n);
    if(!groups.length){
      [map[a],map[b]]=[map[b],map[a]];
      api.sound('wrong');api.message('That swap creates no match.');return;
    }
    special.delete(a);special.delete(b);if(specialA)special.add(b);if(specialB)special.add(a);
    moves--;combo=0;hint=[];selected=-1;
    clear(groups,b);
  }
  function clear(groups,prefer=-1){
    combo++;
    const remove=new Set(groups.flat()),add=new Set();
    for(const group of groups)if(group.length>=4)add.add(group.includes(prefer)?prefer:group[Math.floor(group.length/2)]);
    for(const index of [...remove])if(special.has(index)){
      for(let j=0;j<n;j++){remove.add(Math.floor(index/n)*n+j);if(groups.some(g=>g.includes(index)&&g.length>=5))remove.add(j*n+index%n);}
    }
    for(const pos of add)remove.delete(pos);
    score+=remove.size*10*combo+groups.reduce((sum,g)=>sum+(g.length>=5?65:g.length===4?32:0),0);
    api.score(score);api.sound('correct');
    dropped=new Set();
    for(const pos of remove){map[pos]=-1;special.delete(pos);}
    for(const pos of add)special.add(pos);
    delay=.18;pending='fall';render();
  }
  function settle(){
    if(score>=goal){api.finish(true,'You reached the matching objective with '+moves+' moves left.');return;}
    if(moves<=0){api.finish(false,'The move limit was reached.');return;}
    if(!validSwap(map,n)){map=freshBoard(n);special.clear();api.message('No swaps remained. The board was reshuffled.');}
    combo=0;dropped.clear();render();
  }
  function update(dt){
    if(!pending)return;
    delay-=dt;if(delay>0)return;
    if(pending==='fall'){
      for(let c=0;c<n;c++){
        let write=n-1;
        for(let r=n-1;r>=0;r--){
          const source=r*n+c;
          if(map[source]<0)continue;
          const dest=write*n+c;
          if(dest!==source){
            map[dest]=map[source];special.delete(dest);if(special.delete(source))special.add(dest);dropped.add(dest);
          }
          write--;
        }
        for(;write>=0;write--){const p=write*n+c;map[p]=rand(0,5);special.delete(p);dropped.add(p);}
      }
      pending='check';delay=.22;render();
    }else{
      pending=null;const groups=matches(map,n);if(groups.length)clear(groups);else settle();
    }
  }
  function select(i){
    if(pending)return;
    if(selected>=0&&neighbors(selected,n).includes(i)){const prev=selected;selected=-1;swap(prev,i);}
    else selected=selected===i?-1:i;
    render();
  }
  api.control('Hint',()=>{if(pending)return;hint=validSwap(map,n)||[];render();api.message('Swap the two outlined tiles.');});
  attachSwipe(board,api,(i,dx,dy)=>{if(Number.isInteger(i)){swipeAt=performance.now();const direction=dy===-1?0:dx===1?1:dy===1?2:3;const target=neighbors(i,n)[direction];if(target>=0)swap(i,target);}});
  render();return {update};
}
