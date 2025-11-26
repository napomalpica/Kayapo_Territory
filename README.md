# Kayapo_Territory
# Kayapó Territory – Terrain Difficulty and Support Layers

This repository contains code and GIS resources to build and map a terrain difficulty index for the north-eastern Kayapó territory (Pará, Brazil). The project combines Google Earth Engine (GEE), QGIS and several vector datasets to support field planning, accessibility analysis and conservation work.

---

## 1. Study area and objectives

The study focuses on a polygon in the north-eastern part of the Kayapó territory, in the Brazilian state of Pará. The main goals are to:

- Compute a **0–100 terrain difficulty index** at 90 m resolution.
- Identify areas that are easier or harder to cross on foot.
- Provide a reproducible workflow that can be reused or adapted in other regions.

---

## 2. Data

### 2.1 Remote sensing and global raster datasets (GEE)

All rasters are processed in **Google Earth Engine** and resampled to 90 m in **EPSG:3857**:

- **SRTM 1 arc-sec DEM (30 m)** – source for slope and curvature.
- **Sentinel-1 GRD (VH, dB, 2018–present)** – proxy for soil/surface moisture and vegetation volume.
- **Sentinel-2 Surface Reflectance (MSI)** – used to compute NDWI from bands B3 (green) and B8 (NIR) for rainy (Nov–Apr) and dry (May–Oct) seasons over the last 5 years.
- **JRC Global Surface Water (GSW)** – water occurrence and seasonality as a proxy for stream presence and persistence.

### 2.2 Vector datasets used in QGIS

Additional layers are used for context, validation and map production. They are provided as ZIP files with shapefiles and other GIS formats, such as:

- **Biomas_2025.zip** – Brazilian biomes.
- **Mineriallegal_2020.zip** – illegal mining / extractive pressure.
- **Aerodromos_privados.zip / Aerodromos_publicos.zip** – private and public aerodromes.

These layers are loaded and styled in QGIS together with the terrain difficulty raster.

---

## 3. Terrain difficulty index – methodology (summary)

The terrain difficulty index is computed on a 90 × 90 m grid covering the study area. Each pixel receives a score between **0 (easiest)** and **100 (hardest)** based on four factors, each normalised to 0–1 and combined with fixed weights:

1. **Slope (40%)**

   - Slope in degrees is derived from the SRTM DEM.
   - Slope is reclassified into cost classes according to operational field criteria: gentle slopes have low cost, steep slopes high cost.

2. **Soil moisture (20%)**

   - Combines rescaled Sentinel-1 VH backscatter and Sentinel-2 NDWI.
   - NDWI is computed for rainy and dry seasons; for each pixel the “worst case” (wettest evidence) across seasons and sensors is used.
   - Pixels with persistent water or very wet conditions receive higher cost.

3. **Geomorphology (20%)**

   - Local terrain shape is captured using a Laplacian (curvature) filter on the DEM.
   - After robust normalisation (percentiles), convex forms such as ridges receive low cost, while concave forms (valleys, channels) receive high cost.

4. **Hydrology (20%)**

   - Streams and water bodies are derived from JRC GSW using occurrence and seasonality.
   - Water features are classified in three persistence classes and buffered (~60 m) to represent the difficulty of crossing channels and their immediate banks.
   - More persistent or larger watercourses receive higher cost.

The final difficulty score is a weighted sum of these four components, rescaled to **0–100**.

---

## 4. Repository structure

```text
gee/
  kayapo_terrain_difficulty.js   # GEE script to compute the terrain difficulty index

README.md                        # Project description (this file)
Dificultad_kayapo_v1.jpg         # Example map of the terrain difficulty index

Aerodromos_Privados.zip          # Private aerodromes (vector data)
Aerodromos_publicos.zip          # Public aerodromes (vector data)
Biomas_2025.zip                  # Biomes layer
Mineriallegal_2020.zip           # Illegal mining / pressure layer

(qgis/ project files can be added here if you choose to store the .qgz project)
