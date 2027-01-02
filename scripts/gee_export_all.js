
// gee_export_all.js
// Project:  green_space_safety_project (Yale EDS Capstone)
// Purpose:  Prepare and export all satellite and gridded datasets for
//           Addis Ababa and Nairobi (city boundary + 10 km buffer).
// Run in:   Google Earth Engine Code Editor (code.earthengine.google.com)
// Output:   Files in a Google Drive folder called "gee_exports".
//           Move them into green_space_safety_project/raw_data/gee/
//
// Which research question each part serves:
//   Q1  How have green space and built-up land changed?   -> Parts 2, 3, 4
//   Q2  How is green space related to surface temperature? -> Parts 2, 3
//   Q3  Who can reach green space (women and girls)?       -> Parts 4, 5
//   Q4  How safe are green spaces likely to be (lighting)?  -> Part 6
//   All questions use the study areas from Parts 1 and 7.
//
// HOW TO USE: click Run, read the CHECK messages in the Console,
// then open the Tasks tab and click RUN on each export task.
// =====================================================================


// =====================================================================
// PART 0. SETTINGS (change these if needed)
// =====================================================================

var BUFFER_M     = 10000;          // study area = city boundary + 10 km
var RECENT_YEARS = [2015, 2025];   // main Landsat years (Landsat 8/9)

// Early baseline (optional). Set to false to skip it.
// Landsat 5 alone had too few images for 2005, so we combine
// Landsat 5 + Landsat 7 over three years (2004-2006), all months.
// DECISION: the 2005 baseline was dropped from the project (too few clear
// images and not comparable with the dry-season composites). Kept here
// switched off so the choice is documented. Analysis uses 2015 and 2025.
var INCLUDE_EARLY = false;
var EARLY_START   = '2004-01-01';
var EARLY_END     = '2006-12-31';
var EARLY_LABEL   = '2005';        // used in the file name

var DW_YEARS      = [2017, 2025];  // Dynamic World (10 m) years
var POP_YEAR      = 2025;          // WorldPop year
var VIIRS_YEAR    = 2024;          // night-time lights year
var DRIVE_FOLDER  = 'gee_exports'; // Google Drive folder for all exports


// =====================================================================
// PART 1. STUDY AREAS (all questions)
// City boundaries come from FAO GAUL level 1, where Addis Ababa and
// Nairobi are each one administrative unit. We add a 10 km buffer to
// include green space around the city edge.
// =====================================================================

var gaul    = ee.FeatureCollection('FAO/GAUL/2015/level1');
var addis   = gaul.filter(ee.Filter.eq('ADM1_NAME', 'Addis Ababa'));
var nairobi = gaul.filter(ee.Filter.eq('ADM1_NAME', 'Nairobi'));

// CHECK 1: each line should print 1. If it prints 0, the name is spelled
// differently in GAUL; click the boundary on the map with the Inspector
// to see the exact ADM1_NAME.
print('CHECK 1 - Addis boundary found:', addis.size());
print('CHECK 1 - Nairobi boundary found:', nairobi.size());

// The study area polygons (geometry only), stored by city name
var cities = {
  addis:   addis.geometry().buffer(BUFFER_M),
  nairobi: nairobi.geometry().buffer(BUFFER_M)
};

// Show them on the map so you can see they are in the right place
Map.centerObject(cities.addis, 10);
Map.addLayer(cities.addis,   {color: 'red'},  'Addis study area');
Map.addLayer(cities.nairobi, {color: 'blue'}, 'Nairobi study area');

// Helper function used by every export below.
// img    = the image to export
// name   = file name (also the task name in the Tasks tab)
// region = study area polygon
// scale  = pixel size in metres
function exportImg(img, name, region, scale) {
  Export.image.toDrive({
    image: img.clip(region),     // cut the image to the study area
    description: name,
    folder: DRIVE_FOLDER,
    fileNamePrefix: name,
    region: region,
    scale: scale,
    crs: 'EPSG:4326',            // lat/long; we reproject to metres in R
    maxPixels: 1e10              // allow large images
  });
}


// =====================================================================
// PART 2. LANDSAT CLEANING FUNCTIONS (Q1 and Q2)
// Landsat Collection 2 Level-2 is already atmospherically corrected by
// USGS. We still need to: remove clouds, convert stored numbers to real
// values, and calculate NDVI and land surface temperature (LST).
// =====================================================================

// 2a. Cloud and quality mask
// QA_PIXEL stores quality flags as bits. We keep a pixel only if it is
// NOT: bit 1 dilated cloud (cloud edges), bit 2 cirrus, bit 3 cloud,
// bit 4 cloud shadow. QA_RADSAT = 0 means no band was saturated.
function maskLandsat(img) {
  var qa = img.select('QA_PIXEL');
  var clear = qa.bitwiseAnd(1 << 1).eq(0)    // no dilated cloud
    .and(qa.bitwiseAnd(1 << 2).eq(0))        // no cirrus
    .and(qa.bitwiseAnd(1 << 3).eq(0))        // no cloud
    .and(qa.bitwiseAnd(1 << 4).eq(0));       // no cloud shadow
  var notSaturated = img.select('QA_RADSAT').eq(0);
  return img.updateMask(clear).updateMask(notSaturated);
}

// 2b. Landsat 8/9: calculate NDVI and LST
// Red = SR_B4, Near-infrared = SR_B5, Thermal = ST_B10
// Scale factors (from USGS) turn stored integers into real values:
//   reflectance = DN * 0.0000275 - 0.2
//   temperature (Kelvin) = DN * 0.00341802 + 149.0
function prepL89(img) {
  var sr   = img.select(['SR_B4', 'SR_B5']).multiply(0.0000275).add(-0.2);
  var ndvi = sr.normalizedDifference(['SR_B5', 'SR_B4']).rename('NDVI');
  var lst  = img.select('ST_B10').multiply(0.00341802).add(149.0)
                .subtract(273.15).rename('LST_C');      // Kelvin -> Celsius
  return ndvi.addBands(lst);
}

// 2c. Landsat 5 and 7: same idea, different band numbers
// Red = SR_B3, Near-infrared = SR_B4, Thermal = ST_B6
function prepL57(img) {
  var sr   = img.select(['SR_B3', 'SR_B4']).multiply(0.0000275).add(-0.2);
  var ndvi = sr.normalizedDifference(['SR_B4', 'SR_B3']).rename('NDVI');
  var lst  = img.select('ST_B6').multiply(0.00341802).add(149.0)
                .subtract(273.15).rename('LST_C');
  return ndvi.addBands(lst);
}


// =====================================================================
// PART 3. LANDSAT COMPOSITES: NDVI + LST (Q1 and Q2)
// A "composite" combines many images into one. We take the MEDIAN of all
// clear pixels, which removes leftover clouds and unusual values.
// =====================================================================

// 3a. Recent years (Landsat 8 + 9), dry season only (Dec to Feb).
// Using the same season every year makes the years comparable.
function recentComposite(year, region) {
  var col = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .merge(ee.ImageCollection('LANDSAT/LC09/C02/T1_L2'))
    .filterBounds(region)
    .filterDate((year - 1) + '-12-01', year + '-02-28');
  return {count: col.size(),
          image: col.map(maskLandsat).map(prepL89).median()};
}

// 3b. Early baseline (Landsat 5 + 7), three years, all months.
// We use all months because the dry season alone had too few images.
function earlyComposite(start, end, region) {
  var col = ee.ImageCollection('LANDSAT/LT05/C02/T1_L2')
    .merge(ee.ImageCollection('LANDSAT/LE07/C02/T1_L2'))
    .filterBounds(region)
    .filterDate(start, end)
    .filter(ee.Filter.lt('CLOUD_COVER', 60));   // skip very cloudy scenes
  return {count: col.size(),
          image: col.map(maskLandsat).map(prepL57).median()};
}


// =====================================================================
// PART 4. DYNAMIC WORLD GREEN SPACE, 10 m (Q1 and Q3)
// Dynamic World is a land cover product built from Sentinel-2 at 10 m.
// We take the most common class over the year (mode), which removes
// seasonal noise.
// Classes: 0 water, 1 trees, 2 grass, 3 flooded vegetation, 4 crops,
//          5 shrub & scrub, 6 built, 7 bare, 8 snow & ice
// Green space = trees (1), grass (2) or shrub & scrub (5).
// =====================================================================

function greenSpace(year, region) {
  var label = ee.ImageCollection('GOOGLE/DYNAMICWORLD/V1')
    .filterBounds(region)
    .filterDate(year + '-01-01', year + '-12-31')
    .select('label')
    .mode();
  var green = label.eq(1).or(label.eq(2)).or(label.eq(5)).rename('green');
  return label.rename('dw_label').addBands(green);   // 2 bands
}


// =====================================================================
// PART 5. WORLDPOP POPULATION BY SEX AND AGE, 100 m (Q3)
// Number of people per 100 m cell, split by sex and age group.
// We export all bands and choose the female bands in R.
// =====================================================================

var worldpop = ee.ImageCollection('WorldPop/GP/100m/R2025A/v1/age_sex')
  .filter(ee.Filter.eq('year', POP_YEAR));

// CHECK 2: copy these band names; we need the female band names in R.
print('CHECK 2 - WorldPop band names:', worldpop.first().bandNames());


// =====================================================================
// PART 6. VIIRS NIGHT-TIME LIGHTS (Q4)
// Monthly cloud-free composites of night brightness (stray light
// corrected by NOAA). The median of 12 months removes unusual months.
// Used as a proxy for lighting in and around green spaces at night.
// =====================================================================

var viirs = ee.ImageCollection('NOAA/VIIRS/DNB/MONTHLY_V1/VCMSLCFG')
  .filterDate(VIIRS_YEAR + '-01-01', VIIRS_YEAR + '-12-31')
  .select('avg_rad')
  .median()
  .rename('night_rad');


// =====================================================================
// PART 7. CREATE ALL EXPORT TASKS
// Nothing is exported until you click RUN on each task in the Tasks tab.
// =====================================================================

['addis', 'nairobi'].forEach(function(city) {
  var region = cities[city];

  // Q1 + Q2: recent Landsat composites (NDVI, LST), 30 m
  RECENT_YEARS.forEach(function(yr) {
    var comp = recentComposite(yr, region);
    // CHECK 3: number of Landsat 8/9 images used (10+ is good)
    print('CHECK 3 - ' + city + ' Landsat images ' + yr + ':', comp.count);
    exportImg(comp.image.toFloat(),
              city + '_landsat_ndvi_lst_' + yr, region, 30);
  });

  // Q1 + Q2: early baseline composite (optional), 30 m
  if (INCLUDE_EARLY) {
    var early = earlyComposite(EARLY_START, EARLY_END, region);
    // CHECK 4: number of Landsat 5/7 images. If 0-2, set INCLUDE_EARLY
    // to false (the export would fail or be mostly empty).
    print('CHECK 4 - ' + city + ' early baseline images:', early.count);
    exportImg(early.image.toFloat(),
              city + '_landsat_ndvi_lst_' + EARLY_LABEL, region, 30);
  }

  // Q1 + Q3: Dynamic World green space, 10 m
  DW_YEARS.forEach(function(yr) {
    exportImg(greenSpace(yr, region).toByte(),
              city + '_dynamicworld_' + yr, region, 10);
  });

  // Q3: WorldPop by sex and age, 100 m
  // (one image per country, so mosaic the images that cover the area)
  exportImg(worldpop.filterBounds(region).mosaic().toFloat(),
            city + '_worldpop_agesex_' + POP_YEAR, region, 100);

  // Q4: VIIRS night-time lights, about 500 m
  exportImg(viirs.toFloat(),
            city + '_viirs_night_' + VIIRS_YEAR, region, 500);
});

// All questions: study area boundaries as shapefiles for R
['addis', 'nairobi'].forEach(function(city) {
  Export.table.toDrive({
    collection: ee.FeatureCollection([ee.Feature(cities[city], {city: city})]),
    description: city + '_study_area',
    folder: DRIVE_FOLDER,
    fileFormat: 'SHP'
  });
});

// (Part 8, a diagnostic used only to test the 2005 baseline, was removed
//  when the baseline was dropped.)
