# Lisensi data

Dibangkitkan dari `data/sumber.json` dengan `pnpm lisensi`. Jangan disunting langsung.

Berkas ini mencatat lisensi data pihak ketiga. Ini bukan nasihat hukum. Tafsir ODbL perlu dicek ahli hukum sebelum kontrak travel pertama.

## Dipakai

### Copernicus DEM GLO-30

- ID: `copdem-glo30`
- Situs: <https://registry.opendata.aws/copernicus-dem/>
- Lisensi: [Licence for the use of the Copernicus WorldDEM-30](https://docs.sentinel-hub.com/api/latest/static/files/data/dem/resources/license/License-COPDEM-30.pdf)
- Boleh komersial: ya. Turunan wajib berlisensi sama: tidak.
- Diambil: 2026-12-25, sha256 `909880fc46ca9391df501db1ad849bf912f14ff16b817140a06d1858dda7b435`
- Catatan: Model permukaan: gedung ikut terekam. Petak N21 E039 dan N21 E040, sekitar 82 MB. Atribusi disalin dari Pasal 6(b) dan 6(c) lisensi. Lisensi tidak menyebut larangan komersial; cek ahli hukum sebelum kontrak.

> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved
>
> The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30

### Overture Maps Buildings

- ID: `overture-buildings`
- Situs: <https://docs.overturemaps.org/guides/buildings>
- Lisensi: [ODbL 1.0](https://opendatacommons.org/licenses/odbl/)
- Boleh komersial: ya. Turunan wajib berlisensi sama: ya.
- Diambil: 2026-12-25, sha256 `9aa220b2a512756b316d5426597e654dd988a5d4ddf2ce376b2431f69f6c340d`
- Catatan: Rilis 2026-12-16.0, dipotong ke wilayah terrain dengan `python -m buildings.extract`. 181.613 tapak: 167.702 dari Microsoft, 13.911 dari OpenStreetMap. Hanya 166 yang punya tinggi atau jumlah lantai. Overture menghapus rilis lama setelah sekitar dua bulan, jadi simpan berkas di pipeline/raw/overture/.

> © OpenStreetMap contributors. Available under the Open Database License.
>
> Esri Community Maps contributors. Available under CC BY 4.0.
>
> Global ML Building Footprints. Licensed by Microsoft under the Open Database License.
>
> Google Open Buildings. Available under CC BY 4.0.

### Overture Maps Transportation

- ID: `overture-transportation`
- Situs: <https://docs.overturemaps.org>
- Lisensi: [ODbL 1.0](https://opendatacommons.org/licenses/odbl/)
- Boleh komersial: ya. Turunan wajib berlisensi sama: ya.
- Diambil: 2026-12-25, sha256 `544f6b8c9277099ced3bb21660126ce2b9d4a2ad5557005d3b6428691cec2f0d`
- Catatan: Rilis 2026-12-16.0. 72.188 ruas di wilayah terrain: 61.148 dari OpenStreetMap, 11.040 dari TomTom. Dipakai PRD-07 untuk mematikan noise di jalan, dan PRD-09 untuk jalannya.

> © OpenStreetMap contributors. Available under the Open Database License.
>
> Data from TomTom.

### OpenStreetMap

- ID: `osm`
- Situs: <https://www.openstreetmap.org/copyright>
- Lisensi: [ODbL 1.0](https://www.openstreetmap.org/copyright)
- Boleh komersial: ya. Turunan wajib berlisensi sama: ya.
- Diambil: belum
- Catatan: Untuk jalan, terowongan, blok Mina, gerbang, dan orientasi Ka'bah. Diambil dengan kueri mulai PRD-09. Sudah dipakai: titik asal dunia (keputusan 0005), empat ukuran di PRD-05, dan kawasan fokus terrain di data/kawasan-fokus.geojson.

> © OpenStreetMap contributors. Available under the Open Database License.

## Dilarang sebagai bahan

### Google Photorealistic 3D Tiles

- ID: `google-3d-tiles`
- Situs: <https://developers.google.com/maps/documentation/tile/policies>
- Lisensi: [Google Maps Platform Terms](https://developers.google.com/maps/documentation/tile/policies)
- Boleh komersial: tidak. Turunan wajib berlisensi sama: tidak.
- Diambil: belum
- Catatan: DILARANG sebagai bahan: tidak boleh diekstrak, disimpan, dipakai luring, atau dibaca ukurannya
