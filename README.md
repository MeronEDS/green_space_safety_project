 # Green Space Change, Urban Heat and Women's Safety in Addis Ababa and Nairobi


## Project description

Addis Ababa and Nairobi have urbanised rapidly over the past few decades, and both cities, especially Addis Ababa, have added new green spaces as part of urban renewal. This project examines how green space has changed and how it relates to the urban heat island effect. It also asks whether these green spaces are accessible and safe for residents, with a focus on women and girls.

## Research questions

1. **How have green space and built-up land changed in and around Addis Ababa and Nairobi?**
2. **How is green space associated with land surface temperature?**
3. **How equitably are green spaces distributed, and how many women and girls live within walking distance of them?**
4. **Do women feel less safe than men in their neighbourhoods in each city?** *(focus of the current cleaning script)*

## Data

### Used in the current script
| File | What it contains | Source |
|---|---|---|
| `ETH_R9.data_.final_.wtd_release.03Oct23.sav` | Afrobarometer Round 9 survey, Ethiopia (2023), 2,400 respondents | [afrobarometer.org](https://www.afrobarometer.org/data/) – downloaded [27/12/2026] |
| `KEN_R10.Data_28June24.wtd_.final_.release_updated.13Feb25.sav` | Afrobarometer Round 10 survey, Kenya (2024), 2,400 respondents | [afrobarometer.org](https://www.afrobarometer.org/data/) – downloaded 27/12/2026] |

Variables used: region, urban/rural, gender, how often the respondent felt unsafe (0 = Never to 4 = Always), and the survey weight `withinwt_hh`.

**The raw data is not posted in this repository.** Afrobarometer's terms do not allow redistribution. Anyone can download the files and codebooks free from the link above and place them in `raw_data/`.

### Planned for later scripts
- Landsat 8/9 (NDVI and land surface temperature) and Landsat 7 (2005 baseline), via Google Earth Engine
- Dynamic World 10 m land cover (green space), via Google Earth Engine
- WorldPop 2025 population by sex and age, 100 m
- VIIRS night-time lights (proxy for lighting in green spaces)
- Administrative boundaries (Addis Ababa woredas, Nairobi wards) from geoBoundaries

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
