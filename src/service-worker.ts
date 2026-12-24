/// <reference lib="webworker" />
import { build, files, prerendered, version } from '$service-worker';
const sw = self as unknown as ServiceWorkerGlobalScope;
const assets = [...build, ...files, ...prerendered];
sw.addEventListener('install', e => e.waitUntil(caches.open(version).then(c => c.addAll(assets))));
sw.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks =>
 Promise.all(ks.filter(k => k !== version).map(k => caches.delete(k))))));
sw.addEventListener('fetch', e => {
 if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
 e.respondWith(caches.match(e.request).then(r => r ?? fetch(e.request)));
});
