/**
 * Lattice manta ray, drawn live on a 900 × 600 field.
 * Each wing is a fan of segmented rays with struts between them, a straight
 * segmented spine and a long tail. The wings beat slowly while a wave runs
 * through them.
 */
type V2 = [number, number];
const TAU = Math.PI * 2;
const RAYS = 66, SEG = 18, SHADES = 10;
// camera: PITCH tilts the ray away from you, YAW turns it; both 0 is straight from above
const SCALE = 212, CX = 446, CY = 226, PITCH = 0.78, YAW = 0.52, FOCAL = 5;
const LIGHT = [-0.451, -0.551, 0.702];

const bez3 = (a: V2, b: V2, c: V2, d: V2, t: number): V2 => {
  const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [k[0] * a[0] + k[1] * b[0] + k[2] * c[0] + k[3] * d[0], k[0] * a[1] + k[1] * b[1] + k[2] * c[1] + k[3] * d[1]];
};

// ── wing plan, one side: nodes [ray][joint] ─────────────────────────────────
const TIP: V2 = [1.85, 0.30];
const outline: V2[] = [];
for (let i = 0; i < 200; i++) outline.push(bez3([0.10, -0.40], [0.80, -0.38], [1.55, -0.05], TIP, i / 199));
for (let i = 1; i < 200; i++) outline.push(bez3(TIP, [1.45, 0.08], [0.75, 0.20], [0.14, 0.56], i / 199));

const edge: V2[] = (() => {
  const c = [0];
  for (let i = 1; i < outline.length; i++) c.push(c[i - 1] + Math.hypot(outline[i][0] - outline[i - 1][0], outline[i][1] - outline[i - 1][1]));
  const out: V2[] = [];
  for (let i = 0, j = 0; i < RAYS; i++) {
    const s = (c[c.length - 1] * i) / (RAYS - 1);
    while (j < c.length - 2 && c[j + 1] < s) j++;
    const f = (s - c[j]) / (c[j + 1] - c[j]);
    out.push([outline[j][0] + (outline[j + 1][0] - outline[j][0]) * f, outline[j][1] + (outline[j + 1][1] - outline[j][1]) * f]);
  }
  return out;
})();

const start: number[] = [];                                   // first node of each ray
const X: number[] = [], Y: number[] = [], T: number[] = [], U: number[] = [];
edge.forEach((e, i) => {
  start.push(X.length);
  const u = i / (RAYS - 1), y0 = -0.40 + 0.96 * u;
  const r: V2 = [0.06 * Math.sqrt(Math.max(0, 1 - ((y0 - 0.08) / 0.52) ** 2)) + 0.02, y0];
  const len = Math.hypot(e[0] - r[0], e[1] - r[1]);
  const m: V2 = [(r[0] + e[0]) / 2, (r[1] + e[1]) / 2 + 0.045 * len];
  const ts = [0];
  if (i % 2 === 0) for (let k = 1; k <= SEG; k++) ts.push(k / SEG);
  else { for (let k = 0; k < SEG; k++) ts.push((k + 0.5) / SEG); ts.push(1); }
  ts.forEach((t) => {
    const a = (1 - t) ** 2, b = 2 * (1 - t) * t, d = t * t;
    X.push(a * r[0] + b * m[0] + d * e[0]); Y.push(a * r[1] + b * m[1] + d * e[1]); T.push(t); U.push(u);
  });
});
start.push(X.length);
const N = X.length;

/** the point at parameter t on a neighbouring ray: node a, node a+1, fraction */
const onRay = (ray: number, t: number): [number, number] => {
  let k = start[ray];
  while (k < start[ray + 1] - 2 && T[k + 1] < t) k++;
  return [k, (t - T[k]) / (T[k + 1] - T[k])];
};
const across: [number, number, number][] = [];                // per node: neighbour node, fraction, sign
const struts: [number, number, number][] = [];                // node → point on neighbour
for (let i = 0; i < RAYS; i++) for (let n = start[i]; n < start[i + 1]; n++) {
  const up = i + 1 < RAYS;
  across.push([...onRay(up ? i + 1 : i - 1, T[n]), up ? 1 : -1]);
  if (n === start[i] || n === start[i + 1] - 1) continue;
  if (i + 1 < RAYS) struts.push([n, ...onRay(i + 1, T[n])]);
  if (i > 0) struts.push([n, ...onRay(i - 1, T[n])]);
}

/** The wing leaves the body level and only starts to move further out. */
const ROOT = X.map((x) => { const u = Math.min(Math.max((x - 0.04) / 0.75, 0), 1); return u * u * (3 - 2 * u); });

const tail: V2[] = [];
for (let k = 0, a = Math.PI / 2, x = 0, y = 0.58; k < 34; k++) {
  tail.push([x, y]);
  if (k >= 18) a += 0.04;
  x += 0.045 * Math.cos(a); y += 0.045 * Math.sin(a);
}

const Z = new Float32Array(N), PX = new Float32Array(N), PY = new Float32Array(N), SH = new Float32Array(N);
const cp = Math.cos(PITCH), sp = Math.sin(PITCH);
const cw = Math.cos(YAW), sw = Math.sin(YAW);
const project = (x0: number, y0: number, z: number): V2 => {
  const x = x0 * cw - y0 * sw, y = x0 * sw + y0 * cw;
  const k = FOCAL / (FOCAL - (y * sp + z * cp));
  return [CX + x * k * SCALE, CY + (y * cp - z * sp) * k * SCALE];
};

/** Draw the ray for a moment in time (seconds). The context must be scaled to 900 × 600 units. */
export function drawManta(ctx: CanvasRenderingContext2D, time: number, dark: boolean) {
  const lo = dark ? [89, 82, 71] : [22, 22, 25];
  const hi = dark ? [245, 237, 219] : [150, 148, 144];
  const ink = dark ? '237,232,219' : '20,20,24';
  const beat = 0.06 + 0.27 * Math.sin(time * 1.5);
  const phase = 1.4 + time * 1.5;
  const height = (t: number, u: number) => beat * t * t + 0.08 * Math.pow(t, 1.4) * Math.sin(TAU * 1.1 * u - phase);
  for (let n = 0; n < N; n++) Z[n] = height(T[n], U[n]) * ROOT[n];

  ctx.clearRect(-450, -300, 1800, 1200);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const side of [-1, 1]) {
    for (let n = 0; n < N; n++) {
      const p = project(X[n] * side, Y[n], Z[n]);
      PX[n] = p[0]; PY[n] = p[1];
    }
    for (let i = 0; i < RAYS; i++) for (let n = start[i]; n < start[i + 1]; n++) {
      const a = Math.max(n - 1, start[i]), b = Math.min(n + 1, start[i + 1] - 1);
      const [m, f, g] = across[n];
      const tx = (X[b] - X[a]) * side, ty = Y[b] - Y[a], tz = Z[b] - Z[a];
      const ax = (X[m] + (X[m + 1] - X[m]) * f - X[n]) * side * g, ay = (Y[m] + (Y[m + 1] - Y[m]) * f - Y[n]) * g, az = (Z[m] + (Z[m + 1] - Z[m]) * f - Z[n]) * g;
      let nx = ty * az - tz * ay, ny = tz * ax - tx * az, nz = tx * ay - ty * ax;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const d = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / (Math.hypot(nx, ny, nz) || 1);
      SH[n] = Math.min(Math.max(0.5 + 2.6 * (d - LIGHT[2]), 0), 1);
    }
    const thin = Array.from({ length: SHADES }, () => new Path2D());
    const bone = Array.from({ length: SHADES * 3 }, () => new Path2D());
    const level = (s: number) => Math.min(SHADES - 1, (s * SHADES) | 0);
    for (const [n, m, f] of struts) {
      const x = PX[m] + (PX[m + 1] - PX[m]) * f, y = PY[m] + (PY[m + 1] - PY[m]) * f;
      const gx = (x - PX[n]) * 0.2, gy = (y - PY[n]) * 0.2, p = thin[level((SH[n] + SH[m]) / 2)];
      p.moveTo(PX[n] + gx, PY[n] + gy); p.lineTo(x - gx, y - gy);
    }
    for (let i = 0; i < RAYS; i++) for (let n = start[i]; n < start[i + 1] - 1; n++) {
      const gx = (PX[n + 1] - PX[n]) * 0.14, gy = (PY[n + 1] - PY[n]) * 0.14;
      const p = bone[level((SH[n] + SH[n + 1]) / 2) * 3 + Math.min(2, (T[n] * 3) | 0)];
      p.moveTo(PX[n] + gx, PY[n] + gy); p.lineTo(PX[n + 1] - gx, PY[n + 1] - gy);
    }
    for (let s = 0; s < SHADES; s++) {
      const c = lo.map((v, j) => Math.round(v + ((hi[j] - v) * s) / (SHADES - 1)));
      ctx.strokeStyle = `rgba(${c},0.62)`; ctx.lineWidth = 0.66; ctx.stroke(thin[s]);
      ctx.strokeStyle = `rgba(${c},0.8)`;
      for (let w = 0; w < 3; w++) { ctx.lineWidth = [1.35, 1.1, 0.85][w]; ctx.stroke(bone[s * 3 + w]); }
    }
    ctx.beginPath();
    for (let i = 0; i < RAYS; i++) { const n = start[i + 1] - 1; if (i) ctx.lineTo(PX[n], PY[n]); else ctx.moveTo(PX[n], PY[n]); }
    ctx.strokeStyle = `rgba(${ink},0.62)`; ctx.lineWidth = 0.95; ctx.stroke();
  }

  const chain = (pts: V2[], z: (k: number) => number, w0: number, w1: number, alpha: number, gap: number) => {
    const q = pts.map((p, k) => project(p[0], p[1], z(k)));
    for (let k = 0; k < q.length - 1; k++) {
      const gx = (q[k + 1][0] - q[k][0]) * gap, gy = (q[k + 1][1] - q[k][1]) * gap;
      ctx.strokeStyle = `rgba(${ink},${alpha * (1 - (0.45 * k) / q.length)})`;
      ctx.lineWidth = w0 + ((w1 - w0) * k) / q.length;
      ctx.beginPath(); ctx.moveTo(q[k][0] + gx, q[k][1] + gy); ctx.lineTo(q[k + 1][0] - gx, q[k + 1][1] - gy); ctx.stroke();
    }
  };
  chain(Array.from({ length: 24 }, (_, k): V2 => [0, -0.44 + (1.02 * k) / 23]), () => 0, 3.1, 2.4, 0.85, 0.14);
  // the tail sways a little, more towards the end
  chain(tail.map(([x, y], k): V2 => [x + 0.05 * (k / 33) ** 2 * Math.sin(time * 1.1 - k * 0.12), y]), () => 0, 2.3, 0.7, 0.8, 0.16);
}
