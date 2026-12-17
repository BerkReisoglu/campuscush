// Cephe atlası: her hücre bir aks (yatay) x bir kat (düşey). Tümü kodla çizilir; fotoğraf kullanılmaz.
// Gündüz atlası duvar rengiyle (köşe rengi) çarpılır; gece atlası ışıklı pencerelerdir.
import * as THREE from 'three';

export const HUCRE = 256, SUTUN = 8, ATLAS = HUCRE * SUTUN;

export const TUGLA = '#a5482f', BEYAZ = '#f6f3ec', SIVA = '#e7e1d3';

type Ciz = (c: Cizer) => void;

/** Tek hücreye çizen yardımcı: gündüz gerçek renkler, gece yalnızca pencere ışığı */
class Cizer {
  g: CanvasRenderingContext2D; gece: boolean; isikli: boolean; x0 = 0; y0 = 0; tohum = 1;
  constructor(g: CanvasRenderingContext2D, gece: boolean, isikli: boolean) { this.g = g; this.gece = gece; this.isikli = isikli; }
  r() { this.tohum = (this.tohum * 16807) % 2147483647; return this.tohum / 2147483647; }
  /** düz boya (gece çizilmez) */
  b(renk: string, x: number, y: number, w: number, h: number) { if (this.gece) return; this.g.fillStyle = renk; this.g.fillRect(this.x0 + x, this.y0 + y, w, h); }
  zemin(renk = BEYAZ) { this.b(renk, 0, 0, HUCRE, HUCRE); this.b('rgba(120,110,95,0.10)', 0, 0, HUCRE, 3); }
  /** tuğla yüzey: derzli, hafif ton farklı */
  tugla(x: number, y: number, w: number, h: number, renk = TUGLA) {
    if (this.gece) return;
    const g = this.g; g.fillStyle = renk; g.fillRect(this.x0 + x, this.y0 + y, w, h);
    for (let yy = 0; yy < h; yy += 7) {
      const kay = (Math.round((y + yy) / 7) % 2) * 11;
      for (let xx = -kay; xx < w; xx += 22) {
        const t = this.r();
        g.fillStyle = t < 0.33 ? 'rgba(255,220,190,0.10)' : t < 0.66 ? 'rgba(60,20,10,0.12)' : 'rgba(0,0,0,0)';
        const xa = Math.max(0, xx), xb = Math.min(w, xx + 21);
        if (xb > xa) g.fillRect(this.x0 + x + xa, this.y0 + y + yy, xb - xa, Math.min(6, h - yy));
      }
      g.fillStyle = 'rgba(235,215,195,0.30)'; g.fillRect(this.x0 + x, this.y0 + y + yy + 6, w, 1);
    }
    g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(this.x0 + x, this.y0 + y + h - 2, w, 2);
  }
  /** pencere: çerçeve + cam; bolme = düşey kayıt sayısı, vasistas = üstte yatay kayıt oranı (0 yok) */
  cam(x: number, y: number, w: number, h: number, o: { bolme?: number; vasistas?: number; cerceve?: string; renk?: [string, string]; ince?: boolean } = {}) {
    const g = this.g, X = this.x0 + x, Y = this.y0 + y, k = o.ince ? 2 : 4;
    if (this.gece) {
      if (!this.isikli) return;
      const sicak = this.r() < 0.3 ? '#ffe7b3' : '#ffc66d';
      g.fillStyle = sicak; g.fillRect(X + k, Y + k, w - 2 * k, h - 2 * k);
      g.fillStyle = 'rgba(120,60,10,0.35)'; g.fillRect(X + k, Y + h * 0.62, w - 2 * k, h * 0.38 - k);
      g.fillStyle = '#000';
      const n = o.bolme ?? 2; for (let i = 1; i < n; i++) g.fillRect(X + (w * i) / n - 1.5, Y, 3, h);
      return;
    }
    g.fillStyle = o.cerceve ?? '#fbfaf6'; g.fillRect(X, Y, w, h);
    const [ust, alt] = o.renk ?? ['#7d9bae', '#4d6578'];
    const gr = g.createLinearGradient(0, Y, 0, Y + h); gr.addColorStop(0, ust); gr.addColorStop(1, alt);
    g.fillStyle = gr; g.fillRect(X + k, Y + k, w - 2 * k, h - 2 * k);
    // yansıma + perde
    g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.moveTo(X + k, Y + k); g.lineTo(X + w * 0.45, Y + k); g.lineTo(X + w * 0.2, Y + h - k); g.lineTo(X + k, Y + h - k); g.fill();
    if (this.isikli) { g.fillStyle = 'rgba(236,232,220,0.5)'; g.fillRect(X + k, Y + k, w - 2 * k, (h - 2 * k) * (0.2 + this.r() * 0.25)); }
    g.fillStyle = o.cerceve ?? '#fbfaf6';
    const n = o.bolme ?? 2; for (let i = 1; i < n; i++) g.fillRect(X + (w * i) / n - k / 2, Y, k, h);
    if (o.vasistas) g.fillRect(X, Y + h * o.vasistas - k / 2, w, k);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X, Y + h, w, 3); // denizlik gölgesi
  }
  daire(x: number, y: number, r: number) {
    const g = this.g, X = this.x0 + x, Y = this.y0 + y;
    if (this.gece) { if (this.isikli) { g.fillStyle = '#ffc66d'; g.beginPath(); g.arc(X, Y, r - 5, 0, 7); g.fill(); } return; }
    g.fillStyle = '#d9d5cb'; g.beginPath(); g.arc(X, Y, r + 3, 0, 7); g.fill();
    g.fillStyle = '#fbfaf6'; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill();
    const gr = g.createLinearGradient(0, Y - r, 0, Y + r); gr.addColorStop(0, '#7d9bae'); gr.addColorStop(1, '#4d6578');
    g.fillStyle = gr; g.beginPath(); g.arc(X, Y, r - 5, 0, 7); g.fill();
    g.fillStyle = '#fbfaf6'; g.fillRect(X - 1.5, Y - r, 3, 2 * r); g.fillRect(X - r, Y - 1.5, 2 * r, 3);
  }
  baklava(x: number, y: number, r: number) {
    const g = this.g, X = this.x0 + x, Y = this.y0 + y;
    const yol = (q: number) => { g.beginPath(); g.moveTo(X, Y - q); g.lineTo(X + q * 0.8, Y); g.lineTo(X, Y + q); g.lineTo(X - q * 0.8, Y); g.closePath(); g.fill(); };
    if (this.gece) { if (this.isikli) { g.fillStyle = '#ffc66d'; yol(r - 6); } return; }
    g.fillStyle = '#fbfaf6'; yol(r); g.fillStyle = '#6c8a9d'; yol(r - 6);
    g.fillStyle = '#fbfaf6'; g.fillRect(X - 1.5, Y - r, 3, 2 * r); g.fillRect(X - r, Y - 1.5, 2 * r, 3);
  }
}

const H = HUCRE;
/** Stil adı -> çizim. Ölçek: 256 px = bir kat (3,3 m) */
const STILLER: Record<string, Ciz> = {
  duz: (c) => { c.zemin(); },
  siva: (c) => { c.zemin(SIVA); c.b('rgba(120,110,95,0.10)', 0, 128, H, 2); },
  tugla: (c) => { c.zemin(); c.tugla(0, 0, H, H); },
  // akademik: pencere bandı + altında tuğla dolgu (kolonlar geometri)
  bant: (c) => {
    c.zemin(); c.cam(8, 16, H - 16, 112, { bolme: 3, vasistas: 0.36 });
    c.b('#fdfcf8', 0, 132, H, 10); c.tugla(8, 144, H - 16, 92); c.b('#fdfcf8', 0, 238, H, 18);
  },
  bantZemin: (c) => {
    c.zemin(); c.cam(8, 14, H - 16, 150, { bolme: 3, vasistas: 0.28 });
    c.b('#fdfcf8', 0, 168, H, 10); c.tugla(8, 180, H - 16, 76);
  },
  // DK: ikiz pencere, arada beyaz pano, altında derin tuğla
  dk: (c) => {
    c.zemin(); c.b('#fdfcf8', 0, 0, H, 12);
    c.cam(14, 16, 96, 92, { bolme: 2, vasistas: 0.3 }); c.cam(146, 16, 96, 92, { bolme: 2, vasistas: 0.3 });
    c.b('#f3f0e8', 112, 20, 32, 86); c.b('#fdfcf8', 6, 110, H - 12, 10); c.tugla(6, 120, H - 12, 136);
  },
  dkZemin: (c) => {
    c.zemin(); c.tugla(0, 0, H, 232); c.b('#e9e5db', 0, 232, H, 24);
    c.b('#fbfaf6', 86, 60, 84, 120); c.cam(96, 70, 64, 56, { bolme: 1, ince: true }); c.cam(100, 134, 56, 38, { bolme: 1, ince: true });
  },
  lomboz: (c) => { c.zemin(); c.daire(128, 118, 46); c.b('rgba(120,110,95,0.12)', 0, 200, H, 3); },
  // yurt: tek pencere + altında küçük tuğla pano
  yurt: (c) => { c.zemin(); c.cam(76, 44, 104, 112, { bolme: 2, vasistas: 0.3 }); c.tugla(76, 164, 104, 50); },
  yurtBalkon: (c) => {
    c.zemin(); c.tugla(44, 30, 28, 196); c.tugla(184, 30, 28, 196); c.cam(74, 34, 108, 190, { bolme: 2, vasistas: 0.22 });
    if (!c.gece) { const g = c.g; g.fillStyle = '#e8e8e6'; g.fillRect(c.x0 + 60, c.y0 + 150, 136, 4); g.fillRect(c.x0 + 60, c.y0 + 222, 136, 5); for (let i = 0; i <= 12; i++) g.fillRect(c.x0 + 60 + i * 11.2, c.y0 + 150, 2, 74); }
  },
  yurtTugla: (c) => { c.zemin(); c.tugla(0, 28, H, 228); c.b('#fdfcf8', 0, 18, H, 10); c.b('#fbfaf6', 68, 46, 120, 126); c.cam(76, 52, 104, 112, { bolme: 2, vasistas: 0.3 }); },
  yurtCumba: (c) => { c.zemin(); c.tugla(40, 150, 176, 70); c.cam(48, 36, 76, 112, { bolme: 1, vasistas: 0.3 }); c.cam(132, 36, 76, 112, { bolme: 1, vasistas: 0.3 }); },
  // giydirme cam cephe
  cam: (c) => {
    c.zemin('#eef0ee'); const r: [string, string] = ['#9fbcc4', '#6f95a2'];
    c.cam(0, 0, 128, 128, { bolme: 1, renk: r, ince: true }); c.cam(128, 0, 128, 128, { bolme: 1, renk: r, ince: true });
    c.cam(0, 128, 128, 128, { bolme: 1, renk: r, ince: true }); c.cam(128, 128, 128, 128, { bolme: 1, renk: r, ince: true });
  },
  camKoyu: (c) => {
    c.zemin('#3a4046'); const r: [string, string] = ['#72828c', '#4a565f'];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) c.cam(i * 128, j * 128, 128, 128, { bolme: 1, renk: r, cerceve: '#2f3438', ince: true });
  },
  camBlok: (c) => {
    c.zemin();
    if (c.gece) { if (c.isikli) { c.g.fillStyle = '#b9a57a'; c.g.fillRect(c.x0 + 24, c.y0 + 20, 208, 216); } return; }
    c.b('#dfe6e6', 24, 20, 208, 216);
    for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) c.b((i + j) % 2 ? '#b9cdd2' : '#c8d8db', 26 + i * 16, 22 + j * 16.4, 13, 13.4);
  },
  // SFL uç bölmeleri: tuğla üstünde beyaz ızgaralı pencere
  tuglaIzgara: (c) => { c.zemin(); c.tugla(0, 0, H, H); c.b('#fbfaf6', 60, 28, 136, 200); c.cam(66, 34, 124, 188, { bolme: 3, vasistas: 0.5 }); c.b('#fbfaf6', 66, 94, 124, 4); c.b('#fbfaf6', 66, 160, 124, 4); },
  // merdiven kulesi: sıva üstünde tuğla şerit ve baklava pencere
  baklava: (c) => { c.zemin(SIVA); c.b('#fbfaf6', 86, 0, 84, H); c.tugla(92, 0, 72, H); c.baklava(128, 128, 44); },
  baklavaTek: (c) => { c.zemin(SIVA); c.baklava(128, 128, 56); },
  kapi: (c) => {
    c.zemin(); c.b('#fbfaf6', 30, 44, 196, 212);
    c.cam(38, 52, 180, 44, { bolme: 4, ince: true }); c.cam(38, 100, 44, 156, { bolme: 1, ince: true }); c.cam(174, 100, 44, 156, { bolme: 1, ince: true });
    c.cam(86, 100, 42, 156, { bolme: 1 }); c.cam(128, 100, 42, 156, { bolme: 1 });
    c.b('#8a8f92', 122, 170, 4, 30); c.b('#8a8f92', 130, 170, 4, 30);
  },
  // sosyal merkez: beyaz kolonlar arası camlı ön, üstte tuğla kuşak
  dukkan: (c) => { c.zemin(); c.tugla(0, 0, H, 40); c.b('#fdfcf8', 0, 40, H, 8); c.cam(14, 52, H - 28, 204, { bolme: 3, vasistas: 0.2 }); },
  kafe: (c) => {
    c.zemin('#33393d'); const r: [string, string] = ['#8aa3aa', '#5d7780'];
    c.cam(4, 24, 124, 232, { bolme: 1, renk: r, cerceve: '#2b3033', ince: true, vasistas: 0.28 }); c.cam(128, 24, 124, 232, { bolme: 1, renk: r, cerceve: '#2b3033', ince: true, vasistas: 0.28 });
  },
  diger: (c) => { c.zemin(); c.cam(72, 52, 112, 110, { bolme: 2 }); },
  digerTugla: (c) => { c.zemin(); c.cam(72, 44, 112, 110, { bolme: 2 }); c.tugla(72, 162, 112, 52); },
};
const PENCERESIZ = new Set(['duz', 'siva', 'tugla']);

export type Atlas = { gunduz: THREE.CanvasTexture; gece: THREE.CanvasTexture; hucre: (stil: string, secim: number) => [number, number, number, number] };

let onbellek: Atlas | null = null;
export function cepheAtlasi(): Atlas {
  if (onbellek) return onbellek;
  const yer = new Map<string, number[]>();
  let sira = 0;
  const tuval = (boy: number) => { const c = document.createElement('canvas'); c.width = c.height = boy; return c; };
  const cg = tuval(ATLAS), cn = tuval(ATLAS / 2);
  const gg = cg.getContext('2d')!, gn = cn.getContext('2d')!;
  gg.fillStyle = BEYAZ; gg.fillRect(0, 0, ATLAS, ATLAS);
  gn.fillStyle = '#000'; gn.fillRect(0, 0, ATLAS / 2, ATLAS / 2);
  gn.scale(0.5, 0.5);
  for (const [ad, ciz] of Object.entries(STILLER)) {
    const adet = PENCERESIZ.has(ad) ? 1 : 3; // 0, 1: gece ışıklı; 2: karanlık
    const liste: number[] = [];
    for (let v = 0; v < adet; v++) {
      const no = sira++, x0 = (no % SUTUN) * HUCRE, y0 = Math.floor(no / SUTUN) * HUCRE;
      for (const [g, gece] of [[gg, false], [gn, true]] as const) {
        const c = new Cizer(g, gece, v < 2 && adet > 1);
        c.x0 = x0; c.y0 = y0; c.tohum = 97 + no * 131;
        g.save(); g.beginPath(); g.rect(x0, y0, HUCRE, HUCRE); g.clip(); ciz(c); g.restore();
      }
      liste.push(no);
    }
    yer.set(ad, liste);
  }
  if (sira > SUTUN * SUTUN) console.warn('cephe atlası doldu', sira);
  const doku = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const pay = 1.5 / ATLAS;
  onbellek = {
    gunduz: doku(cg), gece: doku(cn),
    /** [u0, vAlt, u1, vÜst] */
    hucre: (stil, secim) => {
      const l = yer.get(stil) ?? yer.get('duz')!;
      const no = l[l.length === 1 ? 0 : secim % l.length];
      const x = no % SUTUN, y = Math.floor(no / SUTUN);
      return [x / SUTUN + pay, 1 - (y + 1) / SUTUN + pay, (x + 1) / SUTUN - pay, 1 - y / SUTUN - pay];
    },
  };
  return onbellek;
}
export const stilVar = (ad: string) => ad in STILLER;
