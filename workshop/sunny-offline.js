"use strict";
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  await self.clients.claim();
  const owned=(await caches.keys()).filter(name=>name.startsWith("sunny-adventure-pack-"));
  await Promise.all(owned.map(name=>caches.delete(name)));
  await self.registration.unregister();
})()));