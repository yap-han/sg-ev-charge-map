# Charge Atlas · Public EV charging

An interactive map of public EV charging locations and connector density. Search by site name or postal code. Switch between points, a smooth heatmap and their overlay. The map is a dated study of infrastructure, not a live charging or navigation service.

## Vehicle adoption

The adoption columns cover the reporting jurisdictions, which differ from the 15 km infrastructure circles. Treat them as context. **These data do not measure charger use or explain why drivers chose an EV.** A dash means that a comparable 2025 figure could not be verified. A zero would mean an observed zero.

- BEV fleet share divides battery-electric passenger cars by the corresponding passenger-car fleet at the end of 2025. Hybrids and plug-in hybrids are excluded from BEV counts.
- New BEV share divides electric first registrations by all passenger-car first registrations in calendar 2025. First registrations can include imported used cars, notably in Oslo. Reporting practices vary.
- Fleet share change subtracts the end-2024 share from the end-2025 share in percentage points, before display rounding where counts are available.
- Fast DC share is a supply measure included in the charging mix group. The table uses all supported city connectors. A ≥ sign gives a lower bound rounded down when DC ratings are missing. None of these figures are actual charging sessions.

### Registry inputs

| Reporting area | End 2024 BEVs / cars | End 2025 BEVs / cars | 2025 electric / all first registrations |
|---|---:|---:|---:|
| Singapore | 26,225 / 657,744 | 49,110 / 659,889 | 23,684 / 52,678 |
| Oslo | 132,760 / 278,950 | 120,469 / 246,809 | 22,625 / 23,493 |
| Hong Kong | 107,762 / 630,711 | 144,655 / 635,933 | 37,467 / 51,035 |
| Paris | — | ≤ 38,293 / 603,164 | ≤ 13,299 / 104,079 |
| Kuala Lumpur | — | — | 3,580 / 29,708 |

- Singapore uses [LTA monthly vehicle statistics, Cars, Electric and Total](https://www.lta.gov.sg/content/dam/ltagov/who_we_are/statistics_and_publications/statistics/pdf/M09-Vehs_by_Fuel_Type.pdf) and [all new car registrations reported from LTA figures](https://www.businesstimes.com.sg/singapore/evs-made-record-45-new-car-registrations-singapore-2025). The separate adoption dashboard excludes tax-exempt vehicles and has a different denominator.
- Oslo uses Statistics Norway via Bilstatistikken, [fleet](https://bilstatistikken.no/fylke/oslo) and [first registrations](https://bilstatistikken.no/nyregistreringer/oslo), CC BY 4.0. Registered vehicle locations can change with company fleet reporting.
- Hong Kong uses [Transport Department December 2025 Table 4.1(a), private cars](https://www.td.gov.hk/filemanager/sc/content_5378/2512_c.pdf#page=67), registered rather than licensed vehicles.
- Paris uses [SDES fleet figures for Paris](https://parcautofrance.fr/commune/paris-75056/) on 1 January 2025 and 2026. The latter is provisional. The [SDES first registration file](https://data.statistiques.developpement-durable.gouv.fr/dido/api/v1/datafiles/47354cb5-a501-446c-a4f7-1840d6e92f05/csv) uses IMMAT_2025 for passenger vehicles in Paris across both user classes. Both French series combine BEVs with hydrogen cars. The displayed percentages are upper bounds rounded upwards. A BEV-only annual change cannot be inferred.
- Kuala Lumpur uses [JPJ, 2025 car registration transactions](https://data.gov.my/data-catalogue/registration_transactions_car). Filter W.P. Kuala Lumpur offices and motorcars, MPVs and jeeps, excluding pick-ups and window vans. Count electric fuel only. Excludes transactions recorded under Rakan Niaga. This is an office-based proxy and cannot identify all residents' registrations.
- Amsterdam, New York and Shenzhen have no verified matching inputs in this release. Avoid combining commercial and passenger vehicles, changing the reference year, or treating Chinese new-energy vehicles as BEVs.

The table in markets.js uses the counts of total, confirmed fast and unrated DC connectors from the published city bundles. Recompute them when the station data change. The automated browser checks compare all eight table cells per city against the default cards. The table stays fixed when the map is filtered.

## International data

The site displays 15 km city samples only. Singapore and Amsterdam provide the most substantial comparison of screened official feeds. New York adds river crossings, Paris a fast-charger-heavy sample and Kuala Lumpur a regional contrast. Sparse Oslo and Hong Kong listings and historical Shenzhen data provide context only. Site counts do not measure source completeness. Use the city names in the always-visible table to switch views. Run python tools/cities.py after updating urban data to rebuild the compact files with remapped endpoints. The page loads one city bundle and a small shared table. The comparison table uses all supported plugs, independent of the map filters. These are **samples with unequal coverage**. A large distance can indicate missing records. Do not rank national readiness from these samples.

- Singapore uses the LTA snapshot below. Only Singapore has full-dataset road statistics. The other markets use explicit plug filters because equivalent local vehicle trims are unverified. Plug fit does not establish payment or vehicle authorisation.
- Netherlands uses [NDW DOT-NL](https://docs.ndw.nu/data-uitwisseling/interface-beschrijvingen/dafne-api/dafne_api_consumer_pull/) under [NDW open data terms](https://docs.ndw.nu/algemeen/data-gebruiksvoorwaarden/). Counts use labelled connectors, operational status codes and supported standards. Missing max_electric_power is unknown. Parking exclusions and duplicate keys are in tools/markets.py.
- France, Norway, Malaysia, Hong Kong and the US use a filtered [Open Charge Map export](https://github.com/openchargemap/ocm-export/tree/f6fc24a285f48a3e21c922d0bc836c59d37c3a8d), 27 December 2026. Credits to Open Charge Map contributors and NOBIL by Enova under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [data.gouv.fr under Open Licence](https://www.etalab.gouv.fr/wp-content/uploads/2014/05/Licence_Ouverte.pdf) and AFDC data provided by NREL for the US DOE. See [provider terms](https://github.com/openchargemap/ocm-export/blob/main/data/referencedata.json). This project groups coordinates and applies filters. It uses only provider IDs 1, 2, 19 and 28, operational locations marked public or pay-at-location, supported plugs with positive reported quantities, and excludes Tesla-only operator ID 23. Membership and unknown access are omitted. Some listings may overlap or be stale. Norway and Hong Kong in particular have low retention. These are not national registries. Unrated DC plugs count toward the denominator. The ≥ symbol indicates a lower bound.
- Mainland China uses a separate [OpenStreetMap](https://www.openstreetmap.org/copyright) derivative from [Geofabrik](https://download.geofabrik.de/asia/china.html), available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Publicly tagged station nodes and ways only, with Hong Kong and Macau extracts excluded. One weight per location. No estimated connectors, plug types or power. Do not compare site intensity with connector intensity. Road data © OpenStreetMap contributors, ODbL.

The mainland China snapshot and the Shenzhen case study come from separate sources. The historical Shenzhen layer uses [Li et al., UrbanEV](https://doi.org/10.1038/s41597-025-04874-4), September 2022 through February 2023, [CC0 data](https://github.com/IntelligentSystemsLab/UrbanEV/blob/main/data/inf_raw.csv). Group duplicate coordinates and count one location per pin. Coordinates are used as supplied and the geographic datum is unconfirmed. Applying modern roads to historical sites gives illustrative spacing only. Beijing was excluded because zero eligible points fell in its study circle during the audit.

### Urban distance method

tools/urban.py defines study centres. The Shenzhen workflow overrides the mainland centre to 114.06° E, 22.55° N. Each sample includes only pins within 15 km of the centre. Both endpoints must be in that circle. Roads may leave it. Boundary exclusions can increase gaps. Distinct coordinates can share an entrance. Regional OSRM extracts omit some roads across borders. Exclude origins and destinations snapped over 150 m away. A spatial index orders candidates using snapped road locations, then OSRM returns car distances. The mean and maximum include only reachable origins. The table shows the number included. These are backup drives, not resident access estimates. City figures cannot be substituted for national figures.

For a refresh, build snapshots, route the same data and verify dates and IDs. The workflow run IDs in the release workflows point to temporary GitHub artifacts. Update them for fresh runs. Published JSON is self-contained. Run python tools/verify_markets.py and node tools/check.cjs before publishing. Only the final publishing job writes generated market and route JSON.

## Singapore snapshot

Contains information from [LTA DataMall EV Charging Points Batch](https://datamall.lta.gov.sg/content/datamall/en/dynamic-data.html) accessed on 2 January 2027, made available under the [Singapore Open Data Licence v1.0](https://datamall.lta.gov.sg/content/datamall/en/SingaporeOpenDataLicence.html). The batch timestamp was 00:25 Singapore time. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The offline outline is schematic.

| Filter | Unique pins | Connectors |
| --- | ---: | ---: |
| All screened public connectors | 1,835 | 8,311 |
| Type 2 AC | 1,770 | 7,956 |
| CCS2 DC ≥50 kW | 147 | 341 |
| CCS2 DC ≥100 kW | 97 | 245 |

These categories overlap. Counts measure listed connectors, not simultaneous sessions. No test of availability or entry rights was made at an individual site.

## Public access assumption

Compare the facilities a driver of any make can use, subject to physical plug compatibility. Routine parking fees and open registration are allowed. Owner-only, fleet, tenant, membership, season and restricted parking do not count. A matching plug alone cannot establish authorisation. This avoids giving one vehicle credit for access that is unavailable to the general public.

The source provides neither a definitive public-access field nor operating hours in this snapshot. [LTA guidance](https://www.lta.gov.sg/content/dam/ltagov/industry_innovations/Technologies/Electric_Vehicles/PDF/Guidelines%20for%20the%20Supply%20of%20EV%20Chargers.pdf) distinguishes public facilities from restricted premises. We use a conservative proxy, not an audited census.

- Include numbered public-housing-style block listings served by the five operators in the build script, supported by the [HDB car park rollout](https://www.lta.gov.sg/content/ltagov/en/newsroom/2022/11/news-releases/more_EV_charging_points_to_be_deployed.html). Public parking at housing estates is different from a private home charger.
- Also include identified retail destinations, fuel stations, selected park car parks and public venues. Omit ambiguous addresses and unidentified premises. Explicit restriction indicators override inclusion. No general residential or landed address rule allows a record into the map.
- Exclude all Tesla-operated equipment except the publicly opened Dunearn Village location, including when a Tesla is selected. See [reporting on Dunearn Village](https://www.straitstimes.com/singapore/transport/faster-charging-fewer-apps-tesla-opens-chargers-to-other-evs-simplygo-rolls-out-search-and-pay). This may omit open destination chargers. Refresh this evidence before each release.
- From 12,219 source connector IDs, 3,908 did not pass screening. That difference is not a count of private chargers. Venue names can misclassify access in either direction. Review reported errors against operator or car park evidence.

## Counting and comparison

One marker represents one exact coordinate pair. Each distinct evCpId contributes one unit of weight. The heatmap estimates connectors per square kilometre using a Gaussian kernel centred on each location. Tap the heatmap to sample the density. Use Points or Both to inspect individual sites.

The standard deviation is 320 m at city scale. This blends nearby sites while preserving neighbourhood variation. Contributions are truncated at four standard deviations per axis. The renderer adjusts for Web Mercator scale at each latitude and caches a padded viewport during pans. At country scale the width doubles in steps to maintain at least 1.5 screen pixels at the equator. The legend shows the active width. At 320 m smoothing, connector colours follow the same stops across filters and markets with red at 125 or more. Wider views adjust the displayed stops to keep lower densities legible. Compare matching widths and units only. The gradient uses a nonlinear scale to keep sparse areas visible.

Compare areas at the same smoothing width. Colour can extend over water or across barriers. It represents nearby infrastructure density and does not establish road access or availability. Road metrics use the underlying locations independently.

Prefer the five most registered local battery-electric models, falling back to model-level annual sales. [LTA fleet statistics](https://www.lta.gov.sg/content/dam/ltagov/who_we_are/statistics_and_publications/statistics/pdf/MVP01-6_Cars_by_make.pdf) provide make totals. A complete model ranking was not verified. The five local examples are illustrative and unranked. They and the international reference assume Type 2 AC and CCS2 DC. The map can legitimately look identical across these vehicles. Charging filters use station ratings. They do not predict power accepted by a particular battery.

## Road distance and fast charging

Each eligible map pin counts once. For each pin, find the shortest outbound **driving distance among OSRM's preferred car routes** to other eligible pins. Average these distances for typical backup spacing. The largest is the maximum charging gap. Select the maximum to see its route. Neither statistic measures travel from homes or the distance between the two most distant stations. Changing the filter changes both origins and destinations.

| Singapore filter | Mean | Maximum |
| --- | ---: | ---: |
| All | 0.41 km | 6.71 km |
| Type 2 AC | 0.40 km | 6.71 km |
| DC ≥50 kW | 1.39 km | 4.61 km |
| DC ≥100 kW | 1.74 km | 7.40 km |

Fast-charging penetration is the share of all vehicle-compatible public connectors rated **DC ≥50 kW**. The denominator includes AC and DC regardless of the display filter, so selecting fast chargers preserves the network baseline. The Singapore snapshot has 341 / 8,311 = 4.1%. This study uses 50 kW to match its first DC filter. At 400 V, 125 A delivers 50 kW and 50 A delivers 20 kW. Voltage alone cannot distinguish them. Actual power varies with battery limits, temperature and load sharing.

The [2 January routing run](https://github.com/yap-han/sg-ev-charge-map/actions/runs/53264527295) used [OSRM](https://project-osrm.org/) with [Geofabrik](https://download.geofabrik.de/asia/malaysia-singapore-brunei.html) OpenStreetMap data. The script uses a conservative geographic lower bound between matched road points to skip distant candidates in Singapore. Only routed distances enter the statistics. All 1,835 pins had a reachable alternative. Two origins returned zero distance and two pins matched roads over 100 m away. These are included. Separate pins may share a car park or access road. Entrances, internal roads and one-way restrictions can affect results. No live traffic, waiting times or current occupancy are modelled.

After rebuilding the station data, run Singapore road metrics from Actions. Review nearest.csv and copy data/roads.js from the artifact before testing and publishing. The routing script and its geographic bound, connector families and download extent need review for each new market.

## Deployment and extensions

Use GitHub Pages, Deploy from a branch, main, root. No build service, keys, analytics or geolocation required. Standard online tiles load for the visible area. Serve the repository over HTTP to load city JSON. For larger traffic, provision a suitable map tile provider under its own usage terms.

For the pinned snapshot, run `node tools/check.cjs`. To regenerate with Python 3, keep the input outside this repository and run `python tools/build_sg.py PATH_TO_BATCH`. Review the source date, access rules, totals and test expectations. Never upload private source records or API credentials.

For a new geography, add an independently screened data module and local configuration. Each point has longitude, latitude, display label and groups of plug code, kW and count. Use local vehicle trims, public access evidence, dates and projection parameters. Compare city regions first with identical breakpoints and the international reference. For very large national datasets, precompute density tiles with overlap at the edges using the same weights and widths. The current browser still loads all pins. Document incompatible local standards.
