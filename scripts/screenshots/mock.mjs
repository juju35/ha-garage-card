// The mock home of the screenshots and animations: a garage (a garage door cover, its light, a motion sensor, a CO
// sensor and a temperature sensor, all in the "garage" area) and two cars. The clock is fixed (Sunday 22 November 2026,
// 15:30), so that a capture only changes when the card does. Neutral names only.
const NOW = new Date(2026, 10, 22, 15, 30).getTime();
const ago = (min) => new Date(NOW - min * 60000).toISOString();
const st = (entity_id, state, attributes = {}, min = 3) => ({ entity_id, state, attributes, last_changed: ago(min) });

// `scene`: open (open for 3 min, the car inside, the light on), closed (closed, the car inside, the light off), two (two
// cars, one away), opening (the door going up), co (a CO alert), more (two doors, two lights, two motion sensors and
// extra entities: a plug and a power sensor).
const SCENES = {
  open: { door: "open", position: 100, light: "on", co: "4", cars: ["home"] },
  closed: { door: "closed", position: 0, light: "off", co: "3", cars: ["home"] },
  two: { door: "open", position: 100, light: "on", co: "5", cars: ["home", "not_home"] },
  both: { door: "open", position: 100, light: "on", co: "5", cars: ["home", "home"] },
  opening: { door: "opening", position: 45, light: "on", co: "4", cars: ["home"] },
  co: { door: "open", position: 100, light: "on", co: "62", cars: ["home"] },
  more: { door: "closed", position: 0, light: "on", co: "3", cars: ["home"], more: true },
};
const CARS = [
  ["device_tracker.family_car", "Family car"],
  ["device_tracker.van", "Van"],
];

export const pageScript = () => `(() => {
  const N = ${NOW};
  const R = Date;
  window.Date = class extends R {
    constructor(...a) { super(...(a.length ? a : [N])); }
    static now() { return N; }
  };
})();`;

export const setup = (s) => {
  const v = SCENES[s.scene];
  const cars = CARS.slice(0, v.cars.length);
  const states = {
    "cover.garage_door": st("cover.garage_door", v.door, { device_class: "garage", current_position: v.position, friendly_name: "Garage door" }),
    "light.garage": st("light.garage", v.light, { friendly_name: "Garage light" }),
    "binary_sensor.garage_motion": st("binary_sensor.garage_motion", "off", { device_class: "motion" }, 1),
    "sensor.garage_co": st("sensor.garage_co", v.co, { device_class: "carbon_monoxide", unit_of_measurement: "ppm" }),
    "sensor.garage_temperature": st("sensor.garage_temperature", "9.8", { device_class: "temperature", unit_of_measurement: "°C" }),
  };
  if (v.more) {
    states["binary_sensor.garage_side_door"] = st("binary_sensor.garage_side_door", "off", { device_class: "door", friendly_name: "Side door" }, 95);
    states["light.garage_workbench"] = st("light.garage_workbench", "off", { friendly_name: "Workbench" });
    states["binary_sensor.garage_bench_motion"] = st("binary_sensor.garage_bench_motion", "on", { device_class: "motion", friendly_name: "Workbench motion" });
    states["switch.garage_compressor"] = st("switch.garage_compressor", "on", { friendly_name: "Compressor" });
    states["sensor.garage_freezer_power"] = st("sensor.garage_freezer_power", "42", { device_class: "power", unit_of_measurement: "W", friendly_name: "Freezer" });
  }
  const more = v.more
    ? { door: ["cover.garage_door", "binary_sensor.garage_side_door"], entities: ["switch.garage_compressor", { entity: "sensor.garage_freezer_power", name: "Chest freezer", icon: "mdi:fridge" }] }
    : {};
  cars.forEach(([id, name], i) => {
    states[id] = st(id, v.cars[i], { friendly_name: name }, 62);
  });
  const entities = Object.fromEntries(Object.keys(states).map((id) => [id, { entity_id: id, platform: "mock", area_id: "garage" }]));
  return {
    hass: { language: "en", locale: { language: "en" }, areas: { garage: { area_id: "garage", name: "Garage" } }, entities, states },
    config: { area: "garage", vehicles: cars.map(([entity, name]) => ({ entity, name })), ...more, ...s.config },
    open: s.open,
  };
};
