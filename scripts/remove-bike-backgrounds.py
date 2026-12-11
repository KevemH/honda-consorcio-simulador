from io import BytesIO
from pathlib import Path
import re
import requests
from PIL import Image
import numpy as np
from rembg import remove, new_session

# Imagens oficiais e imagens de produto Honda. Cada arquivo processado é salvo
# como PNG com transparência. Uma fonte externa indisponível não pode bloquear
# a publicação do simulador.
BASE = "https://cmssaladeimprensa.honda.com.br/sites/default/files/"
SOURCES = {
    "Pop 110i ES": BASE + "2024-04/Design%20sem%20nome%20%2851%29.png",
    "Pop 110i +10": BASE + "2024-04/Design%20sem%20nome%20%2851%29.png",
    "Biz 125 ES": BASE + "2024-08/GAL_Honda%20Biz%20125%20ES_2025_Vermelha_%20%282%29_1.jpg",
    "Biz 125 EX": BASE + "2021-07/BIZ125%20%281%29.png",
    "Elite 125": "https://cmssaladeimprensa.honda.com.br/sites/default/files/2022-11/CARROS_ELITE125_pratametalico_lateral_4.png",
    "PCX": BASE + "2022-09/taxo_PCX%20DLX_ESTUDIO_AZUL_%20%282%29.jpg",
    "PCX ABS": BASE + "2022-09/taxo_PCX%20DLX_ESTUDIO_AZUL_%20%282%29.jpg",
    "Honda ADV": BASE + "2023-10/cross_ADV-Lateral-Verde.jpg",
    "CG 160 Start": BASE + "2022-11/CG%20160%20Start_Azul%20Perolizado_%20%284%29_0.jpg",
    "CG 160 Fan": BASE + "2022-11/FAN-LATERAL_0.png",
    "CG 160 Titan": BASE + "2022-11/CARROSEL_TITAN-LATERAL_0.png",
    "NXR 160 Bros CBS": BASE + "2022-07/NXR%20160%20Bros_2022_3.jpg",
    "NXR 160 Bros ABS": BASE + "2022-07/NXR%20160%20Bros_2022_3.jpg",
    "CB 300F Twister ABS": BASE + "2024-07/CB300F%20Twister_0.png",
    "XRE 190": BASE + "2021-07/XRE190%20%281%29.png",
    "XRE 300 ABS SA": BASE + "2023-11/MicrosoftTeams-image%20%2846%29.png",
    "XRE 300 Sahara ADV": "https://cmssaladeimprensa.honda.com.br/sites/default/files/2023-11/MicrosoftTeams-image%20%2846%29.png",
    "XR 300L Tornado": BASE + "2024-07/Tornado_Taxonomia_png.png",
    "CRF 300F": BASE + "2025-08/_GALERIA_Honda%20CRF%20300F_%20%2811%29.jpg",
    "CB 500 Hornet": BASE + "2025-10/GALERIA_Hornet750_pose3%20copy.jpg",
    "CB 750 Hornet": BASE + "2025-10/GALERIA_Hornet750_pose3%20copy.jpg",
    "CB 1000 Hornet 70%": BASE + "2025-10/GALERIA_Hornet750_pose3%20copy.jpg",
    "NX 500": BASE + "2025-05/PROOM_Honda%20NX%20500_ESTUDIO_VERMELHO_%20%284%29_0.jpg",
    "NC 750X": BASE + "2022-07/Honda%20NC750X_ESTUDIO_%20%282%29_VERMELHA_0.jpg",
    "XL 750 Transalp": BASE + "2025-11/MINIATURA_XL750%20Transalp_.jpg",
    "CB 650R": BASE + "2022-11/CARROSEL_CB%20650R%202023_ESTUDIO_CHAPADA_0.jpg",
    "Africa Twin 70%": BASE + "2022-01/CRF%201100L.png",
    "TRX 420": BASE + "2021-07/TRX420FOURTRAX%20%281%29.png",
}

OUT = Path("public/images/motos")
OUT.mkdir(parents=True, exist_ok=True)
# BirefNet preserva melhor contornos finos, raios, discos e pneus.
session = new_session("birefnet-general")
http = requests.Session()
http.headers.update({"User-Agent": "Mozilla/5.0 HondaConsorcioImagePipeline/1.0"})

def slug(name):
    value = name.lower().replace("%", " por cento ")
    value = re.sub(r"[^a-z0-9]+", "-", value).strip("-")
    return value

cache = {}
failed = []
for model, url in SOURCES.items():
    try:
        if url not in cache:
            response = http.get(url, timeout=45)
            response.raise_for_status()
            original = Image.open(BytesIO(response.content)).convert("RGBA")
            # Remove fundo sem remover componentes claros da motocicleta.
            cutout = remove(original, session=session, alpha_matting=False).convert("RGBA")

            # Remove a contaminação branca das bordas sem clarear as partes
            # opacas da moto, principalmente pneus, rodas e raios.
            rgba = np.asarray(cutout).copy()
            alpha = rgba[:, :, 3].astype(np.float32) / 255.0
            edge = (alpha > 0.015) & (alpha < 0.985)
            if np.any(edge):
                rgb = rgba[:, :, :3].astype(np.float32)
                a = np.maximum(alpha[:, :, None], 0.06)
                decontaminated = (rgb - (1.0 - a) * 255.0) / a
                rgb[edge] = np.clip(decontaminated[edge], 0, 255)
                rgba[:, :, :3] = rgb.astype(np.uint8)

            # Remove pixels residuais quase transparentes e enquadra a moto
            # com margem uniforme para ela ocupar melhor o espaço disponível.
            rgba[:, :, 3][alpha < 0.012] = 0
            cutout = Image.fromarray(rgba, "RGBA")
            bounds = cutout.getchannel("A").getbbox()
            if bounds:
                left, top, right, bottom = bounds
                pad_x = max(24, int((right - left) * 0.045))
                pad_y = max(24, int((bottom - top) * 0.045))
                bounds = (
                    max(0, left - pad_x), max(0, top - pad_y),
                    min(cutout.width, right + pad_x),
                    min(cutout.height, bottom + pad_y)
                )
                cutout = cutout.crop(bounds)

            # Limite de resolução mantém nitidez sem gerar PNGs gigantes.
            cutout.thumbnail((1800, 1400), Image.Resampling.LANCZOS)
            cache[url] = cutout
        output = OUT / (slug(model) + ".png")
        cache[url].save(output, format="PNG", optimize=True)
        print(f"OK {model}: {output} ({output.stat().st_size} bytes)")
    except Exception as exc:
        failed.append((model, url, str(exc)))
        print(f"::warning::Imagem ignorada para {model}: {exc}")

if failed:
    print(f"\nAVISO: {len(failed)} imagem(ns) não foram processadas. O site continuará sendo compilado.")
    for model, url, error in failed:
        print(f"- {model}: {url} | {error}")
else:
    print("\nTodas as imagens foram processadas com sucesso.")
