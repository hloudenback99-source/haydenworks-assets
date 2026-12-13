// HWOrb: the shared in-page canvas orb layer (corporate business theme).
// Per the 2026-12-10 ruling the orb is a custom JavaScript particle
// layer on an HTML canvas built into the page. Godot is not used.
// Corporate theme: desaturated state colors, no neon, calm motion with
// no springy physics, tight glow, uniform node sizing, fine guide rings.
//
// The canvas is decorative. The interactive dots are HTML buttons the
// app positions with the same geometry exported here, so canvas and
// buttons never drift apart.

export const RING_RADIUS = 0.42; // fraction of the square's width
export const MAX_CONTRACTION = 0.3; // assembly draws up to 30% toward core

export function orbRadius(warm) {
  const w = Math.max(0, Math.min(1, warm || 0));
  return RING_RADIUS * (1 - MAX_CONTRACTION * w);
}

// Node positions in fractions of the square (0..1), starting at top,
// evenly spaced, matching the artifact's ring layout.
export function dotPositions(count, warm) {
  const r = orbRadius(warm);
  const pts = [];
  for (let i = 0; i < count; i++) {
    const a = (-90 + i * (360 / count)) * (Math.PI / 180);
    pts.push({ x: 0.5 + r * Math.cos(a), y: 0.5 + r * Math.sin(a) });
  }
  return pts;
}

// Group arc label positions (GUI plan item 2): each contiguous group
// of dots gets a text label at its arc midpoint, inside the ring, so
// group membership reads on the orb itself and never rides on color
// alone. groups: [{ label, start, count }] over the ring's item order.
// The radius tracks the ring's warmth contraction, clamped so labels
// stay clear of the center readout.
export function arcLabelPositions(groups, count, warm) {
  if (!count) return [];
  const r = Math.max(0.225, orbRadius(warm) - 0.075);
  return (groups || []).map((g) => {
    const mid = g.start + (g.count - 1) / 2;
    const a = (-90 + mid * (360 / count)) * (Math.PI / 180);
    return { x: 0.5 + r * Math.cos(a), y: 0.5 + r * Math.sin(a), label: g.label };
  });
}

// Deterministic pseudo-random generator so the grain/particle field is
// identical on every load (seeded, per the SARA orb recipe).
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STEEL = { r: 148, g: 178, b: 198 }; // desaturated steel (off nodes)
const LIT = { r: 196, g: 214, b: 224 }; // warmed steel (on nodes)
const GOLD = { r: 194, g: 163, b: 86 }; // corporate gold accent (core)

function rgba(c, a) {
  return `rgba(${c.r},${c.g},${c.b},${a})`;
}

// createOrb(canvas, getModel) — getModel() returns
// { count, on: [bool...], warm: 0..1, freshIndex: number|null }
// Call orb.refresh() after state changes; orb.destroy() on teardown.
export function createOrb(canvas, getModel) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { refresh() {}, destroy() {} };

  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const rand = mulberry32(20261210);
  const particles = [];
  for (let i = 0; i < 90; i++) {
    particles.push({
      x: rand(),
      y: rand(),
      r: 0.6 + rand() * 1.4,
      phase: rand() * Math.PI * 2,
      speed: 0.00012 + rand() * 0.00025,
      drift: (rand() - 0.5) * 0.00004,
    });
  }

  let raf = 0;
  let freshStart = 0;
  let destroyed = false;

  function sizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(50, Math.round(rect.width * dpr));
    if (canvas.width !== w) {
      canvas.width = w;
      canvas.height = w;
    }
    return w;
  }

  function draw(now) {
    const model = getModel();
    const w = sizeCanvas();
    const c = w / 2;
    ctx.clearRect(0, 0, w, w);

    // Near-black washed background with a soft center glow and vignette.
    const wash = ctx.createRadialGradient(c, c, 0, c, c, c);
    wash.addColorStop(0, "rgba(38,58,84,0.55)");
    wash.addColorStop(0.55, "rgba(16,28,46,0.35)");
    wash.addColorStop(1, "rgba(4,7,13,0)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, w);

    // Grain: seeded static speckle.
    const grainRand = mulberry32(777);
    ctx.fillStyle = "rgba(200,215,228,0.05)";
    for (let i = 0; i < 260; i++) {
      const gx = grainRand() * w;
      const gy = grainRand() * w;
      ctx.fillRect(gx, gy, 1.1, 1.1);
    }

    // Slow particle drift with gentle twinkle.
    for (const p of particles) {
      if (!reduced) {
        p.y -= p.speed;
        p.x += p.drift;
        if (p.y < -0.02) p.y = 1.02;
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;
      }
      const tw = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(now * 0.0006 + p.phase);
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * w, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(170,195,214,${0.05 + 0.09 * tw})`;
      ctx.fill();
    }

    const warm = model.warm || 0;
    const radius = orbRadius(warm) * w;
    const pts = dotPositions(model.count, warm).map((p) => ({
      x: p.x * w,
      y: p.y * w,
    }));

    // Fine guide rings.
    ctx.strokeStyle = "rgba(150,180,205,0.14)";
    ctx.lineWidth = 1;
    for (const rr of [radius, radius * 0.62, radius * 1.12]) {
      ctx.beginPath();
      ctx.arc(c, c, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Connectors to lit nodes; dotted trail on the freshest addition.
    pts.forEach((p, i) => {
      if (!model.on[i]) return;
      ctx.save();
      ctx.strokeStyle = rgba(STEEL, 0.4);
      ctx.lineWidth = 1.2;
      if (model.freshIndex === i) ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.restore();
    });

    // Node glows (soft additive, tight). Lit nodes grow with warmth.
    pts.forEach((p, i) => {
      const on = !!model.on[i];
      let px = p.x;
      let py = p.y;
      if (model.freshIndex === i && freshStart && !reduced) {
        const t = Math.min(1, (now - freshStart) / 300);
        const ease = 1 - Math.pow(1 - t, 3);
        px = c + (p.x - c) * (1.5 - 0.5 * ease);
        py = c + (p.y - c) * (1.5 - 0.5 * ease);
      }
      const base = w * 0.016;
      const r = on ? base * (1.15 + 0.55 * warm) : base * 0.8;
      const col = on ? LIT : STEEL;
      const glow = ctx.createRadialGradient(px, py, 0, px, py, r * 3.2);
      glow.addColorStop(0, rgba(col, on ? 0.5 : 0.2));
      glow.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = rgba(col, on ? 0.95 : 0.5);
      ctx.fill();
    });

    // Core glow.
    const coreR = w * 0.052 * (1 + 0.25 * warm);
    const coreGlow = ctx.createRadialGradient(c, c, 0, c, c, coreR * 3);
    coreGlow.addColorStop(0, rgba(GOLD, 0.4));
    coreGlow.addColorStop(1, rgba(GOLD, 0));
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(c, c, coreR * 3, 0, Math.PI * 2);
    ctx.fill();

    if (!reduced && !destroyed) raf = requestAnimationFrame(draw);
  }

  function refresh(freshIndex) {
    const model = getModel();
    if (typeof freshIndex === "number" && freshIndex >= 0) {
      model.freshIndex = freshIndex;
      freshStart = performance.now();
    }
    if (reduced) {
      draw(0);
    } else if (!raf) {
      raf = requestAnimationFrame(draw);
    }
  }

  if (reduced) draw(0);
  else raf = requestAnimationFrame(draw);

  return {
    refresh,
    destroy() {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
