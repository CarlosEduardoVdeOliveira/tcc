export function buildOpenStreetMapHtml(coordinates) {
  if (
    coordinates?.latitude === null ||
    coordinates?.latitude === undefined ||
    coordinates?.longitude === null ||
    coordinates?.longitude === undefined ||
    coordinates?.latitude === "" ||
    coordinates?.longitude === ""
  ) {
    coordinates = null;
  }
  const latitude = Number(coordinates?.latitude);
  const longitude = Number(coordinates?.longitude);
  const validCoordinates =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;
  const initialLatitude = validCoordinates ? latitude : -19.55;
  const initialLongitude = validCoordinates ? longitude : -42.64;

  return `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
    <link rel="stylesheet" href="https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.css" />
    <style>
      html, body, #map { width: 100%; height: 100%; margin: 0; padding: 0; background: #e5e7eb; }
      .attribution { position: absolute; z-index: 2; left: 2px; bottom: 2px; max-width: calc(100% - 8px); padding: 2px 4px; border-radius: 3px; background: rgba(255,255,255,.88); color: #333; font: 9px/1.2 sans-serif; white-space: nowrap; }
      .attribution a { color: #245a83; }
    </style>
  </head>
  <body>
    <div id="map" aria-label="Mapa de localização"></div>
    <div class="attribution"><a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://openmaptiles.org">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></div>
    <script src="https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.js"></script>
    <script>
      (function () {
        function send(message) {
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify(message));
          }
        }

        if (!window.maplibregl) {
          send({ type: 'tiles-unavailable' });
          return;
        }

        var initial = [${initialLongitude}, ${initialLatitude}];
        var map = new maplibregl.Map({
          container: 'map',
          style: 'https://tiles.openfreemap.org/styles/liberty',
          center: initial,
          zoom: 14,
          attributionControl: false
        });
        map.addControl(new maplibregl.NavigationControl(), 'top-right');
        var markerElement = document.createElement('div');
        markerElement.style.cssText = 'width:20px;height:20px;border-radius:50% 50% 50% 0;background:#2484c6;border:3px solid white;box-shadow:0 1px 4px #333;transform:rotate(-45deg);';
        var marker = new maplibregl.Marker({ element: markerElement, draggable: true })
          .setLngLat(initial)
          .addTo(map);
        var failedTiles = 0;

        function select(point) {
          marker.setLngLat(point);
          send({ type: 'select', latitude: point[1], longitude: point[0] });
        }

        map.on('click', function (event) { select([event.lngLat.lng, event.lngLat.lat]); });
        marker.on('dragend', function () { select(marker.getLngLat().toArray()); });
        map.on('error', function () {
          failedTiles += 1;
          if (failedTiles >= 2) send({ type: 'tiles-unavailable' });
        });
        map.on('idle', function () {
          failedTiles = 0;
          send({ type: 'tiles-available' });
        });

        window.setMapMarker = function (latitude, longitude) {
          var point = [longitude, latitude];
          marker.setLngLat(point);
          map.setCenter(point);
        };
      })();
    </script>
  </body>
</html>`;
}
