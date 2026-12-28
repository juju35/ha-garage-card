import assert from "node:assert/strict";
import { test } from "node:test";
import { makeHass } from "./hass.mjs";
import { fakeNode, load } from "./load.mjs";

// 15:30 local time, three minutes after the door opened (14:27 UTC is 15:27 in Paris; the tests read durations only).
const NOW = new Date("2026-11-22T14:30:00Z").getTime();
const ga = load({ now: NOW });
const { cards } = ga;
const json = (v) => JSON.parse(JSON.stringify(v));

const make = (tag, config, hass = makeHass()) => {
  const card = new cards[tag]();
  card.attachShadow();
  const nodes = {};
  // No <ha-card> yet at each draw: the whole card is written, for the tests to read.
  card.shadowRoot.querySelector = (s) => (s === "ha-card" ? null : (nodes[s] ||= fakeNode()));
  card.setConfig({ type: `custom:${tag}`, ...config });
  card.hass = hass;
  return card;
};
const AREA = { area: "garage" };
const html = (card) => card.shadowRoot.innerHTML;

test("both cards are registered, with their editors and a picker entry", () => {
  for (const tag of ["garage-card", "garage-mini-card"]) {
    assert.ok(ga.customElements.get(tag), tag);
    assert.ok(ga.customElements.get(`${tag}-editor`), `${tag}-editor`);
  }
  assert.deepEqual(json(ga.window.customCards.map((c) => c.type)), ["garage-card", "garage-mini-card"]);
  assert.ok(ga.window.customCards.every((c) => c.preview === true));
});

test("discovery: the area's door, light, motion, CO and temperature, no diagnostic entity", () => {
  const h = makeHass();
  assert.deepEqual(json(ga.gaEntities(h, AREA)), {
    door: "cover.garage_door",
    doors: ["cover.garage_door"],
    light: "light.garage",
    lights: ["light.garage"],
    motion: "binary_sensor.garage_motion",
    motions: ["binary_sensor.garage_motion"],
    co: "sensor.garage_co",
    temperature: "sensor.garage_temperature",
  });
  // Without an area: an entity whose name says garage, never the kitchen's light.
  assert.equal(ga.gaEntities(h, {}).light, "light.garage");
  assert.equal(ga.gaEntities(h, { light: "light.kitchen" }).light, "light.kitchen", "an option wins");
  assert.deepEqual(json(cards["garage-card"].getStubConfig(h)), { door: "cover.garage_door" });
});

test("the door: a cover's state and position, a contact sensor's on / off", () => {
  const h = makeHass();
  assert.deepEqual(json(ga.gaDoor(h.states["cover.garage_door"])), { state: "open", open: 1 });
  assert.deepEqual(json(ga.gaDoor({ ...h.states["cover.garage_door"], state: "opening", attributes: { current_position: 40 } })), { state: "opening", open: 0.4 });
  assert.deepEqual(json(ga.gaDoor(h.states["binary_sensor.garage_door_contact"])), { state: "open", open: 1 });
  assert.equal(ga.gaDoor({ entity_id: "cover.x", state: "unavailable" }), null);
  assert.deepEqual(json(ga.gaVehicles({ vehicles: ["device_tracker.car", { entity: "device_tracker.van", name: "Van" }, {}] })), [{ entity: "device_tracker.car" }, { entity: "device_tracker.van", name: "Van" }]);
});

test("full card: open for 3 min, the tiles, the vehicle, the door and light buttons", () => {
  const card = make("garage-card", { ...AREA, vehicles: [{ entity: "device_tracker.car", name: "Espace" }] });
  const out = html(card);
  assert.match(out, /<ha-card class="lvl-open">/);
  assert.match(out, /Door open · 3 min/);
  assert.match(out, /class="bpt">Open</);
  for (const t of ["Door", "Espace", "Light", "Motion", "CO", "Temperature"]) assert.match(out, new RegExp(`class="gn">${t}<`), t);
  assert.match(out, /Parked inside/);
  assert.match(out, /4 ppm · OK/);
  assert.match(out, /9\.8 °C/);
  assert.match(out, /data-act="close"/);
  assert.match(out, /class="act on" data-act="light"/);
  assert.doesNotMatch(out, /class="bays"/, "one vehicle: a tile, no bays");
});

test("states: closed with the vehicle inside or empty, moving, CO alert, offline, nothing", () => {
  const closed = make("garage-card", { ...AREA, vehicles: ["device_tracker.car"] }, makeHass({ door: "closed", position: 0 }));
  assert.match(html(closed), /lvl-closed/);
  assert.match(html(closed), /Closed · Car inside/);
  assert.match(html(closed), /data-act="open"/);
  const empty = make("garage-card", { ...AREA, vehicles: ["device_tracker.car"] }, makeHass({ door: "closed", car: "not_home" }));
  assert.match(html(empty), /Closed · empty/);
  const moving = make("garage-card", AREA, makeHass({ door: "closing", position: 50 }));
  assert.match(html(moving), /lvl-closing/);
  assert.match(html(moving), /animateTransform/, "the door slides while it moves");
  const still = make("garage-card", { ...AREA, animations: false }, makeHass({ door: "closing", position: 50 }));
  assert.doesNotMatch(html(still), /animateTransform/);
  const co = make("garage-card", AREA, makeHass({ co: "60" }));
  assert.match(html(co), /lvl-co_alert/);
  assert.match(html(co), /60 ppm · high/);
  assert.match(html(co), /garage-alert-variant/);
  const off = make("garage-card", AREA, makeHass({ door: "unavailable" }));
  assert.match(html(off), /lvl-offline/);
  const none = make("garage-card", { door: "cover.nothing" }, { ...makeHass(), states: {} });
  assert.match(html(none), /lvl-offline/);
  const nothing = make("garage-card", { area: "kitchen" }, { ...makeHass(), states: {} });
  assert.match(html(nothing), /Set a `door` or an `area`/);
});

test("two vehicles: one bay each, parked or free, and two cars in the scene", () => {
  const card = make("garage-card", { ...AREA, vehicles: [{ entity: "device_tracker.car", name: "Espace" }, { entity: "device_tracker.van", name: "Van" }] }, makeHass({ van: "home" }));
  const out = html(card);
  assert.match(out, /class="bays"/);
  assert.match(out, /Bay 1 · Espace/);
  assert.match(out, /Bay 2 · Van/);
  assert.equal((out.match(/scale\(0\.66\)/g) || []).length, 2);
  const one = make("garage-card", { ...AREA, vehicles: ["device_tracker.car", "device_tracker.van"] });
  assert.match(html(one), /Free/);
  assert.equal((html(one).match(/scale\(1\)/g) || []).length, 1, "one car parked: one car drawn");
});

test("the scene follows the state: the door's height, the light's cone, the night", () => {
  const open = ga.gaScene({ night: false, open: 1, light: true, cars: [{}], animate: false, uid: "a" });
  const closed = ga.gaScene({ night: false, open: 0, light: false, cars: [], animate: false, uid: "b" });
  assert.match(open, /class="door" transform="translate\(0 -21\.0\)"/);
  assert.match(closed, /class="door" transform="translate\(0 -0\.0\)"/);
  assert.match(open, /L172 80 H86 Z/, "the light's cone");
  assert.doesNotMatch(closed, /L172 80 H86 Z/);
  const night = ga.gaScene({ night: true, open: 1, light: true, cars: [{}], animate: false, uid: "c" });
  assert.match(night, /<g filter="url\(#gacn\)">/, "everything dimmed but the lights");
  const card = make("garage-card", AREA, makeHass({ themes: { darkMode: true } }));
  assert.match(html(card), /<ha-card class="lvl-open dk">/);
  assert.match(html(card), /class="banner night"/);
  const day = make("garage-card", { ...AREA, illustration_theme: "day" }, makeHass({ themes: { darkMode: true } }));
  assert.match(html(day), /class="banner"/);
});

test("taps: the light toggles, the other tiles open their details, the buttons call the cover", () => {
  const h = makeHass();
  const card = make("garage-card", AREA, h);
  const events = [];
  card.dispatchEvent = (e) => events.push(e.detail?.entityId);
  const node = (dataset) => ({ dataset, addEventListener(_t, fn) { this.fn = fn; } });
  const tiles = [node({ id: "light.garage" }), node({ id: "sensor.garage_co" })];
  const acts = [node({ act: "close" }), node({ act: "light" })];
  card.shadowRoot.querySelectorAll = (s) => (s.startsWith(".gt") ? tiles : s === ".act" ? acts : []);
  card._bindAfter(card.shadowRoot);
  for (const n of [...tiles, ...acts]) n.fn();
  assert.deepEqual(events, ["sensor.garage_co"]);
  assert.deepEqual(json(h.calls), [
    ["homeassistant", "toggle", { entity_id: "light.garage" }],
    ["cover", "close_cover", { entity_id: "cover.garage_door" }],
    ["homeassistant", "toggle", { entity_id: "light.garage" }],
  ]);
});

test("a contact sensor door has no button; show_actions false hides them", () => {
  const contact = make("garage-card", { door: "binary_sensor.garage_door_contact" });
  assert.doesNotMatch(html(contact), /data-act="(open|close)"/);
  const hidden = make("garage-card", { ...AREA, show_actions: false });
  assert.doesNotMatch(html(hidden), /class="acts"/);
});

test("mini card: the banner and its chips, the zoom to the full card, the plain header", () => {
  const card = make("garage-mini-card", { ...AREA, vehicles: [{ entity: "device_tracker.car", name: "Espace" }] });
  const out = html(card);
  assert.match(out, /<ha-card class="lvl-open bn">/);
  assert.match(out, /Open · 3 min/);
  assert.match(out, /Espace · Parked inside/);
  assert.match(out, /Light on/);
  card._zoomed = true;
  card._sig = null;
  card._render();
  assert.match(html(card), /class="gts"/);
  const plain = make("garage-mini-card", { ...AREA, illustration: false });
  assert.doesNotMatch(html(plain), /class="banner/);
  assert.match(html(plain), /<div class="mini">/);
});

test("translations: every language has every English key", () => {
  const en = Object.keys(ga.GA_I18N.en);
  for (const [lang, table] of Object.entries(ga.GA_I18N)) assert.deepEqual(en.filter((k) => !(k in table)), [], lang);
  assert.equal(Object.keys(ga.GA_I18N).length, 22);
  const card = make("garage-card", { ...AREA, language: "fr" });
  assert.match(html(card), /Porte ouverte · 3 min/);
});

test("charter: no filled button, tiles with a 10 px radius, outlined buttons", () => {
  const css = html(make("garage-card", AREA));
  const rule = (sel) => css.match(new RegExp(`(?:^|[}\\s])${sel.replace(/[.()]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
  assert.match(rule(".gt, .bay"), /border-radius: 10px/);
  assert.match(rule(".act"), /background: transparent/);
  assert.match(rule(".act"), /inset 0 0 0 1px color-mix\(in srgb, var\(--primary-text-color\) 18%, transparent\)/);
  assert.match(rule(".act:hover"), /8%, transparent/);
});

test("the editor writes only what differs from the defaults", () => {
  const ed = new (ga.customElements.get("garage-card-editor"))();
  ed.setConfig({ type: "custom:garage-card" });
  ed.hass = makeHass();
  const form = ed.children[0];
  const names = form.schema.flatMap((s) => (s.schema ? s.schema.map((x) => x.name) : [s.name]));
  for (const n of ["area", "door", "light", "motion", "co", "temperature", "co_threshold", "show_actions", "illustration_theme", "language"]) assert.ok(names.includes(n), n);
  let out;
  ed.dispatchEvent = (e) => (out = e.detail.config);
  form.listeners["value-changed"]({ detail: { value: { type: "custom:garage-card", co_threshold: 35, door: "", area: "garage", show_actions: true } } });
  assert.deepEqual(json(out), { type: "custom:garage-card", area: "garage" });
  const mini = new (ga.customElements.get("garage-mini-card-editor"))();
  mini.setConfig({ type: "custom:garage-mini-card" });
  mini.hass = makeHass();
  assert.ok(mini.children[0].schema.some((s) => s.name === "zoom"));
});

test("the editor sets its schema and labels again once the language's translations are in", () => {
  const tables = [ga.GA_I18N, ga.RC_I18N];
  const saved = tables.map((t) => ({ ...t.fr }));
  const label = (lang) => tables[0][lang].ed_language ?? tables[1][lang].ed_language;
  const fr = saved[0].ed_language ?? saved[1].ed_language;
  for (const t of tables) {
    for (const k of Object.keys(t.fr)) delete t.fr[k];
    Object.setPrototypeOf(t.fr, t.en);
  }
  try {
    const ed = new (ga.customElements.get("garage-card-editor"))();
    const config = { type: "custom:garage-card", language: "fr" };
    ed.setConfig(config);
    ed.hass = makeHass();
    const form = ed.children[0];
    const [schema, computeLabel] = [form.schema, form.computeLabel];
    assert.equal(computeLabel({ name: "language" }), label("en"));
    tables.forEach((t, i) => {
      Object.assign(t.fr, saved[i]);
    });
    ed.setConfig(config);
    assert.notEqual(form.schema, schema);
    assert.equal(form.computeLabel({ name: "language" }), fr);
  } finally {
    tables.forEach((t, i) => {
      Object.setPrototypeOf(t.fr, Object.prototype);
      Object.assign(t.fr, saved[i]);
    });
  }
});

test("the minutes go on: the card draws again every minute, and stops once detached", () => {
  const card = make("garage-card", AREA);
  card.connectedCallback();
  assert.equal(ga.window.intervals.size, 1);
  card.disconnectedCallback();
  assert.equal(ga.window.intervals.size, 0);
});

// A garage with two doors, two lights, two motion sensors and a plug (ha-garage-card#5).
const multiHass = () => {
  const h = makeHass({ door: "closed", position: 0, light: "off" });
  const add = (id, state, attributes = {}, last_changed = "2026-11-22T12:30:00Z") => {
    h.states[id] = { entity_id: id, state, attributes, last_changed };
    h.entities[id] = { platform: "zha", area_id: "garage" };
  };
  add("binary_sensor.side_door", "on", { device_class: "door", friendly_name: "Side door" });
  add("light.workbench", "on", { friendly_name: "Workbench" });
  add("binary_sensor.garage_presence", "on", { device_class: "presence", friendly_name: "Back corner" });
  add("switch.compressor", "on", { friendly_name: "Compressor" });
  add("sensor.compressor_power", "812", { device_class: "power", unit_of_measurement: "W", friendly_name: "Compressor power" });
  return h;
};

test("several doors, lights and motion sensors: one tile each, by name; the area finds every light and sensor", () => {
  const h = multiHass();
  const ids = ga.gaEntities(h, AREA);
  assert.deepEqual(json(ids.lights), ["light.garage", "light.workbench"]);
  assert.deepEqual(json(ids.motions), ["binary_sensor.garage_motion", "binary_sensor.garage_presence"]);
  assert.deepEqual(json(ids.doors), ["cover.garage_door"], "found in an area: one door");
  assert.deepEqual(json(ga.gaEntities(h, { door: ["cover.garage_door", { entity: "binary_sensor.side_door", name: "Side" }] }).doors), ["cover.garage_door", "binary_sensor.side_door"]);
  const card = make("garage-card", { ...AREA, door: ["cover.garage_door", { entity: "binary_sensor.side_door", name: "Side" }] }, h);
  const out = html(card);
  assert.match(out, /<ha-card class="lvl-closed">/, "the first door makes the state");
  for (const t of ["Garage door", "Side", "Garage light", "Workbench", "Back corner"]) assert.match(out, new RegExp(`class="gn">${t}<`), t);
  assert.doesNotMatch(out, /class="gn">Light</, "several lights: their own names");
  assert.match(out, /Closed · 3 min/, "a closed door: since when");
  assert.match(out, /Open · 2 h/);
  assert.match(out, /L172 80 H86 Z/, "one light on: the cone");
  const mini = make("garage-mini-card", { ...AREA, door: ["cover.garage_door", { entity: "binary_sensor.side_door", name: "Side" }] }, h);
  assert.match(html(mini), /Side · Open/);
  assert.match(html(mini), /Light on/);
});

test("other entities: a tile each with its state, a tap toggles a switch and opens a sensor", () => {
  const h = multiHass();
  const card = make("garage-card", { ...AREA, entities: ["switch.compressor", { entity: "sensor.compressor_power", name: "Power", icon: "mdi:gauge" }, "sensor.gone"] }, h);
  const out = html(card);
  assert.match(out, /mdi:power-plug.*class="gn">Compressor<\/span><span class="gs">On</);
  assert.match(out, /mdi:gauge.*class="gn">Power<\/span><span class="gs">812 W</);
  assert.match(out, /class="gn">sensor\.gone<\/span><span class="gs">Unavailable</);
  const events = [];
  card.dispatchEvent = (e) => events.push(e.detail?.entityId);
  const node = (dataset) => ({ dataset, addEventListener(_t, fn) { this.fn = fn; } });
  const tiles = [node({ id: "switch.compressor" }), node({ id: "sensor.compressor_power" }), node({ id: "light.workbench" })];
  const acts = [node({ act: "light" })];
  card.shadowRoot.querySelectorAll = (s) => (s.startsWith(".gt") ? tiles : s === ".act" ? acts : []);
  card._bindAfter(card.shadowRoot);
  for (const n of [...tiles, ...acts]) n.fn();
  assert.deepEqual(events, ["sensor.compressor_power"]);
  assert.deepEqual(json(h.calls), [
    ["homeassistant", "toggle", { entity_id: "switch.compressor" }],
    ["homeassistant", "toggle", { entity_id: "light.workbench" }],
    ["homeassistant", "turn_off", { entity_id: ["light.garage", "light.workbench"] }],
  ]);
});

test("the editor edits door, light and motion as lists, and writes a list of one as its id", () => {
  const ed = new (ga.customElements.get("garage-card-editor"))();
  ed.setConfig({ type: "custom:garage-card", light: "light.garage", motion: [{ entity: "binary_sensor.garage_motion", name: "Back" }] });
  ed.hass = makeHass();
  const form = ed.children[0];
  assert.deepEqual(json(form.data.light), ["light.garage"]);
  assert.deepEqual(json(form.data.motion), ["binary_sensor.garage_motion"]);
  let out;
  ed.dispatchEvent = (e) => (out = e.detail.config);
  form.listeners["value-changed"]({ detail: { value: { type: "custom:garage-card", light: ["light.garage"], motion: ["binary_sensor.garage_motion", "binary_sensor.x"], entities: ["switch.compressor"] } } });
  assert.deepEqual(json(out), { type: "custom:garage-card", light: "light.garage", motion: [{ entity: "binary_sensor.garage_motion", name: "Back" }, "binary_sensor.x"], entities: ["switch.compressor"] });
});
