// ── Car picker (visual editor) ───────────────────────────────────────────────
// A car of the catalogue in one of its paints, or none: the car the card draws.
//   setup({ t, lang, name, value }): t translates, value is { car, paint } or {}
// Fires "car-changed" with the new value.
import { GA_CATALOGUE, gaCarFailed, gaCarFile, gaDrawing, gaPaint } from "./catalogue.js";
import { pickerDefine } from "./card-picker.js";
import { rcMorph } from "./in-place-redraw.js";
const GA_REQUEST = "https://github.com/juju35/vehicle-images/issues/new?template=model_request.yml";
const GA_PAGE = 24;
const GA_PICKER_STYLE = `
  :host { display: block; margin: 16px 0; }
  * { box-sizing: border-box; }
  .box { border: 1px solid var(--divider-color); border-radius: 14px; padding: 12px; display: flex; flex-direction: column; gap: 12px; color: var(--primary-text-color); font-size: 14px; line-height: 1.4; }
  .head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .shot { width: 120px; height: 58px; flex: none; display: grid; place-items: center; color: var(--secondary-text-color); --mdc-icon-size: 40px; }
  .shot img { width: 100%; height: 100%; object-fit: contain; }
  .who { flex: 1 1 130px; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .who b { font-size: 15px; font-weight: 500; overflow-wrap: anywhere; }
  .muted, .who span { font-size: 12.5px; color: var(--secondary-text-color); }
  button, .btn { font: inherit; color: inherit; cursor: pointer; }
  .btn { display: inline-flex; align-items: center; justify-content: center; min-height: 40px; padding: 0 16px; border: 1px solid var(--divider-color); border-radius: 20px; background: none; font-weight: 500; text-decoration: none; color: color-mix(in srgb, var(--primary-color) 75%, var(--primary-text-color)); }
  .btn.quiet { color: var(--primary-text-color); }
  :focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .acts { display: flex; gap: 8px; flex-wrap: wrap; }
  .panel, .paints { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  input[type="search"] { width: 100%; min-height: 44px; padding: 0 12px; border: 1px solid var(--divider-color); border-radius: 10px; background: var(--card-background-color); color: inherit; font: inherit; font-size: 16px; }
  .brands { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: thin; padding: 2px 2px 6px; }
  .brands button { flex: none; min-height: 40px; padding: 0 12px; border: 1px solid var(--divider-color); border-radius: 20px; background: none; font-size: 13px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; max-height: 270px; overflow-y: auto; scrollbar-width: thin; padding: 2px; }
  .grid button:not(.btn) { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; padding: 8px 4px; border: 1px solid transparent; border-radius: 10px; background: color-mix(in srgb, var(--secondary-text-color) 8%, transparent); font-size: 12.5px; line-height: 1.25; }
  .brands button[aria-pressed="true"], .grid button[aria-pressed="true"] { border-color: var(--primary-color); background: color-mix(in srgb, var(--primary-color) 14%, transparent); }
  .grid img { width: 92px; max-width: 100%; height: 45px; object-fit: contain; object-position: 50% 100%; }
  .grid .btn { grid-column: 1 / -1; justify-self: center; }
  .paints { border-top: 1px solid var(--divider-color); padding-top: 10px; }
  .row { display: flex; flex-wrap: wrap; gap: 10px; padding: 4px; max-height: 108px; overflow-y: auto; scrollbar-width: thin; }
  .row button { width: 36px; height: 36px; padding: 0; border: 1px solid #8a939c; border-radius: 50%; background: var(--c); }
  .row button[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--card-background-color), 0 0 0 4px var(--primary-color); }
  .custom { display: flex; align-items: center; gap: 10px; min-height: 40px; cursor: pointer; width: fit-content; }
  .custom input { width: 44px; height: 36px; padding: 2px; border: 1px solid var(--divider-color); border-radius: 10px; background: none; cursor: pointer; }
  .bad { color: var(--error-color); }
  [hidden] { display: none !important; }`;

const gaEscape = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const gaFold = (s) => String(s ?? "").normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");

// Every car, read once per page and only once the catalogue is opened.
let gaCarsLoad = null;
export const gaCars = () => {
  gaCarsLoad ??= fetch(`${GA_CATALOGUE}cars.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then(({ cars }) => {
      const order = new Intl.Collator("en", { numeric: true });
      return cars
        .filter((c) => gaCarFile(c.id))
        .map((c) => ({ ...c, key: gaFold(c.brand + c.model) }))
        .sort((a, b) => order.compare(a.brand, b.brand) || order.compare(a.model, b.model));
    });
  // Asked again the next time the catalogue is opened.
  gaCarsLoad.catch(() => {
    gaCarsLoad = null;
  });
  return gaCarsLoad;
};

// The car of an options object, `model` and `paint` in the YAML, as the value of the picker.
export const gaCarOf = (o) => (o?.model ? { car: o.model, ...(o.paint != null && { paint: o.paint }) } : {});

export class GaCarPicker extends HTMLElement {
  constructor() {
    super();
    this._value = {};
    this._open = false;
    this._shown = GA_PAGE;
    this._query = "";
    this._brand = null;
    this._redraw = () => this._render();
  }

  // Set together: drawn once, and only when something differs.
  setup({ t, lang, name, value }) {
    const key = JSON.stringify([lang, t("pic_search"), name, value]);
    this._t = t;
    this._name = name;
    this._value = value;
    if (key === this._key) return;
    this._key = key;
    this._render();
  }

  connectedCallback() {
    this._render();
  }

  _set(value) {
    this._value = value;
    this._render();
    this.dispatchEvent(new CustomEvent("car-changed", { detail: { value }, bubbles: true, composed: true }));
  }

  _carOf() {
    return this._cars?.find((c) => c.id === this._value.car);
  }

  _load() {
    if (this._cars || this._loading) return;
    this._loading = true;
    this._error = false;
    gaCars()
      .then((cars) => { this._cars = cars; }, () => { this._error = true; })
      .then(() => {
        this._loading = false;
        this._render();
      });
  }

  _render() {
    if (!this._key) return;
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${GA_PICKER_STYLE}</style><div class="box"><div class="head"></div><div class="body"></div></div>`;
      root.addEventListener("click", (ev) => this._click(ev));
      root.addEventListener("input", (ev) => this._input(ev));
      root.addEventListener("change", (ev) => {
        if (ev.target.type === "color") this._paint(gaPaint(ev.target.value));
      });
      root.addEventListener("error", (ev) => {
        if (ev.target.closest?.(".shot")) gaCarFailed(ev.target.getAttribute("src"), this._redraw);
      }, true);
    }
    // Changed in place: a button being pressed, the scrolling of the lists and what is typed stay.
    const root = this.shadowRoot;
    const body = root.querySelector(".body");
    // A stand-in in the unit tests: nothing to fill.
    if (!body) return;
    rcMorph(root.querySelector(".head"), this._headHtml());
    rcMorph(body, this._open ? this._bodyHtml() : "");
    body.hidden = !this._open;
    for (const el of root.querySelectorAll("input[value]")) if (el.value !== el.getAttribute("value")) el.value = el.getAttribute("value");
  }

  _headHtml() {
    const { car: id, paint } = this._value;
    const car = this._carOf();
    const url = gaDrawing(id, paint, this._redraw);
    const hex = gaPaint(paint) || car?.paint;
    // The id in words, until the catalogue is there with the real names.
    const words = String(id ?? "").split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    const label = !id ? this._t("pic_drawn") : car ? `${car.brand} ${car.model} · ${car.colors.find((c) => c[1] === hex)?.[0] || `#${hex}`}` : words;
    return (
      `<div class="shot">${url ? `<img src="${gaEscape(url)}" alt="">` : '<ha-icon icon="mdi:car"></ha-icon>'}</div>` +
      `<div class="who"><b>${gaEscape(this._name || this._t("pic_car"))}</b><span>${gaEscape(label)}</span></div>` +
      `<div class="acts"><button type="button" class="btn" data-act="open" aria-expanded="${this._open}">${gaEscape(this._t(this._open ? "pic_close" : "pic_change"))}</button>` +
      `${id ? `<button type="button" class="btn quiet" data-act="reset">${gaEscape(this._t("pic_reset"))}</button>` : ""}</div>`
    );
  }

  _bodyHtml() {
    if (this._error) return `<div class="panel"><span class="bad" role="alert">${gaEscape(this._t("pic_error"))}</span><button type="button" class="btn" data-act="retry">${gaEscape(this._t("pic_retry"))}</button></div>`;
    if (!this._cars) {
      this._load();
      return '<span class="muted" role="status">…</span>';
    }
    const search = gaEscape(this._t("pic_search"));
    return `<div class="panel"><input type="search" aria-label="${search}" placeholder="${search}" value="${gaEscape(this._query)}" autocomplete="off"><div class="results panel">${this._resultsHtml()}</div></div>`;
  }

  _resultsHtml() {
    const chosen = this._carOf();
    this._brand ??= chosen?.brand || "";
    const q = gaFold(this._query);
    const brand = this._brand;
    const found = this._cars.filter((c) => (q ? c.key.includes(q) : !brand || c.brand === brand));
    const brands = ["", ...new Set(this._cars.map((c) => c.brand))];
    const tile = (c) =>
      `<button type="button" data-car="${gaEscape(c.id)}" aria-pressed="${c === chosen}"><img loading="lazy" decoding="async" alt="" src="${gaEscape(gaCarFile(c.id))}"><span>${gaEscape(c.model)}</span>` +
      `${q || !brand ? `<span class="muted">${gaEscape(c.brand)}</span>` : ""}</button>`;
    const left = found.length - this._shown;
    // The language tables fill {h} themselves in some cards.
    const host = { h: new URL(GA_CATALOGUE).host };
    return (
      `<div class="brands">${brands.map((b) => `<button type="button" data-brand="${gaEscape(b)}" aria-pressed="${!q && b === brand}">${gaEscape(b || this._t("pic_all"))}</button>`).join("")}</div>` +
      (found.length
        ? `<div class="grid">${found.slice(0, this._shown).map(tile).join("")}${left > 0 ? `<button type="button" class="btn" data-act="more">${gaEscape(this._t("pic_more"))} (${left})</button>` : ""}</div>`
        : `<span role="status">${gaEscape(this._t("pic_empty"))}</span><a class="btn" target="_blank" rel="noopener" href="${GA_REQUEST}&amp;model=${encodeURIComponent(this._query.trim())}">${gaEscape(this._t("pic_request"))}</a>`) +
      (chosen ? this._paintsHtml(chosen) : "") +
      `<span class="muted">${gaEscape(this._t("pic_cdn", host).replace("{h}", host.h))}</span>`
    );
  }

  _paintsHtml(car) {
    const hex = gaPaint(this._value.paint) || car.paint;
    const paints = car.colors.filter((c) => gaPaint(c[1])).map(([name, c]) => `<button type="button" style="--c:#${c}" data-paint="${c}" title="${gaEscape(name)}" aria-label="${gaEscape(name)}" aria-pressed="${c === hex}"></button>`);
    return `<div class="paints"><div class="row" role="group" aria-label="${gaEscape(car.model)}">${paints.join("")}</div><label class="custom"><input type="color" value="#${hex}">${gaEscape(this._t("pic_other_paint"))}</label></div>`;
  }

  // The car's own paint is not written in the YAML.
  _paint(hex) {
    this._set({ car: this._value.car, ...(hex !== this._carOf()?.paint && { paint: `#${hex}` }) });
  }

  _click(ev) {
    const d = ev.target.closest?.("button")?.dataset;
    if (!d) return;
    if (d.car) this._set({ car: d.car });
    else if (d.paint) this._paint(d.paint);
    else if (d.act === "reset") this._set({});
    else {
      if (d.act === "open") this._open = !this._open;
      else if (d.act === "more") this._shown += GA_PAGE;
      else if (d.brand !== undefined) {
        this._brand = d.brand;
        this._query = "";
        this._shown = GA_PAGE;
      }
      // "retry": the catalogue is asked again by the drawing below.
      this._error = false;
      this._render();
      if (d.brand !== undefined) this._toStart();
    }
  }

  _input(ev) {
    if (ev.target.type !== "search") return;
    this._query = ev.target.value;
    this._shown = GA_PAGE;
    rcMorph(this.shadowRoot.querySelector(".results"), this._resultsHtml());
    this._toStart();
  }

  // Another list: from its start.
  _toStart() {
    const grid = this.shadowRoot.querySelector(".grid");
    if (grid) grid.scrollTop = 0;
  }
}
if (!customElements.get("garage-card-car-picker")) pickerDefine("garage-card-car-picker", GaCarPicker);

// One picker per car of the card, after the form of its editor. cars: [{ name, value, write }], where write(value) is
// the configuration with that car.
export const gaPickers = (editor, cars, t, lang) => {
  editor._carPickers ??= [];
  const list = editor._carPickers;
  editor._writeCar = (i, value) =>
    editor.dispatchEvent(new CustomEvent("config-changed", { detail: { config: cars[i].write(value) }, bubbles: true, composed: true }));
  while (list.length > cars.length) list.pop().remove?.();
  cars.forEach(({ name, value }, i) => {
    if (!list[i]) {
      const el = document.createElement("garage-card-car-picker");
      el.addEventListener?.("car-changed", (ev) => {
        ev.stopPropagation();
        editor._writeCar(i, ev.detail.value);
      });
      editor.appendChild(el);
      list[i] = el;
    }
    list[i].setup?.({ t, lang, name, value });
  });
};
// An options object with another car: the former one and its paint leave.
export const gaWithCar = ({ model: _model, paint: _paint, ...rest }, { car, ...paint }) => ({ ...rest, ...(car && { model: car }), ...paint });
