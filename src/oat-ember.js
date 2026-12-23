import "./oat-ember.css";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { DecalGeometry } from "three/addons/geometries/DecalGeometry.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const eout = (x) => 1 - Math.pow(1 - clamp(x), 3);
const eio = (x) => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
function knots(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) {
      const [t0, v0] = ks[i - 1], [t1, v1] = ks[i];
      return lerp(v0, v1, (t - t0) / (t1 - t0));
    }
  }
  return ks[ks.length - 1][1];
}
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SMALL = () => matchMedia("(max-width:819px),(orientation:portrait) and (max-width:1024px)").matches;
const MOBILE = () => innerWidth <= 819 || (innerHeight > innerWidth && innerWidth <= 1024);
const DPR = (cap) => Math.min(devicePixelRatio || 1, cap ?? (MOBILE() ? 1.25 : 2));
const STRONG = (navigator.hardwareConcurrency || 4) >= 6 && (devicePixelRatio || 1) >= 2.5; // flagship phones: extra sharpness, others stay buttery

const CDN = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/";
const FILM_URL = CDN + "hf_20261219_061652_a83848ad-f985-4d9f-a404-dc7ef760ee03.mp4";
const STILL_URL = CDN + "hf_20261219_061538_39776c38-ded0-41e8-b47f-e588d8ae75c7.png";
const POUR_URL = CDN + "hf_20261218_120031_f4dd9b2e-b4fd-4cba-a27c-e4a0f8d06a8d.png";
const wrap = (url, w) => `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(url)}&w=${w}&q=85`;

/* ================= Splash: drop, spiral stream, bursting ring ================= */
const splash = document.getElementById("splash");
setTimeout(() => { splash?.remove(); document.documentElement.classList.remove("lock"); }, 2600);
let entranceStarted = false;
function startEntrance() {
  if (entranceStarted) return;
  entranceStarted = true;
  document.documentElement.classList.add("in");
  const anim = (el, delay, y = -10) => {
    if (!el || REDUCED) return;
    el.animate(
      [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 1000, delay, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
  };
  document.querySelectorAll("#nav > *").forEach((el, i) => anim(el, i * 80));
  document.querySelectorAll(".headline h1 span").forEach((el, i) => anim(el, 220 + i * 120, 18));
  anim(document.querySelector(".spec"), 460, 18);
  anim(document.querySelector(".sub"), 580, 18);
  anim(document.querySelector(".best-badge"), 700, 14);
  startFilmIntro();
  
}
function runSplash() {
  if (REDUCED || scrollY > 20) { splash.remove(); startEntrance(); return; }
  document.documentElement.classList.add("lock");
  const ctx = splash.getContext("2d");
  const pour = new Image(); pour.crossOrigin = "anonymous"; pour.src = wrap(POUR_URL, MOBILE() ? 720 : 1600);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tailDrops = Array.from({ length: 12 }, () => ({ u: rnd() * 1.4, v: .3 + rnd() * .7, s: .05 + rnd() * .08, j: rnd() - .5 }));
  const ringDrops = Array.from({ length: 34 }, () => ({ a: rnd() * Math.PI * 2, v: .25 + rnd() * .6, s: .06 + rnd() * .12, d: rnd() * .25 }));
  const PHI0 = -Math.PI / 2 - .7, UEND = 3.05 * Math.PI + .4;
  let t0 = null, first = true;

  function band(pts, closed) {
    // pts: [{x,y,nx,ny,w}] — four glossy offset layers
    const layers = [
      [1, 0, "#8A4F22", .35], [.86, -.03, "#C98340", 0],
      [.5, -.1, "#E3A764", 0], [.14, -.24, "rgba(255,236,206,.92)", 0],
    ];
    const maxW = Math.max(...pts.map((p) => p.w), 1);
    for (const [scale, shift, color, shadow] of layers) {
      ctx.beginPath();
      const side = (sign) => pts.map((p) => [
        p.x + p.nx * (sign * p.w / 2 * scale + shift * p.w),
        p.y + p.ny * (sign * p.w / 2 * scale + shift * p.w)]);
      const L = side(1), R = side(-1).reverse();
      ctx.moveTo(L[0][0], L[0][1]);
      L.forEach(([x, y]) => ctx.lineTo(x, y));
      R.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.shadowBlur = MOBILE() ? 0 : shadow * maxW;
      ctx.shadowColor = "rgba(0,0,0,.35)";
      ctx.fill(closed ? "evenodd" : "nonzero");
      ctx.shadowBlur = 0;
    }
  }
  function blob(x, y, s, ang) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = "#C98340";
    ctx.beginPath(); ctx.ellipse(0, 0, 1.35 * s, s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,236,206,.85)";
    ctx.beginPath(); ctx.arc(-.3 * s, -.32 * s, .28 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function frame(now) {
    if (t0 === null) t0 = now;
    const t = (now - t0) / 1000;
    const W = innerWidth, H = innerHeight, dpr = DPR(MOBILE() ? 1.25 : 2);
    if (splash.width !== W * dpr) { splash.width = W * dpr; splash.height = H * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (first) { splash.style.background = "transparent"; first = false; }
    const cx = W / 2, cy = H / 2, diag = Math.hypot(W, H) / 2;
    const Rd = Math.min(Math.max(W * .06, Math.min(W, H) * .09), Math.min(W, H) * .11);
    const R = t < 1.16 ? 1.5 * Rd : Math.max(1.5 * Rd,
      knots(t, [[1.16, .157], [1.24, .383], [1.32, .436], [1.40, .523], [1.48, .575], [1.56, .784], [1.64, .871], [1.80, 1.08], [2.05, 1.40]]) * diag);
    const ringW = t < 1.16 ? 0 : lerp(.5 * Rd, diag * lerp(.12, .19, seg(t, 1.24, 1.9)), seg(t, 1.16, 1.24));
    const S = R / (1.5 * Rd);
    ctx.clearRect(0, 0, W, H);

    // dark screen with the page cut out inside the ring
    const bgA = 1 - smooth(seg(t, 1.22, 1.55));
    if (bgA > 0) {
      ctx.save();
      ctx.fillStyle = "#1C130E"; ctx.fillRect(0, 0, W, H);
      const vg = ctx.createRadialGradient(cx, cy, .3 * diag, cx, cy, diag);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.35)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      if (t >= 1.16) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "#000";
        ctx.beginPath(); ctx.arc(cx, cy, Math.max(0, R - ringW * .3), 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
      if (bgA < 1) {
        ctx.save(); ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = `rgba(0,0,0,${1 - bgA})`; ctx.fillRect(0, 0, W, H); ctx.restore();
      }
    }

    // the drop
    const dropA = smooth(seg(t, 0, .25)) * (1 - smooth(seg(t, 1.16, 1.26)));
    if (dropA > 0) {
      ctx.save(); ctx.globalAlpha = dropA;
      if (t < .25) ctx.filter = `blur(${(1 - t / .25) * 10}px)`;
      ctx.beginPath(); ctx.arc(cx, cy, Rd, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = "#D98A3E"; ctx.fillRect(cx - Rd, cy - Rd, Rd * 2, Rd * 2);
      if (pour.complete && pour.naturalWidth) {
        ctx.globalAlpha = dropA * .7;
        const h = 2.5 * Rd, w = h * pour.naturalWidth / pour.naturalHeight;
        ctx.drawImage(pour, cx - .25 * w, cy - .5 * h, w, h);
        ctx.globalAlpha = dropA;
      }
      const g = ctx.createRadialGradient(cx - .3 * Rd, cy - .35 * Rd, .1 * Rd, cx, cy, Rd);
      g.addColorStop(0, "rgba(255,205,140,.25)"); g.addColorStop(.75, "rgba(214,138,62,.35)"); g.addColorStop(1, "rgba(150,80,30,.75)");
      ctx.fillStyle = g; ctx.fillRect(cx - Rd, cy - Rd, Rd * 2, Rd * 2);
      ctx.restore();
      ctx.save(); ctx.globalAlpha = dropA * .8;
      ctx.strokeStyle = "rgba(255,226,180,.7)"; ctx.lineWidth = Math.max(1, .04 * Rd);
      ctx.beginPath(); ctx.arc(cx, cy, Rd * .96, .95 * Math.PI, 1.6 * Math.PI); ctx.stroke(); ctx.restore();
    }

    // spiral stream
    const spR = (u) => Rd * (1.45 + 3.4 * Math.exp(-u / 1.5)) * S;
    const thick = 1 + .55 * seg(t, 1.0, 1.2);
    const spW = (u) => Rd * (.16 + .4 * smooth((u - .8 * Math.PI - .4) / (1.6 * Math.PI))) * thick * Math.pow(S, .55);
    let head = t < .42 ? -1.2 : t < .52 ? lerp(-1.2, 0, seg(t, .42, .52)) : UEND * Math.pow(seg(t, .52, 1.18), 1.1);
    const tail = lerp(head, 1.1 * Math.PI + .4, smooth(seg(t, .95, 1.35)));
    const streamA = 1 - smooth(seg(t, 1.24, 1.5));
    if (streamA > 0 && head > tail) {
      const pts = [];
      const step = Math.max(MOBILE() ? .06 : .03, (head - tail) / (MOBILE() ? 110 : 220));
      for (let u = tail; u <= head; u += step) {
        const phi = PHI0 - u, r = spR(u);
        let w = spW(u);
        if (tail > head - UEND) w *= Math.max(.35, smooth((u - tail) / .5));
        w *= .75 + .25 * smooth((head - u) / .25);
        pts.push({ x: cx + Math.cos(phi) * r, y: cy + Math.sin(phi) * r, w: Math.max(w, .35 * spW(u)) });
      }
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1;
        pts[i].nx = -dy / m; pts[i].ny = dx / m;
      }
      ctx.save(); ctx.globalAlpha = streamA; band(pts, false);
      const hp = pts[pts.length - 1];
      if (hp) blob(hp.x, hp.y, hp.w * .55, Math.atan2(hp.ny, hp.nx));
      ctx.restore();
    }
    // tail drops
    const kt = seg(t, .95, 1.5);
    if (kt > 0 && kt < 1) for (const d of tailDrops) {
      const phi = PHI0 - d.u + .3 * d.j, r = spR(d.u) + Rd * d.v * 2.5 * kt;
      blob(cx + Math.cos(phi) * r, cy + Math.sin(phi) * r + 1.6 * Rd * kt * kt, Rd * d.s * (1 - .6 * kt), phi);
    }
    // bursting ring
    if (t >= 1.12) {
      const pts = [];
      const RN = MOBILE() ? 80 : 140;
      for (let i = 0; i < RN; i++) {
        const phi = i / RN * Math.PI * 2;
        const r = R * (1 + .05 * Math.sin(3 * phi + 5 * t) + .025 * Math.sin(5 * phi - 3.2 * t));
        pts.push({
          x: cx + Math.cos(phi) * r, y: cy + Math.sin(phi) * r,
          nx: Math.cos(phi), ny: Math.sin(phi),
          w: Math.max(.5 * Rd, ringW) * (1 + .22 * Math.sin(2 * phi + 1.3 + 2 * t)),
        });
      }
      ctx.save(); ctx.globalAlpha = seg(t, 1.12, 1.16); band(pts, true); ctx.restore();
      for (const d of ringDrops) {
        const k = clamp((t - 1.2 - .5 * d.d) / .7);
        if (k <= 0 || k >= 1) continue;
        const r = R + ringW / 2 + diag * d.v * k * .6;
        blob(cx + Math.cos(d.a) * r, cy + Math.sin(d.a) * r, Rd * d.s * (1 - .5 * k) * Math.pow(S, .3), d.a);
      }
    }
    if (t > 1.16) startEntrance();
    if (t >= 2.05) {
      splash.remove();
      document.documentElement.classList.remove("lock");
      return;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ================= Section 1: chroma-keyed scroll film ================= */
const filmSection = document.querySelector(".film");
const filmCanvas = document.getElementById("filmCanvas");
const streamCanvas = document.getElementById("streamCanvas");
const nav = document.getElementById("nav");
const headline = document.querySelector(".headline");
const outline = document.querySelector(".outline-word");
const scrollHint = document.querySelector(".scroll-hint");

const video = document.createElement("video");
video.muted = true; video.playsInline = true; video.preload = "none"; // frames are pre-extracted; video is only a fallback
// no src: pre-extracted frames are the film; fetching video only competes with them
const still = new Image(); still.crossOrigin = "anonymous"; still.src = wrap(STILL_URL, MOBILE() ? 960 : 1920);
let videoReady = false, introTime = 0, introPlaying = false, introDone = REDUCED;
video.addEventListener("loadeddata", () => { videoReady = true; drawFilm(); });

const gl = filmCanvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: !MOBILE(), antialias: false });
let glProg, glTex, uCover, uFocus, uFill, uTexel;
if (gl) {
  const vs = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
  const fs = `precision ${!MOBILE() && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision > 0 ? "highp" : "mediump"} float; varying vec2 v; uniform sampler2D tex; uniform vec2 cover; uniform vec2 focus;
    uniform float fill; uniform vec2 texel;
    vec3 backdrop(){
      vec3 top = vec3(.949, .925, .894);
      vec3 mid = vec3(.905, .835, .725);
      vec3 bot = vec3(.700, .520, .350);
      vec3 bg = mix(bot, mid, smoothstep(0., .55, v.y));
      bg = mix(bg, top, smoothstep(.55, 1., v.y));
      float glow = 1. - smoothstep(0., .75, distance(v, vec2(.5, .46)));
      return bg + glow * vec3(.045, .030, .012);
    }
    vec3 keyed(vec3 c, out float a){
      float m = max(c.r, c.b);
      a = 1. - smoothstep(.06, .32, c.g - m);
      c.g = min(c.g, min(m * .96, (c.r + c.b) * .5 + .05));
      return c;
    }
    void main(){
      vec2 uv = focus + (v - .5) * cover;
      // Portrait composition: the film sits wider (clearer, cup complete) and
      // the rest of the screen is filled by a soft extension of the frame's
      // own edge colours blended into the linen backdrop — full screen with
      // no hard letterbox and no brutal upscale of a narrow slice.
      vec2 cuv = clamp(uv, vec2(.002), vec2(.998));
      vec2 bt = vec2(texel.x * 42., texel.y * 3.);
      vec3 ext = (texture2D(tex, cuv).rgb
        + texture2D(tex, clamp(cuv + vec2(bt.x, 0.), vec2(.002), vec2(.998))).rgb
        + texture2D(tex, clamp(cuv - vec2(bt.x, 0.), vec2(.002), vec2(.998))).rgb) * .3333;
      float extA; ext = keyed(ext, extA);
      vec3 bg = mix(backdrop(), ext, extA * mix(.30, .05, v.y)); // no stream ghost through the header
      if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) {
        gl_FragColor = fill > .5 ? vec4(bg, 1.) : vec4(0.); return;
      }
      vec3 c = texture2D(tex, uv).rgb;
      vec2 t = texel * 1.0;
      vec3 blur = (texture2D(tex, uv + vec2(t.x, 0.)).rgb + texture2D(tex, uv - vec2(t.x, 0.)).rgb
        + texture2D(tex, uv + vec2(0., t.y)).rgb + texture2D(tex, uv - vec2(0., t.y)).rgb) * .25;
      c = clamp(c + (c - blur) * .34, 0., 1.); // gentle unsharp keeps the light frames crisp, no halos
      float a; c = keyed(c, a);
      // feather the film band into the extension so no seam shows
      float edge = smoothstep(0., .055, uv.y) * smoothstep(1., .945, uv.y)
                 * smoothstep(0., .03, uv.x) * smoothstep(1., .97, uv.x);
      a *= mix(.15, 1., edge);
      if (fill > .5) gl_FragColor = vec4(mix(bg, c, a), 1.);
      else gl_FragColor = vec4(c * a, a);
    }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("film shader", gl.getShaderInfoLog(s)); return s; };
  glProg = gl.createProgram();
  gl.attachShader(glProg, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(glProg, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(glProg); gl.useProgram(glProg);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(glProg, "p");
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  glTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, glTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  uCover = gl.getUniformLocation(glProg, "cover");
  uFocus = gl.getUniformLocation(glProg, "focus");
  uFill = gl.getUniformLocation(glProg, "fill");
  uTexel = gl.getUniformLocation(glProg, "texel");
}
let filmTime = 0, streamAlpha = 1, vortexShift = 0;
const texCanvas = document.createElement("canvas");
/* Frame cache (brief §6): the film plays through once hidden, every frame is
   kept as a JPEG blob, and scroll draws the nearest cached frame. Seeking a
   live <video> on scroll stalls/freezes on real devices, so scrubbing never
   seeks — it only picks a cached frame. */
const frameBlobs = new Map(), frameBitmaps = new Map(), framePending = new Set();
let cacheDone = false, cacheStarted = false;
/* Frames ship as five lazily-loaded base64 WebP segments (the repo push
   route is text-only, so binary frame files cannot be published). */
const frameSegs = new Map(), frameSegPending = new Map();
const SEG_SIZE = 13;
const segLoaders = Array.from({ length: 10 }, (_, i) => () => import(`./oat-frames-${i}.js`));
function loadSeg(seg) {
  if (frameSegs.has(seg)) return Promise.resolve(frameSegs.get(seg));
  if (!frameSegPending.has(seg)) {
    frameSegPending.set(seg, segLoaders[seg]().then((m) => {
      frameSegs.set(seg, m.default); return m.default;
    }).catch(() => { frameSegPending.delete(seg); return null; }));
  }
  return frameSegPending.get(seg);
}
function loadFrame(idx) {
  if (idx < 0 || idx > 129 || frameBlobs.has(idx) || framePending.has("f" + idx)) return;
  framePending.add("f" + idx);
  const seg = Math.floor(idx / SEG_SIZE);
  loadSeg(seg).then((arr) => {
    framePending.delete("f" + idx);
    if (!arr) return;
    const bin = atob(arr[idx - seg * SEG_SIZE]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    frameBlobs.set(idx, new Blob([bytes], { type: "image/webp" }));
    decodeFrame(idx);
  }).catch(() => framePending.delete("f" + idx));
}
function decodeFrame(idx) {
  if (idx < 0 || idx > 129 || frameBitmaps.has(idx) || framePending.has("d" + idx)) return;
  if (!frameBlobs.has(idx)) { loadFrame(idx); return; }
  framePending.add("d" + idx);
  // flipY at decode: UNPACK_FLIP_Y_WEBGL is ignored for ImageBitmap uploads,
  // so without this the film renders upside down (cup inverted).
  const bmpOpts = { imageOrientation: "flipY" }; // light 1024x576 frames: clear on phones, far less decode/upload
  createImageBitmap(frameBlobs.get(idx), bmpOpts)
    .catch(() => createImageBitmap(frameBlobs.get(idx))).then((bm) => {
    framePending.delete("d" + idx);
    frameBitmaps.set(idx, bm);
    while (frameBitmaps.size > (MOBILE() ? 12 : 18)) {
      const oldest = frameBitmaps.keys().next().value;
      if (oldest === idx) break;
      frameBitmaps.get(oldest)?.close?.();
      frameBitmaps.delete(oldest);
    }
    if (Math.abs(idx - Math.round(filmTime * 25)) <= 2) drawFilm(true);
  }).catch(() => framePending.delete("d" + idx));
}
function nearestBitmap(want) {
  let best = -1, bestD = 1e9;
  for (const idx of frameBitmaps.keys()) {
    const d = Math.abs(idx - want);
    if (d < bestD) { bestD = d; best = idx; }
  }
  return best;
}
let lastScrollAt = 0;
function preloadWhenStill() {
  // Light: only the two segments right after the intro. The rest load on
  // demand as the finger approaches them (see scrubTo) — preloading all
  // ten segments + models was the heaviness: MBs of download/parse/decode.
  const jobs = [() => loadSeg(1), () => loadSeg(2)];
  let i = 0;
  const step = () => {
    if (i >= jobs.length) return;
    if (performance.now() - lastScrollAt < 700 || introPlaying) { setTimeout(step, 700); return; }
    jobs[i++]();
    setTimeout(step, 1400);
  };
  setTimeout(step, 1600);
}
function startFrameCache() {
  if (cacheStarted || REDUCED) return;
  cacheStarted = true;
  // Pre-extracted frames of the same film: intro frames first, then a stride
  // across the whole film so any scroll jump lands near a ready frame.
  // Capturing frames live from <video> stalls on real devices, so scrubbing
  // only ever picks a ready frame and prefetches its neighbours.
  for (let i = 0; i <= 21; i += 2) loadFrame(i);
  cacheDone = true;
  preloadWhenStill();
}
let lastDrawKey = "";
function sizeFilm() { drawFilm.streamCleared = false;
  const dpr = MOBILE() ? Math.min(devicePixelRatio || 1, STRONG ? 1.35 : 1.25) : DPR(2), w = innerWidth, h = innerHeight;
  filmCanvas.width = w * dpr; filmCanvas.height = h * dpr;
  const navH = nav.offsetHeight + 6;
  streamCanvas.width = w * dpr; streamCanvas.height = navH * dpr;
  streamCanvas.style.height = navH + "px";
}
function drawFilm(force) {
  if (!gl) return;
  const want = Math.min(129, Math.max(0, Math.round(filmTime * 25)));
  if (frameBlobs.has(want) && !frameBitmaps.has(want)) decodeFrame(want);
  const near = nearestBitmap(want);
  const src = near >= 0 ? frameBitmaps.get(near)
    : (videoReady && video.readyState >= 2) ? video
    : (still.complete && still.naturalWidth) ? still : null;
  if (!src) return;
  const frameKey = near >= 0 ? near : src === video ? Math.round(video.currentTime * 25) : -1;
  const drawKey = frameKey + "|" + Math.round(streamAlpha * 20) + "|" + filmCanvas.width + "x" + filmCanvas.height;
  if (!force && drawKey === lastDrawKey) return;
  lastDrawKey = drawKey;
  const W = filmCanvas.width, H = filmCanvas.height;
  gl.viewport(0, 0, W, H);
  const canvasAspect = W / H, videoAspect = 16 / 9;
  let coverX = 1, coverY = 1;
  if (canvasAspect < videoAspect) coverX = canvasAspect / videoAspect;
  else coverY = videoAspect / canvasAspect;
  const portrait = innerWidth < innerHeight * .9;
  const fx = portrait ? lerp(.445, .5, smooth(seg(filmTime, 1.1, 2.1))) : .5; // stream left of the headline
  const fy = portrait ? lerp(.49, .42, smooth(seg(filmTime, 2.6, 4.2))) : .5;
  if (portrait) {
    // Wider slice = far clearer on a phone and the whole cup stays in frame;
    // the shader extension fills the rest of the screen from the frame
    // itself. Tighten gradually through the dive for the full-screen feel.
    const zoom = knots(filmTime, [[0, 1.46], [.84, 1.42], [1.6, 1.34], [2.4, 1.24], [3.2, 1.17], [5.16, 1.12]]);
    coverX *= zoom; coverY *= zoom;
  }
  vortexShift = portrait ? (fx - .5) / Math.max(coverX, .001) * coverX : 0;
  gl.uniform2f(uCover, coverX, coverY);
  gl.uniform2f(uFocus, fx, fy);
  gl.uniform1f(uFill, portrait ? 1 : 0);
  gl.uniform2f(uTexel, 1 / (src.width || src.naturalWidth || 1024), 1 / (src.height || src.naturalHeight || 576));
  // upload a downscaled copy on mobile: far cheaper than the 1080p frame
  let upload = src;
  if (MOBILE() && !(src instanceof ImageBitmap)) {
    const tw = 1024, th = 576;
    if (texCanvas.width !== tw) { texCanvas.width = tw; texCanvas.height = th; }
    try { texCanvas.getContext("2d").drawImage(src, 0, 0, tw, th); upload = texCanvas; } catch {}
  }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !(src instanceof ImageBitmap));
  try {
    gl.bindTexture(gl.TEXTURE_2D, glTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, upload);
  } catch { return; }
  if (streamAlpha > .01) {
    // pass 1 only while the stream crosses the nav
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const sctx = streamCanvas.getContext("2d");
    sctx.clearRect(0, 0, streamCanvas.width, streamCanvas.height);
    sctx.save(); sctx.globalAlpha = streamAlpha;
    sctx.drawImage(filmCanvas, 0, 0, W, streamCanvas.height,
      0, 0, streamCanvas.width, streamCanvas.height);
    sctx.restore();
  } else if (!drawFilm.streamCleared) {
    drawFilm.streamCleared = true;
    const sctx = streamCanvas.getContext("2d");
    sctx.clearRect(0, 0, streamCanvas.width, streamCanvas.height);
  }
  // linen stage
  gl.clearColor(.949, .925, .894, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
still.addEventListener("load", () => drawFilm());

function startFilmIntro() {
  if (introDone) { introTime = .84; filmTime = .84; drawFilm(true); return; }
  introPlaying = true;
  const waitStart = performance.now();
  const begin = () => {
    const t0 = performance.now();
    const step = (now) => {
      introTime = clamp((now - t0) / 1000, 0, .84);
      filmTime = introTime;
      streamAlpha = MOBILE() ? 0 : 1;
      drawFilm();
      if (introTime < .84) requestAnimationFrame(step);
      else {
        introPlaying = false; introDone = true; introTime = .84; filmTime = .84;
        drawFilm(true);
        updateScroll();
      }
    };
    requestAnimationFrame(step);
  };
  // brief: wait until the intro frames are cached (at most ~2.5s), then pour
  const wait = () => {
    if (frameBitmaps.size >= 6 || performance.now() - waitStart > 1800 || scrollY > 40) begin();
    else setTimeout(wait, 50);
  };
  wait();
}
const REEL_TO_FILM = [[3.94, .84], [4.50, 1.10], [5.30, 2.10], [5.60, 2.55], [5.80, 2.95], [6.05, 3.25], [6.94, 5.16]];
let reelTime = 3.94, diveQ = 0, circleTr = 6.94;
function scrubTo(ft) {
  filmTime = ft;
  streamAlpha = MOBILE() || diveQ > 0 ? 0 : 1 - smooth(seg(ft, 1.60, 1.85)); // phones: no WebGL readback copy over the nav (the stall)
  const want = Math.round(ft * 25);
  if (frameBlobs.has(want)) decodeFrame(want); else loadFrame(want);
  const ahead = want + (want >= (scrubTo.last ?? 0) ? 3 : -3);
  if (frameBlobs.has(ahead)) decodeFrame(ahead);
  if (want % SEG_SIZE > 7) loadSeg(Math.min(9, Math.floor(want / SEG_SIZE) + 1)); // next segment ready before the finger gets there
  scrubTo.last = want;
  drawFilm(); // nearest cached frame; never seeks the live video
}

/* ================= 3D text tags flying out of the vortex ================= */
const ribCanvas = document.getElementById("ribCanvas");
let ribRenderer = null;
try { ribRenderer = new THREE.WebGLRenderer({ canvas: ribCanvas, alpha: true, antialias: !MOBILE(), powerPreference: "low-power" }); ribRenderer.outputColorSpace = THREE.SRGBColorSpace; } catch (e) { console.warn("tags WebGL unavailable", e); }
const ribScene = new THREE.Scene();
const ribCam = new THREE.PerspectiveCamera(34, 1, 1, 20000);
const TAGS = [
  { text: "كريما مخطّطة", a: 17.7, rf: 113, rn: 226, dn: -400, w: 42 },
  { text: "محصول واحد", a: 4.0, rf: 239, rn: 370, dn: -350, w: 36 },
  { text: "معالجة طبيعية", a: -170.4, rf: 198, rn: 351, dn: -380, w: 40 },
  { text: "طازج ٤٨ ساعة", a: -27.0, rf: 171, rn: 346, dn: -360, w: 40 },
  { text: "", a: 154, rf: 199, rn: 370, dn: -250, w: 9 },
  { text: "", a: -10, rf: 60, rn: 120, dn: -250, w: 8 },
  { text: "", a: 75, rf: 70, rn: 150, dn: -250, w: 7 },
];
const ribBars = [];
function buildTags() {
  for (const tag of TAGS) {
    const len = Math.hypot(tag.rn - tag.rf, tag.dn);
    const W = MOBILE() ? 1024 : 2048, H = Math.max(24, Math.round(W * tag.w / len));
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, "rgba(62,43,31,0)"); g.addColorStop(.03, "rgba(62,43,31,.96)");
    g.addColorStop(.97, "rgba(58,40,29,.96)"); g.addColorStop(1, "rgba(58,40,29,0)");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = "rgba(255,240,220,.10)";
    x.fillRect(0, 0, W, Math.max(2, .04 * H));
    if (tag.text) {
      x.fillStyle = "#EEDFCB"; x.textAlign = "center"; x.textBaseline = "middle";
      const fs = Math.round(.72 * H);
      x.font = `800 ${fs}px Alexandria, sans-serif`;
      const tw = x.measureText(tag.text).width;
      x.save(); x.translate(W / 2, .54 * H);
      if (tw > W * .9) x.scale(W * .9 / tw, 1);
      x.fillText(tag.text, 0, 0); x.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 1, 1, 0]), 2));
    geo.setIndex([0, 1, 2, 1, 3, 2]);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false,
    }));
    mesh.frustumCulled = false;
    ribScene.add(mesh);
    ribBars.push({ ...tag, mesh, tex });
  }
}
function ensureTags(){ if (!ribBars.length) buildTags(); }
const _v = new THREE.Vector3();
function updateTags(t) {
  if (t > 5.9 && t < 7.4) ensureTags();
  const visible = !!ribRenderer && t > 6.30 && t < 7.30 && ribBars.length;
  ribCanvas.style.opacity = visible
    ? String(smooth(seg(t, 6.30, 6.42)) * (1 - smooth(seg(t, 6.94, 7.25)))) : "0";
  if (!visible) return;
  const w = innerWidth, h = innerHeight, portrait = w < .9 * h;
  ribCam.fov = portrait ? 50 : 34;
  ribCam.aspect = w / h;
  ribCam.setViewOffset(w, h, -vortexShift * w, 0, w, h);
  ribCam.updateProjectionMatrix();
  const SQ = portrait ? .40 : 1;
  const YS = portrait ? .66 : 1;
  let Z = t < 6.62 ? lerp(2600, 1150, eout(seg(t, 6.32, 6.62)))
    : t < 6.94 ? lerp(1150, 700, seg(t, 6.62, 6.94))
    : lerp(700, 380, seg(t, 6.94, 7.30));
  if (portrait) Z *= 1.22; // tags stay inside the phone screen, readable
  const spin = (t - 6.6) * .35;
  const proj = (p) => _v.copy(p).project(ribCam).clone();
  for (const bar of ribBars) {
    const alpha = bar.a * Math.PI / 180 + spin;
    const A = new THREE.Vector3(Math.cos(alpha) * SQ * bar.rf, Math.sin(alpha) * YS * bar.rf, -Z);
    const B = new THREE.Vector3(Math.cos(alpha) * SQ * bar.rn, Math.sin(alpha) * YS * bar.rn, -(Z + bar.dn));
    const D = B.clone().sub(A).normalize();
    const N = A.clone().add(B).multiplyScalar(-.5).normalize();
    const Wv = new THREE.Vector3().crossVectors(D, N).normalize().multiplyScalar(bar.w / 2 * (portrait ? .74 : 1));
    const pos = bar.mesh.geometry.attributes.position;
    const verts = [A.clone().add(Wv), A.clone().sub(Wv), B.clone().add(Wv), B.clone().sub(Wv)];
    verts.forEach((p, i) => pos.setXYZ(i, p.x, p.y, p.z));
    pos.needsUpdate = true;
    const pA = proj(A), pB = proj(B);
    const pUp = proj(verts[0]), pDn = proj(verts[1]);
    bar.tex.repeat.x = pB.x < pA.x ? -1 : 1;
    bar.tex.offset.x = pB.x < pA.x ? 1 : 0;
    bar.tex.repeat.y = pUp.y < pDn.y ? -1 : 1;
    bar.tex.offset.y = pUp.y < pDn.y ? 1 : 0;
  }
  ribRenderer.render(ribScene, ribCam);
}

/* ================= Section 2: 3D ring carousel of six coffee cups ================= */
const PRODUCTS = [
  { name: "سيرادو", notes: "سيرادو · كاكاو / بندق", price: 68, bag: "#4A3427", label: "#C9A27E", ink: "#F2E6D6", labelInk: "#2F2219" },
  { name: "سيدامو", notes: "سيدامو · خوخ / ياسمين", price: 74, bag: "#6B4A35", label: "#A8613A", ink: "#F2E4D2", labelInk: "#F6EADB" },
  { name: "أنتيوكيا", notes: "أنتيوكيا · توفي", price: 72, bag: "#EDE3D3", label: "#5C5B42", ink: "#2F2219", labelInk: "#EFE7DA" },
  { name: "ويلا", notes: "ويلا · كراميل", price: 70, bag: "#D9C6B2", label: "#9A5A35", ink: "#2F2219", labelInk: "#F3E6D6" },
  { name: "تارازو", notes: "تارازو · عسل / حمضيات", price: 76, bag: "#B9946F", label: "#4F3424", ink: "#2F2219", labelInk: "#F2E4D2" },
  { name: "يرغاتشيف", notes: "يرغاتشيف · برغموت", price: 78, bag: "#E3D3BF", label: "#7A4B30", ink: "#2F2219", labelInk: "#F3E6D6" },
];
const ringStage = document.getElementById("ringStage");
const ringCanvas = document.getElementById("ringCanvas");
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas: ringCanvas, alpha: true, antialias: !MOBILE(), powerPreference: "high-performance" }); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; } catch (e) { console.warn("ring WebGL unavailable", e); }
const scene = new THREE.Scene();

scene.environmentIntensity = .9;
const key = new THREE.DirectionalLight("#fff3e4", 1.6);
key.position.set(-300, 600, 700); scene.add(key);
const cam = new THREE.PerspectiveCamera(24, 1, 1, 20000);
const carousel = new THREE.Group(); scene.add(carousel);

let RU = 1, OX = 0, OY = 0, ringShift = 0;
function layoutRing() {
  const w = innerWidth, h = innerHeight, small = SMALL();
  if (small) {
    RU = Math.min(w / 620, h / 960);
    OX = (w - 1440 * RU) / 2;
    const navBottom = 150 * Math.min(w / 600, 1);
    OY = Math.max(h / 2 - 440 * RU, navBottom + 14 - 52 * RU);
    // Phone fit: the price line used to touch the centre bag's top seal while
    // a large empty band sat below the CTA. Push bag + pager + CTA down into
    // that band (design units, 1 unit = RU px), capped so the CTA always
    // stays clear of the footer line on short screens.
    const ctaH = Math.max(48, 70 * RU);
    ringShift = Math.max(0, Math.min(150, (h - 44 - ctaH - OY) / RU - 745));
  } else {
    ringShift = 0;
    RU = Math.min(w / 1440, h / 728);
    OX = (w - 1440 * RU) / 2; OY = (h - 728 * RU) / 2;
  }
  ringStage.style.setProperty("--r", RU + "px");
  ringStage.style.setProperty("--ox", OX + "px");
  ringStage.style.setProperty("--oy", OY + "px");
  const d = (h / RU / 2) / Math.tan(12 * Math.PI / 180);
  const fcx = (w / 2 - OX) / RU - 720;
  const fcy = 364 - (h / 2 - OY) / RU;
  cam.aspect = w / h; cam.updateProjectionMatrix();
  cam.position.set(fcx, fcy + 40, d);
  cam.lookAt(fcx, fcy, 0);
  // pager / cta / info / beans / arcs placement
  const pager = document.getElementById("pager");
  if (small) {
    pager.style.flexDirection = "row";
    pager.style.left = "50%"; pager.style.transform = "translateX(-50%)";
    pager.style.top = (OY + (690 + ringShift) * RU) + "px";
  } else {
    // cups are wider than the old bags: a left column would sit on the side
    // cup, so the pager becomes a centred row under the centre cup
    pager.style.flexDirection = "row";
    pager.style.left = "50%"; pager.style.transform = "translateX(-50%)";
    pager.style.top = (OY + 688 * RU) + "px";
  }
  const cta = document.getElementById("cta");
  if (small) {
    cta.style.left = "50%"; cta.style.transform = "translateX(-50%)";
    cta.style.top = (OY + (745 + ringShift) * RU) + "px";
    cta.style.width = Math.max(200, 300 * RU) + "px";
    cta.style.height = Math.max(48, 70 * RU) + "px";
    cta.style.fontSize = Math.max(16, 30 * RU) + "px";
  } else {
    cta.style.transform = "";
    cta.style.left = (1113 * RU + OX) + "px";
    cta.style.top = (637 * RU + OY) + "px";
    cta.style.width = 277 * RU + "px"; cta.style.height = 61 * RU + "px";
    cta.style.fontSize = 25 * RU + "px";
  }
  const info = document.querySelector(".product-info");
  info.style.top = Math.max(OY + (small ? 14 : 8) * RU, small ? 118 : 150 * Math.min(w / 1440, 1.25) + 6) + "px";
  info.querySelector("h2").style.fontSize = Math.max(26, (small ? 62 : 54) * RU) + "px";
  info.querySelector("#prodNotes").style.fontSize = Math.max(13, 24 * RU) + "px";
  info.querySelector("#prodPrice").style.fontSize = Math.max(14, 26 * RU) + "px";
  // beans cropped from the pour still
  const beanW = 2688, beanScale = 1; if (small) { /* beans hidden on phones: no download */ } else {
  const beanUrl = wrap(POUR_URL, beanW);
  const beans = [
    [".b1", 310, 122, 76, 71, 120, 186, 168, 0],
    [".b2", 962, 170, 64, 2333, 898, 246, 184, 0],
    [".b3", 900, 612, 138, 71, 120, 186, 168, 5],
  ];
  for (const [sel, bx, by, bw, cx0, cy0, cw, ch, blur] of beans) {
    const el = ringStage.querySelector(sel);
    const scale = bw * RU / cw;
    el.style.left = (OX + bx * RU) + "px"; el.style.top = (OY + by * RU) + "px";
    el.style.width = bw * RU + "px"; el.style.height = ch * scale + "px";
    el.style.backgroundImage = `url("${beanUrl}")`;
    el.style.backgroundSize = `${beanW * scale / beanScale}px ${1520 * scale}px`;
    el.style.backgroundPosition = `${-cx0 * scale}px ${-cy0 * scale}px`;
    el.style.filter = blur ? `blur(${blur * RU}px)` : "";
  } }
  // curved labels
  const pt = (x, y) => `${OX + x * RU},${OY + y * RU}`;
  const arcs = small
    ? [`M${pt(440, 150)} Q${pt(530, 92)} ${pt(700, 84)}`, `M${pt(745, 84)} Q${pt(905, 92)} ${pt(1010, 150)}`]
    : [`M${pt(394, 352)} Q${pt(484, 288)} ${pt(612, 278)}`, `M${pt(892, 306)} Q${pt(1012, 310)} ${pt(1106, 398)}`];
  document.getElementById("arcL").setAttribute("d", arcs[0]);
  document.getElementById("arcR").setAttribute("d", arcs[1]);
  document.querySelectorAll(".arc-text").forEach((t) =>
    t.style.fontSize = (small ? Math.max(12, 25 * RU) : Math.max(12, 23 * RU)) + "px");
}

function labelTexture(p) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 600;
  const x = c.getContext("2d");
  x.textAlign = "center";
  // elegant cream badge so the product on each cup reads clearly
  x.fillStyle = "rgba(247,240,228,.96)";
  x.beginPath(); x.roundRect(36, 58, 440, 484, 42); x.fill();
  x.strokeStyle = p.label; x.lineWidth = 7;
  x.beginPath(); x.roundRect(52, 74, 408, 452, 34); x.stroke();
  x.fillStyle = p.label;
  x.font = "800 44px Alexandria, sans-serif";
  x.fillText("شوفان وجمر", 256, 150);
  x.font = "800 30px Fraunces, serif";
  x.fillText("OAT & EMBER", 256, 196);
  // coffee bean mark
  x.save(); x.translate(256, 262); x.rotate(.5);
  x.fillStyle = p.label; x.beginPath(); x.ellipse(0, 0, 34, 46, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = "#F7F0E4"; x.lineWidth = 6;
  x.beginPath(); x.moveTo(0, -42); x.bezierCurveTo(-18, -14, 18, 14, 0, 42); x.stroke(); x.restore();
  x.fillStyle = "#2F2219";
  x.font = "800 84px Alexandria, sans-serif";
  x.fillText(p.name, 256, 398);
  x.fillStyle = p.label;
  x.font = "700 40px Alexandria, sans-serif";
  x.fillText(p.notes.split("· ")[1] || "", 256, 452);
  x.fillStyle = "#2F2219";
  x.font = "800 38px Alexandria, sans-serif";
  x.fillText(`${p.price} ر.س · ٢٥٠غ`, 256, 498);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

const items = []; // {group, mats[], cupsL, cupsR}
let modelsReady = false;
let modelsStarted = false;
async function loadModels() {
  if (modelsStarted) return;
  modelsStarted = true;
  if (renderer && !scene.environment) { const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; pmrem.dispose(); }
  const { CUP_GLB_B64 } = await import("./oat-models.js");
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const decode = (b64) => {
    const bin = atob(b64); const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  };
  const cupGltf = await loader.parseAsync(decode(CUP_GLB_B64), "");
  const prep = (obj, targetH) => {
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const s = targetH / size.y;
    obj.scale.setScalar(s);
    obj.position.set(-(box.min.x + size.x / 2) * s, -box.min.y * s, -(box.min.z + size.z / 2) * s);
    const wrapG = new THREE.Group(); wrapG.add(obj);
    return { wrapG, w: size.x * s, h: targetH, d: size.z * s };
  };
  for (const p of PRODUCTS) {
    // The hero of the carousel is now a coffee cup (same ring, glowing orbit
    // line and switching as before). The cup model is wider than the old bag,
    // so it stands a little shorter to stay clear of the price line above and
    // the pager/CTA below on phones.
    const { wrapG, w, h, d } = prep(cupGltf.scene.clone(true), 360);
    const mats = [];
    let mainMesh = null;
    wrapG.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        // each product gets its own cup colour, like the bags had
        o.material.color = new THREE.Color(p.bag).multiplyScalar(1.12);
        o.material.roughness = .26; o.material.metalness = .05;
        o.material.transparent = true;
        mats.push(o.material);
        if (!mainMesh) mainMesh = o;
      }
    });
    // product label decal on the front of the cup
    try {
      wrapG.updateMatrixWorld(true);
      const decalMat = new THREE.MeshBasicMaterial({
        map: labelTexture(p), transparent: true, polygonOffset: true,
        polygonOffsetFactor: -4, toneMapped: false,
      });
      const decal = new THREE.Mesh(
        new DecalGeometry(mainMesh, new THREE.Vector3(0, h * .47, d * .30),
          new THREE.Euler(0, 0, 0), new THREE.Vector3(w * .62, h * .68, d * .9)),
        decalMat);
      wrapG.add(decal); mats.push(decalMat);
    } catch (e) { console.warn("decal", e); }
    carousel.add(wrapG);
    items.push({ group: wrapG, mats, cupsL: [], cupsR: [] });
  }
  modelsReady = true;
  // warm up shaders/textures during idle so the dive never stalls on first render
  const warm = () => { try { renderer?.compile(scene, cam); } catch {} };
  if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 2000 }); else setTimeout(warm, 600);
  requestFrame();
}
const kickModels = () => loadModels().catch((e) => console.warn("models", e));
let ringVisible = false;
new IntersectionObserver((es) => { ringVisible = es[0].isIntersecting; }).observe(ringStage);

/* glowing orbit line */
const lineUniforms = { lo: { value: 0 }, hi: { value: 0 }, time: { value: 0 } };
const lineMats = [];
{
  const pts = [
    new THREE.Vector3(-1000, 72, -600), new THREE.Vector3(-720, 64, -320),
    new THREE.Vector3(-440, 42, -100), new THREE.Vector3(-235, 56, 10),
  ];
  const rot = new THREE.Euler(.98, 0, -.20);
  for (let a = -.62 * Math.PI; a >= -2.56 * Math.PI; a -= .1) {
    const p = new THREE.Vector3(Math.cos(a) * 285, 0, Math.sin(a) * 200)
      .applyEuler(rot).add(new THREE.Vector3(-30, -112, 0));
    pts.push(p);
  }
  pts.push(
    new THREE.Vector3(250, 34, -30), new THREE.Vector3(430, -22, -130),
    new THREE.Vector3(660, -120, -390), new THREE.Vector3(960, -200, -640));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const layers = [[2.4, "#FFF7EC", 1], [6, "#F4BE86", .45], [13, "#E9A867", .16]];
  for (const [radius, color, op] of layers) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { ...lineUniforms, uColor: { value: new THREE.Color(color) }, uOp: { value: op } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv; uniform float lo, hi, time, uOp; uniform vec3 uColor;
        void main(){
          float u = vUv.x;
          float vis = smoothstep(lo, lo+.02, u) * (1. - smoothstep(hi-.004, hi, u));
          float ends = smoothstep(0.,.07,u) * (1. - smoothstep(.9,1.,u));
          float flow = .62 + .38 * pow(.5 + .5 * sin((3.*u - .32*time) * 6.28318), 5.);
          float head = exp(-pow((hi - u) * 70., 2.));
          float a = uOp * (vis * ends * flow + 1.6 * head * vis);
          gl_FragColor = vec4(uColor + .4 * head, a);
        }`,
    });
    // share the animated uniforms across layers
    mat.uniforms.lo = lineUniforms.lo; mat.uniforms.hi = lineUniforms.hi; mat.uniforms.time = lineUniforms.time;
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, MOBILE() ? 200 : 900, radius, MOBILE() ? 5 : 10, false), mat);
    tube.renderOrder = 3; tube.frustumCulled = false;
    carousel.add(tube); lineMats.push(mat);
  }
}

/* carousel state */
let active = 2, offset = -active * Math.PI / 3; // radians; item k at theta=k*60+offset
let landingL = 0, landingDir = 0, lastLandingTick = 0;
let switchAnim = null, queuedSteps = 0;
const pager = document.getElementById("pager");
PRODUCTS.forEach((p, i) => {
  const b = document.createElement("button");
  b.setAttribute("role", "tab"); b.setAttribute("aria-label", p.name);
  b.innerHTML = "<i></i>";
  b.addEventListener("click", () => goTo(i));
  pager.appendChild(b);
});
let lastUIKey = "";
function refreshProductUI(fade = 1) {
  const uiKey = active + "|" + Math.round(fade * 50);
  if (uiKey === lastUIKey) return;
  lastUIKey = uiKey;
  const p = PRODUCTS[active];
  document.getElementById("prodName").textContent = p.name;
  const badge = document.getElementById("prodBadge");
  if (badge) badge.textContent = active === 2 ? "★ الأكثر طلبًا · الأكثر استخدامًا" : "محصول مختص";
  document.getElementById("prodNotes").textContent = p.notes;
  document.getElementById("prodPrice").textContent = `${p.price} ر.س · ٢٥٠غ`;
  const prev = PRODUCTS[(active + PRODUCTS.length - 1) % PRODUCTS.length];
  const next = PRODUCTS[(active + 1) % PRODUCTS.length];
  document.getElementById("arcTextL").textContent = prev.notes;
  document.getElementById("arcTextR").textContent = next.notes;
  document.querySelector(".product-info").style.opacity = fade;
  document.getElementById("arcSvg").style.opacity = fade;
  pager.style.opacity = fade;
  [...pager.children].forEach((b, i) => b.classList.toggle("on", i === active));
  const msg = encodeURIComponent(`أبغى أطلب محصول ${p.name} من شوفان وجمر`);
  document.getElementById("cta").href = `https://wa.me/967714402608?text=${msg}`;
}
function goTo(i) {
  let steps = ((i - active) % 6 + 6) % 6;
  if (steps > 3) steps -= 6;
  if (steps) switchBy(steps);
}
function switchBy(steps) {
  if (diveQ < .995) return;
  if (switchAnim) { queuedSteps = steps; return; }
  if (REDUCED) {
    active = ((active + steps) % 6 + 6) % 6;
    offset = -active * Math.PI / 3;
    refreshProductUI(); requestFrame(); return;
  }
  switchAnim = {
    from: offset, to: offset - steps * Math.PI / 3, steps,
    start: performance.now(), dur: 600 * Math.sqrt(Math.abs(steps)), swapped: false,
  };
  requestFrame();
}
let dragX = null, dragBase = 0, dragMoved = false;
ringCanvas.addEventListener("pointerdown", (e) => {
  if (diveQ < .995 || switchAnim) return;
  dragX = e.clientX; dragBase = offset; dragMoved = false;
});
ringCanvas.addEventListener("pointermove", (e) => {
  if (dragX === null) return;
  const dx = e.clientX - dragX;
  if (Math.abs(dx) > 4) dragMoved = true;
  if (!dragMoved) return;
  // one cup step per ~55% of screen width, following the finger exactly
  offset = dragBase + dx / (innerWidth * .55) * (Math.PI / 3);
  requestFrame();
});
const endDrag = (e) => {
  if (dragX === null) return;
  const dx = e.clientX - dragX; dragX = null;
  if (!dragMoved) {
    if (e.clientX < innerWidth / 3) switchBy(-1);
    else if (e.clientX > innerWidth * 2 / 3) switchBy(1);
    return;
  }
  const steps = Math.round((dragBase - offset) / (Math.PI / 3));
  offset = dragBase;
  if (steps) switchBy(steps); else requestFrame();
};
ringCanvas.addEventListener("pointerup", endDrag);
ringCanvas.addEventListener("pointercancel", () => {
  if (dragX !== null) { offset = dragBase; dragX = null; requestFrame(); }
});
addEventListener("keydown", (e) => {
  if (diveQ < .995) return;
  if (e.key === "ArrowLeft") switchBy(1);
  if (e.key === "ArrowRight") switchBy(-1);
});

const BASE_Y = -266;
function renderRing(now) {
  // landing progression
  if (landingDir !== 0) {
    const dt = Math.min(.25, (now - lastLandingTick) / 1000 || 0);
    landingL = clamp(landingL + landingDir * dt * (landingDir > 0 ? 1 : 4.12), 0, 1.53);
    if ((landingDir > 0 && landingL >= 1.53) || (landingDir < 0 && landingL <= 0)) landingDir = 0;
  }
  lastLandingTick = now;
  const L = REDUCED && diveQ > .5 ? 1.53 : landingL;
  const spin = eio(seg(L, 0, .60));
  const labels = smooth(seg(L, .40, .70));
  const navA = smooth(seg(L, .60, .80));
  const ctaLine = smooth(seg(L, .70, .83));
  const warm = eio(seg(L, 1.17, 1.53));

  // switching
  let labelFade = labels;
  if (switchAnim) {
    const k = clamp((now - switchAnim.start) / switchAnim.dur);
    offset = lerp(switchAnim.from, switchAnim.to, eio(k));
    if (k >= .45 && !switchAnim.swapped) {
      switchAnim.swapped = true;
      active = ((active + switchAnim.steps) % 6 + 6) % 6;
      refreshProductUI();
    }
    labelFade = labels * (k < .3 ? 1 - k / .3 : k < .55 ? 0 : (k - .55) / .3);
    if (k < .45) { lineUniforms.lo.value = eio(k / .45); lineUniforms.hi.value = 1; }
    else { lineUniforms.lo.value = 0; lineUniforms.hi.value = eio((k - .45) / .55); }
    if (k >= 1) {
      switchAnim = null;
      lineUniforms.lo.value = 0; lineUniforms.hi.value = 1;
      if (queuedSteps) { const s = queuedSteps; queuedSteps = 0; switchBy(s); }
    }
  } else if (diveQ >= .995) {
    lineUniforms.lo.value = 0;
    lineUniforms.hi.value = lerp(.3, 1, eio(seg(L, 0, .55)));
  }
  refreshProductUI(clamp(labelFade));

  const small = SMALL();
  const rx = small ? 465 : 720, rz = 1190;
  const landOffset = -Math.PI / 3 * (1 - spin);
  items.forEach((item, k) => {
    const theta = k * Math.PI / 3 + offset + landOffset;
    item.group.position.set(rx * Math.sin(theta), BASE_Y + (small ? 45 : 5), rz * (Math.cos(theta) - 1)); // cups are shorter than the old bags: lift into the frame (less on desktop, clear of the price line)
    item.group.scale.setScalar(small ? .88 : .9);
    let yaw = -theta * .22;
    if (Math.abs(Math.sin(theta)) < .9) yaw += Math.sin(Math.PI * spin) * Math.PI / 2 * Math.sign(Math.sin(theta) || 1) * (L < .6 ? 1 : 0);
    if (switchAnim && k === active) {
      const kk = clamp((now - switchAnim.start) / switchAnim.dur);
      yaw += Math.sin(Math.PI * kk) * Math.PI;
    }
    item.group.rotation.y = yaw - .42; // turn so the cup handle shows beside the label
    const vis = smooth((Math.cos(theta) + .35) / .55);
    item.mats.forEach((m) => { m.opacity = vis; });
    const centre = 1 - smooth((Math.abs(theta) - .35) / .5);
    const side = 1 - centre;
    const leftSide = Math.sin(theta) < 0 ? side : 0;
    const rightSide = Math.sin(theta) > 0 ? side : 0;
    item.cupsL.forEach((m) => { m.opacity = vis * leftSide; });
    item.cupsR.forEach((m) => { m.opacity = vis * rightSide; });
    item.group.visible = vis > .01;
  });
  carousel.position.y = -560 * (1 - eout(seg(circleTr, 8.30, 8.66))) - (small ? ringShift : 0); // clear of name/price; ringShift = phone-only drop into the empty band below the CTA
  // stage warmth
  const warmKey = Math.round(warm * 40) + "|" + Math.round(ctaLine * 40);
  if (warmKey !== renderRing.warmKey) {
    renderRing.warmKey = warmKey;
    const dim = new THREE.Color("#D9CEC1"), lit = new THREE.Color("#F2ECE4");
    ringStage.style.background = "#" + dim.lerp(lit, warm).getHexString();
    if (renderer) renderer.toneMappingExposure = lerp(.62, 1.0, warm);
    const cta = document.getElementById("cta");
    cta.style.setProperty("--fill", warm);
    cta.style.opacity = ctaLine;
    cta.style.pointerEvents = ctaLine > .5 ? "auto" : "none";
    if (!small) ringStage.querySelectorAll(".bean").forEach((b) => { b.style.opacity = lerp(.55, 1, warm); });
  }
  lineUniforms.time.value = now / 1000;
  if (modelsReady && renderer) renderer.render(scene, cam);
  return { navA };
}

/* ================= scroll orchestration ================= */
let rafPending = false, lastRingRender = 0;
const filmVh = () => MOBILE() ? 2.2 : 3;      // scroll length of the film scrub
const diveVh = () => MOBILE() ? .8 : 1;       // scroll length of dive+circle
const ringActive = () => { const vh = cachedVH || innerHeight; return scrollY > (filmVh() - .15) * vh && scrollY < (filmVh() + diveVh() + (MOBILE() ? 1.35 : 2.05)) * vh; };
function requestFrame() {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame((now) => {
    rafPending = false;
    const busy = landingDir !== 0 || switchAnim;
    const active = ringActive();
    updateTags(diveQ > 0 ? circleTr : reelTime);
    let navA = 1 - smooth(seg(reelTime, 5.85, 6.15));
    if (active || busy) { lastRingRender = now; navA = renderRing(now).navA; } // every display frame: 120Hz-ready, no caps
    if (diveQ > 0 && diveQ < .995) navA = 0;
    else if (diveQ >= .995) navA = smooth(seg(landingL, .60, .80));
    if (!active && diveQ >= .995) navA = 0; // store below: nav must not cover headings, and no ring render there
    const navKey = Math.round(navA * 50);
    if (navKey !== requestFrame.navKey) {
      requestFrame.navKey = navKey;
      nav.style.opacity = navA;
      nav.style.pointerEvents = navA > .5 ? "auto" : "none";
    }
    if (busy || dragX !== null) requestFrame();
    else if (diveQ >= .995 && active && !REDUCED && !document.hidden) {
      // idle glow pulse at ~30fps: full-rate rendering here only heats
      // the phone and makes the next swipe stutter
      setTimeout(requestFrame, 33);
    }
  });
}
let cachedVH = innerHeight, lastClipR = -999;
const diveShade = document.getElementById("diveShade");
function updateScroll() {
  const vh = cachedVH || innerHeight;
  const sc = Math.max(0, scrollY);
  const p = clamp(sc / (filmVh() * vh));
  reelTime = 3.94 + 3.0 * p;
  diveQ = clamp((sc - filmVh() * vh) / (diveVh() * vh));
  circleTr = diveQ < .3 ? 6.94 + 1.36 * diveQ / .3 : 8.30 + .70 * (diveQ - .3) / .7;
  if (introPlaying && sc > 40) { introPlaying = false; introDone = true; } // user scrolled: film follows scroll now
  if (!introPlaying) {
    const ft = p === 0 && !introDone ? introTime : knots(reelTime, REEL_TO_FILM);
    scrubTo(ft);
  }
  const styleKey = Math.round(reelTime * 60) + "|" + Math.round(circleTr * 60) + "|" + (sc > 40);
  if (styleKey !== updateScroll.styleKey) {
    updateScroll.styleKey = styleKey;
    headline.style.opacity = 1 - smooth(seg(reelTime, 4.55, 4.90));
    outline.style.opacity = smooth(seg(reelTime, 4.57, 4.90)) * (1 - smooth(seg(reelTime, 5.80, 6.00)));
    outline.style.transform = `scale(${1 + .07 * seg(reelTime, 4.57, 5.38)})`;
    scrollHint.style.opacity = sc > 40 ? 0 : 1;
    const dv = smooth(seg(circleTr, 6.94, 8.30));
    filmCanvas.style.transform = dv ? `scale(${1 + .22 * dv})` : "";
    filmCanvas.style.filter = dv && !MOBILE() ? `brightness(${1 - .38 * dv}) saturate(${1 + .25 * dv})` : "";
    diveShade.style.opacity = MOBILE() ? dv * .34 : 0;
  }
  // circle reveal centred on centre bag projection (approx: stage centre, bag middle)
  if (REDUCED && diveQ > .5 || diveQ >= .995) {
    if (lastClipR !== -2) { ringStage.style.clipPath = "none"; lastClipR = -2; }
  } else {
    const full = Math.hypot(innerWidth, innerHeight) / 2 + 40;
    const r = Math.max(0, knots(circleTr, [[8.30,0],[8.38,.09*innerWidth],[8.50,.12*innerWidth],[8.62,.20*innerWidth],[8.74,.32*innerWidth],[8.86,.45*innerWidth],[9.00,full]]));
    if (Math.abs(r - lastClipR) > .5) {
      ringStage.style.clipPath = `circle(${r}px at 50% 54%)`;
      lastClipR = r;
    }
  }
  filmCanvas.style.display = diveQ >= .995 ? "none" : "";
  ribCanvas.style.display = reelTime > 6.2 && circleTr < 7.4 ? "" : "none";
  if (diveQ > 0) {
    kickModels();
    lineUniforms.lo.value = 0;
    if (!switchAnim) lineUniforms.hi.value = diveQ >= .995 ? lerp(.3, 1, eio(seg(landingL, 0, .55))) : .3 * smooth(seg(circleTr, 8.70, 9.0));
  }
  if (diveQ >= .995 && landingDir === 0 && landingL < 1.53) { landingDir = 1; lastLandingTick = performance.now(); }
  if (diveQ < .995 && landingL > 0) { landingDir = -1; lastLandingTick = performance.now(); }
  requestFrame();
}
let lastW = 0, lastH = 0; // 0: the first resize() must always size the canvases
function resize() {
  if (MOBILE() && innerWidth === lastW && Math.abs(innerHeight - lastH) < 140) return;
  lastW = innerWidth; lastH = innerHeight;
  cachedVH = innerHeight;
  lastDrawKey = ""; lastClipR = -999;
  sizeFilm();
  ribRenderer?.setPixelRatio(Math.min(devicePixelRatio || 1, MOBILE() ? 1.25 : 2)); // crisp enough, half the pixels
  ribRenderer?.setSize(innerWidth, innerHeight, false);
  renderer?.setPixelRatio(MOBILE() ? Math.min(devicePixelRatio || 1, STRONG ? 1.25 : 1.1) : DPR(2));
  renderer?.setSize(innerWidth, innerHeight, false);
  layoutRing();
  drawFilm();
  updateScroll();
}
let scrollQueued = false;
addEventListener("scroll", () => {
  lastScrollAt = performance.now();
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(() => { scrollQueued = false; updateScroll(); });
}, { passive: true });
addEventListener("resize", resize);
window.__oat={get active(){return active},get landingL(){return landingL},get diveQ(){return diveQ},get items(){return items.length},get modelsReady(){return modelsReady},get videoTime(){return video.currentTime},get videoReady(){return videoReady},get videoPaused(){return video.paused},get filmTime(){return filmTime},get cachedFrames(){return frameBlobs.size},get bitmapFrames(){return [...frameBitmaps.keys()]},get pendingFrames(){return [...framePending]},get cacheDone(){return cacheDone},scene,cam,carousel,get gl(){return gl},get renderer(){return renderer},get ribRenderer(){return ribRenderer},drawFilm,renderRing};
refreshProductUI(0);
resize();
startFrameCache();
runSplash();
if (REDUCED) { introTime = .84; filmTime = .84; landingL = 1.53; }
