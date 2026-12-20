// A mock Home Assistant with a garage: a garage door cover (open since 15:27, at 100 %), its light, a motion sensor,
// a CO sensor and a temperature sensor, all in the "garage" area, and two vehicles (device trackers). The clock is the
// tests' (load({ now })).
const st = (entity_id, state, attributes = {}, last_changed = "2026-11-22T14:27:00Z") => ({ entity_id, state, attributes, last_changed });

export const makeHass = ({ door = "open", position = 100, light = "on", co = "4", car = "home", van = "not_home", ...overrides } = {}) => ({
  language: "en",
  locale: { language: "en" },
  themes: { darkMode: false },
  areas: { garage: { area_id: "garage", name: "Garage" } },
  devices: { gdev: { area_id: "garage" } },
  entities: {
    "cover.garage_door": { platform: "myq", device_id: "gdev" },
    "light.garage": { platform: "hue", area_id: "garage" },
    "binary_sensor.garage_motion": { platform: "zha", area_id: "garage" },
    "sensor.garage_co": { platform: "zha", area_id: "garage" },
    "sensor.garage_temperature": { platform: "zha", area_id: "garage" },
    "sensor.garage_battery": { platform: "zha", area_id: "garage", entity_category: "diagnostic" },
    "light.kitchen": { platform: "hue", area_id: "kitchen" },
  },
  states: {
    "cover.garage_door": st("cover.garage_door", door, { device_class: "garage", current_position: position, friendly_name: "Garage door" }),
    "light.garage": st("light.garage", light, { friendly_name: "Garage light" }),
    "binary_sensor.garage_motion": st("binary_sensor.garage_motion", "off", { device_class: "motion" }, "2026-11-22T14:29:00Z"),
    "sensor.garage_co": st("sensor.garage_co", co, { device_class: "carbon_monoxide", unit_of_measurement: "ppm" }),
    "sensor.garage_temperature": st("sensor.garage_temperature", "9.8", { device_class: "temperature", unit_of_measurement: "°C" }),
    "sensor.garage_battery": st("sensor.garage_battery", "80", { device_class: "battery", unit_of_measurement: "%" }),
    "light.kitchen": st("light.kitchen", "on", {}),
    "device_tracker.car": st("device_tracker.car", car, { friendly_name: "Car" }, "2026-11-22T14:28:00Z"),
    "device_tracker.van": st("device_tracker.van", van, { friendly_name: "Van" }),
    "binary_sensor.garage_door_contact": st("binary_sensor.garage_door_contact", "on", { device_class: "garage_door" }),
  },
  calls: [],
  callService(domain, service, data) {
    this.calls.push([domain, service, data]);
  },
  ...overrides,
});
