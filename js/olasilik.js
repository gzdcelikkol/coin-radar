// tablo.json'dan ölçülmüş sayıları okur. Ölçülmemiş bir şey sorulursa null döner, sayı uydurmaz. yon: 1 yükseliş, -1 düşüş.
export const KALDIRACLAR = [3, 5, 10, 20];
// Pozisyonun silineceği yaklaşık uzaklık. Binance'in %0,5 dolayındaki bakım teminatı düşülür.
export const uzaklik = (kaldirac) => 1 / kaldirac - 0.005;
// Geçmişte 100 seferin 80'inde fiyatın süre sonunda içinde kaldığı aralık: [alt, üst].
export function aralikBul(tablo, sure, fiyat, atrOrani) {
  const k = tablo.ufuk?.[sure]?.carpan; return k && Number.isFinite(atrOrani) ? k.map((x) => fiyat * (1 + x * atrOrani)) : null;
}
export function silinmeBul(tablo, yon, kaldirac, atrOrani) {
  if (!Number.isFinite(atrOrani)) return null;
  return tablo.silinme?.[yon]?.[kaldirac]?.find((r) => r.ust === null || atrOrani <= r.ust) ?? null;
}
