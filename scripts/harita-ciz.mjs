// src/veri/kampus.json + binalar.json -> harita.png (kuş bakışı, bina adları ve numaralı kapılar)
import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
const kok = new URL('../', import.meta.url);
const oku = (p) => JSON.parse(fs.readFileSync(new URL(p, kok), 'utf8'));
const k = oku('src/veri/kampus.json');
const bilgi = oku('binalar.json').binalar;
const ayar = oku('ayarlar.json');

const X0 = -400, X1 = 400, Z0 = -400, Z1 = 360; // metre
const OLCEK = 2.5; // piksel / metre
const W = (X1 - X0) * OLCEK, H = (Z1 - Z0) * OLCEK;
const px = ([x, z]) => `${((x - X0) * OLCEK).toFixed(1)},${((z - Z0) * OLCEK).toFixed(1)}`;
const yol = (pts) => 'M' + pts.map(px).join('L');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const merkez = (poly) => { let x = 0, z = 0; for (const p of poly) { x += p[0]; z += p[1]; } return [x / poly.length, z / poly.length]; };

const ALAN = { otopark: '#b9b5ad', saha: '#6fae5c', su: '#5fa8d6', cim: '#b5d18a', cayir: '#cfd6a0' };
const SAHA = { basketball: '#d98a4e', tennis: '#4f9c8f', american_football: '#4f9c4a' };
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, Arial, sans-serif">`;
s += `<rect width="${W}" height="${H}" fill="#dfe5c8"/>`;
for (const a of k.alanlar.filter((a) => a.tur === 'cayir' || a.tur === 'cim')) s += `<path d="${yol(a.poly)}Z" fill="${ALAN[a.tur]}"/>`;
for (const a of k.alanlar.filter((a) => a.tur !== 'cayir' && a.tur !== 'cim')) s += `<path d="${yol(a.poly)}Z" fill="${a.tur === 'saha' ? SAHA[a.spor] || ALAN.saha : ALAN[a.tur]}" stroke="#00000033"/>`;
const sira = ['toprak', 'kaldirim', 'merdiven', 'asfalt'];
const YR = { toprak: '#c9b48a', kaldirim: '#f4efe2', merdiven: '#e9a9a0', asfalt: '#6c6f76' };
for (const t of sira) for (const y of k.yollar.filter((y) => y.tur === t))
  s += `<path d="${yol(y.pts)}" fill="none" stroke="${YR[t]}" stroke-width="${(y.gen * OLCEK).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"${t === 'merdiven' ? ' stroke-dasharray="2 2"' : ''}/>`;
for (const d of k.duvarlar) s += `<path d="${yol(d.pts)}" fill="none" stroke="#7a6a58" stroke-width="2"/>`;
for (const b of k.binalar) s += `<path d="${yol(b.poly)}Z" fill="${bilgi[b.id]?.renk || '#ccc'}" stroke="#3b3530" stroke-width="1.5"/>`;
// bina adları (Mavi Yurtlar gibi yinelenen adlar bir kez)
const yazilan = new Set();
for (const b of k.binalar) {
  const i = bilgi[b.id]; if (!i?.ad) continue;
  const [x, z] = merkez(b.poly);
  let ad = i.ad;
  if (ad === 'Mavi Yurtlar') { if (yazilan.has(ad)) continue; yazilan.add(ad); }
  const kisa = ad.replace(' Binası', '').replace('Turuncu Yurt', 'Turuncu').replace('Bordo Yurt', 'Bordo').replace(' (idari ofisler)', '');
  const buyuk = i.tur === 'akademik' || i.tur === 'dk';
  s += `<text x="${((x - X0) * OLCEK).toFixed(1)}" y="${((z - Z0) * OLCEK + (buyuk ? 7 : 4)).toFixed(1)}" text-anchor="middle" font-size="${buyuk ? 22 : 13}" font-weight="700" fill="#1c1a17" stroke="#ffffffcc" stroke-width="3.5" paint-order="stroke">${esc(kisa)}</text>`;
}
// kapılar
for (const g of k.kapilar) {
  const cx = (g.x - X0) * OLCEK, cz = (g.z - Z0) * OLCEK;
  const nz = g.no === ayar.nizamiyeKapi;
  s += `<line x1="${cx}" y1="${cz}" x2="${cx + g.ic[0] * 55}" y2="${cz + g.ic[1] * 55}" stroke="#c81e1e" stroke-width="4" marker-end="none"/>`;
  s += `<circle cx="${cx}" cy="${cz}" r="${nz ? 22 : 17}" fill="${nz ? '#c81e1e' : '#fff'}" stroke="#c81e1e" stroke-width="4"/>`;
  s += `<text x="${cx}" y="${cz + 8}" text-anchor="middle" font-size="24" font-weight="800" fill="${nz ? '#fff' : '#c81e1e'}">${g.no}</text>`;
}
// başlık, lejant, ölçek, kuzey
const lej = k.kapilar.map((g) => `Kapı ${g.no}${g.no === ayar.nizamiyeKapi ? ' (nizamiye tahmini, başlangıç)' : ''}: ${g.tip === 'bariyer' ? 'kollu bariyer' : 'kapı'} · ${g.lat}, ${g.lon}`);
s += `<rect x="16" y="16" width="560" height="${78 + lej.length * 24}" rx="10" fill="#ffffffe6" stroke="#3b3530"/>`;
s += `<text x="32" y="50" font-size="26" font-weight="800" fill="#1c1a17">Işık Üniversitesi Şile Kampüsü: oyun haritası</text>`;
s += `<text x="32" y="74" font-size="14" fill="#444">Kırmızı çizgi kapıdan kampüsün içine doğru yönü gösterir.</text>`;
lej.forEach((t, i) => { s += `<text x="32" y="${102 + i * 24}" font-size="16" fill="#1c1a17">${esc(t)}</text>`; });
s += `<g transform="translate(${W - 70},70)"><path d="M0,-40 L14,10 L0,0 L-14,10 Z" fill="#1c1a17"/><text y="34" text-anchor="middle" font-size="22" font-weight="800" fill="#1c1a17">K</text></g>`;
s += `<g transform="translate(32,${H - 40})"><rect width="${100 * OLCEK}" height="8" fill="#1c1a17"/><text y="-8" font-size="16" fill="#1c1a17">100 m</text></g>`;
s += `<text x="${W - 16}" y="${H - 16}" text-anchor="end" font-size="15" fill="#1c1a17" stroke="#ffffffcc" stroke-width="3" paint-order="stroke">© OpenStreetMap katkıda bulunanlar</text>`;
s += '</svg>';
const png = new Resvg(s, { font: { loadSystemFonts: true, defaultFontFamily: 'Segoe UI' }, background: '#dfe5c8' }).render().asPng();
fs.writeFileSync(new URL('harita.png', kok), png);
console.log('harita.png', W, 'x', H, (png.length / 1024).toFixed(0), 'KB');
