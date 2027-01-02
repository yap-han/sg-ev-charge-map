# Charge Atlas · Singapore

An interactive map of public EV charging locations and connector density. Search by site name or postal code. Switch between points, a smooth heatmap and their overlay. The map is a dated study of infrastructure, not a live charging or navigation service.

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

The standard deviation is 320 m at city scale. This blends nearby sites while preserving neighbourhood variation. Contributions are truncated at four standard deviations per axis. The renderer adjusts for Web Mercator scale at each latitude and caches a padded viewport during pans. At country scale the width doubles in steps to maintain at least 1.5 screen pixels at the equator. The legend shows the active width. Colours follow the same stops across filters and markets, with red at 125 or more. The gradient uses a nonlinear scale to keep sparse areas visible.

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

Use GitHub Pages, Deploy from a branch, main, root. No build service, keys, analytics or geolocation required. Standard online tiles load for the visible area. Opening index.html from disk uses the schematic outline. For larger traffic, provision a suitable map tile provider under its own usage terms.

For the pinned snapshot, run `node tools/check.cjs`. To regenerate with Python 3, keep the input outside this repository and run `python tools/build_sg.py PATH_TO_BATCH`. Review the source date, access rules, totals and test expectations. Never upload private source records or API credentials.

For a new geography, add an independently screened data module and local configuration. Each point has longitude, latitude, display label and groups of plug code, kW and count. Use local vehicle trims, public access evidence, dates and projection parameters. Compare city regions first with identical breakpoints and the international reference. For very large national datasets, precompute density tiles with overlap at the edges using the same weights and widths. The current browser still loads all pins. Document incompatible local standards.
