import assert from "node:assert/strict";
import test from "node:test";
import { buildOpenStreetMapHtml } from "../utils/openStreetMapHtml.js";

test("builds an attributed OpenFreeMap view with a draggable marker", () => {
  const html = buildOpenStreetMapHtml({ latitude: -23.55, longitude: -46.63 });

  assert.match(html, /tiles\.openfreemap\.org\/styles\/liberty/);
  assert.match(html, /maplibre-gl@5\.6\.2/);
  assert.match(html, /maplibregl\.Marker\(\{ element: markerElement, draggable: true \}\)/);
  assert.match(html, /OpenFreeMap<\/a>.*OpenMapTiles.*OpenStreetMap/s);
  assert.match(html, /-46\.63, -23\.55/);
  assert.match(html, /type: 'select'/);
});

test("uses safe default coordinates when stored coordinates are invalid", () => {
  const html = buildOpenStreetMapHtml({ latitude: 999, longitude: "invalid" });

  assert.match(html, /var initial = \[-42\.64, -19\.55\]/);
});
