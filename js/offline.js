import {standalone} from './assets.js';
const localStandalone=standalone&&!/^https?:$/.test(location.protocol);
let status=localStandalone?'Offline edition · all 18 games are bundled in this file.':'Checking offline downloads…';
let registration;
const listeners=new Set();
const publish = value=>{status=value;for(const fn of listeners)fn(value);};
export const offlineStatus=()=>status;
export function watchOffline(fn){listeners.add(fn);}
export async function checkOffline(){
  if(localStandalone)return;
  if(!('serviceWorker' in navigator)){publish('Offline caching is unavailable in this browser.');return;}
  try {
    const worker=registration?.active;
    if(!worker)return;
    const channel=new MessageChannel();
    const timer=setTimeout(()=>publish('Offline download verification timed out. Recheck while online.'),5000);
    channel.port1.onmessage=e=>{
      clearTimeout(timer);channel.port1.close();
      if(e.data.ready)publish('Offline ready · all '+e.data.total+' arcade files verified.');
      else publish('Offline download incomplete. Connect to the internet and retry.');
    };
    worker.postMessage({type:'VERIFY_OFFLINE'},[channel.port2]);
  } catch {publish('Offline status could not be verified.');}
}
export async function initializeOffline(){
  if(localStandalone)return;
  if(!('serviceWorker' in navigator)){publish('Offline caching requires a secure, supported browser.');return;}
  try{
    registration=await navigator.serviceWorker.register('./sw.js');
    if(!registration.active)publish('Downloading all 18 games for offline play…');
    const watch=worker=>worker?.addEventListener('statechange',()=>{
      if(worker.state==='activated')checkOffline();
      if(worker.state==='redundant'&&!registration.active)publish('Offline installation failed. Connect to the internet and reload.');
    });
    watch(registration.installing);
    registration.addEventListener('updatefound',()=>watch(registration.installing));
    navigator.serviceWorker.addEventListener('controllerchange',checkOffline);
    if(registration.active)await checkOffline();
  }catch{publish('Offline caching could not start. Use HTTPS or localhost.');}
}
