import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow-condensed/800-italic.css';
import './stil.css';
import App from './App';

// Yazı tipleri tuval dokularında (tabela, bina harfleri) kullanıldığı için önce yüklenir
const yukle = Promise.all([
  document.fonts.load('800 64px "Barlow Condensed"', 'IŞİĞÜÖÇ'),
  document.fonts.load('italic 800 64px "Barlow Condensed"', 'IŞİĞÜÖÇ'),
  document.fonts.load('700 20px "Barlow Condensed"', 'IŞİĞÜÖÇ'),
  document.fonts.load('500 20px "Barlow Condensed"', 'IŞİĞÜÖÇ'),
]).catch(() => undefined);
Promise.race([yukle, new Promise((r) => setTimeout(r, 2500))]).then(() => {
  createRoot(document.getElementById('kok')!).render(<App />);
});
