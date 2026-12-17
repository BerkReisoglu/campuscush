// Campus Rush fizik, şerit değiştirme, çarpışma, puanlama, girdi ve üçüncü şahıs koşu kamerası
import * as THREE from 'three';
import { enIyiKaydet, oyun, useArayuz } from '../durum';
import { yuk } from '../arazi';
import { PARKUR_UZUNLUK, parkurNokta, SERIT_ARALIK, type ParkurNokta } from './parkur';
import { engelSeritKonum, kosuYonetici } from './kosuEngeller';
import { basildi, tus } from './girdi';
import { adimSesi, altinSesi, basarisizSesi, kaymaSesi, seritSesi, turSesi, ziplaSesi } from './ses';

export type KosuEylem = 'sol' | 'sag' | 'zipla' | 'egil';

// Altın ve çarpma parçacıkları için sabit havuz (kare başına yeni nesne yok)
export interface Parcack {
  aktif: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yasam: number;
  maksYasam: number;
  renk: number; // 0: altın, 1: mercan/kıvılcım
}
export const PARCACIK_SAYI = 48;
export const parcaciklar: Parcack[] = Array.from({ length: PARCACIK_SAYI }, () => ({
  aktif: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yasam: 0, maksYasam: 0.4, renk: 0,
}));
let parcacikImlec = 0;

export function parcacikPatlat(x: number, y: number, z: number, renk: number, adet: number) {
  for (let i = 0; i < adet; i++) {
    const p = parcaciklar[parcacikImlec];
    parcacikImlec = (parcacikImlec + 1) % PARCACIK_SAYI;
    const aci = (Math.PI * 2 * i) / adet + Math.random() * 0.5;
    const h = 1.6 + Math.random() * 2.8;
    p.aktif = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = Math.cos(aci) * h;
    p.vy = 2.4 + Math.random() * 3.5;
    p.vz = Math.sin(aci) * h;
    p.yasam = 0;
    p.maksYasam = 0.34 + Math.random() * 0.18;
    p.renk = renk;
  }
}

const pNokta: ParkurNokta = { x: 0, z: 0, y: 0, tx: 0, tz: 1, nx: -1, nz: 0, yon: 0, donus: 0 };
const pIleri: ParkurNokta = { x: 0, z: 0, y: 0, tx: 0, tz: 1, nx: -1, nz: 0, yon: 0, donus: 0 };
const tmpPos = new THREE.Vector3();
const tmpBak = new THREE.Vector3();

let adimSayac = 0;
let hudSayac = 0;

const aciFark = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const yaklas = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, t);

export function kosuSifirla(baslatHemen = true) {
  if (typeof document !== 'undefined') (document.activeElement as HTMLElement | null)?.blur?.();
  const k = oyun.kosu;
  const o = oyun.oyuncu;
  parkurNokta(0, 0, pNokta);

  Object.assign(k, {
    s: 0,
    toplamMesafe: 0,
    serit: 0 as -1 | 0 | 1,
    seritX: 0,
    y: 0,
    vy: 0,
    yerde: true,
    egilmeT: 0,
    hiz: 13.5,
    skor: 0,
    altin: 0,
    tur: 1,
    ziplaTamponT: 0,
    egilTamponT: 0,
    kameraYaw: pNokta.yon,
    kameraY: pNokta.y,
    kameraIlk: false,
    sarsinti: 0,
    carpti: false,
  });

  Object.assign(o, {
    x: pNokta.x,
    z: pNokta.z,
    y: 0,
    zy: pNokta.y,
    vy: 0,
    yon: pNokta.yon,
    hiz: k.hiz,
    yerde: true,
    anim: baslatHemen ? 'sprint' : 'idle',
    animHiz: baslatHemen ? 1.35 : 1,
    gorunur: true,
    egimZ: 0,
    olcekY: 1,
  });

  for (const p of parcaciklar) p.aktif = false;
  kosuYonetici.sifirla();
  kosuYonetici.guncelle(0, k.hiz);

  const A = useArayuz.getState();
  A.ayarla({
    kosuDurum: baslatHemen ? 'kosuyor' : 'hazir',
    kosuSkor: 0,
    kosuMesafe: 0,
    kosuAltin: 0,
    kosuHiz: Math.round(k.hiz * 3.6),
    kosuTur: 1,
    kosuYeniRekor: false,
    kosuOlumNedeni: '',
    kosuYenidenSayac: A.kosuYenidenSayac + 1,
    arabada: false,
    buyukHarita: false,
    foto: false,
    yardim: false,
  });
}

export function kosuEylem(eylem: KosuEylem) {
  const A = useArayuz.getState();
  if (A.faz !== 'oyun' || A.mod !== 'kosu' || A.kosuDurum !== 'kosuyor') return;
  const k = oyun.kosu;
  if (eylem === 'sol') {
    if (k.serit > -1) {
      k.serit = (k.serit - 1) as -1 | 0 | 1;
      seritSesi();
    }
  } else if (eylem === 'sag') {
    if (k.serit < 1) {
      k.serit = (k.serit + 1) as -1 | 0 | 1;
      seritSesi();
    }
  } else if (eylem === 'zipla') {
    k.ziplaTamponT = 0.14;
  } else if (eylem === 'egil') {
    k.egilTamponT = 0.16;
    if (!k.yerde) {
      k.vy = Math.min(k.vy, -24);
    }
  }
}

export function kosuGuncelle(dt: number) {
  const A = useArayuz.getState();
  const k = oyun.kosu;
  const o = oyun.oyuncu;

  // Parçacıkları her zaman güncelle (oyun bitişinde de dağılsınlar)
  for (let i = 0; i < PARCACIK_SAYI; i++) {
    const p = parcaciklar[i];
    if (!p.aktif) continue;
    p.yasam += dt;
    if (p.yasam >= p.maksYasam) { p.aktif = false; continue; }
    p.vy -= 14 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
  }

  if (k.sarsinti > 0) k.sarsinti = Math.max(0, k.sarsinti - dt * 2.8);

  if (A.kosuDurum === 'duraklatildi') {
    o.anim = 'idle';
    o.animHiz = 1;
    return;
  }

  if (A.kosuDurum === 'bitti') {
    o.anim = 'emote-no';
    o.animHiz = 1.1;
    o.egimZ = yaklas(o.egimZ, 0, dt * 8);
    o.olcekY = yaklas(o.olcekY, 1, dt * 8);
    return;
  }

  if (A.kosuDurum === 'hazir') {
    o.anim = 'idle';
    o.animHiz = 1;
    return;
  }

  // ----- Girdi (Klavye) -----
  if (basildi('ArrowLeft') || basildi('KeyA')) kosuEylem('sol');
  if (basildi('ArrowRight') || basildi('KeyD')) kosuEylem('sag');
  if (basildi('Space') || basildi('ArrowUp') || basildi('KeyW')) kosuEylem('zipla');
  if (basildi('ArrowDown') || basildi('KeyS')) kosuEylem('egil');

  if (k.ziplaTamponT > 0) k.ziplaTamponT -= dt;
  if (k.egilTamponT > 0) k.egilTamponT -= dt;

  // ----- İlerleme ve hızlanma -----
  // Başlangıç 13.5 m/s -> mesafe arttıkça kademeli olarak 28.5 m/s'ye yaklaşır
  const hedefHiz = 13.5 + 15.0 * (1 - Math.exp(-k.toplamMesafe / 1900));
  k.hiz = yaklas(k.hiz, hedefHiz, dt * 1.4);
  k.toplamMesafe += k.hiz * dt;
  k.s = k.toplamMesafe % PARKUR_UZUNLUK;

  const yeniTur = Math.floor(k.toplamMesafe / PARKUR_UZUNLUK) + 1;
  if (yeniTur > k.tur) {
    k.tur = yeniTur;
    turSesi();
    A.afisGoster({ tur: 'bilgi', ust: 'CAMPUS RUSH', baslik: `${yeniTur}. TUR`, alt: 'Hız artıyor!' }, 2000);
  }

  // ----- Şerit geçişi -----
  const hedefSeritX = k.serit * SERIT_ARALIK;
  const oncekiSeritX = k.seritX;
  k.seritX = yaklas(k.seritX, hedefSeritX, dt * 16);
  const yanalHiz = (k.seritX - oncekiSeritX) / Math.max(0.001, dt);

  // ----- Zıplama & Eğilme / Kayma -----
  if (k.yerde && k.ziplaTamponT > 0) {
    k.vy = 11.4;
    k.yerde = false;
    k.egilmeT = 0;
    k.ziplaTamponT = 0;
    ziplaSesi();
  }

  if (k.yerde && (k.egilTamponT > 0 || tus('ArrowDown', 'KeyS')) && k.egilmeT <= 0.1) {
    k.egilmeT = 0.68;
    k.egilTamponT = 0;
    kaymaSesi();
  }

  if (!k.yerde) {
    k.vy -= 32 * dt;
    k.y += k.vy * dt;
    if (k.y <= 0) {
      k.y = 0;
      k.vy = 0;
      k.yerde = true;
      if (k.egilTamponT > 0 || tus('ArrowDown', 'KeyS')) {
        k.egilmeT = 0.68;
        k.egilTamponT = 0;
        kaymaSesi();
      }
    }
  }

  if (k.egilmeT > 0) k.egilmeT = Math.max(0, k.egilmeT - dt);

  // ----- Pist konumu & Karakter senkronizasyonu -----
  parkurNokta(k.s, k.seritX, pNokta);
  o.x = pNokta.x;
  o.z = pNokta.z;
  o.zy = pNokta.y;
  o.y = k.y;
  o.yerde = k.yerde;
  o.hiz = k.hiz;
  o.gorunur = true;
  // Karakter hafifçe şerit değişimine doğru yatar
  o.yon = pNokta.yon - Math.max(-0.35, Math.min(0.35, yanalHiz * 0.032));
  o.egimZ = yaklas(o.egimZ, Math.max(-0.26, Math.min(0.26, -yanalHiz * 0.028)), dt * 14);
  o.olcekY = yaklas(o.olcekY, k.egilmeT > 0 ? 0.64 : 1, dt * 18);

  if (!k.yerde) {
    o.anim = k.vy > 0 ? 'jump' : 'fall';
    o.animHiz = 1.2;
  } else if (k.egilmeT > 0) {
    o.anim = 'crouch';
    o.animHiz = 1.2;
  } else {
    o.anim = 'sprint';
    o.animHiz = 1.15 + (k.hiz - 13.5) * 0.045;
    adimSayac += k.hiz * dt;
    if (adimSayac > 2.3) {
      adimSayac = 0;
      adimSesi(true);
    }
  }

  // ----- Prosedürel engel & altın akışı -----
  kosuYonetici.guncelle(k.toplamMesafe, k.hiz);

  // Altın toplama
  for (let i = 0; i < kosuYonetici.altinlar.length; i++) {
    const a = kosuYonetici.altinlar[i];
    if (a.toplandi) continue;
    const dz = Math.abs(k.toplamMesafe - a.dist);
    if (dz > 1.25) {
      if (a.dist > k.toplamMesafe + 4) break;
      continue;
    }
    const dx = Math.abs(k.seritX - a.serit * SERIT_ARALIK);
    const dy = Math.abs((k.y + 0.75) - a.y);
    if (dx < 1.05 && dy < 1.15) {
      a.toplandi = true;
      k.altin += 1;
      k.skor += 15 + (k.tur - 1) * 5;
      altinSesi();
      parkurNokta(a.dist, a.serit * SERIT_ARALIK, pIleri);
      parcacikPatlat(pIleri.x, pIleri.y + a.y, pIleri.z, 0, 8);
    }
  }

  // Engel çarpışma testi
  const oyuncuAlt = k.y;
  const oyuncuUst = k.y + (k.egilmeT > 0 ? 0.82 : 1.68);
  const zaman = oyun.zaman;
  for (let i = 0; i < kosuYonetici.engeller.length; i++) {
    const e = kosuYonetici.engeller[i];
    const dz = Math.abs(k.toplamMesafe - e.dist);
    if (dz > e.yarimUz + 0.34) {
      if (e.dist > k.toplamMesafe + 8) break;
      continue;
    }
    const ex = engelSeritKonum(e, zaman);
    const dx = Math.abs(k.seritX - ex);
    if (dx < e.yarimGen + 0.30 && oyuncuUst > e.altY + 0.06 && oyuncuAlt < e.ustY - 0.08) {
      // Çarpışma!
      k.carpti = true;
      k.sarsinti = 1.0;
      basarisizSesi();
      parcacikPatlat(o.x, o.zy + 1.0, o.z, 1, 18);
      const sonSkor = Math.floor(k.skor);
      const yeniRekor = sonSkor > A.kosuEnIyiSkor;
      const enIyi = yeniRekor ? sonSkor : A.kosuEnIyiSkor;
      if (yeniRekor) enIyiKaydet(enIyi);
      A.ayarla({
        kosuDurum: 'bitti',
        kosuSkor: sonSkor,
        kosuMesafe: Math.floor(k.toplamMesafe),
        kosuAltin: k.altin,
        kosuHiz: Math.round(k.hiz * 3.6),
        kosuEnIyiSkor: enIyi,
        kosuYeniRekor: yeniRekor,
        kosuTur: k.tur,
        kosuOlumNedeni: e.ad,
      });
      return;
    }
  }

  // ----- Skor & Arayüz senkronizasyonu (15 Hz yeterli, sıfır React darboğazı) -----
  k.skor += k.hiz * dt * (1 + (k.tur - 1) * 0.25);
  hudSayac += dt;
  if (hudSayac >= 0.07) {
    hudSayac = 0;
    const sonSkor = Math.floor(k.skor);
    const enIyi = Math.max(A.kosuEnIyiSkor, sonSkor);
    A.ayarla({
      kosuSkor: sonSkor,
      kosuMesafe: Math.floor(k.toplamMesafe),
      kosuAltin: k.altin,
      kosuHiz: Math.round(k.hiz * 3.6),
      kosuTur: k.tur,
      kosuEnIyiSkor: enIyi,
    });
  }
}

export function kosuKameraGuncelle(kam: THREE.PerspectiveCamera, dt: number) {
  const k = oyun.kosu;
  const o = oyun.oyuncu;

  // Pistte ileriye bakış: keskin dönüşlerde kameranın önceden yumuşakça hizalanmasını sağlar
  const bakIleri = Math.min(16, 7.5 + k.hiz * 0.32);
  parkurNokta(k.s + bakIleri, k.seritX * 0.35, pIleri);

  const hedefYaw = Math.atan2(pIleri.x - o.x, pIleri.z - o.z);
  if (!k.kameraIlk) {
    k.kameraYaw = hedefYaw;
    k.kameraY = o.zy;
    k.kameraIlk = true;
  } else {
    k.kameraYaw += aciFark(k.kameraYaw, hedefYaw) * Math.min(1, dt * 6.5);
    k.kameraY = yaklas(k.kameraY, o.zy, dt * 8.5);
  }

  const s = Math.sin(k.kameraYaw);
  const c = Math.cos(k.kameraYaw);
  const mesafe = 6.9 + Math.max(0, k.hiz - 13.5) * 0.08;
  const yukseklik = 3.75 + k.y * 0.42;

  let cx = o.x - s * mesafe;
  let cz = o.z - c * mesafe;
  let cy = k.kameraY + yukseklik;

  // Arazi kameranın içine girmesin
  const zeminY = yuk(cx, cz);
  if (cy < zeminY + 0.85) cy = zeminY + 0.85;

  // Çarpışma anında hafif arcade kamera sarsıntısı
  if (k.sarsinti > 0.01) {
    const g = k.sarsinti * 0.28;
    cx += (Math.random() - 0.5) * g;
    cy += (Math.random() - 0.5) * g;
    cz += (Math.random() - 0.5) * g;
  }

  tmpPos.set(cx, cy, cz);
  tmpBak.set(
    o.x + s * 6.5,
    k.kameraY + 1.65 + k.y * 0.35,
    o.z + c * 6.5,
  );

  kam.position.copy(tmpPos);
  kam.lookAt(tmpBak);

  // Yüksek hız hissi için dinamik görüş açısı (FOV)
  const hedefFov = 62 + Math.min(11, Math.max(0, k.hiz - 13.5) * 0.72);
  if (Math.abs(kam.fov - hedefFov) > 0.05) {
    kam.fov = yaklas(kam.fov, hedefFov, dt * 4);
    kam.updateProjectionMatrix();
  }

  // Radar için kamera yaw senkronizasyonu (istersen açık kalsa bile doğru gösterir)
  oyun.kamera.yaw = k.kameraYaw;
}
