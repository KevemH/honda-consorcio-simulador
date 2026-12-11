// Tabela oficial Honda Consórcio com vigência em 01/12/2026.
// Fonte: PDF "Tabela de Preços CNH" enviado pelo usuário.
// Valores por prazo são registrados somente quando transcritos da tabela.
// Formato: [com seguro prestamista, sem seguro prestamista].
export const officialCatalogUpdatedAt = "2026-12-01";
export const officialCatalogSource = "Tabela de Preços CNH - vigência 01/12/2026";

export const officialPrices = {
  "Pop 110i ES": { slug: "pop-110i-es", vouDeHonda: { 80: [197.73, 193.26] } },
  "Pop 110i +10": { slug: "pop-110i-mais-10", vouDeHonda: { 80: [217.49, 212.58] } },
  "Biz 125 ES": { slug: "biz-125-es", vouDeHonda: { 80: [251.87, 246.19] }, vouDeHondaPlus: { 80: [274.54, 268.34] } },
  "Biz 125 EX": { slug: "biz-125-ex", vouDeHonda: { 80: [311.76, 304.72] }, vouDeHondaPlus: { 80: [339.82, 332.14] } },
  "Elite 125": { slug: "elite-125", vouDeHonda: { 80: [266.27, 260.26] }, vouDeHondaPlus: { 80: [290.24, 283.68] } },
  "PCX": { slug: "pcx", vouDeHonda: { 80: [348.80, 340.93] }, vouDeHondaPlus: { 80: [376.70, 368.20] } },
  "PCX ABS": { slug: "pcx-abs", vouDeHonda: { 80: [382.60, 373.96] }, vouDeHondaPlus: { 80: [413.21, 403.88] } },
  "Honda ADV": { slug: "honda-adv", vouDeHonda: { 80: [472.44, 461.78] }, vouDeHondaPlus: { 80: [510.24, 498.72] } },
  "CG 160 Start": { slug: "cg-160-start", vouDeHonda: { 80: [328.60, 321.18] }, vouDeHondaPlus: { 80: [358.17, 350.09] } },
  "CG 160 Fan": { slug: "cg-160-fan", vouDeHonda: { 80: [358.61, 350.51] }, vouDeHondaPlus: { 80: [390.88, 382.06] } },
  "CG 160 Titan": { slug: "cg-160-titan", vouDeHonda: { 80: [384.71, 376.03] }, vouDeHondaPlus: { 80: [415.49, 406.11] } },
  "NXR 160 Bros CBS": { slug: "nxr-160-bros-cbs", vouDeHonda: { 80: [415.52, 406.14] }, vouDeHondaPlus: { 80: [448.76, 438.63] } },
  "NXR 160 Bros ABS": { slug: "nxr-160-bros-abs", vouDeHonda: { 80: [435.80, 425.96] }, vouDeHondaPlus: { 80: [470.66, 460.04] } },
  "CB 300F Twister ABS": { slug: "cb-300f-twister-abs", vouDeHonda: { 80: [483.10, 472.19] }, vouDeHondaPlus: { 80: [514.50, 502.89] } },
  "XRE 190": { slug: "xre-190", vouDeHonda: { 80: [450.81, 440.64] }, vouDeHondaPlus: { 80: [480.12, 469.28] } },
  "Sahara 300": { slug: "sahara-300", vouDeHonda: { 80: [583.12, 569.95] }, vouDeHondaPlus: { 80: [621.02, 607.00] } },
  "Sahara 300 Adventure": { slug: "sahara-300-adventure", vouDeHonda: { 80: [602.68, 589.08] }, vouDeHondaPlus: { 80: [641.86, 627.37] } },
  "XR 300L Tornado": { slug: "xr-300l-tornado", vouDeHonda: { 80: [568.04, 555.21] }, vouDeHondaPlus: { 80: [604.96, 591.30] } },
  "CRF 300F": { slug: "crf-300f", vouDeHonda: { 80: [441.24, 431.28] } },
  "CB 500 Hornet": { slug: "cb-500-hornet", advance: { 72: [787.72, 776.53] } },
  "CB 750 Hornet": { slug: "cb-750-hornet", advance: { 72: [980.34, 966.42] } },
  "CB 1000 Hornet 70%": { slug: "cb-1000-hornet-70", advance: { 72: [968.42, 954.67] } },
  "NX 500": { slug: "nx-500", advance: { 72: [837.67, 825.77] } },
  "NC 750X": { slug: "nc-750x", advance: { 72: [1033.32, 1018.65] } },
  "XL 750 Transalp": { slug: "xl-750-transalp", advance: { 72: [1194.54, 1177.58] } },
  "CB 650R": { slug: "cb-650r", advance: { 72: [1075.68, 1060.41] } },
  "Africa Twin 70%": { slug: "africa-twin-70", advance: { 72: [1078.04, 1062.73] } },
  "TRX 420": { slug: "trx-420", advance: { 72: [998.13, 983.97] } }
};

export const planLabels = {
  vouDeHonda: "VoudeHonda",
  vouDeHondaPlus: "VoudeHonda+",
  advance: "Advance"
};
