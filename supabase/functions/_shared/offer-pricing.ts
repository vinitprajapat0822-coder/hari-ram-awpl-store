/** Deterministic public offer price. It is not an AWPL DP/SP value. */
export function getOfferPriceTierFactor(mrp: number): number {
  if (mrp < 100) return 1;
  if (mrp < 200) return 0.98;
  return 0.97;
}
export function getOfferPrice(mrp: number): number {
  if (!Number.isSafeInteger(mrp) || mrp <= 0) return 0;
  if (mrp === 1) return 1;
  const ceiling = Math.min(Math.floor(mrp * getOfferPriceTierFactor(mrp)), mrp - 1);
  for (let price = ceiling; price >= 1; price -= 1) {
    if (price % 10 === 9 || price % 10 === 1) return price;
  }
  return 1;
}
