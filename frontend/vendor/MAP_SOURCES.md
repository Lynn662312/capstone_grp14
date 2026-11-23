# Map data and runtime

- `leaflet/` contains [Leaflet 1.9.4](https://leafletjs.com/download.html) and its [BSD 2-clause license](leaflet/LICENSE).
- `southeast-asia.geojson` contains a rounded Southeast Asia subset of the [Natural Earth 1:50m admin-0 countries, version 5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson) dataset. Natural Earth places the data in the [public domain](https://www.naturalearthdata.com/about/terms-of-use/).
- The demo map fetches these assets locally. It uses a regional geographic basemap and does not require external tile requests.
