// Bir karardan sonra ne olduğunu hesaplar. Karar i. mumun kapanışındadır.
import { uzaklik } from "./olasilik.js";
export const SURELER = [4, 10], SURE = 24;
// Ok tuttu mu: süre sonundaki kapanış, karar anındaki kapanışa göre okun yönünde mi?
export const tuttu = (m, i, sure, yon) => (i + sure >= m.t.length ? null : yon * (m.c[i + sure] - m.c[i]) > 0);
// Pozisyon i+1. mumun açılışında açılsaydı 24 saat içinde silinir miydi?
export function silindi(m, i, yon, kaldirac) {
  if (i + SURE >= m.t.length) return null;
  const g = m.o[i + 1], u = uzaklik(kaldirac);
  for (let j = i + 1; j <= i + SURE; j++) if (yon === 1 ? m.l[j] <= g * (1 - u) : m.h[j] >= g * (1 + u)) return true;
  return false;
}
