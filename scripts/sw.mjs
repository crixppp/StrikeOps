import { readdir, writeFile } from "node:fs/promises";
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const all = await Promise.all(
    entries
      .filter(
        (e) =>
          !e.name.startsWith("_") &&
          !e.name.endsWith(".map") &&
          e.name !== "sw.js",
      )
      .map((e) =>
        e.isDirectory() ? walk(`${dir}/${e.name}`) : `${dir}/${e.name}`,
      ),
  );
  return all.flat();
}
const paths = (await walk("dist")).map((p) => p.replace(/^dist/, ""));
const version = `strikeops-shell-${Date.now()}`;
await writeFile(
  "dist/sw.js",
  `
const CACHE = ${JSON.stringify(version)};
const SHELL = ${JSON.stringify(paths)};
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('strikeops-shell-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  // Never intercept API requests, third-party tiles, or imported local files.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(CACHE).then(cache => cache.match('/index.html'))));
    return;
  }
  if (SHELL.includes(url.pathname)) event.respondWith(caches.open(CACHE).then(cache => cache.match(url.pathname)).then(saved => saved || fetch(event.request)));
});
`,
);
console.log(`Offline shell prepared: ${paths.length} files.`);
