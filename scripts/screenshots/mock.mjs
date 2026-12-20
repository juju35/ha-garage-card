// The mock home of the screenshots and animations: a garage (a garage door cover, its light, a motion sensor, a CO
// sensor and a temperature sensor, all in the "garage" area) and two cars. The clock is fixed (Sunday 22 November 2026,
// 15:30), so that a capture only changes when the card does. Neutral names only.
const NOW = new Date(2026, 10, 22, 15, 30).getTime();
const ago = (min) => new Date(NOW - min * 60000).toISOString();
const st = (entity_id, state, attributes = {}, min = 3) => ({ entity_id, state, attributes, last_changed: ago(min) });

// `scene`: open (open for 3 min, the car inside, the light on), closed (closed, the car inside, the light off), two (two
// cars, one away), opening (the door going up), co (a CO alert).
const SCENES = {
  open: { door: "open", position: 100, light: "on", co: "4", cars: ["home"] },
  closed: { door: "closed", position: 0, light: "off", co: "3", cars: ["home"] },
  two: { door: "open", position: 100, light: "on", co: "5", cars: ["home", "not_home"] },
  opening: { door: "opening", position: 45, light: "on", co: "4", cars: ["home"] },
  co: { door: "open", position: 100, light: "on", co: "62", cars: ["home"] },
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
  cars.forEach(([id, name], i) => {
    states[id] = st(id, v.cars[i], { friendly_name: name }, 62);
  });
  const entities = Object.fromEntries(Object.keys(states).map((id) => [id, { entity_id: id, platform: "mock", area_id: "garage" }]));
  return {
    hass: { language: "en", locale: { language: "en" }, areas: { garage: { area_id: "garage", name: "Garage" } }, entities, states },
    config: { area: "garage", vehicles: cars.map(([entity, name]) => ({ entity, name })), ...s.config },
    open: s.open,
  };
};
