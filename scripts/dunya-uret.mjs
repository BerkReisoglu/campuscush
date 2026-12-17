// data/osm-raw.json -> src/veri/kampus.json (+ binalar.json birleştirme)
// Yerel koordinat: x = doğu (m), z = güney (m). Kuzey = -z.
import fs from 'node:fs';
const kok = new URL('../', import.meta.url);
const oku = (p) => JSON.parse(fs.readFileSync(new URL(p, kok), 'utf8'));
const ham = oku('data/osm-raw.json');
const ayar = oku('ayarlar.json');
const { lat: LAT0, lon: LON0 } = ayar.merkez;
const KX = Math.cos((LAT0 * Math.PI) / 180) * 111320;
const KZ = 111132;
const r2 = (v) => Math.round(v * 100) / 100;
const xz = (p) => [r2((p.lon - LON0) * KX), r2(-(p.lat - LAT0) * KZ)];
const SINIR = 640; // yollar bu kareye kırpılır

// ---------- yardımcılar ----------
const halka = (geom) => {
  const pts = geom.map(xz);
  const a = pts[0], b = pts[pts.length - 1];
  if (pts.length > 1 && a[0] === b[0] && a[1] === b[1]) pts.pop();
  return pts;
};
const kapaliMi = (g) => g.length > 3 && g[0].lat === g[g.length - 1].lat && g[0].lon === g[g.length - 1].lon;
const merkezNokta = (poly) => {
  let x = 0, z = 0;
  for (const p of poly) { x += p[0]; z += p[1]; }
  return [x / poly.length, z / poly.length];
};
const icinde = (x, z, poly) => {
  let ic = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
};
const kenaraUzaklik = (x, z, poly) => {
  let en = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    en = Math.min(en, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return en;
};
// çizgiyi kareye kırp (Liang–Barsky), parçalara böler
function kirp(pts, s) {
  const parcalar = [];
  let simdiki = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    let t0 = 0, t1 = 1;
    const dx = x1 - x0, dz = z1 - z0;
    let gecerli = true;
    for (const [p, q] of [[-dx, x0 + s], [dx, s - x0], [-dz, z0 + s], [dz, s - z0]]) {
      if (p === 0) { if (q < 0) gecerli = false; }
      else { const r = q / p; if (p < 0) { if (r > t1) gecerli = false; else if (r > t0) t0 = r; } else { if (r < t0) gecerli = false; else if (r < t1) t1 = r; } }
    }
    if (!gecerli) { if (simdiki.length > 1) parcalar.push(simdiki); simdiki = []; continue; }
    const a = [r2(x0 + t0 * dx), r2(z0 + t0 * dz)], b = [r2(x0 + t1 * dx), r2(z0 + t1 * dz)];
    if (simdiki.length === 0) simdiki.push(a);
    simdiki.push(b);
    if (t1 < 1) { parcalar.push(simdiki); simdiki = []; }
  }
  if (simdiki.length > 1) parcalar.push(simdiki);
  return parcalar;
}

// ---------- binalar ----------
const RENK = {
  akademik: '#e6dcc6', dk: '#dccfb4', kafe: '#d7b98c', diger: '#cdc5b3', sundurma: '#b9b2a4',
  mavi: '#3d7cc2', bordo: '#8a2c3a', turuncu: '#e28a2f', senol: '#c7a877', yurt: '#c9bfa6',
};
function sinifla(t) {
  const ad = t.name || '';
  let m;
  if ((m = ad.match(/\b(LMF|DMF|AMF|SFL)\b/))) return { tur: 'akademik', etiket: m[1], ad: m[1] + ' Binası', renk: RENK.akademik };
  if (/^DK\b/.test(ad)) return { tur: 'dk', etiket: 'DK', ad: 'DK Binası', renk: RENK.dk };
  // Kafeler: veride marka adı var, oyunda yalnızca "Kafe" / "Yemek"
  if (t.amenity === 'cafe') return { tur: 'kafe', etiket: 'KAFE', ad: 'Kafe', renk: RENK.kafe };
  if (t.amenity === 'restaurant') return { tur: 'kafe', etiket: 'YEMEK', ad: 'Yemek', renk: RENK.kafe };
  if (/Mavi Yurt/.test(ad)) return { tur: 'yurt', etiket: 'MAVİ YURT', ad: 'Mavi Yurtlar', renk: RENK.mavi };
  if ((m = ad.match(/Bordo Yurt (\w)/))) return { tur: 'yurt', etiket: 'BORDO ' + m[1], ad: `Bordo Yurt ${m[1]}`, renk: RENK.bordo };
  if ((m = ad.match(/Turuncu Yurt (\w)/))) return { tur: 'yurt', etiket: 'TURUNCU ' + m[1], ad: `Turuncu Yurt ${m[1]}`, renk: RENK.turuncu };
  if (/Şenol/.test(ad)) return { tur: 'yurt', etiket: 'ŞENOL YURDU', ad: 'Şenol Öğrenci Yurdu', renk: RENK.senol };
  if ((m = ad.match(/^(\w) Block/))) return { tur: 'yurt', etiket: m[1] + ' BLOK', ad: `${m[1]} Blok (idari ofisler)`, renk: RENK.yurt };
  if (t.building === 'roof') return { tur: 'sundurma', etiket: '', ad: '', renk: RENK.sundurma };
  if (t.leisure === 'fitness_centre') return { tur: 'diger', etiket: 'SPOR SALONU', ad: 'Spor Salonu', renk: RENK.diger };
  if (t.amenity === 'social_centre') return { tur: 'diger', etiket: 'SOSYAL MERKEZ', ad: 'Sosyal Merkez', renk: RENK.diger };
  if (t.shop === 'convenience') return { tur: 'diger', etiket: 'MARKET', ad: 'Market', renk: RENK.diger };
  if (t.building === 'dormitory') return { tur: 'yurt', etiket: '', ad: 'Yurt', renk: RENK.yurt };
  return { tur: 'diger', etiket: '', ad: '', renk: RENK.diger };
}
const VARSAYILAN_KAT = { akademik: 4, dk: 3, yurt: 5, kafe: 1, diger: 2, sundurma: 1 };

const binalar = [];
const binaBilgi = {};
for (const e of ham.elements) {
  if (e.type !== 'way' || !e.tags?.building || !kapaliMi(e.geometry)) continue;
  const poly = halka(e.geometry);
  const s = sinifla(e.tags);
  const veriKat = parseInt(e.tags['building:levels'] || '', 10);
  binalar.push({ id: e.id, poly });
  binaBilgi[e.id] = { ad: s.ad, tur: s.tur, kat: Number.isFinite(veriKat) ? veriKat : VARSAYILAN_KAT[s.tur], renk: s.renk, etiket: s.etiket };
}
// binalar.json: elle düzeltilen değerler korunur
let eski = { binalar: {} };
try { eski = oku('binalar.json'); } catch {}
const binalarJson = { _not: eski._not ?? '', varsayilanKat: VARSAYILAN_KAT, gorunumler: eski.gorunumler ?? {}, binalar: {} };
for (const b of binalar) binalarJson.binalar[b.id] = { ...binaBilgi[b.id], ...(eski.binalar?.[b.id] || {}) };
const yazBinalar = () => fs.writeFileSync(new URL('binalar.json', kok), '{\n "_not": ' + JSON.stringify(binalarJson._not) + ',\n "varsayilanKat": ' + JSON.stringify(binalarJson.varsayilanKat) + ',\n "gorunumler": {\n' + Object.entries(binalarJson.gorunumler).map(([k, o]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(o)).join(',\n') + '\n },\n "binalar": {\n' + Object.entries(binalarJson.binalar).map(([k, o]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(o)).join(',\n') + '\n }\n}\n');

// ---------- yollar ----------
const YOL = {
  service: { tur: 'asfalt', gen: 6 }, tertiary: { tur: 'asfalt', gen: 7, cizgi: true }, residential: { tur: 'asfalt', gen: 6, cizgi: true },
  trunk: { tur: 'asfalt', gen: 9, cizgi: true }, track: { tur: 'toprak', gen: 3.5 },
  footway: { tur: 'kaldirim', gen: 2 }, steps: { tur: 'merdiven', gen: 2.4 }, path: { tur: 'kaldirim', gen: 1.6 }, pedestrian: { tur: 'kaldirim', gen: 4 },
};
const yollar = [];
const yolHam = []; // kapı yönü için
for (const e of ham.elements) {
  if (e.type !== 'way' || !e.tags?.highway) continue;
  const y = YOL[e.tags.highway];
  if (!y) continue;
  yolHam.push(e);
  const pts = e.geometry.map(xz);
  for (const parca of kirp(pts, SINIR)) yollar.push({ tur: y.tur, gen: y.gen, cizgi: !!y.cizgi, pts: parca });
}

// ---------- alanlar ----------
const alanlar = [];
const alanEkle = (tags, geom) => {
  if (!kapaliMi(geom)) return;
  const poly = halka(geom);
  let tur = null, spor;
  if (tags.amenity === 'parking') tur = 'otopark';
  else if (tags.leisure === 'pitch') { tur = 'saha'; spor = tags.sport || 'genel'; }
  else if (tags.natural === 'water') tur = 'su';
  else if (tags.landuse === 'grass' || tags.leisure === 'park') tur = 'cim';
  else if (tags.natural === 'grassland') tur = 'cayir';
  if (!tur) return;
  const [cx, cz] = merkezNokta(poly);
  if (Math.abs(cx) > SINIR || Math.abs(cz) > SINIR) return;
  alanlar.push({ id: tags._id, tur, ...(spor ? { spor } : {}), poly });
};
for (const e of ham.elements) {
  if (e.tags?.building) continue;
  if (e.type === 'way' && e.geometry) alanEkle({ ...e.tags, _id: e.id }, e.geometry);
  if (e.type === 'relation' && e.tags?.natural === 'grassland')
    for (const m of e.members || []) if (m.role === 'outer' && m.geometry) alanEkle({ ...e.tags, _id: e.id }, m.geometry);
}

// ---------- istinat duvarları ----------
const duvarlar = [];
for (const e of ham.elements) if (e.type === 'way' && e.tags?.barrier === 'retaining_wall') duvarlar.push({ pts: e.geometry.map(xz) });

// ---------- kapılar ----------
const kampusMerkez = merkezNokta(binalar.map((b) => merkezNokta(b.poly)));
function yolYonu(dugum) {
  for (const w of yolHam) {
    const i = w.geometry.findIndex((p) => Math.abs(p.lat - dugum.lat) < 1e-7 && Math.abs(p.lon - dugum.lon) < 1e-7);
    if (i < 0) continue;
    const a = xz(w.geometry[Math.max(0, i - 1)]), b = xz(w.geometry[Math.min(w.geometry.length - 1, i + 1)]);
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const u = Math.hypot(dx, dz) || 1; dx /= u; dz /= u;
    const [gx, gz] = xz(dugum);
    if (dx * (kampusMerkez[0] - gx) + dz * (kampusMerkez[1] - gz) < 0) { dx = -dx; dz = -dz; }
    return [dx, dz];
  }
  return [1, 0];
}
const kapiDugum = ham.elements.filter((e) => e.type === 'node' && /^(gate|lift_gate)$/.test(e.tags?.barrier || ''));
const gruplar = [];
for (const d of kapiDugum) {
  const [x, z] = xz(d);
  const g = gruplar.find((g) => g.tip === d.tags.barrier && Math.hypot(g.kollar[0][0] - x, g.kollar[0][1] - z) < 12);
  if (g) { g.kollar.push([x, z]); g.dugumler.push(d); } else gruplar.push({ tip: d.tags.barrier, kollar: [[x, z]], dugumler: [d] });
}
gruplar.sort((a, b) => (a.tip === 'lift_gate' ? 0 : 1) - (b.tip === 'lift_gate' ? 0 : 1) || a.kollar[0][0] - b.kollar[0][0]);
const kapilar = gruplar.map((g, i) => {
  const [x, z] = merkezNokta(g.kollar);
  let dx = 0, dz = 0;
  for (const d of g.dugumler) { const y = yolYonu(d); dx += y[0]; dz += y[1]; }
  const u = Math.hypot(dx, dz) || 1;
  return {
    no: i + 1, tip: g.tip === 'lift_gate' ? 'bariyer' : 'kapi', x: r2(x), z: r2(z), ic: [r2(dx / u), r2(dz / u)], kollar: g.kollar,
    lat: +(g.dugumler.reduce((s, d) => s + d.lat, 0) / g.dugumler.length).toFixed(6),
    lon: +(g.dugumler.reduce((s, d) => s + d.lon, 0) / g.dugumler.length).toFixed(6),
    osm: g.dugumler.map((d) => d.id),
  };
});

// Kapı kollarına değen bina = nizamiye yapısı: kutu olarak yükseltilmez, kapı kodla kurulur
for (const kp of kapilar) for (const b of binalar) {
  if (kp.kollar.some(([x, z]) => icinde(x, z, b.poly) || kenaraUzaklik(x, z, b.poly) < 3)) {
    kp.bina = b.id;
    const [ux, uz] = kp.ic;
    const u = b.poly.map(([x, z]) => (x - kp.x) * ux + (z - kp.z) * uz), v = b.poly.map(([x, z]) => (x - kp.x) * uz - (z - kp.z) * ux);
    kp.kutu = { u0: r2(Math.min(...u)), u1: r2(Math.max(...u)), v0: r2(Math.min(...v)), v1: r2(Math.max(...v)) };
    binaBilgi[b.id] = { ad: 'Nizamiye', tur: 'nizamiye', kat: 2, renk: '#e9e4d8', etiket: '' };
    binalarJson.binalar[b.id] = { ...binaBilgi[b.id], ...(eski.binalar?.[b.id] || {}), tur: 'nizamiye' };
  }
}
yazBinalar();

// ---------- duraklar ----------
const duraklar = ham.elements.filter((e) => e.type === 'node' && e.tags?.highway === 'bus_stop').map((e) => { const [x, z] = xz(e); return { x, z }; });

// ---------- penguen noktaları ----------
const serbest = (x, z, bosluk = 3) => binalar.every((b) => !icinde(x, z, b.poly) && kenaraUzaklik(x, z, b.poly) >= bosluk);
function serbestNokta(x, z) {
  for (let r = 0; r < 60; r += 2) for (let a = 0; a < 8; a++) {
    const px = x + Math.cos((a * Math.PI) / 4 + r) * r, pz = z + Math.sin((a * Math.PI) / 4 + r) * r;
    if (serbest(px, pz)) return [r2(px), r2(pz)];
  }
  return [r2(x), r2(z)];
}
const alanBul = (kosul) => alanlar.filter(kosul).map((a) => merkezNokta(a.poly));
const binaGrubu = (re) => merkezNokta(binalar.filter((b) => re.test(binaBilgi[b.id].ad + ' ' + binaBilgi[b.id].etiket)).map((b) => merkezNokta(b.poly)));
const kose = (re, dx, dz) => { const [x, z] = binaGrubu(re); return [x + dx, z + dz]; };
const penguenAday = [
  ...alanBul((a) => a.tur === 'su').sort((a, b) => b[0] - a[0]).slice(0, 1).map(([x, z]) => [x + 8, z + 3]),
  ...alanBul((a) => a.spor === 'american_football'),
  ...alanBul((a) => a.spor === 'tennis'),
  ...alanBul((a) => a.spor === 'basketball').slice(0, 1).map(([x, z]) => [x + 16, z - 20]),
  binaGrubu(/Mavi Yurt/),
  kose(/BORDO/, -6, -28),
  kose(/TURUNCU/, 0, -26),
  kose(/SFL/, 10, 42),
  kose(/DK/, -8, -42),
  kose(/ŞENOL/, -22, 6),
  kose(/SPOR SALONU/, -36, 0),
  kose(/AMF/, 30, -30),
];
const penguenler = [];
for (const [x, z] of penguenAday) {
  const p = serbestNokta(x, z);
  if (penguenler.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 25)) penguenler.push(p);
  if (penguenler.length === 10) break;
}

const cikti = {
  uretim: new Date().toISOString(), kaynak: '© OpenStreetMap katkıda bulunanlar (ODbL)', veriZamani: ham.osm3s?.timestamp_osm_base,
  merkez: ayar.merkez, kx: KX, kz: KZ, sinir: SINIR,
  binalar, yollar, alanlar, duvarlar, kapilar, duraklar, penguenler,
};
fs.writeFileSync(new URL('src/veri/kampus.json', kok), JSON.stringify(cikti));
console.log(`binalar ${binalar.length} (adlı ${Object.values(binaBilgi).filter((b) => b.ad).length}), yol parçası ${yollar.length}, alan ${alanlar.length}, duvar ${duvarlar.length}, kapı ${kapilar.length}, durak ${duraklar.length}, penguen ${penguenler.length}`);
for (const k of kapilar) console.log(`  kapı ${k.no} (${k.tip}) x=${k.x} z=${k.z} iç yön=${k.ic} lat=${k.lat} lon=${k.lon}`);
console.log('  penguenler:', JSON.stringify(penguenler));
console.log('  boyut:', (fs.statSync(new URL('src/veri/kampus.json', kok)).size / 1024).toFixed(0), 'KB');
