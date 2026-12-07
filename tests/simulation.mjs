/* Exercise real game modules using the shared engine's 60 Hz simulation step. */
const modules={
  bird:'rajagala-bird',jump:'stone-jump',catch:'catch-the-brahmi',climb:'mountain-climber',
  dash:'forest-dash',balance:'ancient-balance',run:'rajagala-run',dig:'ancient-discovery',builder:'stone-builder'
};
function gameAPI(random){
  let elapsed=0,score=0,clock=null,extra='',result;
  const events=[],controls=new Map(),path={first:undefined},marks=[],positions=[];
  const ctx={
    beginPath(){path.first=undefined;},
    moveTo(x,y){path.first??=[x,y];},
    translate(x,y){positions.push([x,y]);},
    fill(){if(path.first)marks.push({color:this.fillStyle,x:path.first[0],y:path.first[1]});}
  };
  const canvasMock=new Proxy(ctx,{
    get(o,key){return o[key]??(()=>{});},
    set(o,key,value){o[key]=value;return true;}
  });
  const api={
    area:document.createElement('div'),signal:new AbortController().signal,difficulty:0,practice:false,endless:false,
    keys:new Set(),width:720,height:440,active:()=>!result,canvas:()=>canvasMock,
    control(name,push,release){controls.set(name,{push,release});return document.createElement('button');},
    time(n){clock=n;},extra(value){extra=value;},message(){},score(n){score=Math.max(0,Math.floor(n));},
    points(n){score+=n;},finish(win,detail){result??={win,detail,score,extra,elapsed};},
    sound(name){events.push(name);},elapsed:()=>elapsed,quality:()=>1,reducedMotion:()=>true
  };
  const advance=(game,ticks=1)=>{
    for(let i=0;i<ticks&&!result;i++){
      elapsed+=1/60;game.update?.(1/60);
      if(clock!==null&&elapsed>=clock&&!result){if(game.timeout)game.timeout();else api.finish(false,'Time is up.');}
    }
  };
  const draw=game=>{marks.length=0;positions.length=0;game.draw?.();return marks;};
  const press=(name,game,ticks=0)=>{const input=controls.get(name);input.push();if(ticks)advance(game,ticks);input.release?.();};
  return {api,advance,draw,press,events,marks,positions,result:()=>result,score:()=>score,random};
}
const pilots={
  bird(h,g){
    for(let i=0;i<2000&&!h.result();i++){
      h.draw(g);
      if(h.positions[0]?.[1]>235)g.key(' ',true,false);
      h.advance(g);
    }
  },
  jump(h,g){
    for(let i=0;i<6&&!h.result();i++){h.press('Hold to jump',g,32);h.advance(g,52);}
  },
  catch(h,g){
    const trap=311;
    g.pointer('move',{x:trap,y:380});
    let next=0;
    for(let i=0;i<4000&&!h.result();i++){
      if(h.events.lastIndexOf('correct')!==next&&h.events.filter(e=>e==='correct').length%4===0&&h.events.includes('correct')){
        next=h.events.lastIndexOf('correct');g.pointer('move',{x:62,y:380});
        h.advance(g,102);g.pointer('move',{x:trap,y:380});
      }
      h.advance(g);
    }
  },
  climb(h,g){
    let stage=0;
    for(let n=0;n<9&&!h.result();n++){
      h.draw(g);
      const x=h.positions[0]?.[0]??345;
      const target=stage%2===0?437:345;
      h.api.keys.clear();
      g.key(' ',true,false);
      const ticks=Math.round(Math.abs(target-x)/228*60);
      h.api.keys.add(target>x?'arrowright':'arrowleft');
      h.advance(g,ticks);h.api.keys.clear();h.advance(g,58-ticks);
      stage++;
    }
  },
  dash(h,g){h.advance(g,2000);},
  balance(h,g){
    for(let round=0;round<2;round++){
      [194,277,443,526].forEach((slot,i)=>{
        g.pointer('down',{x:125+i*94,y:392});g.pointer('move',{x:slot,y:211});g.pointer('up',{x:slot,y:211});
        h.advance(g,1);
      });
      h.advance(g,188);
    }
  },
  run(h,g){
    for(let i=0;i<2300&&!h.result();i++){
      if(i%3===0){
        const roots=h.draw(g).filter(p=>p.color==='#806243'&&p.x>169&&p.x<218);
        if(roots.some(p=>p.x<200))g.key(' ',true,false);
      }
      h.advance(g);
    }
  },
  dig(h,g){
    h.press('Small brush',g);
    for(let y=0;y<19&&!h.result();y++)for(let x=0;x<36&&!h.result();x+=2){
      const p={x:36+x*18+9,y:57+y*18+9};g.pointer('down',p);g.pointer('up',p);g.pointer('down',p);g.pointer('up',p);h.advance(g,2);
    }
  },
  builder(h,g){
    for(let i=0;i<2600&&!h.result();i++){
      const moving=h.draw(g).find(p=>p.color==='#c29a65');
      if(moving&&Math.abs(moving.x-248)<4)h.press('Place stone',g);
      h.advance(g);
    }
  }
};
const failers={
  bird(h,g){h.advance(g,160);},
  jump(h,g){for(let i=0;i<3;i++){h.press('Hold to jump',g,1);h.advance(g,54);}},
  catch(h,g){g.pointer('move',{x:54,y:380});h.advance(g,4050);},
  climb(h,g){h.advance(g,4600);},
  dash(h,g){h.press('Left lane',g);h.advance(g,512);},
  balance(h,g){h.advance(g,5500);},
  run(h,g){h.advance(g,500);},
  dig(h,g){h.advance(g,5200);},
  builder(h,g){h.press('Place stone',g);h.press('Place stone',g);h.advance(g,1);}
};
export async function simulateActionGames(){
  const results={};
  const defaultRandom=Math.random;
  try{
    for(const [name,id] of Object.entries(modules)){
      const {create}=await import('../games/'+id+'.js');
      const random=name==='catch'?.42:name==='run'?.8:.5;
      Math.random=()=>random;
      const win=gameAPI(random),losing=gameAPI(random);
      const game=create(win.api);pilots[name](win,game);
      const fail=create(losing.api);failers[name](losing,fail);
      results[name]={win:win.result()??{progress:win.score(),errors:win.events.filter(e=>e==='wrong').length},
        loss:losing.result()??{progress:losing.score(),errors:losing.events.filter(e=>e==='wrong').length}};
    }
    return results;
  }finally{Math.random=defaultRandom;}
}
