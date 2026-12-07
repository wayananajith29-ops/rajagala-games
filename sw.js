const CACHE_PREFIX='rajagala-play-v3-';
const scope=new URL(self.registration.scope);
const key=CACHE_PREFIX+scope.pathname+'-db87db797d62';
const files=[
  "assets/fonts/cinzel.woff2",
  "assets/fonts/dm-sans.woff2",
  "assets/fonts/noto-sans-sinhala.woff2",
  "assets/icons/crest.svg",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/illustrations/hero.webp",
  "assets/illustrations/reconstruction-0.svg",
  "assets/illustrations/reconstruction-1.svg",
  "assets/illustrations/reconstruction-2.svg",
  "assets/illustrations/reconstruction-3.svg",
  "assets/illustrations/reconstruction-4.svg",
  "assets/illustrations/reconstruction-5.svg",
  "assets/thumbnails/ancient-balance.svg",
  "assets/thumbnails/ancient-discovery.svg",
  "assets/thumbnails/ancient-water-flow.svg",
  "assets/thumbnails/archaeology-sort.svg",
  "assets/thumbnails/brahmi-memory.svg",
  "assets/thumbnails/catch-the-brahmi.svg",
  "assets/thumbnails/forest-dash.svg",
  "assets/thumbnails/hidden-rajagala.svg",
  "assets/thumbnails/jungle-escape.svg",
  "assets/thumbnails/mountain-climber.svg",
  "assets/thumbnails/rajagala-bird.svg",
  "assets/thumbnails/rajagala-match3.svg",
  "assets/thumbnails/rajagala-run.svg",
  "assets/thumbnails/restore-the-ruins.svg",
  "assets/thumbnails/sliding-puzzle.svg",
  "assets/thumbnails/spot-the-difference.svg",
  "assets/thumbnails/stone-builder.svg",
  "assets/thumbnails/stone-jump.svg",
  "assets/vendor/qrcode.js",
  "css/games.css",
  "css/main.css",
  "data/brahmi.js",
  "data/games.js",
  "data/heritage-facts.js",
  "data/translations.js",
  "games/ancient-balance.js",
  "games/ancient-discovery.js",
  "games/ancient-water-flow.js",
  "games/archaeology-sort.js",
  "games/brahmi-memory.js",
  "games/catch-the-brahmi.js",
  "games/forest-dash.js",
  "games/hidden-rajagala.js",
  "games/jungle-escape.js",
  "games/mountain-climber.js",
  "games/rajagala-bird.js",
  "games/rajagala-match3.js",
  "games/rajagala-run.js",
  "games/restore-the-ruins.js",
  "games/sliding-puzzle.js",
  "games/spot-the-difference.js",
  "games/stone-builder.js",
  "games/stone-jump.js",
  "index.html",
  "js/app.js",
  "js/art.js",
  "js/assets.js",
  "js/audio.js",
  "js/game-engine.js",
  "js/observation.js",
  "js/offline.js",
  "js/progression.js",
  "js/puzzle.js",
  "js/rewards.js",
  "js/ui.js",
  "manifest.webmanifest"
];
const required=files.map(file=>new URL(file,scope).href);
const index=new URL('index.html',scope).href;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(key);
    await cache.addAll(required.map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const old=await caches.keys(),prefix=CACHE_PREFIX+scope.pathname+'-';
    await Promise.all(old.filter(name=>name.startsWith(prefix)&&name!==key).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(key);
    if(event.request.mode==='navigate'){
      const saved=await cache.match(url.href===scope.href?index:event.request,{ignoreSearch:true});
      return saved||await fetch(event.request).catch(()=>cache.match(index));
    }
    const saved=await cache.match(event.request,{ignoreSearch:true});
    if(saved)return saved;
    return fetch(event.request);
  })());
});
self.addEventListener('message',event=>{
  if(event.data?.type!=='VERIFY_OFFLINE'||!event.ports[0])return;
  event.waitUntil((async()=>{
    const cache=await caches.open(key);
    const found=await Promise.all(required.map(url=>cache.match(url)));
    event.ports[0].postMessage({ready:found.every(Boolean),total:required.length});
  })());
});
