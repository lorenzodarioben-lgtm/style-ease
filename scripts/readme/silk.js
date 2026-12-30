// The silk in the banner. A sheet of points held together by threads that refuse to stretch,
// hung from sliding hooks, pushed around by the air it moves through.

export function hang({
  cols = 150,
  rows = 110,
  wide = 3.6,
  tall = 2.3,
  hooks = 26,
  rail = [2.36, 0.36],
  loose = 0.052,
  taut = 0.094,
  between = [0.07, 0.66]
}) {
  const n = (cols + 1) * (rows + 1);
  const at = new Float32Array(n * 3);
  const was = new Float32Array(n * 3);
  const speed = new Float32Array(n * 3);
  const weight = new Float32Array(n).fill(1);
  const id = (x, y) => y * (cols + 1) + x;
  const held = Array.from({ length: hooks }, (_, i) => Math.round((i * cols) / (hooks - 1)));
  const slide = new Float32Array(hooks);
  const sx = wide / cols;
  const sy = tall / rows;

  // Which two points, how far apart, how forgiving.
  const pairs = [];
  const tie = (a, b, give) => pairs.push([a, b, give]);
  const reach = { across: sx, down: sy };
  for (let y = 0; y <= rows; y++)
    for (let x = 0; x <= cols; x++) {
      if (x < cols) tie(id(x, y), id(x + 1, y), [reach.across, 0]);
      if (y < rows) tie(id(x, y), id(x, y + 1), [reach.down, 0]);
      if (x < cols && y < rows) {
        tie(id(x, y), id(x + 1, y + 1), [Math.hypot(sx, sy), 2e-7]);
        tie(id(x + 1, y), id(x, y + 1), [Math.hypot(sx, sy), 2e-7]);
      }
      if (x < cols - 2) tie(id(x, y), id(x + 3, y), [sx * 3, 6e-6]);
      if (y < rows - 2) tie(id(x, y), id(x, y + 3), [sy * 3, 6e-6]);
    }
  const A = new Uint32Array(pairs.map((p) => p[0]));
  const B = new Uint32Array(pairs.map((p) => p[1]));
  const rest = new Float32Array(pairs.map((p) => p[2][0]));
  const give = new Float32Array(pairs.map((p) => p[2][1]));

  function place(lead) {
    for (let i = 0; i < hooks; i++) slide[i] = lead - (hooks - 1 - i) * loose;
    for (let y = 0; y <= rows; y++)
      for (let x = 0; x <= cols; x++) {
        const h = (x / cols) * (hooks - 1);
        const i = id(x, y) * 3;
        at[i] = slide[0] + h * loose;
        at[i + 1] = rail[0] - y * sy;
        at[i + 2] = rail[1] + 0.05 * Math.sin(h * Math.PI);
      }
    was.set(at);
    speed.fill(0);
    for (const x of held) weight[id(x, 0)] = 0;
  }

  // The curtain is pulled by the hook in front. The rest follow once the cloth between them is taut.
  function pull(lead, right) {
    if (right) {
      slide[hooks - 1] = lead;
      for (let i = hooks - 2; i >= 0; i--)
        slide[i] = Math.min(Math.max(slide[i], slide[i + 1] - taut), slide[i + 1] - loose);
    } else {
      slide[0] = lead;
      for (let i = 1; i < hooks; i++)
        slide[i] = Math.max(Math.min(slide[i], slide[i - 1] + taut), slide[i - 1] + loose);
    }
  }

  const settled = new Float32Array(hooks);
  function step(dt, time, lead, right) {
    pull(lead, right);
    const steps = 10;
    const h = dt / steps;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < hooks; i++) settled[i] += (slide[i] - settled[i]) * Math.min(1, h * 26);
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const a = id(x, y) * 3;
          const b = id(x + 1, y) * 3;
          const c = id(x, y + 1) * 3;
          const ux = at[b] - at[a];
          const uy = at[b + 1] - at[a + 1];
          const uz = at[b + 2] - at[a + 2];
          const vx = at[c] - at[a];
          const vy = at[c + 1] - at[a + 1];
          const vz = at[c + 2] - at[a + 2];
          let nx = uy * vz - uz * vy;
          let ny = uz * vx - ux * vz;
          let nz = ux * vy - uy * vx;
          const size = Math.hypot(nx, ny, nz) + 1e-9;
          nx /= size;
          ny /= size;
          nz /= size;
          const w =
            0.35 *
            Math.sin(1.9 * at[a] + 2.3 * time + 1.4 * at[a + 1]) *
            Math.sin(1.3 * time + 0.8 * at[a + 1]);
          const push = -(speed[a] * nx + speed[a + 1] * ny + (speed[a + 2] - w) * nz) * 2.8 * h;
          for (const k of [a, b, c]) {
            speed[k] += (nx * push) / 2;
            speed[k + 1] += (ny * push) / 2;
            speed[k + 2] += (nz * push) / 2;
          }
        }
      const calm = Math.exp(-0.35 * h);
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        was[k] = at[k];
        was[k + 1] = at[k + 1];
        was[k + 2] = at[k + 2];
        if (!weight[i]) continue;
        speed[k + 1] -= 9.81 * h;
        at[k] += speed[k] * calm * h;
        at[k + 1] += speed[k + 1] * calm * h;
        at[k + 2] += speed[k + 2] * calm * h;
      }
      held.forEach((x, i) => {
        const k = id(x, 0) * 3;
        at[k] = settled[i];
        at[k + 1] = rail[0];
        at[k + 2] = rail[1] + (i % 2 ? 0.035 : -0.035);
      });
      for (let round = 0; round < 2; round++)
        for (let p = 0; p < A.length; p++) {
          const a = A[p] * 3;
          const b = B[p] * 3;
          const wa = weight[A[p]];
          const wb = weight[B[p]];
          if (wa + wb === 0) continue;
          const dx = at[b] - at[a];
          const dy = at[b + 1] - at[a + 1];
          const dz = at[b + 2] - at[a + 2];
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9;
          const k = (d - rest[p]) / (d * (wa + wb + give[p] / (h * h)));
          at[a] += dx * k * wa;
          at[a + 1] += dy * k * wa;
          at[a + 2] += dz * k * wa;
          at[b] -= dx * k * wb;
          at[b + 1] -= dy * k * wb;
          at[b + 2] -= dz * k * wb;
        }
      // It hangs between the walkers and the lettering, and may touch neither.
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        if (at[k + 1] < 0.02) at[k + 1] = 0.02;
        if (at[k + 2] < between[0]) at[k + 2] = between[0];
        if (at[k + 2] > between[1]) at[k + 2] = between[1];
      }
      for (let i = 0; i < n * 3; i++) speed[i] = (at[i] - was[i]) / h;
    }
  }

  const uv = [];
  const index = [];
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) uv.push(x / cols, 1 - y / rows);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const a = id(x, y);
      index.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
    }
  function normals(p, out = new Float32Array(n * 3)) {
    for (let y = 0; y <= rows; y++)
      for (let x = 0; x <= cols; x++) {
        const l = id(Math.max(x - 1, 0), y) * 3;
        const r = id(Math.min(x + 1, cols), y) * 3;
        const u = id(x, Math.max(y - 1, 0)) * 3;
        const d = id(x, Math.min(y + 1, rows)) * 3;
        const ax = p[r] - p[l];
        const ay = p[r + 1] - p[l + 1];
        const az = p[r + 2] - p[l + 2];
        const bx = p[u] - p[d];
        const by = p[u + 1] - p[d + 1];
        const bz = p[u + 2] - p[d + 2];
        const nx = ay * bz - az * by;
        const ny = az * bx - ax * bz;
        const nz = ax * by - ay * bx;
        const s = Math.hypot(nx, ny, nz) + 1e-9;
        const i = id(x, y) * 3;
        out[i] = nx / s;
        out[i + 1] = ny / s;
        out[i + 2] = nz / s;
      }
    return out;
  }
  return {
    at,
    uv,
    index,
    normals,
    step,
    start(lead) {
      place(lead);
      settled.set(slide);
    }
  };
}
