// Hata ayıklama: yolları türüne göre renkli çizen plan (test-ciktilari/plan.png). Oyuna girmez.
import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
const kok = new URL('../', import.meta.url);
const oku = (p) => JSON.parse(fs.readFileSync(new URL(p, kok), 'utf8'));
const a = oku('src/veri/arazi.json'), k = oku('src/veri/kampus.json'), b = oku('binalar.json').binalar;
const [x0, z0, x1, z1] = (process.argv[2] ?? '-320,-290,320,260').split(',').map(Number), olcek = +(process.argv[3] ?? 3);
const renk = { asfalt: '#555', kaldirim: '#c0392b', toprak: '#b58a3c', merdiven: '#1f6feb' };
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${(x1 - x0) * olcek}" height="${(z1 - z0) * olcek}" viewBox="${x0} ${z0} ${x1 - x0} ${z1 - z0}"><rect x="${x0}" y="${z0}" width="100%" height="100%" fill="#e9efe0"/>`;
for (const al of k.alanlar) s += `<polygon points="${al.poly.map((p) => p.join(',')).join(' ')}" fill="${al.tur === 'otopark' ? '#cfcfcf' : al.tur === 'su' ? '#9cd' : al.tur === 'saha' ? '#9c9' : '#d5e6c3'}"/>`;
a.yollar.forEach((y, i) => { s += `<polyline points="${y.pts.map((p) => p[0] + ',' + p[1]).join(' ')}" fill="none" stroke="${renk[y.tur]}" stroke-opacity="0.75" stroke-width="${y.gen}" stroke-linecap="round" stroke-linejoin="round"/>`; });
for (const q of k.binalar) { const i = b[q.id] ?? {}; let cx = 0, cz = 0; for (const p of q.poly) { cx += p[0]; cz += p[1]; } cx /= q.poly.length; cz /= q.poly.length;
  s += `<polygon points="${q.poly.map((p) => p.join(',')).join(' ')}" fill="${i.tur === 'sundurma' ? '#fff8' : '#f4d9a0'}" stroke="#333" stroke-width="0.4"/><text x="${cx}" y="${cz}" font-size="5" text-anchor="middle" font-family="Arial">${(i.etiket || i.tur || '') + ' ' + Math.round(a.binalar[q.id]?.zemin ?? 0)}</text>`; }
const kose = process.argv[4] === 'k', cikti = process.argv[5] ?? 'plan';
if (kose) for (const q of k.binalar) { let cx = 0, cz = 0; for (const p of q.poly) { cx += p[0]; cz += p[1]; } cx /= q.poly.length; cz /= q.poly.length;
  s += `<text x="${cx}" y="${cz + 3}" font-size="2" text-anchor="middle" font-family="Arial" fill="#06c">${q.id} y${a.binalar[q.id]?.zemin?.toFixed(1)}/${a.binalar[q.id]?.taban?.toFixed(1)}</text>`;
  q.poly.forEach((p, i) => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="0.25" fill="#c00"/><text x="${p[0] + (p[0] - cx > 0 ? 0.5 : -0.5)}" y="${p[1] + (p[1] - cz > 0 ? 1.8 : -0.6)}" font-size="1.7" text-anchor="middle" font-family="Arial" fill="#c00">${i}</text>`; }); }
for (const d of a.duvarlar) s += `<polyline points="${d.map((p) => p[0] + ',' + p[1]).join(' ')}" fill="none" stroke="#000" stroke-width="1"/>`;
for (let x = Math.ceil(x0 / 50) * 50; x < x1; x += 50) s += `<line x1="${x}" y1="${z0}" x2="${x}" y2="${z1}" stroke="#0002" stroke-width="0.3"/><text x="${x + 1}" y="${z0 + 6}" font-size="5" font-family="Arial">${x}</text>`;
for (let z = Math.ceil(z0 / 50) * 50; z < z1; z += 50) s += `<line x1="${x0}" y1="${z}" x2="${x1}" y2="${z}" stroke="#0002" stroke-width="0.3"/><text x="${x0 + 1}" y="${z - 1}" font-size="5" font-family="Arial">${z}</text>`;
s += '</svg>';
fs.mkdirSync(new URL('test-ciktilari/', kok), { recursive: true });
fs.writeFileSync(new URL(`test-ciktilari/${cikti}.png`, kok), new Resvg(s, { font: { loadSystemFonts: true } }).render().asPng());
console.log(`test-ciktilari/${cikti}.png`);
