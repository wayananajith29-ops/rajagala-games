import {games} from '../data/games.js';
import {clamp, dateKey} from './ui.js';

const storageKey = 'rajagala-play-v4';
const legacyStorageKey = 'rajagala-play-v3';
const defaults = {master:.7,music:0,effects:.65,ambient:false,vibration:false,motion:false,quality:'Auto',language:'en',exhibition:false,qr:'',idle:90};
const metricsTemplate = () => ({rounds:0,wins:0,totalScore:0,currentStreak:0,bestStreak:0,boostsUsed:{},modes:{},lastPlayed:''});
const initial = () => ({version:4, active:'guest', settings:{...defaults}, players:{guest:newPlayer('Guest Explorer')}, challenges:{}});
const newPlayer = name => ({name,xp:0,best:{},wins:{},history:[],achievements:[],favorites:[],metrics:metricsTemplate()});
const rankNames = ['New Explorer','Forest Adventurer','Heritage Discoverer','Archaeology Apprentice','Master Explorer','Rajagala Legend'];
const levelXP = [0,100,300,650,1200,2000];
export const cleanName = StringValue => String(StringValue).normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} ._'-]/gu,'').trim().slice(0,30);
const educationalIds = games.filter(g=>g.category==='Educational').map(g=>g.id);
const archaeologyIds = games.filter(g=>g.category==='Archaeology').map(g=>g.id);
const puzzleIds = games.filter(g=>g.category==='Puzzle').map(g=>g.id);

function normalizeMetrics(metrics={}) {
  metrics = metrics && typeof metrics === 'object' ? metrics : {};
  return {
    ...metricsTemplate(),
    ...metrics,
    boostsUsed:{...metricsTemplate().boostsUsed,...(metrics.boostsUsed||{})},
    modes:{...metricsTemplate().modes,...(metrics.modes||{})}
  };
}
const gameIds = new Set(games.map(g=>g.id));
const validModes = new Set(['round','practice','endless']);
const validBoosts = new Set(['none','time','score','revive']);
const number = value => Number.isFinite(value) ? Math.max(0,Math.min(100000000,Math.floor(value))) : 0;
const safeDate = value => typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
function normalizePlayerData(playerLike, fallback='Guest Explorer') {
  const p = playerLike && typeof playerLike==='object' ? playerLike : {};
  const history = (Array.isArray(p.history)?p.history:[]).filter(h=>h&&gameIds.has(h.id)).slice(0,120).map(h=>({id:h.id,score:number(h.score),win:!!h.win,date:safeDate(h.date),mode:validModes.has(h.mode)?h.mode:'round',boost:validBoosts.has(h.boost)?h.boost:'none',difficulty:clamp(number(h.difficulty),0,2)}));
  const best = Object.fromEntries(Object.entries(p.best||{}).filter(([id,h])=>gameIds.has(id)&&h&&typeof h==='object').map(([id,h])=>[id,{score:number(h.score),difficulty:clamp(number(h.difficulty),0,2),date:safeDate(h.date),mode:validModes.has(h.mode)?h.mode:'round',boost:validBoosts.has(h.boost)?h.boost:'none'}]));
  const wins = Object.fromEntries(Object.entries(p.wins||{}).filter(([id,won])=>gameIds.has(id)&&won).map(([id])=>[id,true]));
  const old = p.metrics && typeof p.metrics==='object' ? p.metrics : {};
  const metrics = metricsTemplate();
  metrics.rounds=Math.max(number(old.rounds),history.length);
  metrics.wins=Math.max(number(old.wins),history.filter(h=>h.win).length);
  metrics.totalScore=Math.max(number(old.totalScore),history.reduce((sum,h)=>sum+h.score,0));
  let streak=0,bestStreak=0;for(const h of [...history].reverse()){streak=h.win?streak+1:0;bestStreak=Math.max(streak,bestStreak);}
  metrics.currentStreak=Object.hasOwn(old,'currentStreak')?number(old.currentStreak):streak;
  metrics.bestStreak=Math.max(number(old.bestStreak),bestStreak);
  metrics.lastPlayed=safeDate(old.lastPlayed)||history[0]?.date||'';
  for(const mode of validModes)metrics.modes[mode]=Math.max(number(old.modes?.[mode]),history.filter(h=>h.mode===mode).length);
  for(const boost of validBoosts)metrics.boostsUsed[boost]=Math.max(number(old.boostsUsed?.[boost]),history.filter(h=>h.boost===boost).length);
  return {name:cleanName(p.name||fallback)||fallback,xp:number(p.xp),best,wins,history,metrics,
    achievements:(Array.isArray(p.achievements)?p.achievements:[]).filter(id=>achievements.some(a=>a.id===id)),
    favorites:[...new Set((Array.isArray(p.favorites)?p.favorites:[]).filter(id=>gameIds.has(id)))]};
}
function normalizeData(raw) {
  if (!raw || ![3,4].includes(raw.version) || !raw.players || typeof raw.players!=='object' || Array.isArray(raw.players)) throw new Error('Invalid Rajagala backup');
  const settings = {...defaults};
  const incoming=raw.settings||{};
  for(const key of ['master','music','effects'])if(Number.isFinite(incoming[key]))settings[key]=clamp(incoming[key],0,1);
  for(const key of ['ambient','vibration','motion','exhibition'])if(typeof incoming[key]==='boolean')settings[key]=incoming[key];
  if(['Auto','Low','Medium','High'].includes(incoming.quality))settings.quality=incoming.quality;
  if(['en','si'].includes(incoming.language))settings.language=incoming.language;
  if([45,90,180,300].includes(incoming.idle))settings.idle=incoming.idle;
  if(typeof incoming.qr==='string'&&incoming.qr.length<=750)settings.qr=incoming.qr;
  const players=Object.fromEntries(Object.entries(raw.players).filter(([id])=>id==='guest'||id.startsWith('player-')).slice(0,1000).map(([id,p])=>[id,normalizePlayerData(p,id==='guest'?'Guest Explorer':'Explorer')]));
  if(!players.guest)players.guest=newPlayer('Guest Explorer');
  const active=Object.hasOwn(players,raw.active)?raw.active:'guest';
  const challenges=Object.fromEntries(Object.entries(raw.challenges||{}).filter(([id,days])=>Object.hasOwn(players,id)&&Array.isArray(days)).map(([id,days])=>[id,days.map(safeDate).filter(Boolean).slice(-90)]));
  return {version:4,active,settings,players,challenges};
}
function loadStored() {
  for (const key of [storageKey, legacyStorageKey]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return normalizeData(JSON.parse(raw));
    } catch {}
  }
  return initial();
}
export function rank(player) {
  const tier = levelXP.reduce((best,n,i)=>player.xp>=n?i:best,0);
  return {name:rankNames[tier],level:Math.floor(player.xp/100)+1,next:levelXP[tier+1]};
}
export const achievements = [
  {id:'first',title:'First Adventure',description:'Record a scored round.',test:p=>p.history.some(x=>x.score>0)||p.xp>0},
  ...games.map(g=>({id:g.id,title:[
    'Forest Flyer','Perfect Jump','Jungle Pathfinder','Brahmi Master','Puzzle Expert','Restoration Specialist',
    'Hidden Treasure','Mountain Explorer','Memory Keeper','Sharp Eyes','Water Engineer','Archaeology Champion',
    'Picture Solver','Forest Sprinter','Steady Hands','Trail Runner','Careful Excavator','Master Builder'
  ][g.index],description:'Complete '+g.title+'.',test:p=>Boolean(p.wins[g.id])})),
  {id:'five',title:'Five Expeditions',description:'Complete five different games.',test:p=>Object.keys(p.wins).length>=5},
  {id:'all',title:'Rajagala Grand Tour',description:'Complete all 18 different games.',test:p=>Object.keys(p.wins).length===18},
  {id:'scholar',title:'Brahmi Scholar',description:'Complete two Educational games.',test:p=>educationalIds.filter(id=>p.wins[id]).length>=2},
  {id:'curator',title:'Site Curator',description:'Complete three Archaeology games.',test:p=>archaeologyIds.filter(id=>p.wins[id]).length>=3},
  {id:'puzzler',title:'Puzzle Trailblazer',description:'Complete three Puzzle games.',test:p=>puzzleIds.filter(id=>p.wins[id]).length>=3},
  {id:'streak3',title:'Winning Streak',description:'Win three scored rounds in a row.',test:p=>(p.metrics?.bestStreak||0)>=3},
  {id:'hundred',title:'Century Explorer',description:'Reach 1,000 total score across all rounds.',test:p=>(p.metrics?.totalScore||0)>=1000},
  {id:'endless',title:'Endless Adventurer',description:'Record a score in Endless mode.',test:p=>p.history.some(h=>h.mode==='endless'&&h.score>0)},
  {id:'legend',title:'Living Legend',description:'Earn 2,000 XP.',test:p=>p.xp>=2000}
];
let data = initial();
let persistent = true;
try {
  void localStorage.getItem(storageKey);
  data = loadStored();
} catch { persistent = false; data = initial(); }
export const state = () => data;
export const player = () => data.players[data.active];
export const hasStorage = () => persistent;
export function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
    persistent = true;
  }
  catch { persistent = false; }
}
export function selectPlayer(name) {
  const safe = cleanName(name);
  const id = !safe || safe.toLowerCase() === 'guest explorer' ? 'guest' : 'player-' + safe.toLowerCase();
  data.players[id] ??= newPlayer(safe || 'Guest Explorer');
  data.players[id] = normalizePlayerData(data.players[id], safe || 'Guest Explorer');
  data.active = id;
  save();
}
export function rename(name) {
  const safe = cleanName(name);
  if (safe) {player().name = safe;save();}
}
export function reset() { data = initial(); try{localStorage.removeItem(legacyStorageKey);}catch{} save(); }
export function toggleFavorite(id) {
  const list = player().favorites;
  const index = list.indexOf(id);
  index === -1 ? list.push(id) : list.splice(index,1);
  save();
  return index === -1;
}
export function dailyGame() {
  const hash = [...dateKey()].reduce((sum,c)=> Math.imul(sum,31)+c.charCodeAt(0),0);
  return games[(hash>>>0) % games.length];
}
export function dailyComplete() { return data.challenges[data.active]?.includes(dateKey()) || false; }
export function record(game, result) {
  const p = player();
  if (result.practice) return {xp:0, newly:[], personal:false, daily:false};
  const score = Math.max(0,Math.floor(result.score));
  const old = p.best[game.id]?.score ?? -1;
  const personal = score > old;
  if (personal) p.best[game.id] = {score,difficulty:result.difficulty,date:dateKey(),mode:result.mode||'round',boost:result.boost||'none'};
  if (result.win) p.wins[game.id] = true;
  const daily = result.win && dailyGame().id === game.id && !dailyComplete();
  if (daily) data.challenges[data.active] = [...(data.challenges[data.active] || []),dateKey()].slice(-90);
  const base = score > 0 ? 4 + Math.round(clamp(score/game.target,0,1)*26) : 0;
  const modeXP = result.mode==='endless' && score>0 ? 8 : 0;
  const boostXP = result.boost && result.boost !== 'none' && score>0 ? 2 : 0;
  const xp = base + (result.win ? 15 : 0) + (daily ? 25 : 0) + modeXP + boostXP;
  p.xp += xp;
  p.history.unshift({id:game.id,score,win:result.win,date:dateKey(),mode:result.mode||'round',boost:result.boost||'none',difficulty:result.difficulty});
  p.history = p.history.slice(0,120);
  p.metrics.rounds += 1;
  p.metrics.totalScore += score;
  p.metrics.lastPlayed = dateKey();
  p.metrics.modes[result.mode||'round'] = (p.metrics.modes[result.mode||'round']||0) + 1;
  p.metrics.boostsUsed[result.boost||'none'] = (p.metrics.boostsUsed[result.boost||'none']||0) + 1;
  if (result.win) {
    p.metrics.wins += 1;
    p.metrics.currentStreak += 1;
    p.metrics.bestStreak = Math.max(p.metrics.bestStreak, p.metrics.currentStreak);
  } else p.metrics.currentStreak = 0;
  const newly = [];
  for (const badge of achievements) if (!p.achievements.includes(badge.id) && badge.test(p)) {
    p.achievements.push(badge.id);
    p.xp += 10;
    newly.push(badge);
  }
  save();
  return {xp:xp + newly.length*10,newly,personal,daily};
}
export function ranking(gameId) {
  return Object.values(data.players).map(p=>({name:p.name,xp:p.xp,score:gameId ? p.best[gameId]?.score : p.xp}))
    .filter(p=>p.score!==undefined).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
}
export function playerSummary(p = player()) {
  const rounds = p.metrics?.rounds || p.history.length;
  const wins = p.metrics?.wins || Object.keys(p.wins||{}).length;
  const averageScore = rounds ? Math.round((p.metrics?.totalScore || p.history.reduce((sum,h)=>sum + (h.score||0),0)) / rounds) : 0;
  const byGame = new Map();
  const byCategory = new Map();
  for (const entry of p.history) {
    byGame.set(entry.id, (byGame.get(entry.id)||0) + 1);
    const game = games.find(g=>g.id===entry.id);
    if (game) byCategory.set(game.category, (byCategory.get(game.category)||0) + 1);
  }
  const favoriteGame = [...byGame.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0] || '';
  const favoriteCategory = [...byCategory.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0] || '';
  const bestGame = Object.entries(p.best||{}).sort((a,b)=>(b[1]?.score||0)-(a[1]?.score||0))[0]?.[0] || '';
  return {
    rounds,
    wins,
    completion: Math.round((Object.keys(p.wins||{}).length / games.length) * 100),
    averageScore,
    currentStreak: p.metrics?.currentStreak || 0,
    bestStreak: p.metrics?.bestStreak || 0,
    favoriteGame,
    favoriteCategory,
    topGame: bestGame,
    totalScore: p.metrics?.totalScore || 0,
    lastPlayed: p.metrics?.lastPlayed || ''
  };
}
export function exportBackup() {
  return JSON.stringify(data, null, 2);
}
export function importBackup(raw) {
  const parsed = normalizeData(JSON.parse(raw));
  data = parsed;
  save();
  return true;
}
