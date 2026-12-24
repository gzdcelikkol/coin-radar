// tablo.json'dan ölçülmüş yüzdeleri okur. Ölçülmemiş bir şey sorulursa null döner, sayı uydurmaz. yon: 1 yükseliş, -1 düşüş.
export const KALDIRACLAR = [3, 5, 10, 20];
// Pozisyonun silineceği yaklaşık uzaklık. Binance'in %0,5 dolayındaki bakım teminatı düşülür.
export const uzaklik = (kaldirac) => 1 / kaldirac - 0.005;
// 28 göstergenin çoğunluğu hangi yönü gösteriyor: 1 yükseliş, -1 düşüş, 0 kararsız.
export const yonBul = (yukari) => Math.sign(yukari - 14);
export const guvenBul = (tablo, yon, yukari) => tablo.guven?.[yon]?.find((r) => yukari >= r.enAz && yukari <= r.enCok) ?? null;
export function silinmeBul(tablo, yon, kaldirac, atrOrani) {
  if (!Number.isFinite(atrOrani)) return null;
  return tablo.silinme?.[yon]?.[kaldirac]?.find((r) => r.ust === null || atrOrani <= r.ust) ?? null;
}
