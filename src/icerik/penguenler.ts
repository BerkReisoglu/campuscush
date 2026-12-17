// TOPLANACAK PENGUENLER
// Kampüse saklanmış penguenler (dersin maskotu). Her satır bir penguenin yeri: [x, z], metre.
// Yeni penguen eklemek için listeye bir satır daha yazın; sayaç (0/10, 0/11...) kendiliğinden güncellenir.
// Oyunda H tuşuna basın: yardım kartında durduğunuz yerin x ve z değeri yazar.

export const penguenler: [number, number][] = [
  [237.2, 36.9],
  [282.4, -63.8],
  [358.6, 71],
  [246.7, -182.5],
  [80.8, -184.3],
  [-227.1, -32.6],
  [38.9, 106.2],
  [172.4, 181.8],
  [54.9, -35.4],
  [-81.4, 175.9],
];

/** Bir penguen bulununca çıkan afiş ve hepsi bulununca kazanılan AKTS */
export const penguenAfisi = 'Kampüste saklanan penguenleri bul';
export const hepsiBulununcaOdul = 10;
