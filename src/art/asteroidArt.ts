import type { AsteroidKind } from '../types/game';

/**
 * Generates high-detail procedurally textured offscreen canvas sprites for
 * 5 realistic asteroid categories: small, medium, massive, crystal, volcanic.
 * Using pre-baked canvases gives crisp rocky grain, carved craters with rim
 * lighting, fractures, glowing veins, and directional shadows at full 60fps.
 */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CACHE: Partial<Record<AsteroidKind, HTMLCanvasElement[]>> = {};

function bakeAsteroidCanvas(kind: AsteroidKind, variant: number): HTMLCanvasElement {
  const size = kind === 'massive' ? 168 : kind === 'small' ? 88 : 132;
  const half = size * 0.5;
  const baseR = half * 0.72;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rand = mulberry32(
    (kind.charCodeAt(0) * 9973 + kind.charCodeAt(1) * 431 + variant * 1597) >>> 0
  );

  // Build organic irregular silhouette with subtle dual-harmonic ridges
  const pointCount = kind === 'small' ? 18 : 26;
  const phase1 = rand() * Math.PI * 2;
  const phase2 = rand() * Math.PI * 2;
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < pointCount; i++) {
    const a = (i / pointCount) * Math.PI * 2;
    const ridge =
      Math.sin(a * 3 + phase1) * 0.08 +
      Math.cos(a * 5 + phase2) * 0.055 +
      (rand() - 0.5) * 0.13;
    const r = baseR * (0.9 + ridge);
    points.push({ x: half + Math.cos(a) * r, y: half + Math.sin(a) * r });
  }

  const traceSilhouette = () => {
    ctx.beginPath();
    points.forEach((p, idx) => {
      const prev = points[(idx - 1 + points.length) % points.length];
      const next = points[(idx + 1) % points.length];
      const mx = (p.x + next.x) * 0.5;
      const my = (p.y + next.y) * 0.5;
      if (idx === 0) {
        const startX = (prev.x + p.x) * 0.5;
        const startY = (prev.y + p.y) * 0.5;
        ctx.moveTo(startX, startY);
      }
      ctx.quadraticCurveTo(p.x, p.y, mx, my);
    });
    ctx.closePath();
  };

  // Ambient glow behind crystal/volcanic asteroids
  if (kind === 'crystal' || kind === 'volcanic') {
    const glow = ctx.createRadialGradient(half, half, baseR * 0.4, half, half, half * 0.98);
    if (kind === 'crystal') {
      glow.addColorStop(0, 'rgba(34, 211, 238, 0.34)');
      glow.addColorStop(0.65, 'rgba(99, 102, 241, 0.16)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      glow.addColorStop(0, 'rgba(249, 115, 22, 0.32)');
      glow.addColorStop(0.65, 'rgba(220, 38, 38, 0.14)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
  }

  // Base clipped rocky surface with directional lighting from top-left
  ctx.save();
  traceSilhouette();
  ctx.clip();

  const bodyGrad = ctx.createRadialGradient(
    half - baseR * 0.34,
    half - baseR * 0.34,
    baseR * 0.08,
    half + baseR * 0.18,
    half + baseR * 0.18,
    baseR * 1.28
  );

  if (kind === 'crystal') {
    bodyGrad.addColorStop(0, '#a5f3fc');
    bodyGrad.addColorStop(0.32, '#0e7490');
    bodyGrad.addColorStop(0.68, '#1e1b4b');
    bodyGrad.addColorStop(1, '#090d16');
  } else if (kind === 'volcanic') {
    bodyGrad.addColorStop(0, '#57534e');
    bodyGrad.addColorStop(0.38, '#292524');
    bodyGrad.addColorStop(0.76, '#141211');
    bodyGrad.addColorStop(1, '#050404');
  } else if (kind === 'massive') {
    bodyGrad.addColorStop(0, '#9ca3af');
    bodyGrad.addColorStop(0.35, '#52525b');
    bodyGrad.addColorStop(0.75, '#27272a');
    bodyGrad.addColorStop(1, '#0f1014');
  } else if (kind === 'small') {
    bodyGrad.addColorStop(0, '#a8a29e');
    bodyGrad.addColorStop(0.45, '#57534e');
    bodyGrad.addColorStop(1, '#1c1917');
  } else {
    bodyGrad.addColorStop(0, '#b0a99f');
    bodyGrad.addColorStop(0.36, '#64625e');
    bodyGrad.addColorStop(0.75, '#2c2c30');
    bodyGrad.addColorStop(1, '#111217');
  }
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle surface strata patches for organic mineral depth
  const patchCount = kind === 'massive' ? 18 : 12;
  for (let i = 0; i < patchCount; i++) {
    const px = half + (rand() - 0.5) * baseR * 1.5;
    const py = half + (rand() - 0.5) * baseR * 1.5;
    const pr = baseR * (0.1 + rand() * 0.24);
    ctx.fillStyle =
      rand() < 0.5
        ? `rgba(255, 255, 255, ${0.03 + rand() * 0.06})`
        : `rgba(0, 0, 0, ${0.12 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(px, py, pr, pr * (0.5 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine regolith speckle / rocky grain
  const grainCount = kind === 'massive' ? 360 : 210;
  for (let i = 0; i < grainCount; i++) {
    const gx = half + (rand() - 0.5) * baseR * 1.95;
    const gy = half + (rand() - 0.5) * baseR * 1.95;
    const gs = 0.8 + rand() * 1.7;
    ctx.fillStyle =
      rand() < 0.45
        ? `rgba(255,255,255,${0.05 + rand() * 0.11})`
        : `rgba(0,0,0,${0.18 + rand() * 0.22})`;
    ctx.fillRect(gx, gy, gs, gs);
  }

  // Carved multi-depth craters with directional sunlit rims & dark bowls
  const craterCount = kind === 'small' ? 3 : kind === 'massive' ? 8 : 5;
  for (let i = 0; i < craterCount; i++) {
    const ang = rand() * Math.PI * 2;
    const d = baseR * (0.14 + rand() * 0.52);
    const cx = half + Math.cos(ang) * d;
    const cy = half + Math.sin(ang) * d;
    const cr = baseR * (0.08 + rand() * 0.15);

    // Outer highlight rim on opposite side of light
    ctx.fillStyle =
      kind === 'crystal'
        ? 'rgba(165, 243, 252, 0.28)'
        : 'rgba(226, 232, 240, 0.18)';
    ctx.beginPath();
    ctx.arc(cx + cr * 0.14, cy + cr * 0.14, cr * 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Inner shaded bowl
    const cGrad = ctx.createRadialGradient(
      cx + cr * 0.24,
      cy + cr * 0.24,
      cr * 0.1,
      cx - cr * 0.1,
      cy - cr * 0.1,
      cr * 1.05
    );
    cGrad.addColorStop(0, 'rgba(0,0,0,0.22)');
    cGrad.addColorStop(0.65, 'rgba(0,0,0,0.56)');
    cGrad.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Jagged cracks & glowing veins (crystal = cyan energy, volcanic = molten orange/red)
  const crackCount = kind === 'crystal' || kind === 'volcanic' ? 6 : kind === 'massive' ? 5 : 3;
  for (let i = 0; i < crackCount; i++) {
    let cx = half + (rand() - 0.5) * baseR * 0.9;
    let cy = half + (rand() - 0.5) * baseR * 0.9;
    const segs = 4 + Math.floor(rand() * 3);
    const baseAngle = rand() * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < segs; s++) {
      const a = baseAngle + (rand() - 0.5) * 0.95;
      const len = baseR * (0.14 + rand() * 0.16);
      cx += Math.cos(a) * len;
      cy += Math.sin(a) * len;
      ctx.lineTo(cx, cy);
    }

    if (kind === 'crystal') {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.92)';
      ctx.lineWidth = 3.2;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.strokeStyle = '#ecfeff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (kind === 'volcanic') {
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.95)';
      ctx.lineWidth = 3.8;
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 9;
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }

  // Deep terminator shadow across bottom-right curve
  const shade = ctx.createRadialGradient(
    half - baseR * 0.45,
    half - baseR * 0.45,
    baseR * 0.4,
    half + baseR * 0.35,
    half + baseR * 0.35,
    baseR * 1.2
  );
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(0.65, 'rgba(0,0,0,0.2)');
  shade.addColorStop(1, 'rgba(0,0,0,0.68)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, size, size);

  ctx.restore();

  // Crisp subtle atmospheric rim edge
  traceSilhouette();
  ctx.lineWidth = kind === 'crystal' || kind === 'volcanic' ? 1.8 : 1.1;
  ctx.strokeStyle =
    kind === 'crystal'
      ? 'rgba(103, 232, 249, 0.72)'
      : kind === 'volcanic'
        ? 'rgba(251, 146, 60, 0.65)'
        : 'rgba(148, 163, 184, 0.28)';
  ctx.stroke();

  return canvas;
}

export function getAsteroidSprite(kind: AsteroidKind, variant: number): HTMLCanvasElement {
  if (!CACHE[kind]) {
    CACHE[kind] = [
      bakeAsteroidCanvas(kind, 0),
      bakeAsteroidCanvas(kind, 1),
      bakeAsteroidCanvas(kind, 2),
      bakeAsteroidCanvas(kind, 3),
    ];
  }
  const list = CACHE[kind]!;
  return list[Math.abs(variant) % list.length];
}
