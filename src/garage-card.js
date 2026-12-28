/**
 * garage-card / garage-mini-card: an illustrated garage. Its door (open, closed, opening, the cover's position), the
 * vehicles parked inside, the light, the motion, the carbon monoxide and the temperature, in one scene and in tiles.
 * https://github.com/juju35/ha-garage-card
 */

// The badge's icon of each state (its colour is the stylesheet's).
const GA_ICONS = { open: "mdi:garage-open-variant", opening: "mdi:garage-open-variant", closing: "mdi:garage-open-variant", closed: "mdi:garage-variant", co_alert: "mdi:garage-alert-variant", offline: "mdi:garage-variant", none: "mdi:garage-variant" };
// A vehicle is inside when its entity reads one of these (device_tracker / person "home", binary_sensor "on"…).
const GA_PARKED = ["home", "on", "true", "parked", "present", "garage", "inside"];
const GA_MIN = 60000;
// The extra entities' icons when they have none: by device class, else by domain.
const GA_CLASS_ICONS = { outlet: "mdi:power-plug", power: "mdi:flash", energy: "mdi:lightning-bolt", humidity: "mdi:water-percent", temperature: "mdi:thermometer", door: "mdi:door", window: "mdi:window-closed-variant", moisture: "mdi:water-alert", smoke: "mdi:smoke-detector", battery: "mdi:battery" };
const GA_DOMAIN_ICONS = { switch: "mdi:power-plug", light: "mdi:lightbulb", fan: "mdi:fan", input_boolean: "mdi:toggle-switch", lock: "mdi:lock", cover: "mdi:garage-variant", binary_sensor: "mdi:checkbox-blank-circle-outline", sensor: "mdi:gauge", button: "mdi:gesture-tap-button", camera: "mdi:cctv", climate: "mdi:thermostat" };
// A tap on an extra entity of these domains turns it on or off; any other opens its details.
const GA_TOGGLES = ["switch", "light", "fan", "input_boolean"];
const GA_OFF = ["unavailable", "unknown"];

// The status pill's place (the same rule on every card): on the title row, right after the title, only when the whole
// title and the pill's whole label fit there; otherwise on its own line under the subtitle. When the label is still
// cut there, or the text block leaves the banner or runs over its ground strip, the pill keeps its dot alone, on the
// title row (its label stays in title and aria-label). A card of 200 px or less shows the dot alone anyway (CSS).
// A text's whole width (px, fractional), cut or not: measured by a range, which neither the ellipsis nor the box clips.
// The text's natural width first: the element let out of its flex box for one measure (WebKit reports a cut title's
// range and scrollWidth at its cut width, so the title seemed to fit beside the pill).
const gaNatural = (el) => {
  const css = el.style.cssText;
  el.style.cssText = `${css};flex:none;width:max-content;max-width:none;min-width:0;overflow:visible`;
  const w = el.getBoundingClientRect().width;
  el.style.cssText = css;
  return w;
};
const gaTextWidth = (el) => {
  let w = gaNatural(el);
  try {
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    w = Math.max(w, range.getBoundingClientRect().width);
  } catch {
    // No range (an old engine): the box's measures below.
  }
  return Math.max(w, el.scrollWidth > el.clientWidth ? el.scrollWidth : el.getBoundingClientRect().width);
};
const gaPlacePill = (head, row, ground) => {
  if (!head) return;
  head.removeAttribute("data-wrap");
  head.removeAttribute("data-dot");
  const pill = row.querySelector(":scope > .bpill, :scope > .pill");
  const text = pill?.querySelector(".bpt, .pt");
  if (!text?.getBoundingClientRect || text.getBoundingClientRect().width <= 1) return;
  const name = row.querySelector(".title");
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const title = name ? gaTextWidth(name) + gap : 0;
  if (title + pill.getBoundingClientRect().width <= row.getBoundingClientRect().width + 0.05) return;
  head.setAttribute("data-wrap", "");
  const box = row.parentElement.getBoundingClientRect();
  const frame = head.getBoundingClientRect();
  const out = ground && (box.bottom > ground.getBoundingClientRect().top + 0.5 || box.top < frame.top - 0.5);
  if (gaTextWidth(text) > text.getBoundingClientRect().width + 0.05 || out) {
    head.removeAttribute("data-wrap");
    head.setAttribute("data-dot", "");
  }
};

// The Intl formats, made once per language and options (a render formats many numbers).
const gaIntlCache = new Map();
const gaIntl = (Kind, lang, opts) => {
  const key = `${Kind.name}|${lang}|${JSON.stringify(opts)}`;
  if (!gaIntlCache.has(key)) gaIntlCache.set(key, new Kind(lang, opts));
  return gaIntlCache.get(key);
};

// ── Card ─────────────────────────────────────────────────────────────────────
class GarageCard extends RcCard {
  static tag = "garage-card";
  static i18n = GA_I18N;
  static defaults = { illustration: true, illustration_theme: "auto", show_subtitle: true, show_actions: true, animations: true, co_threshold: 35 };

  // The garage door of the home, if one is found.
  static getStubConfig(hass) {
    const door = hass ? gaEntities(hass, {}).door : undefined;
    return door ? { door } : {};
  }

  getCardSize() {
    return 4;
  }

  connectedCallback() {
    super.connectedCallback?.();
    // The minutes since the door opened go on: drawn again every minute.
    this._timer ??= setInterval(() => {
      this._sig = null;
      this._render();
    }, GA_MIN);
    // The web fonts loaded after the first measure: the title and the pill are measured again with them.
    this._onFonts ??= () => this._fitPill();
    document.fonts?.addEventListener?.("loadingdone", this._onFonts);
    document.fonts?.ready?.then?.(this._onFonts);
    // A new width: the status pill is fitted again (in the next frame, and only for a new width).
    if (typeof ResizeObserver !== "function") return;
    this._resize ??= new ResizeObserver((entries) => {
      const w = entries.at(-1).contentRect.width;
      if (w === this._fitWidth) return;
      this._fitWidth = w;
      cancelAnimationFrame(this._fitFrame);
      this._fitFrame = requestAnimationFrame(() => this._fitPill());
    });
    this._resize.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    clearInterval(this._timer);
    this._timer = undefined;
    document.fonts?.removeEventListener?.("loadingdone", this._onFonts);
    this._resize?.disconnect();
    this._fitWidth = undefined;
    if (this._fitFrame) cancelAnimationFrame(this._fitFrame);
  }

  _fmt(v, digits) {
    try {
      return gaIntl(Intl.NumberFormat, this._lang(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
    } catch {
      return v.toFixed(digits);
    }
  }

  _time(t) {
    try {
      return gaIntl(Intl.DateTimeFormat, this._lang(), { hour: "2-digit", minute: "2-digit", timeZone: rcZone(this._hass) }).format(new Date(t));
    } catch {
      return new Date(t).toTimeString().slice(0, 5);
    }
  }

  // "3 min", "2 h", "4 d" since `t`.
  _since(t, now) {
    const m = Math.max(0, Math.round((now - t) / GA_MIN));
    if (m < 60) return this._t("dur_min", { n: this._fmt(m, 0) });
    if (m < 1440) return this._t("dur_h", { n: this._fmt(Math.floor(m / 60), 0) });
    return this._t("dur_d", { n: this._fmt(Math.floor(m / 1440), 0) });
  }

  // The garage: its door, its vehicles, its sensors and the state they make.
  _collect() {
    const h = this._hass;
    const c = this._config;
    const now = Date.now();
    // Looked for again only when the registry, the entity list or the config changes, not at every state update.
    const ids = rcMemo((this._memo ||= {}), "ids", [h.entities, Object.keys(h.states).length, c], () => gaEntities(h, c));
    const st = (id) => (id ? h.states[id] : undefined);
    const changed = (s) => (s?.last_changed ? new Date(s.last_changed).getTime() : now);
    const labels = gaLabels(c);
    const known = (s) => !!s && !GA_OFF.includes(s.state);
    const named = (id, s) => labels[id]?.name || s?.attributes?.friendly_name || id;
    const doorSt = st(ids.door);
    const door = gaDoor(doorSt);
    const doors = ids.doors.map((id) => ({ id, name: named(id, st(id)), door: gaDoor(st(id)), since: changed(st(id)) }));
    const vehicles = gaVehicles(c).map((v) => {
      const s = st(v.entity);
      return { id: v.entity, model: v.model, paint: v.paint, name: v.name || s?.attributes?.friendly_name || v.entity, parked: !!s && GA_PARKED.includes(String(s.state).toLowerCase()), since: changed(s), known: known(s) };
    });
    const lights = ids.lights.filter((id) => st(id)).map((id) => ({ id, name: named(id, st(id)), on: st(id).state === "on", known: known(st(id)) }));
    // On when one of them is: the ceiling light's cone, the light's button and chip.
    const light = lights.length ? lights.some((l) => l.on) : null;
    const motions = ids.motions
      .filter((id) => st(id))
      .map((id) => ({ id, name: named(id, st(id)), state: !known(st(id)) ? null : st(id).state === "on" ? "on" : "off", since: changed(st(id)) }));
    const extras = gaItems(c.entities).map((e) => {
      const s = st(e.entity);
      return { id: e.entity, name: e.name || s?.attributes?.friendly_name || e.entity, icon: e.icon, s, known: known(s) };
    });
    const co = gaNum(st(ids.co));
    const temp = gaNum(st(ids.temperature));
    const threshold = Number(c.co_threshold) || 35;
    let state;
    if (!ids.door && !vehicles.length && !lights.length) state = "none";
    else if (co != null && co >= threshold) state = "co_alert";
    else if (!door) state = "offline";
    else state = door.state;
    return {
      none: state === "none",
      state,
      ids,
      name: c.title || this._t("title"),
      door,
      doorSince: changed(doorSt),
      doorCover: !!ids.door?.startsWith("cover."),
      doors,
      vehicles,
      light,
      lights,
      motions,
      extras,
      co,
      coUnit: st(ids.co)?.attributes?.unit_of_measurement || "ppm",
      coHigh: co != null && co >= threshold,
      temp,
      tempUnit: st(ids.temperature)?.attributes?.unit_of_measurement || "°C",
      now,
    };
  }

  _dark() {
    return !!this._hass.themes?.darkMode;
  }

  // The banner's night: forced by `illustration_theme`, else Home Assistant's dark theme alone.
  _night() {
    const theme = this._config.illustration_theme;
    if (theme === "night" || theme === "day") return theme === "night";
    return this._dark();
  }

  _animate() {
    if (this._config.animations === false) return false;
    try {
      return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return true;
    }
  }

  // Unique per card: the SVG ids of several cards on one page never clash.
  _id() {
    this._uid ||= Math.random().toString(36).slice(2, 8);
    return this._uid;
  }

  _status(m) {
    return this._t(`st_${m.state === "none" ? "offline" : m.state}`);
  }

  // The illustrated header: the badge (the door's icon, in the state's colour), the title and `sub` at the left, the
  // garage at the right, the hills behind and a 10 px concrete strip edge to edge.
  _banner(m, sub, pill = "") {
    const c = this._config;
    const nav = c.navigation_path;
    const night = this._night();
    const moving = m.door && ["opening", "closing"].includes(m.door.state) ? m.door.state : null;
    const scene = gaScene({ night, open: m.door?.open, moving, light: m.light === true, cars: m.vehicles.filter((v) => v.parked).map((v) => ({ car: v.model, paint: v.paint, redraw: this._redraw })), animate: this._animate(), uid: this._id() });
    const chip = pill ? `<span class="bpill" title="${rcEsc(pill)}" aria-label="${rcEsc(pill)}"><span class="bdot"></span><span class="bpt">${rcEsc(pill)}</span></span>` : "";
    return `
      <div class="banner${night ? " night" : ""}">
        <svg class="hills" viewBox="0 0 380 80" preserveAspectRatio="none" aria-hidden="true">${gaHills(night)}</svg>
        <div class="head${nav ? " nav" : ""}"${nav ? ' role="link" tabindex="0"' : ""}>
          <div class="badge"><ha-icon icon="${GA_ICONS[m.state]}"></ha-icon></div>
          <div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${chip}</div>${sub}</div>
        </div>
        <svg class="room" viewBox="0 0 230 80" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${scene}</svg>
        <div class="ground"></div>
      </div>`;
  }

  // A pill on a line of its own leaves it for a moment to be measured: the card keeps the height it had before the
  // drawing meanwhile, or a page scrolled to its end would move up.
  _fitPill() {
    const { style } = this;
    if (style) style.minHeight = `${this._fitHeight || 0}px`;
    this._measurePill();
    if (!style) return;
    style.minHeight = "";
    this._fitHeight = this.offsetHeight;
  }

  // The status pill's place, on the banner and on the classic header (see gaPlacePill).
  _measurePill() {
    for (const row of this.shadowRoot?.querySelectorAll?.(".trow") || []) {
      const banner = row.closest(".banner");
      gaPlacePill(banner || row.closest(".head"), row, banner?.querySelector(".ground"));
    }
  }

  // The vehicles parked inside, by name.
  _inside(m) {
    return m.vehicles.filter((v) => v.parked).map((v) => v.name);
  }

  // "Door open · 3 min", "Closed · Espace inside", "Closed · empty".
  _sub(m) {
    if (m.none || !m.door) return "";
    if (m.door.state === "closed") {
      const inside = this._inside(m);
      if (!m.vehicles.length) return this._t("st_closed");
      return inside.length ? this._t("sub_inside", { v: inside.join(", ") }) : this._t("sub_empty");
    }
    if (m.door.state === "open") return this._t("sub_open", { d: this._since(m.doorSince, m.now) });
    return this._t(`st_${m.door.state}`);
  }

  // One tile: its pastille, name, coloured state line and status dot; `k` the state colour's class.
  _tile(icon, name, state, k, id) {
    return `<button class="gt k-${k}"${id ? ` data-id="${rcEsc(id)}"` : ""}><span class="gi"><ha-icon icon="${icon}"></ha-icon></span><span class="gx"><span class="gn">${rcEsc(name)}</span><span class="gs">${rcEsc(state)}</span></span><span class="gd"></span></button>`;
  }

  // A door's tile: open for how long, moving, or closed since when (when it was last opened).
  _doorTile(d, name, now) {
    if (!d.door) return this._tile("mdi:garage-variant", name, this._t("st_offline"), "idle", d.id);
    const st = ["open", "closed"].includes(d.door.state) ? `${this._t(`st_${d.door.state}`)} · ${this._since(d.since, now)}` : this._t(`st_${d.door.state}`);
    const k = { open: "open", closed: "ok", opening: "active", closing: "active" }[d.door.state];
    return this._tile(GA_ICONS[d.door.state], name, st, k, d.id);
  }

  // An entity of `entities`: its icon, name and state as Home Assistant shows it.
  _extraTile(e) {
    const s = e.s;
    const domain = e.id.split(".")[0];
    const icon = e.icon || s?.attributes?.icon || GA_CLASS_ICONS[s?.attributes?.device_class] || GA_DOMAIN_ICONS[domain] || "mdi:eye";
    let text = this._t("st_offline");
    if (e.known) {
      const unit = s.attributes?.unit_of_measurement;
      const num = gaNum(s);
      text = this._hass.formatEntityState?.(s) || (num != null && unit ? `${this._fmt(num, Number.isInteger(num) ? 0 : 1)} ${unit}` : ["on", "off"].includes(s.state) ? this._t(s.state) : s.state);
    }
    const k = !e.known ? "idle" : ["on", "open", "unlocked"].includes(s.state) ? "active" : s.state === "off" ? "idle" : "ok";
    return this._tile(icon, e.name, text, k, e.id);
  }

  _tilesBox(m) {
    const out = [];
    // One entity of a role: its generic label ("Door"); several: each its own name.
    const label = (list, key, item) => (list.length > 1 ? item.name : this._t(key));
    for (const d of m.doors) out.push(this._doorTile(d, label(m.doors, "t_door", d), m.now));
    if (m.vehicles.length === 1) {
      const v = m.vehicles[0];
      out.push(this._tile(v.parked ? "mdi:car" : "mdi:car-off", v.name, !v.known ? this._t("st_offline") : v.parked ? this._t("v_parked") : this._t("v_away"), v.parked ? "ok" : "idle", v.id));
    }
    for (const l of m.lights)
      out.push(this._tile(l.on ? "mdi:lightbulb-on" : "mdi:lightbulb-outline", label(m.lights, "t_light", l), !l.known ? this._t("st_offline") : this._t(l.on ? "on" : "off"), l.on ? "active" : "idle", l.id));
    for (const mo of m.motions) {
      const st = mo.state == null ? this._t("st_offline") : mo.state === "on" ? this._t("motion_on") : `${this._t("motion_off")} · ${this._since(mo.since, m.now)}`;
      out.push(this._tile("mdi:motion-sensor", label(m.motions, "t_motion", mo), st, mo.state === "on" ? "active" : "idle", mo.id));
    }
    if (m.ids.co) {
      const v = m.co == null ? this._t("st_offline") : this._t(m.coHigh ? "co_high" : "co_ok", { v: `${this._fmt(m.co, 0)} ${m.coUnit}` });
      out.push(this._tile("mdi:molecule-co", this._t("t_co"), v, m.co == null ? "idle" : m.coHigh ? "alert" : "ok", m.ids.co));
    }
    if (m.ids.temperature) {
      const k = m.temp == null ? "idle" : m.temp < 12 ? "cold" : m.temp > 30 ? "active" : "ok";
      out.push(this._tile("mdi:thermometer", this._t("t_temperature"), m.temp == null ? this._t("st_offline") : `${this._fmt(m.temp, 1)} ${m.tempUnit}`, k, m.ids.temperature));
    }
    for (const e of m.extras) out.push(this._extraTile(e));
    return out.length ? `<div class="gts">${out.join("")}</div>` : "";
  }

  // Two vehicles or more: one bay each, parked (since when) or free.
  _bays(m) {
    if (m.vehicles.length < 2) return "";
    const bays = m.vehicles
      .map((v, i) => {
        const st = !v.known ? this._t("st_offline") : v.parked ? this._t("parked_since", { t: this._time(v.since) }) : this._t("free");
        return `<button class="bay${v.parked ? " in" : ""}" data-id="${rcEsc(v.id)}"><span class="bp"><ha-icon icon="${v.parked ? "mdi:car" : "mdi:parking"}"></ha-icon></span><span class="gn">${rcEsc(this._t("bay_n", { n: this._fmt(i + 1, 0) }))} · ${rcEsc(v.name)}</span><span class="gs">${rcEsc(st)}</span><span class="gd"></span></button>`;
      })
      .join("");
    return `<div class="sec">${rcEsc(this._t("bays"))}</div><div class="bays">${bays}</div>`;
  }

  // The door's and the light's buttons.
  _actions(m) {
    if (this._config.show_actions === false) return "";
    const out = [];
    if (m.doorCover && m.door) {
      const close = m.door.state !== "closed" && m.door.state !== "closing";
      out.push(`<button class="act" data-act="${close ? "close" : "open"}"><ha-icon icon="${close ? "mdi:garage-variant" : "mdi:garage-open-variant"}"></ha-icon><span>${rcEsc(this._t(close ? "close_door" : "open_door"))}</span></button>`);
    }
    if (m.light != null) out.push(`<button class="act${m.light ? " on" : ""}" data-act="light" aria-pressed="${m.light}"><ha-icon icon="mdi:lightbulb-on"></ha-icon><span>${rcEsc(this._t("t_light"))}</span></button>`);
    return out.length ? `<div class="acts">${out.join("")}</div>` : "";
  }

  _draw(m) {
    const c = this._config;
    const status = this._status(m);
    const parts = [m.state, m.doors, m.vehicles, m.lights, m.motions, m.extras.map((e) => [e.s?.state, e.s?.attributes]), m.co, m.temp, Math.floor(m.now / GA_MIN), this._night(), this._dark()];
    if (!this._changed(parts)) return;
    const sub = this._sub(m);
    const subHtml = c.show_subtitle !== false && sub ? `<div class="subt">${rcEsc(sub)}</div>` : "";
    const head =
      c.illustration !== false
        ? this._banner(m, subHtml, m.none ? "" : status)
        : `<div class="head${c.navigation_path ? " nav" : ""}"${c.navigation_path ? ' role="link" tabindex="0"' : ""}>
            <div class="badge"><ha-icon icon="${GA_ICONS[m.state]}"></ha-icon></div>
            <div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${m.none ? "" : `<span class="pill" title="${rcEsc(status)}" aria-label="${rcEsc(status)}"><span class="pt">${rcEsc(status)}</span></span>`}</div>${subHtml}</div>
          </div>`;
    const dk = this._dark() ? " dk" : "";
    if (m.none) {
      if (this._paint(m.state, `${head}<div class="hint">${rcEsc(this._t("no_garage"))}</div>`, "", dk)) this._fitPill();
      return;
    }
    if (this._paint(m.state, head + this._tilesBox(m) + this._bays(m) + this._actions(m), "", dk)) this._fitPill();
  }

  _bindAfter(root) {
    const m = this._items;
    for (const b of root.querySelectorAll(".gt[data-id], .bay[data-id]") || []) {
      // The light toggles on a tap; every other tile opens its details.
      const toggles = m?.ids?.lights?.includes(b.dataset.id) || m?.extras?.some((e) => e.id === b.dataset.id && GA_TOGGLES.includes(e.id.split(".")[0]));
      if (toggles) rcOn(b, "click", () => rcCall(this._hass, "homeassistant", "toggle", { entity_id: b.dataset.id }));
      else rcOn(b, "click", () => rcMoreInfo(this, b.dataset.id));
    }
    for (const b of root.querySelectorAll(".act") || []) {
      rcOn(b, "click", () => {
        const act = b.dataset.act;
        const { light, lights, ids } = this._items;
        // Several lights: all off when one is on, else all on.
        if (act === "light") rcCall(this._hass, "homeassistant", lights.length > 1 ? (light ? "turn_off" : "turn_on") : "toggle", { entity_id: lights.length > 1 ? lights.map((l) => l.id) : lights[0].id });
        else rcCall(this._hass, "cover", act === "close" ? "close_cover" : "open_cover", { entity_id: ids.door });
      });
    }
  }

  static styles = `
    ha-card.lvl-closed { --c: #2f9e44; }
    ha-card.lvl-open { --c: #1c7ed6; }
    ha-card.lvl-opening, ha-card.lvl-closing { --c: #e8890c; }
    ha-card.lvl-co_alert { --c: var(--rc-alert); }
    ha-card.lvl-offline, ha-card.lvl-none { --c: var(--rc-idle); }
    .tt { flex: 1 1 0; min-width: 5ch; display: flex; flex-direction: column; }
    .tt .title { flex: none; }
    .subt { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    :host([hide-title]) .head .tt { visibility: hidden; }
    .hint { margin-top: 10px; border-radius: 10px; padding: 10px 12px; font-size: 13px; color: var(--secondary-text-color); background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    /* Tiles: the calm tiles of the ha-* cards — a neutral face, a round tinted pastille, the name in bold, a coloured
       state line and a status dot on every tile (an alert is red without tinting the face). */
    .gts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
    .gt, .bay { all: unset; cursor: pointer; position: relative; box-sizing: border-box; min-width: 0; display: flex; align-items: center; gap: 10px;
                padding: 10px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); --k: var(--rc-idle); }
    .gt:focus-visible, .bay:focus-visible, .act:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
    .k-ok { --k: #2f9e44; } .k-open { --k: #1c7ed6; } .k-active { --k: #e8890c; } .k-cold { --k: #0c8599; } .k-alert { --k: var(--rc-alert); } .k-idle { --k: var(--rc-idle); }
    .gi { flex: none; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; color: var(--k); background: color-mix(in srgb, var(--k) 16%, transparent); }
    .gi ha-icon { --mdc-icon-size: 18px; }
    .gx { display: flex; flex-direction: column; min-width: 0; padding-right: 8px; }
    .gn { font-size: 13px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .gs { font-size: 12px; font-weight: 500; margin-top: 1px; color: color-mix(in srgb, var(--k) 70%, var(--primary-text-color)); overflow-wrap: anywhere; }
    .gd { position: absolute; top: 8px; right: 8px; width: 8px; height: 8px; border-radius: 50%; background: var(--k); }
    .sec { margin: 14px 2px 8px; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--secondary-text-color); }
    .bays { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .bay { flex-direction: column; align-items: center; text-align: center; gap: 4px; padding: 12px 8px; }
    .bay.in { --k: #2f9e44; }
    .bp { width: 100%; height: 48px; box-sizing: border-box; border: 2px dashed color-mix(in srgb, var(--secondary-text-color) 45%, transparent); border-radius: 8px;
          display: grid; place-items: center; color: color-mix(in srgb, var(--k) 60%, var(--secondary-text-color)); margin-bottom: 4px; }
    .bp ha-icon { --mdc-icon-size: 30px; }
    .bay .gn { max-width: 100%; }
    /* Buttons: never filled — a transparent face and a 1 px outline, an accent tint of 8 % at most on hover. */
    .acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .act { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 12px; box-sizing: border-box; border-radius: 999px;
           font-size: 12px; font-weight: 500; color: var(--primary-text-color); background: transparent;
           box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary-text-color) 18%, transparent); }
    .act ha-icon { --mdc-icon-size: 16px; }
    .act:hover { background: color-mix(in srgb, var(--primary-color) 8%, transparent); }
    .act.on { color: color-mix(in srgb, #e8890c 70%, var(--primary-text-color)); background: color-mix(in srgb, #e8890c 8%, transparent); }
    @container (max-width: 300px) { .gts, .bays { grid-template-columns: minmax(0, 1fr); } }
    /* Illustrated header (banner): 90 px, edge to edge, the title on the sky at the left, the garage at the right, the
       hills behind, a 10 px concrete strip at the bottom. The badge's icon is in the state's colour, by day and night. */
    .banner { position: relative; display: flex; height: 90px; margin: -12px -12px 0; overflow: hidden; background: linear-gradient(#cfe2f4, #f1f6fa);
              --bt: #0d2a45; --bs: #3b5b78; --ic: color-mix(in srgb, var(--c) 85%, #10283f); --sw: min(230px, 60%); }
    .banner.night { background: linear-gradient(#0d1729, #22344f); --bt: #fff; --bs: rgba(255,255,255,.78); --ic: color-mix(in srgb, var(--c) 72%, #fff); }
    .lvl-offline .banner, .lvl-none .banner { --ic: #6b7680; }
    .lvl-offline .banner.night, .lvl-none .banner.night { --ic: #a7b0b8; }
    .banner .hills { position: absolute; left: 0; right: 0; bottom: 10px; width: 100%; height: 80px; }
    .banner .head { position: relative; z-index: 1; flex: 1; min-width: 0; height: 80px; box-sizing: border-box;
                    padding: 0 calc(var(--sw) + 4px) 0 14px; flex-wrap: nowrap; }
    .banner .head::after { content: none; }
    .banner .badge { position: relative; color: var(--ic); background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px rgba(13,42,69,.12); }
    .banner.night .badge { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
    .banner .title { color: var(--bt); }
    .banner .subt { color: var(--bs); font-size: 13px; }
    .banner .room { position: absolute; right: 0; bottom: 10px; width: var(--sw); height: calc(80px * var(--sk, 1)); }
    .banner .ground { position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: #9aa1a9; box-shadow: inset 0 2px 0 #b5bbc2; }
    .banner.night .ground { background: #1f2329; box-shadow: inset 0 2px 0 #3a4048; }
    /* The mini card's expand / collapse button: 24 px, frosted, 5 px from the banner's top right corner. */
    .banner .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; width: 24px; height: 24px; margin: 0; color: #33506b;
                    background: rgba(255,255,255,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
    .banner.night .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
    .banner .zoom:hover { background: rgba(255,255,255,.75); color: #33506b; }
    .banner.night .zoom:hover { background: rgba(255,255,255,.22); color: #fff; }
    .banner .tt { min-width: 0; flex: 1 1 auto; }
    /* Status pill right after the title (see gaPlacePill). */
    .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .trow > .title { flex: 0 1 auto; min-width: 0; }
    .trow > .bpill, .trow > .pill { flex: none; max-width: none; }
    :host([hide-title]) .trow .title { visibility: hidden; }
    .head:has(.trow) { flex-wrap: nowrap; }
    .head:has(.trow)::after { content: none; }
    .bpill { display: inline-flex; align-items: center; gap: 4px; min-width: 0; box-sizing: border-box; overflow: hidden;
             white-space: nowrap; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; line-height: 16px;
             background: color-mix(in srgb, var(--c) 18%, rgba(255,255,255,.78)); color: color-mix(in srgb, var(--c) 45%, #0d2a45); }
    .banner.night .bpill { background: color-mix(in srgb, var(--c) 30%, rgba(8,18,38,.55)); color: color-mix(in srgb, var(--c) 35%, #ffffff); }
    .bdot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
    .bpt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    [data-wrap] .trow { display: contents; }
    [data-wrap] .trow > .bpill, [data-wrap] .trow > .pill { order: 9; align-self: flex-start; max-width: 100%; margin-top: 3px; }
    .banner[data-wrap] .trow > .bpill { max-width: calc(100cqw - 80px); }
    [data-wrap] .subt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    [data-dot] .bpill { padding: 0; background: none; }
    [data-dot] .bpt, [data-dot] .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    [data-dot] .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
    [data-dot] .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    @container (max-width: 200px) {
      .bpill { padding: 0; background: none; }
      .bpt, .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
      .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    }
    /* The mini card: the banner alone, its readings as chips on the sky. */
    ha-card.bn { padding: 0; }
    ha-card.bn > .banner { margin: 0; --sw: min(230px, 50%); }
    /* Narrower cards: the garage is drawn smaller (75 %, 62 %, then 50 % of its height, its left part cropped). */
    @container (max-width: 420px) { .banner, ha-card.bn > .banner { --sw: 172px; --sk: .75; } }
    @container (max-width: 340px) { .banner, ha-card.bn > .banner { --sw: 130px; --sk: .62; } }
    @container (max-width: 260px) { .banner, ha-card.bn > .banner { --sw: 80px; --sk: .5; } }
    /* The chips that do not fit wrap to a second line, hidden: never a chip cut to "R…". */
    .banner .rs { display: flex; flex-wrap: wrap; gap: 4px; height: 20px; margin: 3px 0 0 -2px; min-width: 0; overflow: hidden; }
    .banner .r { flex: none; line-height: 20px; padding: 0 7px; color: var(--bt); background: rgba(255,255,255,.62); }
    .banner.night .r { background: rgba(10,20,40,.4); }
    @media (prefers-reduced-motion: reduce) { .act, .gt { transition: none; } }
  `;
}

// ── Editor ───────────────────────────────────────────────────────────────────
const gaSchema = (booleans) => (lang) => [
  { name: "title", selector: { text: {} } },
  { name: "area", selector: { area: {} } },
  { name: "door", selector: { entity: { domain: ["cover", "binary_sensor"], multiple: true } } },
  { name: "light", selector: { entity: { domain: ["light", "switch"], multiple: true } } },
  { name: "motion", selector: { entity: { domain: "binary_sensor", multiple: true } } },
  { name: "co", selector: { entity: { domain: "sensor" } } },
  { name: "temperature", selector: { entity: { domain: "sensor" } } },
  { name: "entities", selector: { entity: { multiple: true } } },
  { name: "co_threshold", selector: { number: { min: 5, max: 400, step: 5, mode: "box", unit_of_measurement: "ppm" } } },
  { name: "navigation_path", selector: { navigation: {} } },
  ...rcBooleans(...booleans),
  {
    name: "illustration_theme",
    selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((value) => ({ value, label: rcT(GA_I18N, lang, `ed_theme_${value}`) })) } },
  },
  ...rcAdvanced(GA_I18N, lang, "language"),
];

const GA_HELPERS = ["area", "door", "light", "entities", "co_threshold", "zoom", "language"];

// The vehicles of the YAML: which car of the catalogue each one is. A vehicle with nothing but its entity is written as
// the entity id alone.
const gaEditorCars = (c, hass) => {
  const list = gaVehicles(c);
  return list.map((v, i) => ({
    name: v.name || hass.states[v.entity]?.attributes?.friendly_name || v.entity,
    value: gaCarOf(v),
    write: (value) => {
      const next = gaWithCar(v, value);
      return { ...c, vehicles: list.map((x, k) => (k !== i ? x : Object.keys(next).length === 1 ? next.entity : next)) };
    },
  }));
};

const GarageCardEditor = rcEditor({
  card: GarageCard,
  cars: gaEditorCars,
  helpers: GA_HELPERS,
  multi: ["door", "light", "motion"],
  schema: gaSchema(["show_title", "show_subtitle", "show_actions", "illustration", "animations"]),
});

rcRegister(GarageCard, GarageCardEditor, "Garage Card", "An illustrated garage: its door, the vehicles parked inside, the light, motion, CO and temperature");

// ── Mini card ────────────────────────────────────────────────────────────────
// The garage on two lines: the banner, the door's state and the vehicles as chips; the zoom button opens the full card
// in place.
class GarageMiniCard extends rcMini(GarageCard, "garage-mini-card", "") {
  getCardSize() {
    return this._zoomed ? super.getCardSize() : 1;
  }

  _drawMini(m) {
    const night = this._night();
    if (!this._changed(["mini", m.state, m.doors, m.vehicles, m.light, Math.floor(m.now / GA_MIN), night, this._dark()])) return;
    const status = this._status(m);
    const chip = (text, id) => `<button class="r" data-id="${rcEsc(id || "")}" title="${rcEsc(text)}"><span>${rcEsc(text)}</span></button>`;
    const chips = m.none
      ? chip(this._t("no_garage"))
      : [
          m.door && chip(m.door.state === "open" ? `${this._t("st_open")} · ${this._since(m.doorSince, m.now)}` : this._t(`st_${m.door.state}`), m.ids.door),
          // The other doors, when not closed.
          ...m.doors.slice(1).filter((d) => d.door && d.door.state !== "closed").map((d) => chip(`${d.name} · ${this._t(`st_${d.door.state}`)}`, d.id)),
          ...m.vehicles.map((v) => chip(`${v.name} · ${v.parked ? this._t("v_parked") : this._t("v_away")}`, v.id)),
          m.light && chip(this._t("light_on"), m.lights.find((l) => l.on).id),
        ]
          .filter(Boolean)
          .join("");
    const c = this._config;
    // `illustration: false`: the plain mini card, like the full card's plain header.
    const banner = c.illustration !== false;
    const drawn = banner
      ? this._fill(`lvl-${m.state} bn${this._dark() ? " dk" : ""}`, this._banner(m, chips ? `<div class="rs">${chips}</div>` : "", m.none ? "" : status))
      : this._paintMini({ level: m.state, icon: GA_ICONS[m.state], status: m.none ? "" : status, chips, cls: this._dark() ? " dk" : "", bindChips: false, title: m.name });
    if (!drawn) return;
    const root = this.shadowRoot;
    if (banner && c.navigation_path) rcBindNav(root.querySelector(".head"), c.navigation_path);
    for (const el of root.querySelectorAll(".r[data-id]")) if (el.dataset.id) rcOn(el, "click", () => rcMoreInfo(this, el.dataset.id));
    this._fitPill();
  }
}

const GarageMiniCardEditor = rcEditor({
  card: GarageMiniCard,
  cars: gaEditorCars,
  helpers: GA_HELPERS,
  multi: ["door", "light", "motion"],
  schema: gaSchema(["show_title", "show_subtitle", "show_actions", "illustration", "animations", "zoom"]),
});

rcRegister(GarageMiniCard, GarageMiniCardEditor, "Garage Mini Card", "The garage on two lines: the door's state and the vehicles inside, with a zoom to the full card");
