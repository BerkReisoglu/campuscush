// Fotoğraf modunda Enter: o anki kareyi PNG olarak indirir
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { useArayuz } from '../durum';

export function FotoKaydet() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const bas = (e: KeyboardEvent) => {
      if (e.code !== 'Enter' || !useArayuz.getState().foto) return;
      gl.render(scene, camera);
      gl.domElement.toBlob((b) => {
        if (!b) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = `sile-hikayeleri-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, 'image/png');
    };
    window.addEventListener('keydown', bas);
    return () => window.removeEventListener('keydown', bas);
  }, [gl, scene, camera]);
  return null;
}
