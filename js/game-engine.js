import {games,difficultyNames,endless} from '../data/games.js';
import {facts} from '../data/heritage-facts.js';
import {button,clamp,icon,node} from './ui.js';
import {player,record,save,state} from './progression.js';
import {refreshAudio,sound,unlockAudio,vibrate} from './audio.js';

const canvasWidth = 720;
const canvasHeight = 440;
const boostOptions = [
  {id:'none', name:'None', note:'Play the standard round.'},
  {id:'time', name:'Time Blessing', note:'Adds 15 seconds to timed rounds.'},
  {id:'score', name:'Score Charm', note:'Boosts the final score by 15%.'},
  {id:'revive', name:'Second Wind', note:'Saves a timed round once with +8 seconds.'}
];
const untimedGames = new Set(['rajagala-bird','stone-jump','rajagala-match3','stone-builder']);
const boostById = Object.fromEntries(boostOptions.map(option=>[option.id, option]));

export class GameSession {
  constructor(host,game,translate,notify,onRecord) {
    this.game=game;this.host=host;this.t=translate;this.notify=notify;this.onRecord=onRecord;
    this.linkScope = new AbortController();
    this.phase='intro';this.difficulty=game.difficulty;this.mode='round';this.boost='none';
    this.build();
  }
  build() {
    const fact = facts[this.game.index % facts.length];
    this.host.innerHTML = `<section class="game-page"><div class="game-heading"><div><span class="eyebrow">${icon('games')} ${this.game.category}</span><h1>${this.game.title}</h1></div><a class="quiet" href="#games">${this.t('Back to games')}</a></div>
      <div class="game-shell"><div class="game-toolbar"><div class="hud">
      <span class="hud-item">${this.t('Score')} <strong data-stat="score">0</strong></span>
      <span class="hud-item">${this.t('Best')} <strong data-stat="best">${player().best[this.game.id]?.score??'—'}</strong></span>
      <span class="hud-item" data-time hidden>${icon('clock')} <strong data-stat="time"></strong></span>
      <span class="hud-item" data-extra hidden><strong data-stat="extra"></strong></span>
      </div><div class="game-tools"></div></div><div class="game-stage"><div class="game-surface" tabindex="0" aria-label="${this.game.title} game area" hidden></div><div class="game-intro"></div><div class="game-overlay" hidden></div></div>
      <div class="game-controls" hidden></div><div class="game-message" role="status" hidden></div></div><details class="below-game"><summary>Game controls</summary><p>${this.game.instructions}</p></details></section>`;
    const q=s=>this.host.querySelector(s);
    this.shell=q('.game-shell');this.surface=q('.game-surface');this.intro=q('.game-intro');this.overlay=q('.game-overlay');
    this.message=q('.game-message');this.controls=q('.game-controls');this.stats=Object.fromEntries([...this.host.querySelectorAll('[data-stat]')].map(el=>[el.dataset.stat,el]));
    this.intro.style.backgroundImage='url("' + this.game.art + '")';
    this.intro.innerHTML=`<div class="intro-content"><span class="eyebrow">${icon('compass')} ${this.game.mechanic} · ${this.game.duration}</span>
      <h2>${this.t('How to play')}</h2><p>${this.game.instructions}</p>${document.documentElement.lang==='si'?'<p>'+this.t('Tap to play. Use the on-screen controls.')+'</p>':''}
      <div class="difficulty" role="group" aria-label="Difficulty">${difficultyNames.map((name,i)=>`<label><input type="radio" name="difficulty" value="${i}" ${i===this.difficulty?'checked':''}>${this.t(name)}</label>`).join('')}</div>
      <div class="intro-options">
        <label class="mode-switch">Mode <select aria-label="Game mode"><option value="round">Exhibition round</option><option value="practice">Practice</option>${endless.has(this.game.id)?'<option value="endless">Endless</option>':''}</select></label>
        <label class="mode-switch">Adventure boost <select aria-label="Adventure boost" data-boost>${boostOptions.filter(option=>!untimedGames.has(this.game.id)||['none','score'].includes(option.id)).map(option=>`<option value="${option.id}">${option.name}</option>`).join('')}</select></label>
      </div>
      <p class="boost-note"><strong>Adventure boost:</strong> Pick one optional helper. Time Blessing adds 15 seconds, Score Charm boosts the final score, and Second Wind rescues one timed round.</p>
      <div class="button-row"></div><p class="intro-fact">${icon('leaf')} ${fact[1]}</p></div>`;
    const modeSelect=this.intro.querySelector('[aria-label="Game mode"]'),boostSelect=this.intro.querySelector('[data-boost]');
    const syncBoosts=()=>{for(const option of boostSelect.options){option.disabled=(['forest-dash','rajagala-run'].includes(this.game.id)&&['time','revive'].includes(option.value))||(modeSelect.value==='practice'&&option.value!=='none')||(modeSelect.value==='endless'&&['time','revive'].includes(option.value));}if(boostSelect.selectedOptions[0]?.disabled)boostSelect.value='none';};
    modeSelect.addEventListener('change',syncBoosts);syncBoosts();
    this.intro.querySelector('.button-row').append(button(this.t('Start'),()=>this.start(),'button primary'));
    const addTool=(symbol,label,callback)=>{
      const el=button('',callback,'icon-button');el.innerHTML=icon(symbol);el.title=this.t(label);el.setAttribute('aria-label',this.t(label));q('.game-tools').append(el);return el;
    };
    this.pauseButton=addTool('pause','Pause',()=>this.phase==='paused'?this.resume():this.pause());
    this.restartButton=addTool('restart','Restart',()=>this.start());
    this.pauseButton.disabled=true;this.restartButton.disabled=true;
    this.soundButton=addTool('sound','Sound',()=>{
      const s=state().settings;
      if(s.master>0){s.previousMaster=s.master;s.master=0;}else s.master=s.previousMaster||.7;
      save();unlockAudio();refreshAudio();this.updateSound();
    });
    this.updateSound();
    if (document.fullscreenEnabled) addTool('fullscreen','Fullscreen',async()=>{
      try {if(document.fullscreenElement) await document.exitFullscreen();else await this.shell.requestFullscreen();}
      catch {this.notify('Fullscreen is unavailable in this browser.');}
    });
    addTool('exit','Exit',()=>{location.hash='games';});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause();},{signal:this.linkScope.signal});
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape' && this.phase!=='intro' && this.phase!=='ended') {
        e.preventDefault();this.phase==='paused'?this.resume():this.pause();
      }
    },{signal:this.linkScope.signal});
  }
  updateSound() {this.soundButton.setAttribute('aria-pressed',String(state().settings.master>0));}
  async start() {
    this.runScope?.abort();
    cancelAnimationFrame(this.frame);
    this.runScope=new AbortController();
    const run=this.runScope;
    const {signal}=run;
    this.difficulty=Number(this.intro.querySelector('input:checked').value);
    this.mode=this.intro.querySelector('.mode-switch select').value;
    this.boost=this.intro.querySelector('[data-boost]')?.value || 'none';
    this.impl=null;this.phase='loading';this.keys=new Set();this.pointerId=null;this.score=0;this.elapsed=0;this.countdown=0;this.clock=null;this.reviveUsed=false;
    this.last=0;this.accumulator=0;this.frame=0;this.canvasResize=null;this.slowFrames=0;this.qualityReduced=false;
    this.stats.score.textContent='0';this.stats.extra.parentElement.hidden=true;this.stats.time.parentElement.hidden=true;
    this.intro.hidden=true;this.surface.hidden=false;this.surface.replaceChildren();this.controls.replaceChildren();this.controls.hidden=true;
    this.message.hidden=true;this.message.textContent='';
    this.pauseButton.disabled=true;this.restartButton.disabled=true;
    this.overlay.hidden=false;this.overlay.replaceChildren(node('div','overlay-content','Loading game…'));
    unlockAudio();sound('click');
    try {
      const module = await import('../games/' + this.game.id + '.js');
      if (signal.aborted) return;
      this.impl=module.create(this.context(signal));
      this.bindKeys(signal);
      this.controls.hidden=!this.controls.childElementCount;
      this.restartButton.disabled=false;this.pauseButton.disabled=false;
      this.pauseButton.setAttribute('aria-pressed','false');
      this.countdown=state().settings.motion||matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : (this.impl.countdown ?? 0);
      this.phase=this.countdown>0?'countdown':'playing';
      this.overlay.hidden=!this.countdown;
      this.countdownText=node('div','countdown',String(this.countdown));
      if(this.countdown) this.overlay.replaceChildren(this.countdownText);
      this.surface.focus({preventScroll:true});
      const boost = boostById[this.boost];
      if (boost && boost.id !== 'none') {
        this.message.hidden = false;
        this.message.textContent = boost.name + ' active · ' + boost.note;
      }
      this.render();
      this.frame=requestAnimationFrame(t=>this.tick(t,run));
    } catch(error) {
      if(signal.aborted)return;
      console.error(error);
      this.phase='error';
      const panel=node('div','overlay-content');
      panel.append(node('p','','This game could not load. Check the connection or download the arcade for offline play.'),button('Retry',()=>this.start(),'button primary'));
      this.overlay.replaceChildren(panel);
      panel.lastChild.focus();
    }
  }
  context(signal) {
    const context = {
      area:this.surface, signal, difficulty:this.difficulty, practice:this.mode==='practice', endless:this.mode==='endless',
      keys:this.keys, width:canvasWidth, height:canvasHeight,
      active:()=>this.phase==='playing',
      canvas:()=>this.createCanvas(signal),
      control:(label,action,release)=>this.addControl(label,action,release,signal),
      time:seconds=>{
        let total = this.mode==='practice' ? null : seconds;
        if(total!==null && this.boost==='time') total += 15;
        if(total!==null && this.boost==='revive' && this.reviveUsed) total += 8;
        this.clock = total;
        this.stats.time.parentElement.hidden = this.clock===null;
        this.updateClock();
      },
      extra:text=>{this.stats.extra.parentElement.hidden=!text;this.stats.extra.textContent=text;},
      message:text=>{this.message.hidden=!text;this.message.textContent=text;},
      score:n=>{if(this.phase==='ended')return;this.score=Math.max(0,Math.floor(n));this.stats.score.textContent=String(this.score);},
      points:n=>context.score(this.score+n),
      finish:(win,text)=>this.finish(win,text),
      sound:(name)=>{sound(name);if(name==='wrong')vibrate(20);},
      elapsed:()=>this.elapsed,
      quality:()=>this.quality,
      reducedMotion:()=>state().settings.motion||matchMedia('(prefers-reduced-motion: reduce)').matches
    };
    return context;
  }
  createCanvas(signal) {
    const canvas=node('canvas','game-canvas');
    canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',this.game.title+' illustrated playfield. '+this.game.instructions);
    this.surface.append(canvas);
    const ctx=canvas.getContext('2d',{alpha:false});
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();
      const ratio=window.devicePixelRatio||1;
      const scale=state().settings.quality;
      const cap=scale==='Low'?1:scale==='Medium'?1.4:scale==='High'?2.5:Math.min(this.qualityReduced?1:2,ratio);
      this.quality=cap;
      canvas.width=Math.max(1,Math.round(Math.max(300,rect.width)*Math.min(ratio,cap)));
      canvas.height=Math.round(canvas.width*canvasHeight/canvasWidth);
      canvas.style.aspectRatio=canvasWidth+' / '+canvasHeight;
      ctx.setTransform(canvas.width/canvasWidth,0,0,canvas.height/canvasHeight,0,0);
      this.render();
    };
    canvas.width=canvasWidth;canvas.height=canvasHeight;
    this.canvasResize=resize;
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
    const point=e=>{
      const r=canvas.getBoundingClientRect();
      return {x:(e.clientX-r.left)*canvasWidth/r.width,y:(e.clientY-r.top)*canvasHeight/r.height};
    };
    canvas.addEventListener('pointerdown',e=>{
      if(this.phase!=='playing'||this.pointerId!==null||e.button!==0)return;
      e.preventDefault();canvas.focus({preventScroll:true});this.pointerId=e.pointerId;canvas.setPointerCapture(e.pointerId);
      this.impl.pointer?.('down',point(e),e);
    },{signal});
    canvas.addEventListener('pointermove',e=>{
      if(this.phase==='playing'&&(this.pointerId===e.pointerId||(this.pointerId===null&&e.pointerType==='mouse')))this.impl.pointer?.('move',point(e),e);
    },{signal});
    for(const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,e=>{
      if(this.pointerId!==e.pointerId)return;
      this.pointerId=null;
      if(this.phase==='playing')this.impl.pointer?.(type==='pointerup'?'up':'cancel',point(e),e);
    },{signal});
    return ctx;
  }
  addControl(label,action,release,signal) {
    const el=button(label,release?null:()=>{if(this.phase==='playing')action();});
    if(release) {
      const held = new Set();
      const press=id=>{if(this.phase==='playing'&&!held.has(id)){held.add(id);action();}};
      const lift=id=>{if(held.delete(id)&&this.phase==='playing')release();};
      el.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();el.setPointerCapture(e.pointerId);press(e.pointerId);},{signal});
      for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>lift(e.pointerId),{signal});
      el.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();press(e.key);}},{signal});
      el.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();lift(e.key);}},{signal});
      el.addEventListener('blur',()=>{for(const id of held)lift(id);},{signal});
      this.shell.addEventListener('game-pause',()=>held.clear(),{signal});
    }
    this.controls.append(el);
    return el;
  }
  bindKeys(signal) {
    window.addEventListener('keydown',e=>{
      if(this.phase!=='playing'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('select,input,textarea'))return;
      const key=e.key.toLowerCase();
      if(e.target.closest?.('button,a')&&[' ','enter'].includes(key))return;
      if(this.impl.key?.(key,true,e.repeat))e.preventDefault();
      this.keys.add(key);
    },{signal});
    window.addEventListener('keyup',e=>{
      const key=e.key.toLowerCase();
      if(this.keys.delete(key)&&this.phase==='playing'&&this.impl.key?.(key,false,false))e.preventDefault();
    },{signal});
    window.addEventListener('blur',()=>{if(this.phase==='playing')this.pause();},{signal});
  }
  render() {
    if(this.impl&&this.phase!=='loading'&&this.phase!=='error')this.impl.draw?.();
  }
  tick(now,run) {
    if(run.signal.aborted||!['playing','countdown'].includes(this.phase))return;
    const dt=this.last?clamp((now-this.last)/1000,0,.065):0;
    this.adjustQuality(dt);
    this.last=now;
    if(this.phase==='countdown'){
      this.countdown-=dt;
      if(this.countdown<=0){this.phase='playing';this.overlay.hidden=true;}
      else this.countdownText.textContent=String(Math.ceil(this.countdown));
    } else {
      this.accumulator+=dt;
      const step=1/60;
      while(this.accumulator>=step&&this.phase==='playing'){
        this.accumulator-=step;
        this.elapsed+=step;
        this.impl.update?.(step);
        if(this.clock!==null&&this.elapsed>=this.clock&&this.phase==='playing'){
          if(this.boost==='revive' && !this.reviveUsed && this.mode!=='practice' && !this.impl.timeout) {
            this.reviveUsed = true;
            this.clock += 8;
            this.message.hidden = false;
            this.message.textContent = 'Second Wind activated · +8s';
            sound('achievement');
            vibrate(35);
          } else if(this.impl.timeout) this.impl.timeout();
          else this.finish(false,'Time is up.');
        }
      }
      this.updateClock();
    }
    this.render();
    if(['playing','countdown'].includes(this.phase))this.frame=requestAnimationFrame(t=>this.tick(t,run));
  }
  adjustQuality(dt) {
    if(!this.canvasResize||state().settings.quality!=='Auto'||this.qualityReduced||this.phase!=='playing'||!dt)return;
    this.slowFrames=dt>.026?(this.slowFrames||0)+1:Math.max(0,(this.slowFrames||0)-1);
    if(this.slowFrames>=55){this.qualityReduced=true;this.canvasResize();}
  }
  updateClock() {
    if(this.clock!==null) {
      const time=Math.max(0,Math.ceil(this.clock-this.elapsed))+'s';
      if(this.stats.time.textContent!==time)this.stats.time.textContent=time;
    }
  }
  pause() {
    if(!['playing','countdown'].includes(this.phase))return;
    this.phase='paused';cancelAnimationFrame(this.frame);this.keys.clear();
    this.pointerId=null;this.impl.pause?.();this.shell.dispatchEvent(new Event('game-pause'));
    this.pauseButton.setAttribute('aria-pressed','true');
    const panel=node('div','overlay-content');
    panel.append(node('h2','',this.t('Pause')),node('p','','Your round is paused.'));
    const row=node('div','button-row');
    row.append(button(this.t('Resume'),()=>this.resume(),'button primary'),button(this.t('Restart'),()=>this.start(),'button'));
    panel.append(row);this.overlay.replaceChildren(panel);this.overlay.hidden=false;row.firstChild.focus({preventScroll:true});
  }
  resume() {
    if(this.phase!=='paused')return;
    this.phase=this.countdown>0?'countdown':'playing';this.last=0;
    this.pauseButton.setAttribute('aria-pressed','false');
    this.overlay.hidden=this.phase==='playing';
    if(!this.overlay.hidden)this.overlay.replaceChildren(this.countdownText);
    this.surface.focus({preventScroll:true});
    const run=this.runScope;this.frame=requestAnimationFrame(t=>this.tick(t,run));
  }
  finish(win,detail) {
    if(this.phase!=='playing')return;
    this.phase='ended';this.keys.clear();this.pauseButton.disabled=true;cancelAnimationFrame(this.frame);
    const baseScore = this.score;
    const boostedScore = this.boost==='score' && this.mode!=='practice' ? Math.round(baseScore * 1.15) : baseScore;
    this.score = boostedScore;
    this.stats.score.textContent = String(boostedScore);
    const reward=record(this.game,{win,score:boostedScore,difficulty:this.difficulty,practice:this.mode==='practice',mode:this.mode,boost:this.boost});
    this.stats.best.textContent=player().best[this.game.id]?.score??'—';
    this.onRecord(reward);sound(win?'win':'over');
    const panel=node('div','overlay-content');
    panel.append(node('div','eyebrow',reward.personal?'Personal best':this.mode==='practice'?'Practice round':'Round result'),
      node('h2','',this.t(win?'Round complete':'Try again')),node('p','',detail||'Round finished.'));
    const summary = this.t('Score')+' '+boostedScore+' · '+this.t('Best')+' '+this.stats.best.textContent+' · +'+reward.xp+' XP';
    panel.append(node('p','',summary));
    if (this.boost==='score' && boostedScore!==baseScore) panel.append(node('p','',`Score Charm boosted your score from ${baseScore} to ${boostedScore}.`));
    else if (this.boost!=='none') panel.append(node('p','',`${boostById[this.boost]?.name || 'Adventure boost'} used in this round.`));
    const fact=facts[(this.game.index+1)%facts.length];
    panel.append(node('p','',fact[1]));
    const row=node('div','button-row');const next=node('a','button',this.t('Next game'));next.href='#play/'+games[(this.game.index+1)%games.length].id;
    const setup=button('Change options',()=>{this.runScope?.abort();this.impl=null;this.phase='intro';this.overlay.hidden=true;this.surface.hidden=true;this.controls.hidden=true;this.message.hidden=true;this.intro.hidden=false;this.pauseButton.disabled=true;this.restartButton.disabled=true;this.intro.querySelector('button')?.focus({preventScroll:true});},'button');
    row.append(button(this.t('Play again'),()=>this.start(),'button primary'),setup,next);panel.append(row);
    this.overlay.hidden=false;this.overlay.replaceChildren(panel);row.firstChild.focus({preventScroll:true});
  }
  destroy() {
    this.phase='closed';this.linkScope.abort();this.runScope?.abort();cancelAnimationFrame(this.frame);
    if(document.fullscreenElement===this.shell)document.exitFullscreen?.().catch(()=>{});
  }
}
