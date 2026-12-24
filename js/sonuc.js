// Bir karardan sonra ne olduğunu hesaplar: karar i. mumun kapanışında, giriş i+1. mumun açılışında, süre 24 saat.
import { uzaklik } from "./olasilik.js";
export const SURE = 24, MASRAF = 0.001, KAT = 1.5;
export function islemSonucu(m, i, yon, atr) {
  if (i + SURE >= m.t.length) return null;
  const g = m.o[i + 1], hedef = g + yon * KAT * atr, kes = g - yon * KAT * atr;
  for (let j = i + 1; j <= i + SURE; j++) {
    if (yon === 1 ? m.l[j] <= kes : m.h[j] >= kes) return (-KAT * atr) / g - MASRAF; // aynı saatte ikisi de olduysa zarar say
    if (yon === 1 ? m.h[j] >= hedef : m.l[j] <= hedef) return (KAT * atr) / g - MASRAF;
  }
  return yon * (m.c[i + SURE] / g - 1) - MASRAF;
}
export function silindi(m, i, yon, kaldirac) {
  if (i + SURE >= m.t.length) return null;
  const g = m.o[i + 1], u = uzaklik(kaldirac);
  for (let j = i + 1; j <= i + SURE; j++) if (yon === 1 ? m.l[j] <= g * (1 - u) : m.h[j] >= g * (1 + u)) return true;
  return false;
}
