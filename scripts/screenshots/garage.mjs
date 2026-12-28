// Renders the garage cards with the mock garage and saves the README screenshots.
// Usage: npm install && npm run build && node scripts/screenshots/garage.mjs
// Renders garage-open, garage-closed, garage-two, garage-co, garage-more, garage-catalogue and garage-narrow, then garage-mini-open,
// garage-mini-closed and garage-mini-zoom, each with its -dark twin.
import { pair, shoot } from "./harness.mjs";
import { pageScript, setup } from "./mock.mjs";

// Stills: animations: false holds the door still, so a capture only changes when the card does.
const still = (file, s) => pair(file, { ...s, config: { animations: false, ...s.config } });
const scenes = ["open", "closed", "two", "co", "more"].flatMap((scene) => still(scene, { scene }));
// Two cars of the catalogue, both parked inside.
const catalogue = still("catalogue", {
  scene: "both",
  config: { vehicles: [{ entity: "device_tracker.family_car", name: "Family car", model: "renault-espace" }, { entity: "device_tracker.van", name: "Van", model: "renault-captur", paint: "#335688" }] },
});
await shoot({ prefix: "garage", tag: "garage-card", shots: [...scenes, ...catalogue, ...still("narrow", { scene: "open", width: 300 })], setup, ws: pageScript() });
await shoot({
  prefix: "garage-mini",
  tag: "garage-mini-card",
  shots: [...still("open", { scene: "open" }), ...still("closed", { scene: "closed" }), ...still("zoom", { scene: "open", open: ".zoom" })],
  setup,
  ws: pageScript(),
});
