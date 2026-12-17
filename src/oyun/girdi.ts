// Klavye ve fare girdisi
import { useArayuz } from '../durum';

const basili = new Set<string>();
const birKez = new Set<string>();
export const fare = { dx: 0, dy: 0, teker: 0, sonHareket: -10 };

export const tus = (...kodlar: string[]) => kodlar.some((k) => basili.has(k));
/** Bu karede basıldı mı (tüketir) */
export const basildi = (kod: string) => birKez.delete(kod);
export const herhangiTus = { sayac: 0 };

let kuruldu = false;
export function girdiKur(tuval: HTMLElement) {
  if (kuruldu) return;
  kuruldu = true;
  const oyunTuslari = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyF', 'KeyM', 'KeyN', 'KeyP', 'KeyH', 'KeyG', 'KeyR', 'KeyE', 'Tab']);
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (oyunTuslari.has(e.code)) e.preventDefault();
    if (!e.repeat) { birKez.add(e.code); herhangiTus.sayac++; }
    basili.add(e.code);
  });
  window.addEventListener('keyup', (e) => basili.delete(e.code));
  window.addEventListener('blur', () => basili.clear());
  document.addEventListener('visibilitychange', () => basili.clear());
  let surukle = false;
  tuval.addEventListener('mousedown', () => {
    const A = useArayuz.getState();
    if (A.mod !== 'kesif' || A.faz !== 'oyun' || A.buyukHarita) return;
    surukle = true;
    if (document.pointerLockElement !== tuval) tuval.requestPointerLock?.()?.catch?.(() => {});
  });
  window.addEventListener('mouseup', () => (surukle = false));
  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === tuval || surukle) {
      fare.dx += e.movementX; fare.dy += e.movementY;
      fare.sonHareket = performance.now() / 1000;
    }
  });
  tuval.addEventListener('wheel', (e) => { fare.teker += Math.sign(e.deltaY); }, { passive: true });
}
export const fareyiBirak = () => { if (document.pointerLockElement) document.exitPointerLock(); };

export const girdiTemizle = () => { birKez.clear(); fare.dx = fare.dy = 0; };
