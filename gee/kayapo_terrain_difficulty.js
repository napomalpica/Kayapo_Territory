/**** TERRAIN DIFFICULTY INDEX – 90 m (Kayapó Territory, Pará, Brazil) ****/
/**** ÍNDICE DE DIFICULTAD DEL TERRENO – 90 m (Territorio Kayapó, Pará, Brasil) ****/

/* ========== 0) AOI & Constants / AOI y constantes ========== */
// Replace with your own Google Earth Engine FeatureCollection asset for the Area of Interest (AOI).
// Reemplaza con tu propio asset FeatureCollection en Google Earth Engine para el Área de Interés (AOI).
var AOI_ASSET_ID = 'projects/titanium-vision-322421/assets/areaestudio4';
var areaestudio4 = ee.FeatureCollection(AOI_ASSET_ID);
var aoi = areaestudio4.geometry();

var CRS = 'EPSG:3857';
var SCALE = 90;
var now = ee.Date(new Date());

Map.centerObject(aoi, 9);
Map.addLayer(aoi, {color: 'red'}, 'AOI');

/* ========== 1) Normalization utilities / Utilidades de normalización ========== */
function rescale(img, minV, maxV) {
  return img.subtract(minV).divide(ee.Number(maxV).subtract(minV)).clamp(0, 1);
}

// Devuelve p2/p98 tratando llaves con y sin nombre de banda
function getP2P98(img, region, scale) {
  img = ee.Image(img);
  var band = ee.String(img.bandNames().get(0));

  var sBand = ee.Dictionary(img.reduceRegion({
    reducer: ee.Reducer.percentile([2, 98]).forEachBand(img),
    geometry: region, scale: scale, maxPixels: 1e9, bestEffort: true, tileScale: 4
  }));
  var keyP2b  = band.cat('_p2');
  var keyP98b = band.cat('_p98');

  var sPlain = ee.Dictionary(img.reduceRegion({
    reducer: ee.Reducer.percentile([2, 98]),
    geometry: region, scale: scale, maxPixels: 1e9, bestEffort: true, tileScale: 4
  }));

  var p2  = ee.Algorithms.If(sBand.contains(keyP2b),  sBand.get(keyP2b),
            ee.Algorithms.If(sPlain.contains('p2'),  sPlain.get('p2'),  null));
  var p98 = ee.Algorithms.If(sBand.contains(keyP98b), sBand.get(keyP98b),
            ee.Algorithms.If(sPlain.contains('p98'), sPlain.get('p98'), null));

  return {p2: p2, p98: p98};
}

// Devuelve min/max tratando llaves con y sin nombre de banda
function getMinMax(img, region, scale) {
  img = ee.Image(img);
  var band = ee.String(img.bandNames().get(0));

  var sBand = ee.Dictionary(img.reduceRegion({
    reducer: ee.Reducer.minMax().forEachBand(img),
    geometry: region, scale: scale, maxPixels: 1e9, bestEffort: true, tileScale: 4
  }));
  var keyMinB = band.cat('_min');
  var keyMaxB = band.cat('_max');

  var sPlain = ee.Dictionary(img.reduceRegion({
    reducer: ee.Reducer.minMax(),
    geometry: region, scale: scale, maxPixels: 1e9, bestEffort: true, tileScale: 4
  }));

  var minV = ee.Algorithms.If(sBand.contains(keyMinB), sBand.get(keyMinB),
             ee.Algorithms.If(sPlain.contains('min'), sPlain.get('min'), null));
  var maxV = ee.Algorithms.If(sBand.contains(keyMaxB), sBand.get(keyMaxB),
             ee.Algorithms.If(sPlain.contains('max'), sPlain.get('max'), null));

  return {min: minV, max: maxV};
}

// Normaliza UNA banda con p2–p98; si no hay, min–max; si no hay, 0–1.
function robustNormalize(img, region, scale) {
  img = ee.Image(img).toFloat();

  var pp = getP2P98(img, region, scale);
  var p2  = ee.Number(ee.Algorithms.If(pp.p2,  pp.p2,  null));
  var p98 = ee.Number(ee.Algorithms.If(pp.p98, pp.p98, null));

  var mm = getMinMax(img, region, scale);
  var minV = ee.Number(ee.Algorithms.If(mm.min, mm.min, 0));
  var maxV = ee.Number(ee.Algorithms.If(mm.max, mm.max, 1));

  p2  = ee.Number(ee.Algorithms.If(p2,  p2,  minV));
  p98 = ee.Number(ee.Algorithms.If(p98, p98, maxV));

  var denom = p98.subtract(p2).abs().max(1e-6);
  return img.subtract(p2).divide(denom).clamp(0, 1);
}

/* ========== 2) Pendiente (40%) – CLASIFICADA POR TRAMOS ========== */
var dem = ee.Image('USGS/SRTMGL1_003').clip(aoi).resample('bilinear');
var slopeDeg = ee.Terrain.slope(dem).rename('slope_deg');

// Mapeo de costo por categorías (0..1)
var slopeCost = ee.Image(0)
  // (5,15] → 0.20
  .where(slopeDeg.gt(5).and(slopeDeg.lte(15)), 0.20)
  // (15,30] → 0.50
  .where(slopeDeg.gt(15).and(slopeDeg.lte(30)), 0.50)
  // (30,45] → 0.75
  .where(slopeDeg.gt(30).and(slopeDeg.lte(45)), 0.75)
  // (45,55] → 0.90
  .where(slopeDeg.gt(45).and(slopeDeg.lte(55)), 0.90)
  // >55 → 1.00 (imposible)
  .where(slopeDeg.gt(55), 1.00)
  .rename('slopeCost');

/* ========== 3) Humedad / SAR (20%) ========== */
// Sentinel-1 VH en dB (mediana 2018–hoy)
var s1 = ee.ImageCollection('COPERNICUS/S1_GRD')
  .filterBounds(aoi)
  .filterDate('2018-01-01', now)
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
  .filter(ee.Filter.or(
    ee.Filter.eq('orbitProperties_pass', 'ASCENDING'),
    ee.Filter.eq('orbitProperties_pass', 'DESCENDING')
  ))
  .map(function(i){ return i.select('VH').rename('HUM'); });

var s1vh = s1.median().clip(aoi);
var s1vhN = rescale(s1vh, -25, -5).rename('HUM');

// Sentinel-2 NDWI (5 años) lluvia vs seca
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(aoi)
  .filterDate(now.advance(-5,'year'), now)
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 40))
  .map(function(i){
    var ndwi = i.select('B3').subtract(i.select('B8'))
                 .divide(i.select('B3').add(i.select('B8')))
                 .rename('NDWI');
    return i.addBands(ndwi).copyProperties(i, i.propertyNames());
  });

var wet = s2.filter(ee.Filter.or(
              ee.Filter.calendarRange(11, 12, 'month'),
              ee.Filter.calendarRange(1, 4, 'month')
          ))
          .select('NDWI').max().clip(aoi);

var dry = s2.filter(ee.Filter.calendarRange(5, 10, 'month'))
          .select('NDWI').max().clip(aoi);

// Normalizar y RENOMBRAR a la misma banda
var ndwiWetN = rescale(wet, -0.2, 0.8).rename('HUM');
var ndwiDryN = rescale(dry, -0.2, 0.8).rename('HUM');

// “Peor caso” de humedad (todas con banda 'HUM')
var humedadCost = ee.ImageCollection([s1vhN, ndwiWetN, ndwiDryN]).max()
  .rename('humedadCost');

/* ========== 4) Geomorfología (20%) ========== */
var laplace = ee.Kernel.laplacian8();
var curv = dem.convolve(laplace).rename('curv').updateMask(dem.mask());
var curvN = robustNormalize(curv, aoi, SCALE);
// Convexo (alto curvN) → más fácil ⇒ costo = 1 - curvN
var geomorfCost = ee.Image(1).subtract(curvN).rename('geomorfCost');

/* ========== 5) Hidrología (20%) ========== */
var gsw = ee.Image('JRC/GSW1_4/GlobalSurfaceWater').clip(aoi);
var occ = gsw.select('occurrence');    // 0–100
var seas = gsw.select('seasonality');  // 0–12 (12 = permanente)

var order3 = seas.eq(12).and(occ.gte(50));
var order2 = seas.gte(6).and(seas.lte(11)).or(occ.gte(20).and(occ.lt(50)));
var order1 = occ.gt(0).and(occ.lt(20));

function widen(mask){
  return mask.selfMask()
             .focal_max({radius: 60, units: 'meters'})
             .reproject({crs: CRS, scale: SCALE});
}
var o3 = widen(order3), o2 = widen(order2), o1 = widen(order1);

var hydroCost = ee.Image(0)
  .where(o1, 0.33)
  .where(o2, 0.66)
  .where(o3, 1.00)
  .rename('hydroCost');

/* ========== 6) Ponderación y salida (0–100) ========== */
var wSlope = 0.40;
var wOther = ee.Number(0.60).divide(3); // 0.20 cada uno

var difficulty01 = slopeCost.multiply(wSlope)
  .add(humedadCost.multiply(wOther))
  .add(geomorfCost.multiply(wOther))
  .add(hydroCost.multiply(wOther))
  .rename('difficulty01');

var difficulty100 = difficulty01.multiply(100).clamp(0,100)
  .reproject({crs: CRS, scale: SCALE})
  .clip(aoi)
  .rename('difficulty');

/* ========== 7) Visualización ========== */
var viz = {min:0, max:100, palette:[
  '00A600','7FD34E','FFE28A','FF9E4E','E24A33','8B1A0E'
]};
Map.addLayer(difficulty100, viz, 'Índice de dificultad (0–100) – 90 m', true);
Map.addLayer(slopeDeg.reproject({crs: CRS, scale: SCALE}), {min:0, max:60}, 'Pendiente (°)', false);
Map.addLayer(slopeCost.reproject({crs: CRS, scale: SCALE}), {min:0, max:1}, 'Pendiente (costo)', false);
Map.addLayer(humedadCost.reproject({crs: CRS, scale: SCALE}), {min:0, max:1, palette:['white','blue']}, 'Humedad/SAR (costo)', false);
Map.addLayer(geomorfCost.reproject({crs: CRS, scale: SCALE}), {min:0, max:1, palette:['white','black']}, 'Geomorf (costo)', false);
Map.addLayer(hydroCost, {min:0, max:1, palette:['ffffff','a1d99b','31a354','006d2c']}, 'Hidrología (costo)', false);

/* ========== 8) Export a Drive (GeoTIFF 90 m) ========== */
Export.image.toDrive({
  image: difficulty100.toInt16(),
  description: 'Dificultad_90m',
  fileNamePrefix: 'dificultad_90m',
  region: aoi,
  scale: SCALE,
  crs: CRS,
  maxPixels: 1e13
});
