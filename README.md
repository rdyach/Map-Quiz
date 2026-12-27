# Map-Quiz

A site for learning the 197 countries of the world, and the 50 US states and their capitals, by finding and naming them on a map.

## Run it

The page loads its map data with `fetch`, so open it through a local web server rather than as a file:

    python3 -m http.server 8000

Then visit http://localhost:8000. It needs an internet connection for D3 and the font.

Progress is kept in the browser. When the page is opened as a Claude artifact, it is also saved to the viewer's account.

## Files

- `index.html`: the whole site
- `world.json`, `us.json`: map shapes, names and capitals, one place per line. These are generated, so change the build script instead.
- `data-build/`: the script that makes those two files. US capitals and state facts are in `states.txt`.

To rebuild the data:

    cd data-build
    npm install
    npm run build

## Data

Country and US state shapes come from [world-atlas](https://github.com/topojson/world-atlas) (Natural Earth) and [us-atlas](https://github.com/topojson/us-atlas) (US Census Bureau). Country names and capitals come from [world-countries](https://github.com/mledoze/countries), with some corrections in `build.js`.
