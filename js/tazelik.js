import { SAAT } from "./gostergeler.js";
export const yeniSaatVar = (saat, simdi) => Math.floor(simdi / SAAT) * SAAT > saat;
export function tazelik(saat, simdi, timeZone) {
  const gun = (t) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone }).format(t), s = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(saat).replace(":", ".");
  return { eski: simdi - saat >= SAAT + 10 * 60000, metin: gun(saat) === gun(simdi) ? s : `${gun(saat)} ${s}` };
}
// Yeni hesap gerekiyor mu? gecen: son denemeden beri geçen süre, tekrar: bu saatte eksik coinler için yapılan ek deneme sayısı.
export function hesapGerek({ sonuc, hata, simdi, gecen, tekrar }) {
  if (gecen < 60000) return false;
  return !sonuc || !!hata || !sonuc.coinler.some((c) => c.seri) || yeniSaatVar(sonuc.saat, simdi - 15000) || (tekrar < 2 && sonuc.coinler.some((c) => c.durum === "hata"));
}
