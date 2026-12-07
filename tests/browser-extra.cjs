const assert=require('node:assert/strict');
const {chromium}=require(process.env.RAJAGALA_PLAYWRIGHT||'playwright');
const fs=require('node:fs/promises');
const url=process.env.RAJAGALA_URL||'http://localhost:4173/';
function solveSliding(board,n){
 const goal=board.map((_,i)=>i).join(','), start=board.join(',');
 const parents=new Map([[start,null]]),todo=[board];
 for(let at=0;at<todo.length;at++){
  const a=todo[at],k=a.join(',');
  if(k===goal){
   const moves=[];for(let p=k;parents.get(p);){const entry=parents.get(p);moves.unshift(entry.pos);p=entry.prev;}return moves;
  }
  const blank=a.indexOf(n*n-1),x=blank%n,y=Math.floor(blank/n);
  for(const pos of [x>0?blank-1:-1,x<n-1?blank+1:-1,y>0?blank-n:-1,y<n-1?blank+n:-1]){
   if(pos<0)continue;
   const next=[...a];[next[pos],next[blank]]=[next[blank],next[pos]];
   const lid=next.join(',');if(!parents.has(lid)){parents.set(lid,{prev:k,pos});todo.push(next);}
  }
 }
 throw new Error('No solution');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.RAJAGALA_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844},reducedMotion:'reduce'});
  const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);
  async function start(id){
   await p.goto(url+'#play/'+id);
   await p.locator('input[name=difficulty]').first().check();
   await p.getByRole('button',{name:'Start',exact:true}).tap();
   await p.locator('.game-overlay').waitFor({state:'hidden'});
  }
  await p.goto(url);await p.locator('.hero').waitFor();await p.waitForTimeout(500);
  const payload=await p.evaluate(()=>performance.getEntriesByType('resource').reduce((sum,e)=>sum+e.transferSize,0)+performance.getEntriesByType('navigation')[0].transferSize);
  assert(payload<1000000);console.log('Home transfer after 500 ms: '+payload+' bytes');
  await start('stone-jump');
  const jump=await p.getByRole('button',{name:'Hold to jump'}).boundingBox();
  const center={x:jump.x+jump.width/2,y:jump.y+jump.height/2};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});
  await p.waitForTimeout(555);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>Number(document.querySelector('[data-stat=score]').textContent)>0);
  console.log('Stone Jump: touch hold/release advanced the score');
  await start('forest-dash');
  const canvas=await p.locator('canvas').boundingBox();
  const a={x:canvas.x+canvas.width*.52,y:canvas.y+canvas.height*.54};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x-45,y:a.y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  console.log('Forest Dash: dispatched actual touch swipe to playfield');
  await start('sliding-puzzle');
  const arrangement=await p.locator('.sliding-board .tile').evaluateAll(tiles=>tiles.map(tile=>tile.classList.contains('blank')?8:Number(tile.querySelector('small').textContent)-1));
  const readArrangement=()=>p.locator('.sliding-board .tile').evaluateAll(tiles=>tiles.map(tile=>tile.classList.contains('blank')?8:Number(tile.querySelector('small').textContent)-1));
  const moves=solveSliding(arrangement,3); console.log('Sliding start: '+arrangement+' moves: '+moves);
  const expected=[...arrangement];
  for(const [i,pos] of moves.entries()){
   const blank=expected.indexOf(8);[expected[pos],expected[blank]]=[expected[blank],expected[pos]];
   await p.locator('.sliding-board .tile').nth(pos).tap();
   const actual=await readArrangement();
   assert.deepEqual(actual,expected,'Sliding move '+(i+1)+' index '+pos+' from blank '+blank);
  }
  assert.equal(await p.locator('.overlay-content h2').textContent(),'Round complete');
  console.log('Sliding Puzzle: solved a 3×3 round through touch controls');
  await start('brahmi-memory');
  const tiles=p.locator('.memory-board .tile'),known=new Map(),remaining=new Set([...Array(12).keys()]);
  for(let move=0;move<60&&remaining.size;move++){
   const options=[...remaining],unseen=options.filter(x=>!known.has(x));
   let i,j;
   for(const a of options){const b=options.find(v=>v!==a&&known.has(v)&&known.get(a)===known.get(v));if(b!==undefined){i=a;j=b;break;}}
   if(i===undefined){i=unseen[0]??options[0];j=unseen.find(v=>v!==i)??options.find(v=>v!==i);}
   await tiles.nth(i).tap();await tiles.nth(j).tap();
   const [one,two]=await Promise.all([tiles.nth(i).getAttribute('aria-label'),tiles.nth(j).getAttribute('aria-label')]);
   known.set(i,one.replace(', matched',''));known.set(j,two.replace(', matched',''));
   await p.waitForTimeout(730);
   if(known.get(i)===known.get(j)){remaining.delete(i);remaining.delete(j);}
  }
  assert.equal(await p.locator('.overlay-content h2').textContent(),'Round complete');
  console.log('Brahmi Memory: completed six matching pairs through touch controls');
  await ctx.close();
  if(!process.env.RAJAGALA_STANDALONE)return;
  const standalone=await browser.newContext({offline:true,reducedMotion:'reduce'});
  const single=await standalone.newPage();
  const errs=[];single.on('pageerror',e=>errs.push(e.message));
  await single.setContent(await fs.readFile(process.env.RAJAGALA_STANDALONE,'utf8'));
  await single.evaluate(()=>location.hash='exhibition');
  await single.locator('#qr-url').fill('https://example.org/exhibition/');
  await single.getByRole('button',{name:'Generate QR code'}).click();
  await single.locator('#qr').waitFor();
  assert.deepEqual(errs,[]);
  console.log('Standalone: QR code generated completely offline');
  await standalone.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
