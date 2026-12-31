/* One qubit as a point on the Bloch sphere. Every gate is a half, quarter or
   eighth turn about an axis, so the page can animate the turn itself. */
const r = Math.SQRT1_2;
export const GATES = {
  H: { axis: [r, 0, r], angle: Math.PI },
  X: { axis: [1, 0, 0], angle: Math.PI },
  Y: { axis: [0, 1, 0], angle: Math.PI },
  Z: { axis: [0, 0, 1], angle: Math.PI },
  S: { axis: [0, 0, 1], angle: Math.PI / 2 },
  T: { axis: [0, 0, 1], angle: Math.PI / 4 },
};
/** Turn vector v about a unit axis k (Rodrigues' formula). */
export function turn(v, k, a) {
  const c = Math.cos(a), s = Math.sin(a), d = (1 - c) * (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]);
  return [
    v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d,
    v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d,
    v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d,
  ];
}
/** Chance of measuring 0. */
export const chanceOfZero = (v) => Math.min(1, Math.max(0, (1 + v[2]) / 2));
