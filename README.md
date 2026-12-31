 # Green Space Change, Urban Heat and Women's Safety in Addis Ababa and Nairobi


## Project description

Addis Ababa and Nairobi have urbanised rapidly over the past few decades, and both cities, especially Addis Ababa, have added new green spaces as part of urban renewal. This project examines how green space has changed and how it relates to the urban heat island effect. It also asks whether these green spaces are accessible and safe for residents, with a focus on women and girls.
  
## Research questions   

1. **How have green space and built-up land changed in and around Addis Ababa and Nairobi?**
2. **How is green space associated with land surface temperature?**
3. **How equitably are green spaces distributed, and how many women and girls live within walking distance of them?**
4. **Do women feel less safe than men in their neighbourhoods in each city?** *(focus of the current cleaning script)*

## Data Sources

All data are public secondary sources. Raw files are **not** posted in this repository (licence limits and file size). The links below explain where to get each one.

### 1. Afrobarometer surveys (Research Question 4)
- **What:** Ethiopia Round 9 (2023) and Kenya Round 10 (2024), SPSS `.sav` files, 2,400 respondents each, with codebooks.
- **Source:** [afrobarometer.org/data](https://www.afrobarometer.org/data/). Free download; redistribution is not allowed, so the files are not in this repo.
- **Variables and units:**
  - Felt unsafe: ordinal, 0 = Never, 1 = Just once or twice, 2 = Several times, 3 = Many times, 4 = Always
  - Gender: categorical (Man / Woman)
  - Age: years. Education: ordinal, 0 = no schooling to 9 = post-graduate
  - Survey weight `withinwt_hh`: unitless
- **Issues found:**
  - Gender is `Q100` in Ethiopia but `Q101` in Kenya (in Ethiopia, `Q101` is race). Education is `Q94` in Ethiopia and `Q96` in Kenya.
  - The safety question differs: `Q7A` in Ethiopia ("felt unsafe walking in your neighbourhood") and `Q9` in Kenya ("felt unsafe in home or neighbourhood").
  - Answers are stored as labelled numbers, and missing answers as codes (8/98 = Refused, 9/99 = Don't know, 998/999 for age, -1 = Missing).
  - City samples are small: 128 respondents in Addis Ababa and 216 in Nairobi. No missing answers to the safety question in either city.

### 2. Landsat 8/9 Collection 2 Level-2 (Research Questions 1 and 2)
- **What:** Dry-season (Dec–Feb) median composites for 2015 and 2025, exported with `scripts/gee_export_all.js`.
- **Source:** USGS via [Google Earth Engine](https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LC08_C02_T1_L2)
- **Variables and units:** NDVI (unitless, -1 to 1); land surface temperature (°C); 30 m pixels.
- **Issues found:**
  - A 2005 baseline was tried and dropped: Landsat 5 had no images for either city, and Landsat 7 has striped data gaps. The study uses 2015 and 2025 only.
  - Nairobi has fewer cloud-free images than Addis Ababa (6 vs 16 in 2015).
  - Empty pixels (outside the study area or under clouds) are stored as 0, not NA.

### 3. Dynamic World land cover (Research Questions 1 and 3)
- **What:** Most common land cover class per pixel for 2017 and 2025, based on Sentinel-2.
- **Source:** Google and World Resources Institute via [Google Earth Engine](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_DYNAMICWORLD_V1)
- **Variables and units:** Land cover class (categorical, 0–8); green space (1 = trees, grass or shrub; 0 = other); 10 m pixels.
- **Issues found:** Areas outside the study area are stored as 0, the same code as water, so they must be masked before counting.

### 4. WorldPop population by sex and age (Research Question 3)
- **What:** Estimated population for 2025.
- **Source:** [WorldPop](https://www.worldpop.org/) via Google Earth Engine
- **Variables and units:** People per 100 m grid cell, by sex and 5-year age group (62 bands, e.g. `T_F` = all females).
- **Issues found:** Age groups don't split at 18, so "girls" means females aged 0–19. These are modelled estimates, not census counts.

### 5. VIIRS night-time lights (Research Question 4)
- **What:** 2024 median of monthly cloud-free composites.
- **Source:** NOAA via [Google Earth Engine](https://developers.google.com/earth-engine/datasets/catalog/NOAA_VIIRS_DNB_MONTHLY_V1_VCMSLCFG)
- **Variables and units:** Night-time radiance (nW/cm²/sr); about 500 m pixels.
- **Issues found:** Too coarse to measure lighting inside individual parks, so it is used only as an area-level proxy (average brightness per woreda or ward).

### 6. Boundaries
- **What:** Study areas (each city boundary plus a 10 km buffer, from FAO GAUL via Earth Engine), Addis Ababa woredas and Nairobi wards.
- **Source:** [geoBoundaries](https://www.geoboundaries.org/) (ADM3 level)
- **Units:** Polygons in latitude/longitude (EPSG:4326).
- **Issues found:**
  - Data must be reprojected to metres (UTM 37N for Addis Ababa, 37S for Nairobi) to measure areas and distances.
  - Re-running the Earth Engine export created duplicate "(1)" files, which were deleted.

### How the datasets fit together
- **Geography links the spatial data.** Each raster (Landsat, Dynamic World, WorldPop, VIIRS) is summarised for each woreda (Addis Ababa) or ward (Nairobi) using the boundary polygons. This gives one table with a row per area: green space share, mean land surface temperature, female population and night brightness.
- **Afrobarometer links at city level only.** The survey doesn't record each respondent's woreda or ward, so it is compared at the city level (women vs men, Addis Ababa vs Nairobi), not joined to individual areas.
## Repository structure

```
green_space_safety_project/
|-- README.md          <- this file
|-- raw_data/          <- original data, never edited (not posted; see Data)
|-- clean_data/        <- written by 1_data_clean.ipynb
|-- figures/           <- plots and tables from analysis scripts
|-- scripts/           <- notebooks, numbered in the order they run
    |-- 0_project_setup.ipynb
    |-- 1_data_clean.ipynb
```

## How to run the code

1. Download the two Afrobarometer `.sav` files and put them in `raw_data/` in a Google Drive folder called `green_space_safety_project`.
2. Open each notebook in Google Colab. At the top of each, mount Google Drive using the **Python** runtime, then switch the runtime to **R**.
3. Run the notebooks in order:
   - `0_project_setup.ipynb` – creates the project folders
   - `1_data_clean.ipynb` – cleans the survey data and writes `clean_data/afrobarometer_safety_clean.csv`

## Cleaning steps and known data issues

**Steps in `1_data_clean.ipynb`:**
1. Selected 6 of the hundreds of variables and gave them the same names in both countries.
2. Kept only Addis Ababa (region code 1349) and Nairobi (region code 2306).
3. Turned labelled numbers into readable categories, and converted the missing-value codes (8 = Refused, 9 = Don't know, -1 = Missing) to NA.
4. Created a simple yes/no `felt_unsafe` variable (Never = No; once or more = Yes).
5. Combined the two cities into one table.

**Known issues:**
- **Different variable names:** gender is `Q100` in Ethiopia but `Q101` in Kenya (where `Q101` in Ethiopia is race). The safety question is `Q7A` in Ethiopia and `Q9` in Kenya.
- **Different question wording:** Ethiopia asks about feeling unsafe *walking in the neighbourhood*; Kenya asks about feeling unsafe *in the home or neighbourhood*. Comparisons between the cities should be made with care.
- **Small city samples:** 128 respondents in Addis Ababa and 216 in Nairobi (344 in total), so results split by gender rest on small groups.
- **No missing answers** to the safety question in either city sample.
- Percentages should use the survey weight `withinwt_hh`.

## Status and next steps

- [x] Project folders and setup notebook
- [x] Data cleaning script for Afrobarometer survey data
- [ ] Exploratory data analysis: women vs men feeling unsafe, by city
- [ ] Earth Engine data: green space change, NDVI and land surface temperature
- [ ] Green space access for women and girls

AI Disclosure

I used Claude  as a learning assistant for this project. The research topic, its focus on women's safety in green spaces in Addis Ababa and Nairobi, and the final research questions are my own. Claude helped me refine the questions and scope, identify possible secondary data sources, and draft some  code for the Google Earth Engine export script , as well as refine the text of this README.

I made the decisions about which datasets, cities, years and variables to use. I downloaded the data, ran all the code myself in Google Colab and Earth Engine, checked the outputs at each step, and identified and fixed problems as they came up (for example, failed exports and mismatched variable names between countries). 
