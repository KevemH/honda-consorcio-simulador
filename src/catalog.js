// Catálogo de modelos. As imagens são geradas no build como PNGs transparentes.
export const models = [
  "Pop 110i ES","Pop 110i +10","Biz 125 ES","Biz 125 EX","Elite 125",
  "PCX","PCX ABS","Honda ADV","CG 160 Start","CG 160 Fan","CG 160 Titan",
  "NXR 160 Bros CBS","NXR 160 Bros ABS","CB 300F Twister ABS","XRE 190",
  "XRE 300 ABS SA","XRE 300 Sahara ADV","XR 300L Tornado","CRF 300F",
  "CB 500 Hornet","CB 750 Hornet","CB 1000 Hornet 70%","NX 500","NC 750X",
  "XL 750 Transalp","CB 650R","Africa Twin 70%","TRX 420"
];
export const availableTerms = [12,18,24,36,48,60,72,80,99];

const slug = name => name.toLowerCase().replace(/%/g, " por cento ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const modelImages = Object.fromEntries(models.map(name => [
  name,
  `${import.meta.env.BASE_URL}images/motos/${slug(name)}.png`
]));
