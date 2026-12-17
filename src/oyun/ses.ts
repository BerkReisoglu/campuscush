// Sesler: hepsi WebAudio ile kodla üretilir (indirilmiş ses dosyası yok)
let ctx: AudioContext | null = null;
let ana: GainNode;
let gurultu: AudioBuffer;
let motorOsc: OscillatorNode, motorGain: GainNode, motorFiltre: BiquadFilterNode;
let ruzgarGain: GainNode;
let acik = true;
let gece = false;
let kusZaman: ReturnType<typeof setTimeout>;

export function sesBaslat() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new AudioContext();
  } catch { return; }
  ana = ctx.createGain(); ana.gain.value = 0.55; ana.connect(ctx.destination);
  gurultu = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = gurultu.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // rüzgâr: süzülmüş gürültü, yavaşça dalgalanır
  const k = ctx.createBufferSource(); k.buffer = gurultu; k.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.4;
  ruzgarGain = ctx.createGain(); ruzgarGain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoG = ctx.createGain(); lfoG.gain.value = 0.025;
  lfo.connect(lfoG).connect(ruzgarGain.gain);
  k.connect(f).connect(ruzgarGain).connect(ana);
  k.start(); lfo.start();
  // motor
  motorOsc = ctx.createOscillator(); motorOsc.type = 'sawtooth'; motorOsc.frequency.value = 50;
  motorFiltre = ctx.createBiquadFilter(); motorFiltre.type = 'lowpass'; motorFiltre.frequency.value = 380;
  motorGain = ctx.createGain(); motorGain.gain.value = 0;
  motorOsc.connect(motorFiltre).connect(motorGain).connect(ana);
  motorOsc.start();
  kusPlanla();
}
export const sesAcik = () => acik;
export function sesAcKapat() {
  acik = !acik;
  if (ctx) ana.gain.setTargetAtTime(acik ? 0.55 : 0, ctx.currentTime, 0.05);
  return acik;
}
export const sesGece = (g: boolean) => { gece = g; };

function nota(frekans: number, bas: number, sure: number, guc: number, tur: OscillatorType = 'sine', bitis?: number) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + bas;
  o.type = tur; o.frequency.setValueAtTime(frekans, t);
  if (bitis) o.frequency.exponentialRampToValueAtTime(bitis, t + sure);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(guc, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  o.connect(g).connect(ana); o.start(t); o.stop(t + sure + 0.05);
}
function kusPlanla() {
  clearTimeout(kusZaman);
  kusZaman = setTimeout(() => {
    if (ctx && acik && ctx.state === 'running') {
      if (gece) { for (let i = 0; i < 14; i++) nota(4300 + Math.random() * 60, i * 0.055, 0.03, 0.012, 'sine'); }
      else { const n = 2 + Math.floor(Math.random() * 4), f = 2300 + Math.random() * 1500; for (let i = 0; i < n; i++) nota(f, i * 0.13, 0.09, 0.022, 'sine', f * (1.15 + Math.random() * 0.3)); }
    }
    kusPlanla();
  }, 2500 + Math.random() * (gece ? 2500 : 6000));
}
export function adimSesi(kosu: boolean) {
  if (!ctx) return;
  const k = ctx.createBufferSource(); k.buffer = gurultu;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700 + Math.random() * 500; f.Q.value = 1.2;
  const g = ctx.createGain(), t = ctx.currentTime;
  g.gain.setValueAtTime(kosu ? 0.16 : 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  k.connect(f).connect(g).connect(ana); k.start(t, Math.random() * 1.5, 0.1);
}
export function motorGuncelle(arabada: boolean, hiz: number) {
  if (!ctx) return;
  const h = Math.abs(hiz), t = ctx.currentTime;
  motorOsc.frequency.setTargetAtTime(46 + h * 6.5, t, 0.08);
  motorFiltre.frequency.setTargetAtTime(320 + h * 32, t, 0.1);
  motorGain.gain.setTargetAtTime(arabada ? 0.045 + Math.min(0.05, h * 0.003) : 0, t, 0.15);
}
export const toplamaSesi = () => { nota(988, 0, 0.12, 0.09, 'triangle'); nota(1480, 0.09, 0.22, 0.09, 'triangle'); };
export const basariSesi = () => { [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, i * 0.11, 0.38, 0.1, 'triangle')); nota(1047, 0.62, 0.9, 0.07, 'sine'); };
export const basarisizSesi = () => { nota(392, 0, 0.3, 0.1, 'triangle'); nota(294, 0.25, 0.6, 0.1, 'triangle'); };
export const baslaSesi = () => { nota(440, 0, 0.14, 0.08, 'square'); nota(660, 0.14, 0.3, 0.08, 'square'); };
export const kapiSesi = () => { nota(180, 0, 0.25, 0.05, 'sawtooth', 240); };
export const hopSesi = () => { nota(520, 0, 0.14, 0.05, 'sine', 820); };
export const altinSesi = () => { nota(1175, 0, 0.07, 0.075, 'triangle'); nota(1568, 0.055, 0.13, 0.075, 'triangle'); };
export const ziplaSesi = () => { nota(320, 0, 0.13, 0.055, 'sine', 640); };
export const kaymaSesi = () => {
  if (!ctx) return;
  const k = ctx.createBufferSource(); k.buffer = gurultu;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(1100, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(350, ctx.currentTime + 0.18); f.Q.value = 1.4;
  const g = ctx.createGain(), t = ctx.currentTime;
  g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  k.connect(f).connect(g).connect(ana); k.start(t, Math.random() * 1.2, 0.2);
};
export const seritSesi = () => { nota(420, 0, 0.06, 0.025, 'sine', 540); };
export const turSesi = () => { [587, 740, 880, 1175].forEach((f, i) => nota(f, i * 0.08, 0.24, 0.08, 'triangle')); };
