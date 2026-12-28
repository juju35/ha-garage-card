// ── Garage ───────────────────────────────────────────────────────────────────
// One loop of the door's animation while it moves (s).
export const GA_LOOP = 4;
// A reading as a number, null when the entity is missing, unavailable or not a number.
export const gaNum = (st) => {
  if (!st || ["unavailable", "unknown", ""].includes(st.state)) return null;
  const v = Number(st.state);
  return Number.isFinite(v) ? v : null;
};

// The area of an entity: its own, else its device's.
export const gaAreaOf = (hass, id) => {
  const e = hass.entities?.[id];
  return e?.area_id || hass.devices?.[e?.device_id]?.area_id || null;
};

// Whether `id` is one of `domains` with a device class in `classes` (any when empty): in `area` when set, else whose
// id or name says "garage". Hidden entities and config / diagnostic ones are left out.
const gaMatch = (hass, id, area, domains, classes, anywhere) => {
  if (!domains.includes(id.split(".")[0])) return false;
  const e = hass.entities?.[id];
  if (e?.hidden || e?.hidden_by || e?.entity_category) return false;
  const st = hass.states[id];
  if (classes.length && !classes.includes(st.attributes?.device_class)) return false;
  if (area) return gaAreaOf(hass, id) === area;
  return anywhere || /garage/i.test(`${id} ${st.attributes?.friendly_name || ""}`);
};

// The first entity of `domains` whose device class is one of `classes` (see gaMatch).
export const gaFind = (hass, area, domains, classes, { anywhere = false } = {}) =>
  Object.keys(hass.states || {}).find((id) => gaMatch(hass, id, area, domains, classes, anywhere));

// Every such entity.
export const gaFindAll = (hass, area, domains, classes) => Object.keys(hass.states || {}).filter((id) => gaMatch(hass, id, area, domains, classes, false));

// An option that takes one entity or a list of them, each an id or `{ entity, name, icon }`: the items, as objects.
export const gaItems = (v) =>
  (Array.isArray(v) ? v : v ? [v] : []).map((e) => (typeof e === "string" ? { entity: e } : e)).filter((e) => typeof e?.entity === "string" && e.entity);

// The garage's entities: each role's option, else found in `area` (or by its name). `doors`, `lights` and `motions`
// list every entity of their role (`door`, `light`, `motion` are the first ones: the door drawn in the scene); a
// role's option can name several. Found in an area: one door, every light (else the first switch), every motion sensor.
export const gaEntities = (hass, c) => {
  const a = c.area || null;
  const ids = (v) => gaItems(v).map((e) => e.entity);
  const doors = c.door ? ids(c.door) : [gaFind(hass, a, ["cover"], ["garage", "gate", "door"]) || gaFind(hass, a, ["binary_sensor"], ["garage_door", "door", "opening"])].filter(Boolean);
  const found = gaFindAll(hass, a, ["light"], []);
  const lights = c.light ? ids(c.light) : found.length ? found : [gaFind(hass, a, ["switch"], [])].filter(Boolean);
  const motions = c.motion ? ids(c.motion) : gaFindAll(hass, a, ["binary_sensor"], ["motion", "occupancy", "presence"]);
  return {
    door: doors[0],
    doors,
    light: lights[0],
    lights,
    motion: motions[0],
    motions,
    co: c.co || gaFind(hass, a, ["sensor"], ["carbon_monoxide"]),
    temperature: c.temperature || gaFind(hass, a, ["sensor"], ["temperature"]),
  };
};

// The names and icons given in the role options and `entities`, by entity id.
export const gaLabels = (c) => Object.fromEntries(["door", "light", "motion", "entities"].flatMap((k) => gaItems(c[k])).map((e) => [e.entity, e]));

// The vehicles of the config: entity ids or { entity, name, model, paint }.
export const gaVehicles = (c) =>
  (Array.isArray(c.vehicles) ? c.vehicles : c.vehicles ? [c.vehicles] : [])
    .map((v) => (typeof v === "string" ? { entity: v } : v))
    .filter((v) => v?.entity);

// The door's state: open, closed, opening or closing, and its opening (0 closed – 1 open), or null when unknown.
export const gaDoor = (st) => {
  if (!st || ["unavailable", "unknown"].includes(st.state)) return null;
  const s = st.state;
  if (st.entity_id.startsWith("binary_sensor.")) return { state: s === "on" ? "open" : "closed", open: s === "on" ? 1 : 0 };
  const pos = Number(st.attributes?.current_position);
  const known = Number.isFinite(pos) ? pos / 100 : null;
  const state = ["open", "opening", "closing", "closed"].includes(s) ? s : "closed";
  const open = known ?? (state === "closed" ? 0 : state === "open" ? 1 : 0.5);
  return { state, open };
};

// The hills behind the whole banner (full width), the moon and a few stars by night.
export const gaHills = (night) => {
  const [far, near] = night ? ["#1f3346", "#1a2c3c"] : ["#cfe1c4", "#b9d6a8"];
  const sky = night
    ? '<circle cx="232" cy="12" r="6.5" fill="#eef1f6"/><circle cx="235" cy="10" r="5.8" fill="#13203a"/><g fill="#c9d3e6"><circle cx="190" cy="10" r=".9"/><circle cx="205" cy="24" r=".7"/><circle cx="168" cy="20" r=".7"/><circle cx="252" cy="26" r=".8"/></g>'
    : '<g fill="#fff" opacity=".8"><ellipse cx="200" cy="16" rx="14" ry="4"/><ellipse cx="210" cy="13" rx="8" ry="4"/></g>';
  return `${sky}<path d="M0 64 Q40 54 90 60 T190 56 T290 59 T380 54 V80 H0 Z" fill="${far}"/><path d="M0 70 Q60 62 130 67 T260 65 T380 66 V80 H0 Z" fill="${near}"/>`;
};

// A car seen from the front, its bottom at y 80, centred on `cx`, `s` its scale.
export const gaCar = (cx, s, uid) =>
  `<g transform="translate(${cx} 80) scale(${s}) translate(-129 -80)">
    <ellipse cx="129" cy="79.6" rx="34" ry="1.6" fill="#000" opacity=".35"/>
    <path d="M106 66 L110.5 57 Q111.2 56.1 112.4 56.1 H145.6 Q146.8 56.1 147.5 57 L152 66 Z" fill="url(#ga${uid}c)"/>
    <path d="M109.6 65.1 L113.4 58.1 H144.6 L148.4 65.1 Z" fill="#b9cde3"/><path d="M114 65.1 L119 58.1 H124 L119 65.1 Z" fill="#fff" opacity=".35"/>
    <rect x="94.5" y="62.5" width="7" height="3.6" rx="1.6" fill="#4c5a7a"/><rect x="156.5" y="62.5" width="7" height="3.6" rx="1.6" fill="#4c5a7a"/>
    <path d="M99 66.5 Q99 65.1 101 65.1 H157 Q159 65.1 159 66.5 V75 Q159 76.5 157.5 76.5 H100.5 Q99 76.5 99 75 Z" fill="url(#ga${uid}c)"/>
    <path d="M100 66.9 H158" stroke="#9fb0cf" stroke-width=".6"/>
    <path class="hl" d="M102 68.5 H114 L113 72.5 H103 Z M156 68.5 H144 L145 72.5 H155 Z" fill="#fff6d6"/>
    <rect x="117" y="68.5" width="24" height="5" rx="1.6" fill="#2a3140"/>
    <path d="M118 69.7 H140 M118 70.9 H140 M118 72.1 H140" stroke="#4a5366" stroke-width=".5"/>
    <rect x="123" y="74.1" width="12" height="2.4" rx=".5" fill="#f4f6f9"/><rect x="123" y="74.1" width="1.6" height="2.4" fill="#2f5fb3"/>
    <rect x="101.5" y="76" width="9" height="4" rx="1" fill="#161a22"/><rect x="147.5" y="76" width="9" height="4" rx="1" fill="#161a22"/>
  </g>`;

// The garage, 230 × 80, drawn to the banner's right edge: a tree, the house's rendered wall and tiled roof with its
// gutter and downpipe, the sectional door raised to `open` (0 closed – 1 open; sliding up or down while `moving`), and
// inside the workbench, the tool board, the ceiling light (its cone only when `light`) and the `cars` parked, seen
// from the front. By night (the dark theme) the scene is dimmed and the lights stay bright: the wall lamp, the
// ceiling light when on, the cars' headlights. A car of the catalogue ({ car, paint }) is parked sideways, whole under the
// open door: its drawing is seen from the side.
export const gaScene = ({ night, open, moving, light, cars, animate, uid }) => {
  const o = Math.min(1, Math.max(0, open ?? 0));
  const defs = `<defs>
    <linearGradient id="ga${uid}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1ece3"/><stop offset="1" stop-color="#e2dacd"/></linearGradient>
    <linearGradient id="ga${uid}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d8db0"/><stop offset="1" stop-color="#4c5a7a"/></linearGradient>
    <linearGradient id="ga${uid}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light ? "#4a5263" : "#3a4252"}"/><stop offset="1" stop-color="${light ? "#343b49" : "#262c38"}"/></linearGradient>
    <clipPath id="ga${uid}o"><rect x="78" y="46" width="102" height="34"/></clipPath>
  </defs>`;
  const tree = `<g transform="translate(16 80) scale(.95)"><path d="M-2 0 L-1.5 -20 Q0 -24 1.5 -20 L2 0 Z" fill="#7a5a3c"/><path d="M0 -14 l-6 -6 M0 -17 l5 -5" stroke="#7a5a3c" stroke-width="1.4"/>
    <circle cx="-7" cy="-24" r="8" fill="#6aa258"/><circle cx="6" cy="-26" r="8.5" fill="#79b265"/><circle cx="0" cy="-33" r="9" fill="#86bd70"/><circle cx="-3" cy="-36" r="4" fill="#9bcb84" opacity=".8"/></g>
    <path d="M30 80 l-2 -5 M30 80 l0 -6 M30 80 l2.5 -5 M44 80 l-2 -5 M44 80 l0 -6 M44 80 l2.5 -5" stroke="#5f9a3a" stroke-width="1.2" stroke-linecap="round"/>`;
  const joints = [42, 50, 58, 66, 74].map((y) => `<line x1="58" y1="${y}" x2="200" y2="${y}"/>`).join("");
  const tiles = Array.from({ length: 21 }, (_, i) => `<path d="M${(50 + i * 7.9).toFixed(1)} 35 L129 13"/>`).join("");
  const house = `
    <rect x="58" y="34" width="142" height="46" fill="url(#ga${uid}w)"/><g stroke="#d9d0c1" stroke-width=".5">${joints}</g>
    <path d="M50 35 L129 13 L208 35 Z" fill="#59647a"/><g stroke="#4b5568" stroke-width=".5">${tiles}</g>
    <path d="M60 31.5 H198 M70 28.6 H188 M82 25.3 H176 M95 21.7 H163" stroke="#4b5568" stroke-width=".6"/>
    <rect x="48" y="34.5" width="162" height="2.4" rx="1" fill="#8d96a6"/><rect x="200" y="36" width="2.2" height="44" fill="#8d96a6"/>
    <rect x="75" y="43" width="108" height="37" fill="#d2c9ba"/>`;
  const inside = `<g clip-path="url(#ga${uid}o)">
    <rect x="78" y="46" width="102" height="34" fill="url(#ga${uid}i)"/>
    <rect x="82" y="62" width="16" height="2" fill="#5a6170"/><rect x="84" y="56" width="3" height="6" fill="#c27a3a"/><rect x="89" y="57.5" width="4" height="4.5" fill="#4f7fbf"/>
    <rect x="160" y="58" width="16" height="13" rx="1" fill="#454d5c"/><g fill="#8a93a3"><circle cx="163" cy="61" r=".7"/><circle cx="166.5" cy="65" r=".7"/><circle cx="170" cy="61" r=".7"/><circle cx="173.5" cy="65" r=".7"/></g>
    ${light ? '<path d="M124 61 H134 L172 80 H86 Z" fill="#ffe0a0" opacity=".16"/><path d="M126 61 H132 L152 80 H106 Z" fill="#ffe0a0" opacity=".14"/>' : ""}
    ${cars.length === 1 ? (gaCarImage(cars[0], 129, 80, 56) ?? gaCar(129, 1, uid)) : cars.slice(0, 2).map((car, i) => gaCarImage(car, 104 + i * 50, 80, 48) ?? gaCar(105 + i * 48, 0.66, uid)).join("")}
    <rect x="121" y="59.2" width="16" height="1.8" rx=".9" fill="${light ? "#fff3c4" : "#8d96a6"}"/>
  </g>`;
  // The door: 34 px of panels sliding up into the ceiling, 13 px of them still showing when fully open.
  const lift = (h) => (34 - h).toFixed(1);
  const shown = 13 + 21 * (1 - o);
  const grooves = [52.8, 59.6, 66.4, 73.2].map((y) => `<line x1="78" y1="${y}" x2="180" y2="${y}"/>`).join("");
  const windows = Array.from({ length: 6 }, (_, i) => `<rect x="${(82 + i * 16.6).toFixed(1)}" y="55.2" width="12" height="2.4" rx=".4"/>`).join("");
  const slide =
    animate && moving
      ? `<animateTransform attributeName="transform" type="translate" values="${moving === "opening" ? `0 0;0 -${lift(13)}` : `0 -${lift(13)};0 0`}" dur="${GA_LOOP}s" repeatCount="indefinite"/>`
      : "";
  const door = `<g clip-path="url(#ga${uid}o)"><g class="door" transform="translate(0 -${moving && animate ? 0 : lift(shown)})">${slide}
    <rect x="78" y="46" width="102" height="34" fill="#cfd5de"/><g stroke="#aeb7c4" stroke-width=".8">${grooves}</g>
    <g fill="#9fb7cf">${windows}</g><rect x="78" y="79" width="102" height="1" fill="#8d96a6"/><rect x="128" y="77.4" width="2" height="1.6" fill="#59647a"/>
  </g></g>`;
  const lamp = `<rect x="188" y="52" width="5" height="7" rx="1" fill="#3a4252"/><rect x="189" y="53.2" width="3" height="4" fill="${night ? "#ffe7a6" : "#d9dee6"}"/>`;
  const bushes = '<circle cx="190" cy="76" r="5" fill="#6aa258"/><circle cx="196" cy="77" r="4" fill="#79b265"/><circle cx="64" cy="77" r="4.2" fill="#6aa258"/><circle cx="69" cy="78" r="3" fill="#86bd70"/>';
  const base = `${defs}${tree}${house}${inside}${door}${lamp}${bushes}`;
  if (!night) return base;
  // By night: everything dimmed (and a little bluer) by a filter, the sky left as it is, then the lights drawn again
  // on top.
  const glow = `<circle cx="190.5" cy="55" r="7" fill="#ffd27a" opacity=".25"/><rect x="189" y="53.2" width="3" height="4" fill="#ffe7a6"/>${
    light && o > 0.2 ? `<g clip-path="url(#ga${uid}o)"><rect x="121" y="59.2" width="16" height="1.8" rx=".9" fill="#fff3c4"/></g>` : ""
  }`;
  const dim = `<filter id="ga${uid}n"><feComponentTransfer><feFuncR type="linear" slope=".5"/><feFuncG type="linear" slope=".55"/><feFuncB type="linear" slope=".68"/></feComponentTransfer></filter>`;
  return `<defs>${dim}</defs><g filter="url(#ga${uid}n)">${base}</g>${glow}`;
};
