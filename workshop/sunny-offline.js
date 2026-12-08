"use strict";
const release="eff16844028f",prefix="sunny-adventure-pack-",cacheName=prefix+release;
const entries=["index.html","manifest.webmanifest","scenes/sunny-icon.webp","scenes/garden.js","scenes/sentences.js","games/garden.html","games/sentences.html","games/garden-night.mp3","games/garden-assault.mp3","games/sentence-voices-1.mp3","games/sentence-voices-2.mp3","games/sentence-voices-3.mp3","games/sentence-voices-4.mp3","games/sentence-voices-5.mp3"];
const scope=new URL(self.registration.scope);
const offlineIndex=new URL("index.html",scope).href;
const assets=new Map(entries.map(path=>[new URL(path,scope).pathname,new URL(path,scope).href]));
const readyMarker=new URL(".offline-ready",scope).href;
let running;
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
async function completeCache(){
  const keys=await caches.keys();
  for(const name of [cacheName,...keys.filter(n=>n.startsWith(prefix)&&n!==cacheName).reverse()]){
    if(!keys.includes(name))continue;
    const cache=await caches.open(name);
    if(await cache.match(readyMarker))return {cache,name};
  }
  return null;
}
async function download(report){
  const cache=await caches.open(cacheName);
  let done=0;
  for(const url of assets.values()){
    if(!await cache.match(url)){
      const response=await fetch(url,{cache:"reload"});
      if(!response.ok)throw new Error("下载中断，可以继续下载。");
      await cache.put(url,response);
    }
    report({done:++done,total:assets.size});
  }
  await cache.put(readyMarker,new Response(release));
  const old=(await caches.keys()).filter(name=>name.startsWith(prefix)&&name!==cacheName);
  await Promise.all(old.map(name=>caches.delete(name)));
}
self.addEventListener("message",event=>{
  const port=event.ports[0];
  if(!port)return;
  const respond=data=>port.postMessage(data);
  if(event.data?.type==="status"){
    event.waitUntil(completeCache().then(match=>respond({ready:!!match,current:match?.name===cacheName})));return;
  }
  if(event.data?.type==="download"){
    if(!running)running=download(respond).finally(()=>{running=null;});
    event.waitUntil(running.then(()=>respond({ready:true,current:true}),error=>respond({error:error.message})));
  }
});
self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=="GET"||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  const navigation=event.request.mode==="navigate";
  const key=(url.pathname===scope.pathname?offlineIndex:assets.get(url.pathname));
  if(!key&&!navigation)return;
  event.respondWith((async()=>{
    const match=await completeCache();
    if(key&&match){
      const response=await match.cache.match(key);
      if(response)return response;
    }
    try{return await fetch(event.request);}
    catch{
      if(navigation&&match)return Response.redirect(offlineIndex+"#offline-tools",302);
      return new Response("这个关卡尚未下载。", {status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
    }
  })());
});