import {state} from './progression.js';
const tones = {
  click:[342],jump:[290,470],discovery:[494,622,740],correct:[435,587],wrong:[210,156],
  achievement:[392,523,659,784],win:[330,494,659,880],over:[392,294,196]
};
let ctx, theme, themeGain, forest, forestGain;
export function unlockAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {ctx ??= new Audio(); if (ctx.state === 'suspended') ctx.resume().catch(()=>{}); refreshAudio();}
  catch { /* Browser audio is optional. */ }
}
function note(hz,start,duration,level,destination,type='sine') {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type=type;osc.frequency.value=hz;
  env.gain.setValueAtTime(0,start);
  env.gain.linearRampToValueAtTime(level,start+.015);
  env.gain.exponentialRampToValueAtTime(.0001,start+duration);
  osc.connect(env).connect(destination);
  osc.start(start);osc.stop(start+duration+.01);
  osc.onended=()=>{osc.disconnect();env.disconnect();};
}
export function sound(name) {
  if (ctx?.state !== 'running') return;
  const {master,effects} = state().settings;
  if (master && effects) (tones[name] || tones.click).forEach((hz,i)=>note(hz,ctx.currentTime+i*.075,.14,master*effects*.13,ctx.destination,'triangle'));
}
export function vibrate(ms=24) {
  if (state().settings.vibration) navigator.vibrate?.(ms);
}
export function refreshAudio() {
  if (!ctx || ctx.state === 'closed') return;
  const {master,music,ambient} = state().settings;
  const active = !document.hidden;
  if (active && master && music) {
    if (!theme) {
      themeGain=ctx.createGain();themeGain.connect(ctx.destination);
      let step=0;
      const melody=[196,294,330,392,262,330,392,0,196,294,330,440,392,330,294,0];
      theme=setInterval(()=>{const hz=melody[step++%melody.length];if(hz) note(hz,ctx.currentTime,.9,.14,themeGain);},510);
    }
    themeGain.gain.value=master*music*.36;
  } else if (theme) {clearInterval(theme);theme=null;themeGain.disconnect();}
  if (active && master && ambient) {
    if (!forest) {
      const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const samples=noise.getChannelData(0);
      let last=0;
      for(let i=0;i<samples.length;i++) {last=(last+(Math.random()*2-1)*.06)/1.06;samples[i]=last;}
      forest=ctx.createBufferSource();forest.buffer=noise;forest.loop=true;
      forestGain=ctx.createGain();forest.connect(forestGain).connect(ctx.destination);forest.start();
    }
    forestGain.gain.value=master*.24;
  } else if(forest){forest.stop();forest.disconnect();forestGain.disconnect();forest=null;}
}
