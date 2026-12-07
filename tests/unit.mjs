import test from 'node:test';
import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import {games} from '../data/games.js';
import {seeded} from '../js/ui.js';
import {neighbors} from '../js/puzzle.js';
import {maze,route} from '../games/jungle-escape.js';
import {freshBoard,matches,validSwap} from '../games/rajagala-match3.js';
import {rotate,validateWater,waterPuzzle} from '../games/ancient-water-flow.js';
import {scramble} from '../games/sliding-puzzle.js';
import {buildRow} from '../games/forest-dash.js';
import {gapFor} from '../games/rajagala-run.js';
import {overlap} from '../games/stone-builder.js';
import {centerOfMass} from '../games/ancient-balance.js';

test('all 18 game modules and thumbnails are present and in the offline manifest',async()=>{
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  assert.equal(games.length,18);
  assert.equal(new Set(games.map(g=>g.id)).size,18);
  for(const game of games){
    const mod='games/'+game.id+'.js';
    assert.equal(typeof (await import('../'+mod)).create,'function');
    await access(new URL('../'+game.art,import.meta.url));
    assert.ok(sw.includes('"'+mod+'"'));
    assert.ok(sw.includes('"'+game.art.slice(2)+'"'));
  }
});
test('300 generated mazes are connected with reciprocal passages',()=>{
  for(const n of [6,8,9])for(let seed=0;seed<100;seed++){
    const walls=maze(n,seeded(seed));
    for(let i=0;i<n*n;i++){
      assert.ok(route(walls,n,0,i).length);
      neighbors(i,n).forEach((to,d)=>to<0?assert.equal(walls[i][d],true):assert.equal(walls[i][d],walls[to][(d+2)%4]));
    }
  }
});
test('200 starting match-three boards have a valid swap and no spontaneous matches',()=>{
  for(const n of [7,8])for(let seed=0;seed<100;seed++){
    const board=freshBoard(n,seeded(seed));
    assert.deepEqual(matches(board,n),[]);
    const [a,b]=validSwap(board,n);
    [board[a],board[b]]=[board[b],board[a]];
    assert.ok(matches(board,n).length);
  }
});
test('300 channel puzzles have an unsolved scramble and a leak-free connected solution',()=>{
  for(const n of [4,5,6])for(let seed=0;seed<100;seed++){
    const setup=waterPuzzle(n,seeded(seed));
    assert.equal(validateWater(setup.shuffled,n).solved,false);
    const solution=setup.shuffled.map((mask,i)=>setup.network.has(i)?setup.target[i]:mask);
    assert.equal(validateWater(solution,n).solved,true);
    for(const i of setup.network)assert.ok([0,1,2,3].some(turns=>rotate(setup.shuffled[i],turns)===solution[i]));
  }
});
test('300 sliding shuffles satisfy parity and contain one of every tile',()=>{
  for(const n of [3,4,5])for(let seed=0;seed<100;seed++){
    const board=scramble(n,44,seeded(seed));
    assert.equal(new Set(board).size,n*n);
    assert.ok(board.some((id,index)=>id!==index));
    const blank=n*n-1, tiles=board.filter(x=>x!==blank);
    const inversions=tiles.reduce((total,value,i)=>total+tiles.slice(i+1).filter(v=>v<value).length,0);
    const rowFromBottom=n-Math.floor(board.indexOf(blank)/n);
    assert.equal(n%2?inversions%2:(inversions+rowFromBottom)%2,n%2?0:1);
  }
});
test('dash always leaves a viable lane and the runner spaces obstacles beyond a full jump',()=>{
  for(let d=0;d<3;d++)for(let seed=0;seed<300;seed++){
    const row=buildRow(seed,d,seeded(seed));
    assert.ok(row.filter(o=>o.type==='rock').length<3);
    assert.equal(new Set(row.map(o=>o.lane)).size,row.length);
    const speed=180+seed*.84;
    for(const type of ['root','branch'])assert.ok(gapFor(speed,type,d)/speed>2*410/865);
  }
});
test('stack intersection and weighted center of mass obey game geometry',()=>{
  assert.deepEqual(overlap({x:25,w:75},{x:70,w:60}),{x:70,w:30});
  assert.equal(overlap({x:10,w:30},{x:40,w:40}).w,0);
  assert.equal(centerOfMass([{x:320,weight:4},{x:440,weight:2}]),0);
  assert.equal(centerOfMass([{x:400,weight:4}]),40);
});
