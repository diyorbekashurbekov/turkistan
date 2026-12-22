// Қосымшаны іске қосу: орнату нұсқауы → ойын файлдарын бір рет жүктеп, телефонға сақтау → ойынды ашу (интернетсіз де)
const $ = id => document.getElementById(id), base = new URL('./', location.href).href, wait = t => new Promise(r => setTimeout(r, t));
const line = $('splash').lastElementChild, bar = v => { line.style.width = v * 55 + '%'; };
// мәтін тек қате болғанда шығады
const ask = (h, t) => new Promise(r => { const d = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button'); d.id = 'bx'; p.textContent = h; b.textContent = t; b.onclick = () => { d.remove(); r(); }; d.append(p, b); $('splash').append(d); });
const TYPE = { js: 'text/javascript', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', glb: 'model/gltf-binary', mp3: 'audio/mpeg' };
async function run() {
  if (!('serviceWorker' in navigator) || !globalThis.caches || !globalThis.DecompressionStream) { await ask('Браузер ескі. iPhone-да iOS 16.4 не одан жаңасы, Android-та жаңартылған Chrome керек.', 'Қайта көру'); return run(); }
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(e => { if (!had) console.error(e); }); if (!had) { await navigator.serviceWorker.ready; for (let i = 0; i < 50 && !navigator.serviceWorker.controller; i++) await wait(100); }
  if (!navigator.serviceWorker.controller) { if (!sessionStorage.r) { sessionStorage.r = 1; location.reload(); return; } throw new Error('service worker'); }
  const G = await caches.open('game'), old = await G.match('installed.json').then(r => r ? r.json() : { packs: [] }); let have = old, want = null; const save = () => G.put('installed.json', new Response(JSON.stringify(have)));
  try { want = await fetch('packs2.json', { cache: 'no-store', signal: AbortSignal.timeout(have.ok ? 4000 : 20000) }).then(r => r.ok ? r.json() : null); } catch { /* интернет жоқ */ }
  if (!want && !have.ok) { await ask('Ойынды бірінші рет ашқанда интернет керек.', 'Қайта көру'); return run(); }
  const need = l => want ? want.packs.filter(p => !have.packs.includes(p.f) && !!p.late === l) : [], one = async (p, prog) => {
    const r = await fetch(p.f); if (!r.ok) throw new Error(p.f + ' ' + r.status); const q = [], rr = r.body.getReader(); let n = 0; for (;;) { const { done: d, value } = await rr.read(); if (d) break; q.push(value); n += value.length; prog?.(n); } if (n !== p.n) throw new Error('үзілді');
    if (p.raw) { const B = new Blob(q); q.length = 0; await G.put(base + p.f, new Response(B)); have.packs.push(p.f); await save(); return; }
    let u = await new Response(new Blob(q).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); q.length = 0; const hl = new DataView(u).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(u, 4, hl))); let o = 4 + hl; for (let i = 0; i < H.length; i += 16) await Promise.all(H.slice(i, i + 16).map(([f, s]) => { const d = new Uint8Array(u, o, s); o += s; return G.put(base + f, new Response(d, { headers: { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' } })); })); u = null; have.packs.push(p.f); await save(); };
  const first = need(false); if (first.length) { navigator.storage?.persist?.(); const total = first.reduce((s, p) => s + p.n, 0), lock = await navigator.wakeLock?.request('screen').catch(() => null); let got = 0;
    for (const p of first) for (let t = 0; ; t++) try { await one(p, n => bar((got + n) / total)); got += p.n; break; } catch (e) { console.warn(e); if (/quota/i.test(e.name + e.message)) await ask('Телефонда орын жетпейді. 300 МБ босат.', 'Қайта көру'); else if (t > 2) { await ask('Интернет үзілді.', 'Жалғастыру'); t = 0; } else await wait(1200); } lock?.release?.(); }
  if (want) { have = { ok: 1, packs: have.packs.filter(f => want.packs.some(p => p.f === f)) }; await save(); const live = new Set(have.packs); for (const r of await G.keys()) { const f = r.url.slice(base.length); if (f.startsWith('pack-raw-') ? !live.has(f) : /^assets\/data\/x\/[ts]_/.test(f)) await G.delete(r); } } // ескі қала бөліктері орын алып тұрмасын
  navigator.serviceWorker.controller.postMessage('packs'); bar(1);
  addEventListener('game-ready', async () => { await wait(4000); for (const p of need(true)) for (let t = 0; t < 3; t++) try { await one(p); dispatchEvent(new Event('packs-ready')); break; } catch (e) { console.warn(e); await wait(5000); } }, { once: true });
  await import(base + 'src/main.js');
}
run().catch(e => { console.error(e); ask('Қате: ' + e.message, 'Қайта ашу').then(() => location.reload()); });
