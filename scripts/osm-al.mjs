// Kampüs verisini Overpass'tan indirir -> data/osm-raw.json
import fs from 'node:fs';
const ayar = JSON.parse(fs.readFileSync(new URL('../ayarlar.json', import.meta.url)));
const k = ayar.kutu;
const kutu = `(${k.guney},${k.bati},${k.kuzey},${k.dogu})`;
const anahtarlar = ['"building"', '"highway"', '"barrier"', '"amenity"="parking"', '"leisure"', '"natural"', '"landuse"'];
const sorgu = `[out:json][timeout:90];(${anahtarlar.map((a) => `nwr[${a}]${kutu};`).join('')});out tags geom;`;
const aynalar = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];
for (const url of aynalar) {
  try {
    console.log('deneniyor:', url);
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'kampus-demo/1.0' },
      body: 'data=' + encodeURIComponent(sorgu),
      signal: AbortSignal.timeout(120000),
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const metin = await r.text();
    const veri = JSON.parse(metin);
    if (!veri.elements?.length) throw new Error('boş yanıt');
    fs.writeFileSync(new URL('../data/osm-raw.json', import.meta.url), metin);
    console.log('tamam:', veri.elements.length, 'öğe -> data/osm-raw.json');
    process.exit(0);
  } catch (e) {
    console.log('  olmadı:', e.message);
  }
}
console.error('Hiçbir ayna yanıt vermedi. isik-kampus-osm.json dosyasını data/osm-raw.json olarak kopyalayın.');
process.exit(1);
