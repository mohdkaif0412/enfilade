import * as THREE from "three";
import { rng } from "./geometry";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, x: c.getContext("2d")! };
}

/** Classic six-way chair cane: paired verticals and horizontals, single diagonals, octagonal holes. */
export function caneTexture() {
  const S = 256;
  const { c, x } = canvas(S, S);
  const n = 2, cell = S / n;
  x.lineCap = "butt";
  const strand = (x0: number, y0: number, x1: number, y1: number, w: number, tone: string) => {
    x.strokeStyle = "#7d5a2c";
    x.lineWidth = w + 4;
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    x.strokeStyle = tone;
    x.lineWidth = w;
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
  };
  for (let i = -n; i <= n * 2; i++) {
    strand(i * cell, -10, i * cell + S + 20, S + 10, 11, "#c79b5b");
    strand(i * cell + S + 20, -10, i * cell, S + 10, 11, "#d0a566");
  }
  for (let i = 0; i <= n; i++) {
    for (const o of [-11, 11]) {
      strand(i * cell + o, 0, i * cell + o, S, 12, "#e0bb7e");
      strand(0, i * cell + o, S, i * cell + o, 12, "#d8b173");
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** A flat-woven dhurrie: banded field, stepped diamonds, visible weft. */
export function dhurrieTextures() {
  const W = 1024, H = 640;
  const { c, x } = canvas(W, H);
  const r = rng(77);
  const lime = "#d9d1bd", clay = "#a5543a", kota = "#47594f", sand = "#bda27a", ink = "#3a3d38";
  x.fillStyle = lime;
  x.fillRect(0, 0, W, H);
  const band = (at: number, w: number, col: string) => {
    x.fillStyle = col;
    x.fillRect(at, 0, w, H);
    x.fillRect(W - at - w, 0, w, H);
  };
  band(0, 46, kota); band(54, 8, ink); band(74, 26, clay); band(108, 8, sand); band(196, 8, sand); band(212, 26, clay); band(246, 8, ink);
  const step = 8;
  const diamond = (cx: number, cy: number, n: number, col: string) => {
    x.fillStyle = col;
    for (let i = -n; i <= n; i++) {
      const half = (n - Math.abs(i)) * step + step / 2;
      x.fillRect(cx + i * step - step / 2, cy - half, step, half * 2);
    }
  };
  for (let i = 0; i < 8; i++) for (const cx of [156, W - 156]) diamond(cx, 40 + i * 80, 4, kota);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const cx = 332 + i * 120, cy = 80 + j * 160;
    diamond(cx, cy, 7, sand); diamond(cx, cy, 5, lime); diamond(cx, cy, 2, clay);
  }
  // weft rows, uneven dye lots
  for (let i = 0; i < W; i += 4) {
    x.fillStyle = r() > 0.5 ? `rgba(255,250,235,${r() * 0.12})` : `rgba(30,25,15,${r() * 0.14})`;
    x.fillRect(i, 0, 3, H);
  }
  const { c: bc, x: b } = canvas(256, 256);
  b.fillStyle = "#777";
  b.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) {
    const g = b.createRadialGradient(i * 8 + 4, j * 8 + 4 + (i % 2) * 4, 0, i * 8 + 4, j * 8 + 4 + (i % 2) * 4, 5);
    g.addColorStop(0, "#e0e0e0"); g.addColorStop(1, "rgba(60,60,60,0)");
    b.fillStyle = g;
    b.fillRect(i * 8, j * 8, 8, 12);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

/** Glow of a bulb behind a cloth shade: brightest a third of the way up. */
export function shadeGlow() {
  const { c, x } = canvas(4, 128);
  const g = x.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, "#b9b2a6"); g.addColorStop(0.35, "#ffffff"); g.addColorStop(1, "#6d655a");
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(1, 1 / 0.3); // the shade's UVs run 0 to 0.3 so the linen stays in scale
  return t;
}

/** Soft contact shadow used under furniture. */
export function contactTexture() {
  const { c, x } = canvas(128, 128);
  const img = x.createImageData(128, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
    const u = Math.abs(i / 63.5 - 1), v = Math.abs(j / 63.5 - 1);
    const f = (t: number) => 1 - THREE.MathUtils.smoothstep(t, 0.45, 1);
    img.data[(j * 128 + i) * 4 + 3] = 255 * f(u) * f(v);
  }
  x.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}
