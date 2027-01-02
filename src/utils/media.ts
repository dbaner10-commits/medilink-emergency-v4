const base = import.meta.env.BASE_URL;

export const CATEGORY_IMAGES: Record<string, string> = {
  'ICU & Critical': `${base}images/cat-icu.jpg`,
  Antibiotics: `${base}images/cat-antibiotics.jpg`,
  Cardiac: `${base}images/cat-cardiac.jpg`,
  Diabetes: `${base}images/cat-diabetes.jpg`,
  Respiratory: `${base}images/cat-respiratory.jpg`,
  'Cold-Chain': `${base}images/cat-coldchain.jpg`,
  'Fever & OTC': `${base}images/cat-otc.jpg`,
};

export const HERO_IMAGE = `${base}images/cat-coldchain.jpg`;
export const PHARMACY_IMAGE = `${base}images/medilink-pharmacy.jpg`;

export function getMedicineImage(category: string, coldChain?: boolean): string {
  if (CATEGORY_IMAGES[category]) return CATEGORY_IMAGES[category];
  if (coldChain) return CATEGORY_IMAGES['Cold-Chain'];
  return CATEGORY_IMAGES['Fever & OTC'];
}
