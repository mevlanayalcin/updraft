/** The whole simplified atmosphere. Altitudes in metres, temperatures in °C, heights in cm above the table. */
export const TOP_M = 2500;
export const RING_MIN_M = 500;
export const RING_MAX_M = 1800;
export const RING_DEFAULT_M = 1000;
export const GROUND_C = 24;
export const WATER_FLOOR_CM = 0.55;

const LOW_CM = 4.2;
const SPAN_CM = 32;
const DRY_C_PER_M = 0.01;
const CLOUDY_C_PER_M = 0.0047;
const DROP_CM = 0.14;

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent approach with time constant tau (seconds). */
export const follow = (current: number, target: number, dt: number, tau: number) =>
  current + (target - current) * (1 - Math.exp(-dt / tau));

export const heightOf = (altitudeM: number) => LOW_CM + (SPAN_CM * altitudeM) / TOP_M;
export const altitudeOf = (heightCm: number) => ((heightCm - LOW_CM) * TOP_M) / SPAN_CM;

/** Air cools about 10 °C per km until its water condenses, then about 4.7 °C per km. */
export const temperatureAt = (altitudeM: number, cloudBaseM: number) =>
  GROUND_C - DRY_C_PER_M * Math.min(altitudeM, cloudBaseM) - CLOUDY_C_PER_M * Math.max(0, altitudeM - cloudBaseM);

/** damp runs from -1, dry, to 1, damp. Damp air needs less cooling before its water condenses, so its cloud starts lower. */
export const cloudBaseAt = (damp: number) => RING_DEFAULT_M + damp * (damp > 0 ? RING_MIN_M - RING_DEFAULT_M : RING_DEFAULT_M - RING_MAX_M);

/** The same thing read back from the ring: 0 for the driest air, 1 for the dampest. */
export const dampness = (cloudBaseM: number) => (RING_MAX_M - cloudBaseM) / (RING_MAX_M - RING_MIN_M);

/** An illustration, not a forecast: damper air puts more drops in the glass. */
export const dropsInGlass = (cloudBaseM: number) => Math.round(12 + 24 * dampness(cloudBaseM));
export const waterLevel = (drops: number) => WATER_FLOOR_CM + DROP_CM * drops;
