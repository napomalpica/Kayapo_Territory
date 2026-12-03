# Kayapó Territory — Terrain Difficulty Index & Support Layers

*Read in [English](#english) · Leer en [Español](#español)*

![Kayapó Territory Terrain Difficulty Index (90 m)](assets/kayapo_terrain_difficulty_preview.jpg)

---

<a id="english"></a>

## English

Geospatial workflow and GIS support layers to model and map a **0–100 terrain difficulty index (90 m resolution)** for the north-eastern Kayapó territory (Pará, Brazil). The workflow combines **Google Earth Engine (GEE)** and **QGIS** to support field logistics, foot-accessibility assessment, and conservation planning.

### 1. Study Area & Objectives

- Compute a reproducible **0–100 terrain difficulty index** on a 90 m grid (`EPSG:3857`) covering the north-eastern Kayapó territory (Pará, Brazil).
- Identify areas with lower and higher physical difficulty for foot traversal.
- Combine the resulting raster with contextual vector layers in QGIS for cartographic production and territorial analysis.

### 2. Data Sources

#### Remote Sensing & Global Raster Datasets (GEE)
All rasters are processed in Google Earth Engine and exported at 90 m resolution in `EPSG:3857`:
- **USGS SRTM 1 arc-sec DEM (`USGS/SRTMGL1_003`, 30 m):** Source for terrain slope and Laplacian curvature.
- **Copernicus Sentinel-1 GRD (`COPERNICUS/S1_GRD`, VH polarization, dB, 2018–present):** Proxy for surface/soil moisture and vegetation volume.
- **Copernicus Sentinel-2 SR Harmonized (`COPERNICUS/S2_SR_HARMONIZED`):** Used to compute NDWI (`B3` green, `B8` NIR) across rainy (Nov–Apr) and dry (May–Oct) seasons over the last 5 years.
- **JRC Global Surface Water (`JRC/GSW1_4/GlobalSurfaceWater`):** Water occurrence and seasonality as a proxy for stream presence and persistence.

#### Vector Support Layers (QGIS)
Provided as compressed shapefiles under `data/vectors/` for contextual overlay and map layout in QGIS:
- `data/vectors/Biomas_2025.zip` — Brazilian biomes.
- `data/vectors/MineriaIlegal_2020.zip` — Illegal mining / extractive pressure layer.
- `data/vectors/Aerodromos_Privados.zip` — Private aerodromes.
- `data/vectors/Aerodromos_publicos.zip` — Public aerodromes.

### 3. Methodology — Terrain Difficulty Index (0–100)

Each 90 × 90 m pixel receives a score between **0 (lowest difficulty)** and **100 (highest difficulty)** calculated as a weighted sum of four normalized (0–1) components:

| Component | Weight | Source | Summary |
| :--- | :---: | :--- | :--- |
| **Slope** | **40%** | SRTM DEM | Slope in degrees reclassified into operational cost classes (`<=5°`: 0.00; `5–15°`: 0.20; `15–30°`: 0.50; `30–45°`: 0.75; `45–55°`: 0.90; `>55°`: 1.00). |
| **Soil Moisture** | **20%** | Sentinel-1 VH + Sentinel-2 NDWI | Combines rescaled S1 VH backscatter and seasonal S2 NDWI (rainy/dry), taking the per-pixel maximum (wettest evidence across sensors and seasons). |
| **Geomorphology** | **20%** | SRTM DEM | 8-neighbor Laplacian curvature filter normalized via robust percentiles (`p2–p98`); convex landforms (ridges) receive lower cost, concave forms (channels/valleys) receive higher cost. |
| **Hydrology** | **20%** | JRC GSW | Three water-persistence orders derived from occurrence and seasonality, buffered by 60 m (`0.33`, `0.66`, `1.00`) to reflect channel and bank crossing difficulty. |

### 4. Usage

1. Open [gee/kayapo_terrain_difficulty.js](gee/kayapo_terrain_difficulty.js) in the **Google Earth Engine Code Editor**.
2. Replace `AOI_ASSET_ID` (line 7) with your own `ee.FeatureCollection` polygon asset for the Area of Interest.
3. Run the script to inspect intermediate cost layers and the final index, then run the Export task to save the 90 m GeoTIFF (`dificultad_90m`) to Google Drive.
4. Load the exported GeoTIFF alongside the vector layers in `data/vectors/` in **QGIS** for styling and cartographic layout.

### 5. Repository Structure

```text
Kayapo_Territory/
├── gee/
│   └── kayapo_terrain_difficulty.js       # GEE script computing the 90 m terrain difficulty index
├── data/
│   └── vectors/
│       ├── Aerodromos_Privados.zip        # Private aerodromes
│       ├── Aerodromos_publicos.zip        # Public aerodromes
│       ├── Biomas_2025.zip                # Brazilian biomes
│       └── MineriaIlegal_2020.zip         # Illegal mining / extractive pressure
├── assets/
│   └── kayapo_terrain_difficulty_preview.jpg  # Web-optimized map preview
├── outputs/
│   └── dificultad_kayapo_v1.jpg           # High-resolution exported map
├── .gitignore
├── LICENSE
└── README.md
```

---

<a id="español"></a>

## Español

Flujo de trabajo geoespacial y capas SIG de soporte para modelar y cartografiar un **índice de dificultad del terreno de 0 a 100 (resolución de 90 m)** en el noreste del territorio Kayapó (Pará, Brasil). El proyecto combina **Google Earth Engine (GEE)** y **QGIS** como apoyo a la planificación de campo, análisis de accesibilidad a pie y gestión de conservación.

### 1. Área de Estudio y Objetivos

- Calcular un **índice reproducible de dificultad del terreno (0–100)** en una malla de 90 m (`EPSG:3857`) sobre el noreste del territorio Kayapó (Pará, Brasil).
- Identificar sectores con menor o mayor dificultad física de desplazamiento a pie.
- Integrar el ráster resultante con capas vectoriales de contexto en QGIS para análisis territorial y producción cartográfica.

### 2. Fuentes de Datos

#### Teledetección y Rásteres Globales (GEE)
Todos los rásteres se procesan en Google Earth Engine y se exportan a 90 m en `EPSG:3857`:
- **USGS SRTM 1 arc-sec DEM (`USGS/SRTMGL1_003`, 30 m):** Base para el cálculo de pendiente y curvatura laplaciana.
- **Copernicus Sentinel-1 GRD (`COPERNICUS/S1_GRD`, polarización VH, dB, 2018–presente):** Proxy de humedad superficial/del suelo y volumen de vegetación.
- **Copernicus Sentinel-2 SR Harmonized (`COPERNICUS/S2_SR_HARMONIZED`):** Cálculo de NDWI (`B3` verde, `B8` NIR) para época lluviosa (nov–abr) y seca (may–oct) en los últimos 5 años.
- **JRC Global Surface Water (`JRC/GSW1_4/GlobalSurfaceWater`):** Ocurrencia y estacionalidad del agua superficial como proxy de presencia y persistencia de cursos de agua.

#### Capas Vectoriales de Soporte (QGIS)
Incluidas como shapefiles comprimidos en `data/vectors/` para contexto y composición cartográfica en QGIS:
- `data/vectors/Biomas_2025.zip` — Biomas de Brasil.
- `data/vectors/MineriaIlegal_2020.zip` — Minería ilegal / presión extractiva.
- `data/vectors/Aerodromos_Privados.zip` — Aeródromos privados.
- `data/vectors/Aerodromos_publicos.zip` — Aeródromos públicos.

### 3. Metodología — Índice de Dificultad del Terreno (0–100)

Cada píxel de 90 × 90 m recibe una puntuación entre **0 (menor dificultad)** y **100 (mayor dificultad)** mediante la suma ponderada de cuatro componentes normalizados (0–1):

| Componente | Peso | Fuente | Resumen |
| :--- | :---: | :--- | :--- |
| **Pendiente** | **40%** | SRTM DEM | Pendiente en grados reclasificada en tramos operativos de costo (`<=5°`: 0.00; `5–15°`: 0.20; `15–30°`: 0.50; `30–45°`: 0.75; `45–55°`: 0.90; `>55°`: 1.00). |
| **Humedad del suelo** | **20%** | Sentinel-1 VH + Sentinel-2 NDWI | Combina retrodispersión S1 VH reescalada y NDWI estacional de S2 (lluvia/seca), tomando el máximo por píxel (escenario más húmedo entre sensores y estaciones). |
| **Geomorfología** | **20%** | SRTM DEM | Filtro laplaciano de 8 vecinos normalizado por percentiles robustos (`p2–p98`); formas convexas (crestas) reciben menor costo y formas cóncavas (valles/cauces) mayor costo. |
| **Hidrología** | **20%** | JRC GSW | Tres órdenes de persistencia hídrica según ocurrencia y estacionalidad, con buffer de 60 m (`0.33`, `0.66`, `1.00`) para reflejar la dificultad de cruce de cauces y riberas. |

### 4. Uso y Reproducibilidad

1. Abre [gee/kayapo_terrain_difficulty.js](gee/kayapo_terrain_difficulty.js) en el **Google Earth Engine Code Editor**.
2. Reemplaza `AOI_ASSET_ID` (línea 7) por tu propio asset `ee.FeatureCollection` con el polígono del área de estudio.
3. Ejecuta el script para inspeccionar las capas intermedias y el índice final, y lanza la tarea de exportación para guardar el GeoTIFF a 90 m (`dificultad_90m`) en Google Drive.
4. Carga el GeoTIFF exportado junto con las capas vectoriales de `data/vectors/` en **QGIS** para simbología y composición del mapa.

### 5. Estructura del Repositorio

```text
Kayapo_Territory/
├── gee/
│   └── kayapo_terrain_difficulty.js       # Script GEE para calcular el índice de dificultad a 90 m
├── data/
│   └── vectors/
│       ├── Aerodromos_Privados.zip        # Aeródromos privados
│       ├── Aerodromos_publicos.zip        # Aeródromos públicos
│       ├── Biomas_2025.zip                # Biomas de Brasil
│       └── MineriaIlegal_2020.zip         # Minería ilegal / presión extractiva
├── assets/
│   └── kayapo_terrain_difficulty_preview.jpg  # Vista previa optimizada del mapa
├── outputs/
│   └── dificultad_kayapo_v1.jpg           # Mapa exportado en alta resolución
├── .gitignore
├── LICENSE
└── README.md
```
