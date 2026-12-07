import {assetURL} from './assets.js';
import {games,categories,featured,difficultyNames} from '../data/games.js';
import {facts} from '../data/heritage-facts.js';
import {translations} from '../data/translations.js';
import {GameSession} from './game-engine.js';
import {achievements,dailyComplete,dailyGame,exportBackup,hasStorage,importBackup,player,playerSummary,rank,ranking,rename,reset,save,selectPlayer,state,toggleFavorite} from './progression.js';
import {refreshAudio,sound,unlockAudio} from './audio.js';
import {button,escapeHTML as esc,icon,node,ordinal} from './ui.js';
import {certificateRequirement,downloadCertificate,makeQR} from './rewards.js';
import {checkOffline,initializeOffline,offlineStatus,watchOffline} from './offline.js';

const main=document.querySelector('main'),header=document.querySelector('#header'),bottom=document.querySelector('#mobile-nav'),footer=document.querySelector('#footer');
const navItems=[['home','Home','home'],['games','Games','games'],['rankings','Rankings','trophy'],['achievements','Achievements','medal'],['profile','Profile','user']];
const t=word=>translations[state().settings.language]?.[word]||word;
let running,route,filter='All games',query='',rankFilter='',sortMode='recommended',installPrompt,lastInteraction=Date.now();
const gameById = id=>games.find(g=>g.id===id);
function notice(message) {
  const el=node('div','notice',message);document.querySelector('#notices').append(el);
  setTimeout(()=>el.remove(),4300);
}
function navLinks(active){
  return navItems.map(([url,name,ic])=>`<a href="#${url}" ${url===active?'aria-current="page"':''}>${icon(ic)}<span>${t(name)}</span></a>`).join('');
}
function chrome() {
  const active=route==='play'?'games':route;
  header.innerHTML=`<div class="wrap header-inner"><a href="#home" class="brand" aria-label="Rajagala Play home"><img src="${assetURL('icons/crest.svg')}" alt=""><span><strong>RAJAGALA PLAY</strong><small>Heritage Gaming Arcade</small></span></a>
  <nav class="site-nav" aria-label="Main navigation">${navLinks(active)}</nav>
  <div class="header-actions"><a href="#profile" class="xp-chip" aria-label="Player experience">${icon('star')} <span data-xp>${ordinal(player().xp)} XP</span></a><a href="#settings" class="icon-button" aria-label="${t('Settings')}" title="${t('Settings')}">${icon('settings')}</a></div></div>`;
  bottom.innerHTML=navLinks(active);
  footer.innerHTML=`<div class="wrap footer-inner"><span>Rajagala Play · Heritage Gaming Arcade</span><nav aria-label="About and help"><a href="#about">${t('About Rajagala')}</a><a href="#help">${t('How to play')}</a><a href="#exhibition">Exhibition mode</a>${document.body.hasAttribute('data-release-downloads')?'<a href="./downloads.html">Release downloads</a>':''}</nav></div>`;
}
function gameCard(g){
  const liked=player().favorites.includes(g.id),best=player().best[g.id]?.score;
  return `<article class="card" data-game="${g.id}">
    <a href="#play/${g.id}" class="card-image" aria-label="${g.title}"><img src="${g.art}" loading="lazy" width="480" height="270" alt=""><span class="category-tag">${g.category}</span></a>
    <button class="icon-button favorite" type="button" data-favorite="${g.id}" aria-label="Favorite ${g.title}" aria-pressed="${liked}">${icon('heart')}</button>
    <div class="card-body"><h3><a href="#play/${g.id}">${g.title}</a></h3><p>${g.description}</p>
      <div class="card-meta"><span>${icon('bars')}${t(difficultyNames[g.difficulty])}</span><span>${icon('clock')}${g.duration}</span></div>
      <div class="card-actions"><span class="best">${t('Best')} ${best===undefined?'—':ordinal(best)}</span><a class="button small" href="#play/${g.id}" aria-label="Play ${g.title}">${icon('play')}${t('Play')}</a></div></div></article>`;
}
const grid = list=>list.length?`<div class="game-grid">${list.map(gameCard).join('')}</div>`:'<p class="empty">No games match. Try a different search or category.</p>';
function filterButtons(active){
  return ['All games',...categories,'Favorites'].map(cat=>`<button class="pill" type="button" data-category="${cat}" aria-pressed="${cat===active}">${t(cat)}</button>`).join('');
}
function durationMinutes(label){
  const match=String(label).match(/\d+/);
  return match?Math.max(...String(label).match(/\d+/g).map(Number)):999;
}
function recommendationScore(game){
  const best=player().best[game.id]?.score||0;
  const favoriteBonus=player().favorites.includes(game.id)?40:0;
  const recentBonus=player().history.find(h=>h.id===game.id)?15:0;
  const featureBonus=featured.includes(game.id)?20:0;
  return favoriteBonus+recentBonus+featureBonus+best/10-game.difficulty*2;
}
function sortGames(list){
  const ordered=[...list];
  const bestFor=id=>player().best[id]?.score||0;
  switch(sortMode){
    case 'az': return ordered.sort((a,b)=>a.title.localeCompare(b.title));
    case 'difficulty': return ordered.sort((a,b)=>a.difficulty-b.difficulty||a.title.localeCompare(b.title));
    case 'duration': return ordered.sort((a,b)=>durationMinutes(a.duration)-durationMinutes(b.duration)||a.title.localeCompare(b.title));
    case 'best': return ordered.sort((a,b)=>bestFor(b.id)-bestFor(a.id)||a.title.localeCompare(b.title));
    default: return ordered.sort((a,b)=>recommendationScore(b)-recommendationScore(a)||a.title.localeCompare(b.title));
  }
}
function libraryControls(){
  return `<div class="library-toolbar"><input type="search" class="search-field" placeholder="${t('Search games')}" aria-label="${t('Search games')}"><label class="sort-control">Sort by <select id="sort-games"><option value="recommended" ${sortMode==='recommended'?'selected':''}>Recommended</option><option value="az" ${sortMode==='az'?'selected':''}>A–Z</option><option value="difficulty" ${sortMode==='difficulty'?'selected':''}>Difficulty</option><option value="duration" ${sortMode==='duration'?'selected':''}>Duration</option><option value="best" ${sortMode==='best'?'selected':''}>Your best</option></select></label></div><div class="filters">${filterButtons(filter)}</div>`;
}
function home(){
  const recent=[...new Set(player().history.map(g=>g.id))].map(gameById).filter(Boolean).slice(0,3);
  main.innerHTML=`<div class="wrap"><section class="hero" aria-labelledby="hero-title">
  <div class="hero-copy"><div class="eyebrow">${icon('compass')} Heritage Gaming Arcade</div><h1 id="hero-title">Rajagala <span>Play</span></h1>
  <p class="hero-tagline">Discover History. Play the Adventure.</p><p class="hero-desc">Journey into Sri Lanka’s forest heritage through 18 arcade adventures, archaeological challenges, and puzzles.</p>
  <div class="hero-actions"><a class="button primary" href="#games">${icon('play')} ${t('Play now')}</a><a class="button quiet" href="#about">${icon('compass')} Explore Rajagala</a></div>
  <div class="hero-facts"><span>${icon('games')} 18 mini-games</span><span>${icon('user')} Guest play</span><span>${icon('wifi')} Offline support</span></div></div>
  <div class="hero-location">${icon('pin')} Rajagala, Sri Lanka</div></section>
  <section class="section"><div class="section-heading"><div><h2>${t('Featured games')}</h2><p>Start with a forest flight, a maze, or a restoration puzzle.</p></div><a href="#games" class="view-link">View all games</a></div>${grid(featured.map(gameById))}</section>
  ${recent.length?`<section class="section"><div class="section-heading"><h2>Recently played</h2></div>${grid(recent)}</section>`:''}
  <section class="section" id="library"><div class="section-heading"><div><h2>${t('All games')}</h2><p>Choose a game or browse by category.</p></div></div>
  ${libraryControls()}<div id="results"></div></section>
  <section class="section split"><div class="panel"><h2>${t('About Rajagala')}</h2><p>${facts[0][1]}</p><div class="button-row"><a class="button" href="#about">Explore the heritage notes</a></div></div><div class="panel"><h2>${t('How to play')}</h2><p>Pick a game, choose a difficulty, and use the controls on the screen.</p><div class="button-row"><a class="button" href="#help">Arcade guide</a></div></div></section>
  </div>`;
  wireLibrary();
}
function library(){
  main.innerHTML=`<section class="wrap page"><header><h1>${t('All games')}</h1><p>Explore 18 games. Choose a category or find a favorite.</p></header>${libraryControls()}<div id="results"></div></section>`;
  wireLibrary();
}
function wireLibrary(){
  const search=main.querySelector('.search-field');
  search.value=query;
  search.addEventListener('input',()=>{query=search.value;renderResults();});
  main.querySelector('#sort-games')?.addEventListener('change',e=>{sortMode=e.target.value;renderResults();});
  renderResults();
}
function renderResults(){
  const target=main.querySelector('#results');if(!target)return;
  const q=query.trim().toLowerCase();
  const list=sortGames(games.filter(g=>(filter==='All games'||filter===g.category||(filter==='Favorites'&&player().favorites.includes(g.id)))&&(!q||[g.title,g.category,g.description].some(v=>v.toLowerCase().includes(q)))));
  target.innerHTML=grid(list);
  for(const el of main.querySelectorAll('[data-category]'))el.setAttribute('aria-pressed',String(el.dataset.category===filter));
}
function heading(title,details){return `<header><h1>${t(title)}</h1><p>${details}</p></header>`;}
function rankings(){
  const daily=dailyGame();
  const board=ranking(rankFilter);
  main.innerHTML=`<section class="wrap page">${heading('Rankings','Scores and ranks are stored on this device. They do not sync between visitors’ phones.')}
    <div class="section split"><div class="panel"><h2>Daily local challenge</h2><p>Complete ${daily.title} today to earn 25 bonus XP.</p><div class="button-row"><a class="button primary" href="#play/${daily.id}">${dailyComplete()?'Play again':'Play challenge'}</a>${dailyComplete()?'<span>Completed today</span>':''}</div></div>
    <div class="panel"><h2>Your personal bests</h2><p>${Object.keys(player().best).length} of 18 games have a local score for ${esc(player().name)}.</p><p>Overall rankings use normalized game XP.</p></div></div>
    <div class="section panel"><div class="setting"><label for="ranking-game">Leaderboard</label><select id="ranking-game"><option value="">Total XP</option>${games.map(g=>`<option value="${g.id}" ${rankFilter===g.id?'selected':''}>${g.title}</option>`).join('')}</select></div>
    ${board.length?`<table class="score-table"><thead><tr><th scope="col">Rank</th><th scope="col">Local player</th><th scope="col">${rankFilter?'Score':'XP'}</th></tr></thead><tbody>${board.map((p,i)=>`<tr><td>${i+1}</td><td>${esc(p.name)}</td><td>${ordinal(p.score)}</td></tr>`).join('')}</tbody></table>`:'<p>No local scores for this game yet.</p>'}</div></section>`;
  main.querySelector('select').addEventListener('change',e=>{rankFilter=e.target.value;rankings();main.querySelector('select').focus();});
}
function awards(){
  main.innerHTML=`<section class="wrap page">${heading('Achievements',player().achievements.length+' of '+achievements.length+' badges unlocked. Complete games and earn experience to grow your collection.')}
  <div class="game-achievements">${achievements.map(a=>{
    const won=player().achievements.includes(a.id);
    return `<article class="panel badge ${won?'unlocked':''}">${icon(won?'medal':'lock')}<div><h3>${a.title}</h3><p>${a.description}</p><div class="status">${won?'Unlocked':'Locked'}</div></div></article>`;
  }).join('')}</div></section>`;
}
function profile(){
  const p=player(),r=rank(p),summary=playerSummary(p),wins=Object.keys(p.wins).length;
  const favoriteGame=gameById(summary.favoriteGame)?.title || '—';
  const topGame=gameById(summary.topGame)?.title || '—';
  main.innerHTML=`<section class="wrap page">${heading('Profile','Play as a guest or use a nickname to keep separate local scores.')} 
  ${!hasStorage()?'<p class="empty">Browser storage is unavailable. Progress lasts until this page is closed.</p>':''}
  <div class="section split"><div class="panel"><h2>${esc(p.name)}</h2><p>${r.name} · Level ${r.level}</p><div class="stats"><div class="stat"><strong>${ordinal(p.xp)}</strong><span>Total XP</span></div><div class="stat"><strong>${wins} / 18</strong><span>Completed</span></div><div class="stat"><strong>${summary.averageScore}</strong><span>Average score</span></div><div class="stat"><strong>${summary.currentStreak}</strong><span>Current streak</span></div><div class="stat"><strong>${summary.bestStreak}</strong><span>Best streak</span></div><div class="stat"><strong>${esc(summary.favoriteCategory||'—')}</strong><span>Favorite category</span></div></div>
  <p><strong>Top game:</strong> ${topGame} · <strong>Most played:</strong> ${favoriteGame}</p>
  <form id="profile-form"><label for="nickname">Switch or create local player</label><div class="button-row"><input id="nickname" maxlength="30" placeholder="Enter nickname" autocomplete="off"><button class="button" type="submit">Use nickname</button><button class="quiet" id="guest" type="button">Use guest</button></div></form>
  <div class="button-row"><a href="#settings" class="view-link">Rename this player, export data, or change settings</a></div></div>
  <div class="panel"><h2>Rajagala Heritage Explorer</h2><p>Complete ${certificateRequirement} different games to unlock the downloadable certificate.</p><p>This certificate recognizes a digital game achievement. It carries no official academic or archaeological qualification.</p><div class="stats"><div class="stat"><strong>${summary.totalScore}</strong><span>Total score</span></div><div class="stat"><strong>${summary.rounds}</strong><span>Scored rounds</span></div><div class="stat"><strong>${summary.completion}%</strong><span>Arcade completion</span></div></div><div class="button-row"><button class="button primary" id="certificate" ${wins<certificateRequirement?'disabled':''}>Download certificate PNG</button></div></div></div>
  <div class="section panel"><h2>Recent rounds</h2>${p.history.length?`<table class="score-table"><thead><tr><th>Game</th><th>Mode</th><th>Boost</th><th>Score</th></tr></thead><tbody>${p.history.slice(0,10).map(h=>`<tr><td><a href="#play/${esc(h.id)}">${gameById(h.id)?.title||'Game'}</a></td><td>${esc(h.mode||'round')}</td><td>${h.boost&&h.boost!=='none'?esc(h.boost):'—'}</td><td>${ordinal(h.score)}</td></tr>`).join('')}</tbody></table>`:'<p>Play a game to start your record.</p>'}</div></section>`;
  main.querySelector('#profile-form').addEventListener('submit',e=>{e.preventDefault();selectPlayer(main.querySelector('#nickname').value);render(false);});
  main.querySelector('#guest').onclick=()=>{selectPlayer('');render(false);};
  main.querySelector('#certificate').onclick=()=>downloadCertificate(p);
}
function settings(){
  const s=state().settings;
  const controls=[
    ['quality','Graphics quality','select',['Auto','Low','Medium','High']],['master','Master volume','range'],['music','Music volume','range'],['effects','Sound effects volume','range'],
    ['ambient','Forest ambience','checkbox'],['vibration','Vibration','checkbox'],['motion','Reduced motion','checkbox'],['language','Language','select',['en','si']]
  ];
  main.innerHTML=`<section class="wrap page">${heading('Settings','Choose how the arcade looks, sounds, and runs on this device.')}
    <div class="section split"><section class="panel"><h2>Arcade preferences</h2><div class="settings-list">${controls.map(([id,label,type,options])=>`<div class="setting"><label for="opt-${id}">${label}</label>${type==='select'?`<select id="opt-${id}" data-setting="${id}">${options.map(value=>`<option ${value===s[id]?'selected':''} value="${value}">${({en:'English',si:'සිංහල (Sinhala)'})[value]||value}</option>`).join('')}</select>`:`<input id="opt-${id}" type="${type}" data-setting="${id}" ${type==='range'?('min="0" max="1" step=".05" value="'+s[id]+'"'):(s[id]?'checked':'')}>`}</div>`).join('')}</div></section>
    <section class="panel"><h2>Device and player</h2><p id="offline-status">${offlineStatus()}</p><div class="button-row"><button class="button" id="offline-check">Check download</button>${installPrompt?'<button class="button" id="install">Install arcade</button>':''}${document.fullscreenEnabled?'<button class="button" id="full">Fullscreen</button>':''}</div>
    <form id="rename-form" class="section"><label for="rename">Player nickname</label><div class="button-row"><input id="rename" value="${esc(player().name)}" maxlength="30"><button class="button" type="submit">Save name</button></div></form><div class="button-row"><button type="button" class="quiet" id="reset">Reset all local progress</button></div></section></div>
    <div class="section split"><section class="panel"><h2>Backup local progress</h2><p>Download a JSON backup of all local players, rankings, achievements, and settings. You can restore it later on this device or another device.</p><div class="button-row"><button class="button" id="export-data">Export backup</button><button class="button" id="import-data">Import backup</button><input type="file" id="import-file" accept="application/json" hidden></div></section><section class="panel"><h2>Advanced play features</h2><p>Games now include Adventure Boosts, smarter browsing with sorting, improved player analytics, and shareable local backups.</p><p>Use Exhibition mode for kiosks and use Import backup if you move the arcade to a different laptop.</p></section></div></section>`;
  for(const input of main.querySelectorAll('[data-setting]'))input.addEventListener(input.type==='range'?'input':'change',()=>{
    s[input.dataset.setting]=input.type==='checkbox'?input.checked:input.type==='range'?Number(input.value):input.value;
    save();unlockAudio();applySettings();refreshAudio();
    if(input.dataset.setting==='language'){render(false);main.querySelector('#opt-language')?.focus();}
  });
  main.querySelector('#rename-form').addEventListener('submit',e=>{e.preventDefault();rename(main.querySelector('#rename').value);notice('Nickname saved.');});
  main.querySelector('#offline-check').onclick=()=>checkOffline();
  main.querySelector('#reset').onclick=()=>{if(confirm('Reset progress, profiles and settings for every local player on this device?')){reset();applySettings();refreshAudio();render(false);notice('Local progress reset.');}};
  wireFullscreen();
  main.querySelector('#install')?.addEventListener('click',async()=>{await installPrompt?.prompt();installPrompt=null;settings();});
  main.querySelector('#export-data').onclick=()=>{
    const blob=new Blob([exportBackup()],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download='rajagala-play-backup.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  main.querySelector('#import-data').onclick=()=>main.querySelector('#import-file').click();
  main.querySelector('#import-file').addEventListener('change',async e=>{
    const file=e.target.files?.[0]; if(!file) return;
    try{if(file.size>10000000)throw new Error('File too large');if(!confirm('Replace local progress with this backup?')){e.target.value='';return;}importBackup(await file.text());applySettings();refreshAudio();render(false);notice('Backup imported successfully.');}
    catch{notice('The selected backup file could not be imported.');}
  });
}
function wireFullscreen(){
  main.querySelector('#full')?.addEventListener('click',async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{notice('Fullscreen is unavailable in this browser.');}
  });
}
function about(){
  main.innerHTML=`<section class="wrap page">${heading('About Rajagala','Explore the archaeological landscape behind the arcade. Gameplay takes place in fictional landscapes, and reconstructions are artistic illustrations.')}
   <div class="heritage-list">${facts.map(([title,text,source,url])=>`<article class="panel"><h3>${title}</h3><p>${text}</p>${url?`<p><a href="${url}" target="_blank" rel="noopener">${source}</a></p>`:''}</article>`).join('')}</div></section>`;
}
function help(){
  main.innerHTML=`<section class="wrap page">${heading('How to play','Choose a game, read its controls, select a difficulty, then press Start. No registration is required.')}
  <div class="section split"><article class="panel"><h2>Play a round</h2><p>Use the touch controls on phones or the documented keys on a keyboard. Pause or restart from the playfield toolbar. Practice rounds are untimed when a game has a timer and do not affect rankings. Before starting, you can also choose an optional Adventure Boost.</p></article>
  <article class="panel"><h2>Install and play offline</h2><p>Open the arcade over HTTPS, then wait for Settings to confirm all games are offline ready. On Android use the browser’s Install option. On iPhone use Safari’s Share menu and choose Add to Home Screen.</p><div class="button-row"><a class="button" href="#settings">Open settings</a></div></article></div></section>`;
}
function exhibition(){
  const s=state().settings;
  main.innerHTML=`<section class="wrap page">${heading('Exhibition mode','Choose a short game now, or scan your exhibition QR code on a phone. Visitors can begin as guests.')}
    <div class="section split"><section class="panel"><h2>Quick play</h2><p>Idle menus return to the game library. Active play is never interrupted by the idle timer.</p><div class="button-row"><a class="button primary" href="#games">${icon('play')} ${t('Play now')}</a>${document.fullscreenEnabled?'<button class="button" id="full">Kiosk fullscreen</button>':''}</div>
    <div class="settings-list"><div class="setting"><label for="ex-mode">Enable exhibition mode</label><input id="ex-mode" type="checkbox" ${s.exhibition?'checked':''}></div><div class="setting"><label for="ex-idle">Idle time</label><select id="ex-idle">${[45,90,180,300].map(n=>`<option ${n===s.idle?'selected':''} value="${n}">${n} seconds</option>`).join('')}</select></div><div class="setting"><label for="ex-volume">Master volume</label><input type="range" id="ex-volume" min="0" max="1" step=".05" value="${s.master}"></div></div></section>
    <section class="panel qr-box"><h2>Exhibition QR code</h2><p>Enter the published HTTPS page where visitors can open the arcade.</p><form id="qr-form"><input type="url" id="qr-url" required aria-label="Published arcade URL" placeholder="https://…" value="${esc(s.qr)}"><button class="button" type="submit">Generate QR code</button></form><p id="qr-info" aria-live="polite"></p><canvas id="qr" hidden aria-label="QR code for the exhibition arcade"></canvas><div class="button-row"><a id="qr-download" class="button" hidden download="Rajagala_Play_QR.png">Download QR</a></div></section></div>
    <div class="section"><div class="section-heading"><h2>Short games</h2></div>${grid(['rajagala-bird','stone-builder','archaeology-sort'].map(gameById))}</div></section>`;
  main.querySelector('#ex-mode').onchange=e=>{s.exhibition=e.target.checked;save();};
  main.querySelector('#ex-idle').onchange=e=>{s.idle=Number(e.target.value);save();};
  main.querySelector('#ex-volume').oninput=e=>{s.master=Number(e.target.value);save();unlockAudio();refreshAudio();};
  const showQR=async()=>{
    const value=main.querySelector('#qr-url').value.trim(),message=main.querySelector('#qr-info'),canvas=main.querySelector('#qr'),download=main.querySelector('#qr-download');
    canvas.hidden=true;download.hidden=true;
    try{
      const url=new URL(value);
      if(url.protocol!=='https:'||url.username||url.password||/^(localhost|127\.|\[::1\])/.test(url.hostname))throw new Error('Enter a published HTTPS website URL.');
      if(url.href.length>750)throw new Error('Use a URL shorter than 750 characters.');
      await makeQR(url.href,canvas);
      s.qr=url.href;save();canvas.hidden=false;download.href=canvas.toDataURL();download.hidden=false;message.textContent='QR code ready to scan.';
    }catch(error){message.textContent=error.message||'QR code could not be generated.';}
  };
  main.querySelector('#qr-form').onsubmit=e=>{e.preventDefault();showQR();};
  if(s.qr)showQR();
  wireFullscreen();
}
const pages={home, games:library, rankings, achievements:awards, profile, settings, about, help, exhibition};
function render(scroll=true){
  running?.destroy();running=null;
  const [key,id]=location.hash.slice(1).split('/');
  route=pages[key]||key==='play'?key:'home';
  chrome();
  if(route==='play'&&gameById(id)){
    running=new GameSession(main,gameById(id),t,notice,reward=>{
      header.querySelector('[data-xp]').textContent=ordinal(player().xp)+' XP';
      for(const badge of reward.newly)notice('Achievement unlocked · '+badge.title);
      if(reward.newly.length)sound('achievement');
      if(reward.daily)notice('Daily challenge complete · +25 XP');
    });
  }else if(route==='play'){route='games';chrome();library();}
  else pages[route]();
  if(scroll){window.scrollTo(0,0);main.focus({preventScroll:true});}
  lastInteraction=Date.now();
}
function applySettings(){
  document.documentElement.lang=state().settings.language;
  document.documentElement.dataset.motion=state().settings.motion?'reduce':'auto';
}
main.addEventListener('click',e=>{
  const favorite=e.target.closest('[data-favorite]');
  if(favorite){
    const id=favorite.dataset.favorite,value=toggleFavorite(id);
    for(const el of main.querySelectorAll('[data-favorite="'+id+'"]'))el.setAttribute('aria-pressed',String(value));
    if(filter==='Favorites')renderResults();
  }
  const category=e.target.closest('[data-category]');
  if(category){filter=category.dataset.category;renderResults();}
});
document.addEventListener('pointerdown',()=>{lastInteraction=Date.now();unlockAudio();},{passive:true});
document.addEventListener('keydown',()=>{lastInteraction=Date.now();unlockAudio();},{passive:true});
document.addEventListener('click',e=>{if(e.target.closest('a,button')&&!e.target.closest('.game-surface'))sound('click');});
document.addEventListener('visibilitychange',refreshAudio);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;if(route==='settings')settings();});
window.addEventListener('hashchange',()=>{if(location.hash==='#content')return;render();});
window.addEventListener('online',checkOffline);
watchOffline(value=>{const el=document.querySelector('#offline-status');if(el)el.textContent=value;});
setInterval(()=>{
  const s=state().settings;
  if(s.exhibition&&Date.now()-lastInteraction>=s.idle*1000&&!['playing','countdown','paused','loading'].includes(running?.phase)&&route!=='games')location.hash='games';
},3000);
applySettings();render(false);initializeOffline();
const splash=document.querySelector('#splash');
try{
  if(!sessionStorage.getItem('rajagala-intro')&&!location.hash&&!state().settings.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    sessionStorage.setItem('rajagala-intro','1');splash.hidden=false;
    document.querySelector('#skip-splash').onclick=()=>{splash.hidden=true;};
    setTimeout(()=>{splash.hidden=true;},680);
  }
}catch{ /* The splash is optional during private browsing. */ }
