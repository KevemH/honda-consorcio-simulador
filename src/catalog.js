// Modelos listados na Tabela de Preços CNH com vigência em 01/12/2026.
export const models = [
  "Pop 110i ES","Pop 110i +10","Biz 125 ES","Biz 125 EX","Elite 125",
  "PCX","PCX ABS","Honda ADV","CG 160 Start","CG 160 Fan","CG 160 Titan",
  "NXR 160 Bros CBS","NXR 160 Bros ABS","CB 300F Twister ABS","XRE 190",
  "XRE 300 ABS SA","XRE 300 Sahara ADV","XR 300L Tornado","CRF 300F",
  "CB 500 Hornet","CB 750 Hornet","CB 1000 Hornet 70%","NX 500","NC 750X",
  "XL 750 Transalp","CB 650R","Africa Twin 70%","TRX 420"
];
export const availableTerms = [12,18,24,36,48,60,72,80,99];

// Fotografias de produto da Sala de Imprensa Honda. Algumas variantes compartilham
// a foto oficial da mesma família quando não há imagem individual publicada.
const press = "https://cmssaladeimprensa.honda.com.br/sites/default/files/";
export const modelImages = {
  "Pop 110i ES": press+"2024-04/Design%20sem%20nome%20%2851%29.png",
  "Pop 110i +10": press+"2024-04/Design%20sem%20nome%20%2851%29.png",
  "Biz 125 ES": press+"2024-08/GAL_Honda%20Biz%20125%20ES_2025_Vermelha_%20%282%29_1.jpg",
  "Biz 125 EX": press+"2021-07/BIZ125%20%281%29.png",
  "Elite 125": press+"2022-11/CARROS_ELITE125_pratametalico_lateral_4.png",
  "PCX": press+"2022-09/taxo_PCX%20DLX_ESTUDIO_AZUL_%20%282%29.jpg",
  "PCX ABS": press+"2022-09/taxo_PCX%20DLX_ESTUDIO_AZUL_%20%282%29.jpg",
  "Honda ADV": press+"2023-10/cross_ADV-Lateral-Verde.jpg",
  "CG 160 Start": press+"2022-11/CG%20160%20Start_Azul%20Perolizado_%20%284%29_0.jpg",
  "CG 160 Fan": press+"2022-11/FAN-LATERAL_0.png",
  "CG 160 Titan": press+"2022-11/CARROSEL_TITAN-LATERAL_0.png",
  "NXR 160 Bros CBS": press+"2022-07/NXR%20160%20Bros_2022_3.jpg",
  "NXR 160 Bros ABS": press+"2022-07/NXR%20160%20Bros_2022_3.jpg",
  "CB 300F Twister ABS": press+"2024-07/CB300F%20Twister_0.png",
  "XRE 190": press+"2021-07/XRE190%20%281%29.png",
  "XRE 300 ABS SA": press+"2023-11/MicrosoftTeams-image%20%2846%29.png",
  "XRE 300 Sahara ADV": press+"2023-11/MicrosoftTeams-image%20%2846%29.png",
  "XR 300L Tornado": press+"2024-07/Tornado_Taxonomia_png.png",
  "CRF 300F": press+"2025-08/_GALERIA_Honda%20CRF%20300F_%20%2811%29.jpg",
  "CB 500 Hornet": press+"2025-10/GALERIA_Hornet750_pose3%20copy.jpg",
  "CB 750 Hornet": press+"2025-10/GALERIA_Hornet750_pose3%20copy.jpg",
  "CB 1000 Hornet 70%": press+"2025-10/GALERIA_Hornet750_pose3%20copy.jpg",
  "NX 500": press+"2025-05/PROOM_Honda%20NX%20500_ESTUDIO_VERMELHO_%20%284%29_0.jpg",
  "NC 750X": press+"2022-07/Honda%20NC750X_ESTUDIO_%20%282%29_VERMELHA_0.jpg",
  "XL 750 Transalp": press+"2025-11/MINIATURA_XL750%20Transalp_.jpg",
  "CB 650R": press+"2022-07/Honda%20CBR%20650R_2022_CINZA_EST%C3%9ADIO_%20%281%29_2.jpg",
  "Africa Twin 70%": press+"2022-01/CRF%201100L.png",
  "TRX 420": press+"2021-07/TRX420FOURTRAX%20%281%29.png"
};
