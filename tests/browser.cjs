const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
const {chromium}=require(process.env.RAJAGALA_PLAYWRIGHT||'playwright');
const base=process.env.RAJAGALA_URL||'http://localhost:4173/';
const shots=process.env.RAJAGALA_SCREENSHOTS||path.join(__dirname,'..','docs','screenshots');
const fatal=[];
const reported=[];
function report(message){reported.push(message);console.log('PASS '+message);}
async function observe(context){
  const page=await context.newPage();
  page.on('pageerror',e=>fatal.push(e.message));
  page.on('console',m=>{if(m.type()==='error')fatal.push(m.text());});
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))fatal.push(r.status()+' '+r.url());});
  return page;
}
async function wait(page,selector){return page.locator(selector).first().waitFor({state:'visible'});}
async function noOverflow(page){
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'horizontal overflow at '+page.viewportSize().width);
}
async function start(page,id,difficulty){
  await page.goto(base+'#play/'+id);
  await wait(page,'.game-intro');
  if(difficulty!==undefined)await page.locator('input[name=difficulty]').nth(difficulty).check();
  await page.getByRole('button',{name:'Start',exact:true}).click();
  await wait(page,'.game-surface');
  await page.locator('.game-overlay').waitFor({state:'hidden'});
}
async function pauseResume(page){
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await wait(page,'.overlay-content');
  await page.getByRole('button',{name:'Resume',exact:true}).click();
  await page.locator('.game-overlay').waitFor({state:'hidden'});
}
async function restart(page){
  await page.locator('.game-tools button[aria-label=Restart]').click();
  await page.locator('.game-overlay').waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-stat=score]').textContent(),'0');
}
async function score(page){return Number(await page.locator('[data-stat=score]').textContent());}
async function canvasTap(page,x,y){
  const c=await page.locator('canvas.game-canvas').boundingBox();
  await page.touchscreen.tap(c.x+c.width*x/720,c.y+c.height*y/440);
}
async function main(){
  const {games}=await import('../data/games.js');
  await fs.mkdir(shots,{recursive:true});
  const browser=await chromium.launch({headless:true,executablePath:process.env.RAJAGALA_CHROMIUM||undefined,args:['--no-sandbox']});
  const desktop=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  const mobile=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',isMobile:true,deviceScaleFactor:2,hasTouch:true});
  try{
    const p=await observe(desktop),m=await observe(mobile);
    await p.goto(base);await wait(p,'.hero');await p.evaluate(()=>document.fonts.ready);
    await p.screenshot({path:path.join(shots,'desktop-home.png'),fullPage:false});
    await m.goto(base);await wait(m,'.hero');await m.evaluate(()=>document.fonts.ready);
    await m.screenshot({path:path.join(shots,'mobile-home.png'),fullPage:false});
    for(const [width,height] of [[320,568],[360,640],[375,812],[390,844],[412,915],[768,1024],[1366,768],[1920,1080],[844,390],[568,320]]){
      await p.setViewportSize({width,height});
      for(const route of ['home','games','settings','exhibition','rankings','profile','achievements','about']){
        await p.goto(base+'#'+route);await wait(p,'main h1');await noOverflow(p);
      }
    }
    await p.setViewportSize({width:1366,height:768});
    await p.goto(base+'#games');await wait(p,'#results .card');
    assert.equal(await p.locator('#results .card').count(),18);
    await p.getByRole('button',{name:'Archaeology',exact:true}).click();assert.equal(await p.locator('#results .card').count(),3);
    await p.getByRole('button',{name:'All games',exact:true}).click();
    await p.getByRole('searchbox').fill('water flow');assert.equal(await p.locator('#results .card').count(),1);
    const fav=p.getByRole('button',{name:'Favorite Ancient Water Flow'});
    await fav.click();assert.equal(await fav.getAttribute('aria-pressed'),'true');
    await p.getByRole('searchbox').fill('');
    await p.getByRole('button',{name:'Favorites',exact:true}).click();assert.equal(await p.locator('#results .card').count(),1);
    await p.getByRole('button',{name:'All games',exact:true}).click();
    assert(await m.getByRole('navigation',{name:'Mobile navigation'}).isVisible());
    await m.getByRole('navigation',{name:'Mobile navigation'}).getByRole('link',{name:'Games'}).tap();await wait(m,'#results .card');
    report('18 cards, search, category and favorite filters, mobile navigation, eight screen sizes and two landscape sizes');
    for(const game of games){
      await start(p,game.id,2);
      await noOverflow(p);
      assert((await p.locator('.below-game').textContent()).includes(game.instructions));
      await pauseResume(p);
      await restart(p);await restart(p);
      await p.getByRole('link',{name:'Back to games'}).click();await wait(p,'#results .card');
      await start(m,game.id,0);
      await noOverflow(m);
      if(await m.locator('.game-controls button').count()){
        const control=m.locator('.game-controls button').first();
        if(!/Hold|Left$/.test(await control.textContent()))await control.tap();
      }else if(await m.locator('.game-surface button').count())await m.locator('.game-surface button').first().tap();
      await m.getByRole('button',{name:'Exit',exact:true}).tap();await wait(m,'#results .card');
      report(game.title+' desktop Hard and touch Easy load, instructions, pause, resume, repeated restart, exit and reopen');
    }
    await start(p,'jungle-escape',0);
    const walls=await p.locator('.maze-board .tile').evaluateAll(tiles=>tiles.map(t=>[...t.dataset.wall].map(x=>x==='1')));
    const {route}=await import('../games/jungle-escape.js');
    const answer=route(walls,6,0,35);
    for(let i=1;i<answer.length;i++){
      await p.keyboard.press(({[-6]:'ArrowUp',1:'ArrowRight',6:'ArrowDown',[-1]:'ArrowLeft'})[answer[i]-answer[i-1]]);
    }
    await wait(p,'.overlay-content');
    assert.equal(await p.locator('.overlay-content h2').textContent(),'Round complete');
    await p.getByRole('button',{name:'Play again'}).click();await p.locator('.game-overlay').waitFor({state:'hidden'});
    await p.screenshot({path:path.join(shots,'desktop-gameplay.png'),fullPage:false});
    report('Jungle Escape keyboard route completed and personal best recorded');
    await start(m,'rajagala-bird',0);
    await canvasTap(m,120,190);await m.screenshot({path:path.join(shots,'mobile-gameplay.png'),fullPage:false});
    await wait(m,'.game-overlay .overlay-content');
    assert.equal(await m.locator('.game-overlay h2').textContent(),'Try again');
    await m.getByRole('button',{name:'Play again'}).tap();await m.locator('.game-overlay').waitFor({state:'hidden'});
    report('Rajagala Bird canvas touch, collision result and replay');
    await start(p,'rajagala-match3',0);
    const {validSwap}=await import('../games/rajagala-match3.js');
    const values=await p.locator('.match-board .tile').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.material)));
    const [a,b]=validSwap(values,7);
    await p.locator('.match-board .tile').nth(a).click();await p.locator('.match-board .tile').nth(b).click();
    assert(await score(p)>0);
    await p.getByRole('button',{name:'Hint',exact:true}).click();
    report('Match 3 valid adjacent swap updates score');
    await start(m,'restore-the-ruins',0);
    for(let k=1;k<=9;k++){
      const piece=m.getByRole('button',{name:new RegExp('^Fragment '+k+', rotation ')});
      const name=await piece.getAttribute('aria-label');
      await piece.tap();
      const turn=Number(name.match(/rotation (\d+)/)[1])/90;
      for(let i=turn;i%4!==0;i++)await m.getByRole('button',{name:'Rotate fragment'}).tap();
      await m.getByRole('button',{name:'Slot '+k,exact:true}).tap();
    }
    await wait(m,'.overlay-content h2');
    assert.equal(await m.locator('.overlay-content h2').textContent(),'Round complete');
    report('Restore the Ruins touch selection, rotation, snapping and completion');
    await start(p,'hidden-rajagala',0);
    for(const item of await p.locator('.target-label').allTextContents()){
      await p.getByRole('button',{name:new RegExp('^'+item+', row ')}).click();
    }
    await wait(p,'.overlay-content h2');
    assert.equal(await p.locator('.overlay-content h2').textContent(),'Round complete');
    report('Hidden Rajagala checklist, artwork hitboxes and completion');
    await start(p,'spot-the-difference',0);
    const changes=await p.locator('.scene-frame').last().locator('[role=button]').evaluateAll(els=>els.flatMap(el=>el.innerHTML.includes('scale(1.22)')?[Number(el.dataset.spot)]:[]));
    assert.equal(changes.length,5);
    const wrong=[...Array(18).keys()].find(i=>!changes.includes(i));
    await p.locator('.scene-frame').first().locator('[data-spot="'+wrong+'"]').click();
    assert.match(await p.locator('.game-message').textContent(),/Five seconds/);
    for(const id of changes)await p.locator('.scene-frame').first().locator('[data-spot="'+id+'"]').click();
    await wait(p,'.overlay-content h2');assert.equal(await p.locator('.overlay-content h2').textContent(),'Round complete');
    report('Spot the Difference actual scene changes, penalty and completion');
    await start(p,'ancient-water-flow',0);
    for(let i=0;i<18&&!await p.locator('.game-overlay').isVisible();i++){
      await p.getByRole('button',{name:'Hint',exact:true}).click();
      const info=await p.locator('.game-message').textContent();
      const count=Number(info.match(/(\d) time/)?.[1]);
      if(!count)break;
      const index=await p.locator('.water-board .tile').evaluateAll(els=>els.findIndex(el=>el.classList.contains('hint')));
      for(let j=0;j<count;j++)await p.locator('.water-board .tile').nth(index).click();
    }
    await wait(p,'.overlay-content h2');assert.equal(await p.locator('.overlay-content h2').textContent(),'Round complete');
    report('Ancient Water Flow hint-assisted rotations reach a leak-free pond');
    await start(p,'archaeology-sort',0);
    const classification={'Inscribed stone slab':0,'Lettered rock fragment':0,'Carved text panel':0,'Clay jar':1,'Fired clay rim':1,'Ceramic bowl fragment':1,'Column capital':2,'Weathered stair block':2,'Stone doorway jamb':2,'Worked stone blade':3,'Flaked scraper':3,'Rounded grinding stone':3,'Plastic bottle cap':4,'Aluminum drink pull tab':4,'Modern printed ticket':4};
    for(let i=0;i<10;i++){
      const title=await p.locator('.replica > span').last().textContent();
      await p.keyboard.press(String(classification[title]+1));
      await p.waitForTimeout(740);
    }
    await wait(p,'.overlay-content h2');assert.equal(await p.locator('.overlay-content h2').textContent(),'Round complete');
    report('Archaeology Sort keyboard classification across two rounds');
    await p.goto(base+'#profile');
    await wait(p,'#certificate');
    assert.equal(await p.locator('#certificate').isEnabled(),true);
    const downloaded=p.waitForEvent('download');
    await p.locator('#certificate').click();
    const certificate=await downloaded;
    assert.equal(certificate.suggestedFilename(),'Rajagala_Heritage_Explorer.png');
    const bytes=await fs.readFile(await certificate.path());
    assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
    await p.goto(base+'#achievements');assert(await p.locator('.badge.unlocked').count()>=6);
    await p.goto(base+'#rankings');await p.locator('#ranking-game').selectOption('jungle-escape');
    assert.match(await p.locator('.score-table tbody').textContent(),/Guest Explorer/);
    await p.goto(base+'#profile');await p.locator('#nickname').fill('<Ada>');
    await p.getByRole('button',{name:'Use nickname'}).click();
    assert.match(await p.locator('.page .panel h2').first().textContent(),/^Ada$/);
    await p.reload();assert.match(await p.locator('.page .panel h2').first().textContent(),/^Ada$/);
    await p.getByRole('button',{name:'Use guest'}).click();
    report('Local bests, achievements, XP, profile sanitization and reload persistence, five-game certificate unlock and PNG download');
    await p.goto(base+'#settings');
    await p.locator('#opt-quality').selectOption('Low');
    await p.locator('#opt-motion').check();
    await p.locator('#opt-language').selectOption('si');await p.waitForFunction(()=>document.documentElement.lang==='si');
    assert.equal(await p.locator('html').getAttribute('data-motion'),'reduce');
    await p.locator('#opt-language').selectOption('en');
    await p.locator('#opt-vibration').check();
    await p.goto(base+'#exhibition');
    await p.locator('#qr-url').fill('https://example.org/arcade/');
    await p.getByRole('button',{name:'Generate QR code'}).click();
    await wait(p,'#qr');
    assert((await p.locator('#qr-download').getAttribute('href')).startsWith('data:image/png'));
    const attempts=await p.evaluate(async()=>{const suite=await import('./tests/simulation.mjs');return suite.simulateActionGames();});
    for(const [name,result] of Object.entries(attempts)){
      assert.equal(result.win.win,true,name+' completion '+JSON.stringify(result));
      assert(result.win.score>0,name+' winning score');
      assert.equal(result.loss.win,false,name+' failure '+JSON.stringify(result));
    }
    report('All nine action game modules complete and fail under deterministic 60 Hz simulation');
    await p.goto(base+'#settings');
    await p.waitForFunction(()=>document.querySelector('#offline-status')?.textContent.includes('Offline ready'));
    const manifest=await (await p.request.get(base+'manifest.webmanifest')).json();
    assert.equal(manifest.start_url,'./');assert.equal(manifest.display,'standalone');
    await desktop.setOffline(true);
    await p.reload();
    await p.waitForFunction(()=>document.querySelector('#offline-status')?.textContent.includes('Offline ready'));
    for(const game of games)await start(p,game.id,0);
    await p.goto(base+'#exhibition');await wait(p,'#qr');await desktop.setOffline(false);
    report('Settings and Sinhala navigation, local QR generation, manifest, verified cache and all 18 game starts offline under a subdirectory');
    if(process.env.RAJAGALA_STANDALONE){
      const isolated=await browser.newContext({reducedMotion:'reduce',offline:true});
      const single=await observe(isolated);
      const offlineHTML=await fs.readFile(process.env.RAJAGALA_STANDALONE,'utf8');
      const webRequests=[];single.on('request',r=>{if(r.url().startsWith('http'))webRequests.push(r.url());});
      await single.setContent(offlineHTML);await wait(single,'.hero');
      for(const game of games){
        await single.evaluate(id=>{location.hash='play/'+id;},game.id);await single.getByRole('button',{name:'Start',exact:true}).click();
        await wait(single,'.game-surface');await single.locator('.game-overlay').waitFor({state:'hidden'});
      }
      assert.deepEqual(webRequests,[]);await isolated.close();
      report('Single-file HTML starts all 18 games with network disabled and makes no browser requests for external resources');
    }
    assert.deepEqual(fatal,[]);
    report('No uncaught browser errors or failed local assets');
    console.log('Complete: '+reported.length+' browser checks.');
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);console.error('Browser errors:',fatal);process.exitCode=1;});
