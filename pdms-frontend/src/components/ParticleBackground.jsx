import { useEffect, useRef } from "react";
import noroScooterEmblemImg from "./theme/noro-scooter-emblem.svg";

/**
 * NORO — Minimalist Mountain Skyline & Scooty Delivery Backdrop
 * ─────────────────────────────────────────────────────────────────────────────
 * Inspired by clean modern vector UI scenes:
 *  • Light off-white sky (#FAFAFA) with drifting clouds and static pale-grey
 *    layered mountains & skyline buildings
 *  • Static curved mountain road arch spanning across the viewport
 *  • Dynamic NORO location pin landmark hopping smoothly between skyline
 *    buildings without dropping onto buildings
 *  • Mountain-hugging kick-scooter courier riding along the fixed road curve,
 *    with parcels wobbling in and falling from the person's bag onto the road
 *    across 5 different spots behind the rider
 *  • NORO DELIVERY mascot emblem pinned cleanly in the top-left corner
 */

const C = {
  sky: "#FAFAFA",
  farRidge: "#EFEFF2",
  midSil: "#E5E7EB",
  cloud: "#FFFFFF",
  pinRed: "#F2542D",
  pinInner: "#FFFFFF",
  mountainTop: "#CBD0D8",
  mountainMid: "#DFE2E7",
  mountainBot: "#F4F5F7",
  roadStrip: "#BCC2CC",
  red: "#ED1C24",
  redBright: "#FF2E36",
  redDark: "#B50B12",
  yellow: "#FDE10F",
  capYellow: "#F9C81D",
  yellowDeep: "#E5BE00",
  ink: "#1E222B",
  rim: "#535C73",
  rimLight: "#C7CCD8",
  skin: "#F4BE8D",
  tealShirt: "#00A98F",
  tealShade: "#008E78",
  denim: "#285284",
  denimShade: "#1E3F68",
  bagGold: "#F3A833",
  bagShade: "#D98A1C",
  maskTeal: "#68D8D0",
  parcelLight: "#D7A972",
  parcelDark: "#B8844F",
  parcelTape: "#F2D59B",
};

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Flat modern cloud silhouette like the reference UI animation. */
function drawCloud(ctx, x, y, sc) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.fillStyle = C.cloud;
  ctx.beginPath();
  ctx.moveTo(-36, 8);
  ctx.lineTo(36, 8);
  ctx.quadraticCurveTo(44, 8, 42, 0);
  ctx.quadraticCurveTo(40, -10, 26, -8);
  ctx.quadraticCurveTo(18, -24, 0, -22);
  ctx.quadraticCurveTo(-18, -22, -22, -6);
  ctx.quadraticCurveTo(-38, -6, -36, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Minimalist orange-red location pin hovering over a building landmark. */
function drawLocationPin(ctx, x, y, sc, t, phase, pulse = 0) {
  const bob = Math.sin(t * 2.4 + phase) * 4 * sc;
  const popScale = 1 + Math.sin(pulse * Math.PI) * 0.16;

  if (pulse > 0.01 && pulse < 0.99) {
    ctx.save();
    ctx.strokeStyle = `rgba(242, 84, 45, ${((1 - pulse) * 0.45).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 20 * sc, (10 + pulse * 18) * sc, (3.2 + pulse * 4.5) * sc, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(sc * popScale, sc * popScale);

  ctx.fillStyle = C.pinRed;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.bezierCurveTo(-14, 4, -14, -16, 0, -16);
  ctx.bezierCurveTo(14, -16, 14, 4, 0, 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = C.pinInner;
  ctx.beginPath();
  ctx.arc(0, -3, 5.2, 0, TAU);
  ctx.fill();

  ctx.restore();
}

const SKYLINE_TOWERS = [
  { xr: 0.08, wr: 0.055, hr: 0.24, spire: false, phase: 0.4 },
  { xr: 0.20, wr: 0.045, hr: 0.30, spire: true, phase: 0.9 },
  { xr: 0.32, wr: 0.065, hr: 0.22, spire: false, phase: 1.5 },
  { xr: 0.47, wr: 0.050, hr: 0.34, spire: true, phase: 0 },
  { xr: 0.60, wr: 0.060, hr: 0.25, spire: false, phase: 2.1 },
  { xr: 0.72, wr: 0.048, hr: 0.31, spire: true, phase: 1.8 },
  { xr: 0.84, wr: 0.058, hr: 0.23, spire: false, phase: 2.6 },
  { xr: 0.95, wr: 0.046, hr: 0.27, spire: false, phase: 3.1 },
];

const LANDMARK_SEQUENCE = [1, 6, 0, 5, 2, 7, 3, 4];

function getTowerAnchor(idx, w, h, sc) {
  const tw = SKYLINE_TOWERS[idx % SKYLINE_TOWERS.length];
  const baseMidY = h * 0.85;
  const bh = h * tw.hr;
  const x = w * tw.xr;
  const roofY = baseMidY - bh;
  const spireTopY = tw.spire ? roofY - bh * 0.24 : roofY;
  const pinY = spireTopY - 22 * sc;
  return { x, roofY, spireTopY, pinY, phase: tw.phase };
}

/** Paint soft off-white sky, distant mountain ridges, and fixed skyline buildings onto static canvas. */
function drawStaticSkyAndRidge(ctx, w, h) {
  ctx.fillStyle = C.sky;
  ctx.fillRect(0, 0, w, h);

  // Far soft mountain peaks behind everything (low contrast pale grey)
  const baseMidY = h * 0.85;
  ctx.fillStyle = C.farRidge;
  ctx.beginPath();
  ctx.moveTo(-20, baseMidY);
  ctx.lineTo(w * 0.12, h * 0.56);
  ctx.lineTo(w * 0.28, h * 0.72);
  ctx.lineTo(w * 0.48, h * 0.48);
  ctx.lineTo(w * 0.66, h * 0.70);
  ctx.lineTo(w * 0.84, h * 0.52);
  ctx.lineTo(w + 20, baseMidY);
  ctx.closePath();
  ctx.fill();

  // Stationary city skyline silhouettes behind the mountain foreground
  for (const tw of SKYLINE_TOWERS) {
    const bw = Math.max(26, w * tw.wr);
    const bh = h * tw.hr;
    const bx = w * tw.xr - bw * 0.5;
    const by = baseMidY - bh;

    ctx.fillStyle = C.midSil;
    ctx.fillRect(bx, by, bw, bh);

    if (tw.spire) {
      ctx.beginPath();
      ctx.moveTo(bx + bw * 0.22, by);
      ctx.lineTo(bx + bw * 0.5, by - bh * 0.16);
      ctx.lineTo(bx + bw * 0.78, by);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(bx + bw * 0.5 - 1, by - bh * 0.24, 2, bh * 0.1);
    }

    // Subtle light recessed window lines
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    for (let wy = by + 10; wy < baseMidY - 25; wy += 11) {
      ctx.fillRect(bx + 6, wy, bw - 12, 2.5);
    }
  }
}

/** Paint foreground curved mountain dome & fixed road shoulder onto static foreground layer. */
function drawStaticMountainHill(ctx, w, h, hillY) {
  ctx.clearRect(0, 0, w, h);

  ctx.beginPath();
  ctx.moveTo(-20, h + 10);
  for (let x = -20; x <= w + 20; x += 12) {
    ctx.lineTo(x, hillY(x));
  }
  ctx.lineTo(w + 20, h + 10);
  ctx.closePath();

  const peakY = hillY(w * 0.5);
  const mtnGrad = ctx.createLinearGradient(0, peakY, 0, h);
  mtnGrad.addColorStop(0, C.mountainTop);
  mtnGrad.addColorStop(0.38, C.mountainMid);
  mtnGrad.addColorStop(1, C.mountainBot);
  ctx.fillStyle = mtnGrad;
  ctx.fill();

  // Clean static road shoulder ribbon running along the mountain ridge
  ctx.strokeStyle = C.roadStrip;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-20, hillY(-20) + 1.5);
  for (let x = -10; x <= w + 20; x += 12) {
    ctx.lineTo(x, hillY(x) + 1.5);
  }
  ctx.stroke();

  // Static dashed road lane lines below the shoulder
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 16]);
  ctx.beginPath();
  ctx.moveTo(-20, hillY(-20) + 14);
  for (let x = -10; x <= w + 20; x += 12) {
    ctx.lineTo(x, hillY(x) + 14);
  }
  ctx.stroke();
  ctx.restore();
}

/** Kick-scooter wheel with metallic rim, rotating spoke lugs, and dark fender clearance. */
function drawKickWheel(ctx, cx, cy, R, rot) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer black rubber tyre
  ctx.fillStyle = "#181A20";
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.fill();

  // Light metallic hub rim
  ctx.fillStyle = C.rimLight;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.56, 0, TAU);
  ctx.fill();

  // Rotating dark spoke cutouts
  ctx.save();
  ctx.rotate(rot);
  ctx.fillStyle = "#484E5C";
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (R * 0.32), Math.sin(a) * (R * 0.32), 1.9, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Center axle cap
  ctx.fillStyle = "#22252E";
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.17, 0, TAU);
  ctx.fill();

  ctx.restore();
}

/** Shared 2.5D NORO taped cardboard parcel box reused on bag top & while falling. */
function drawParcelBox(ctx, size) {
  const half = size * 0.5;
  const bevel = size * 0.24;

  // Front kraft face
  ctx.fillStyle = C.parcelLight;
  ctx.beginPath();
  ctx.roundRect(-half, -half, size, size, 3);
  ctx.fill();

  // Shaded right panel for subtle 2.5D depth
  ctx.fillStyle = C.parcelDark;
  ctx.beginPath();
  ctx.roundRect(half - bevel, -half, bevel, size, [0, 3, 3, 0]);
  ctx.fill();

  // Top center packing tape strip + small NORO red seal
  ctx.fillStyle = C.parcelTape;
  ctx.fillRect(-size * 0.15, -half + 1, size * 0.3, size - 2);
  ctx.fillStyle = C.red;
  ctx.fillRect(-half + 3, -size * 0.08, size * 0.42, size * 0.18);

  // Subtle crisp ink outline
  ctx.strokeStyle = "rgba(30, 34, 43, 0.72)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-half, -half, size, size, 3);
  ctx.stroke();
}

/** Draw a parcel falling and bouncing cleanly onto a road drop spot along the mountain curve. */
function drawRoadParcel(ctx, p, groundY, sc) {
  if (p.alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = p.alpha;

  const heightAboveRoad = Math.max(0, groundY - (p.y + p.size * 0.5));
  const elevFactor = clamp(1 - heightAboveRoad / (120 * sc), 0.16, 1);
  ctx.fillStyle = `rgba(30, 34, 43, ${(0.22 * elevFactor).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(p.x, groundY + 1.5, p.size * 0.65 * elevFactor, 3.1 * elevFactor, 0, 0, TAU);
  ctx.fill();

  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  drawParcelBox(ctx, p.size);
  ctx.restore();
}

const ROAD_DROP_X_RATIOS = [0.16, 0.33, 0.5, 0.67, 0.84];

/**
 * Draw IconScout-inspired standing kick-scooter courier aligned cleanly to the
 * mountain slope tangent `theta`.
 */
function drawKickScooterCourier(ctx, cx, cy, theta, sc, wheelRot, t, bagParcel) {
  // Subtle periodic kick-push gait (glides smoothly, kicks every ~1.6s)
  const kickWave = Math.sin(t * 3.8);
  const kickAmt = kickWave > 0.25 ? Math.sin(((kickWave - 0.25) / 0.75) * Math.PI * 0.5) : 0;
  const bob = -kickAmt * 1.4 + Math.sin(t * 10) * 0.6;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(theta);
  ctx.scale(sc, sc);

  // Long soft ground shadow beneath both kick-scooter wheels
  ctx.fillStyle = "rgba(30, 34, 43, 0.15)";
  ctx.beginPath();
  ctx.ellipse(3, 1.2, 54, 3.8, 0, 0, TAU);
  ctx.fill();

  // Subtle horizontal air streaks trailing behind rider
  const streakAlpha = 0.52 + 0.24 * Math.sin(t * 8.5);
  ctx.strokeStyle = `rgba(255, 255, 255, ${streakAlpha})`;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-64, -22);
  ctx.lineTo(-98, -22);
  ctx.moveTo(-58, -74);
  ctx.lineTo(-86, -74);
  ctx.stroke();

  // Rear wheel (-32, -16) & Front wheel (+36, -16), radius 16 -> both rest on y = 0
  drawKickWheel(ctx, -32, -16, 16, wheelRot);
  drawKickWheel(ctx, 36, -16, 16, wheelRot);

  // Dark curved rear and front wheel fenders
  ctx.strokeStyle = "#23252C";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(-32, -16, 19.5, -Math.PI * 0.86, -Math.PI * 0.16);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(36, -16, 19.5, -Math.PI * 0.84, -Math.PI * 0.16);
  ctx.stroke();

  ctx.translate(0, bob);

  // ── RED & BLACK KICK SCOOTER CHASSIS ──
  // Front fork leg holding front axle
  ctx.strokeStyle = "#23252C";
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(36, -16);
  ctx.lineTo(31, -34);
  ctx.stroke();

  // Sleek red low deck + rear dropout + angled lower downtube
  ctx.fillStyle = C.red;
  ctx.beginPath();
  ctx.moveTo(-34, -14);
  ctx.lineTo(-32, -18);
  ctx.lineTo(24, -18);
  ctx.lineTo(33, -44);
  ctx.lineTo(27, -45);
  ctx.lineTo(19, -22);
  ctx.lineTo(-20, -21);
  ctx.lineTo(-24, -12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = C.red;
  ctx.beginPath();
  ctx.roundRect(-34, -17, 60, 6.5, 3);
  ctx.fill();

  // Black non-slip deck grip strip
  ctx.fillStyle = "#1E2026";
  ctx.fillRect(-19, -18.5, 39, 2.5);

  // Black mid handlebar column angled cleanly back toward rider
  ctx.strokeStyle = "#23252C";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(30, -43);
  ctx.lineTo(23, -75);
  ctx.stroke();

  // Red upper steering tube + clamp collar + black handlebar grip
  ctx.strokeStyle = C.red;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(23, -75);
  ctx.lineTo(18, -104);
  ctx.stroke();

  ctx.fillStyle = "#1E2026";
  ctx.beginPath();
  ctx.roundRect(20, -78, 6, 4.5, 1.5);
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(14, -106.5, 10, 4.5, 2.2);
  ctx.fill();

  // ── COURIER KICKING BACK LEG (pushes naturally against mountain road!) ──
  const kickKneeX = lerp(-6, -15, kickAmt);
  const kickKneeY = lerp(-37, -34, kickAmt);
  const kickFootX = lerp(-4, -26, kickAmt);
  const kickFootY = lerp(-20, -5, kickAmt);

  ctx.strokeStyle = C.denimShade;
  ctx.lineWidth = 8.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-7, -56);
  ctx.lineTo(kickKneeX, kickKneeY);
  ctx.lineTo(kickFootX, kickFootY);
  ctx.stroke();

  ctx.save();
  ctx.translate(kickFootX + 2, kickFootY + 1);
  ctx.rotate(kickAmt * 0.45);
  ctx.fillStyle = "#1E2026";
  ctx.beginPath();
  ctx.ellipse(2, 0, 6, 2.6, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // ── PARCEL PERCHED IN TOP OF DELIVERY BACKPACK (wobbles right before falling!) ──
  if (bagParcel.show) {
    ctx.save();
    ctx.translate(-33, -104);
    ctx.rotate(bagParcel.wobble);
    ctx.scale(bagParcel.scale, bagParcel.scale);
    drawParcelBox(ctx, 18);
    ctx.restore();
  }

  // ── AMBER-ORANGE SLANTED DELIVERY BACKPACK ──
  // Open-top rear volume + shaded side gusset
  ctx.fillStyle = C.bagShade;
  ctx.beginPath();
  ctx.moveTo(-43, -61);
  ctx.quadraticCurveTo(-51, -61, -49, -70);
  ctx.lineTo(-42, -97);
  ctx.quadraticCurveTo(-40, -104, -32, -104);
  ctx.lineTo(-22, -104);
  ctx.lineTo(-22, -61);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = C.bagGold;
  ctx.beginPath();
  ctx.moveTo(-46, -61);
  ctx.quadraticCurveTo(-53, -61, -51, -70);
  ctx.lineTo(-44, -97);
  ctx.quadraticCurveTo(-42, -104, -34, -104);
  ctx.lineTo(-26, -104);
  ctx.lineTo(-29, -61);
  ctx.closePath();
  ctx.fill();

  // Backpack lid accent stripe
  ctx.fillStyle = C.red;
  ctx.fillRect(-46, -86, 17, 4.5);

  // ── STANDING LEG PLANTED ON SCOOTER DECK ──
  const frontKneeX = lerp(-7, -3, kickAmt);
  ctx.strokeStyle = C.denim;
  ctx.lineWidth = 8.6;
  ctx.beginPath();
  ctx.moveTo(-10, -56);
  ctx.lineTo(frontKneeX, -38);
  ctx.lineTo(-6, -20);
  ctx.stroke();

  ctx.fillStyle = "#1E2026";
  ctx.beginPath();
  ctx.ellipse(-3, -19, 6.4, 2.7, 0, 0, TAU);
  ctx.fill();

  // ── TEAL COURIER TORSO & BACKPACK SHOULDER STRAP ──
  ctx.fillStyle = C.tealShirt;
  ctx.beginPath();
  ctx.moveTo(-18, -56);
  ctx.lineTo(-17, -96);
  ctx.lineTo(-2, -96);
  ctx.lineTo(-1, -56);
  ctx.closePath();
  ctx.fill();

  // Small subtle shirt shading
  ctx.fillStyle = C.tealShade;
  ctx.fillRect(-5, -96, 3.5, 40);

  // Diagonal backpack strap across torso
  ctx.strokeStyle = C.bagShade;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, -95);
  ctx.lineTo(-24, -67);
  ctx.stroke();

  // ── NECK, HEAD, SURGICAL MASK & YELLOW CAP ──
  ctx.fillStyle = C.skin;
  ctx.fillRect(-10, -103, 7, 8);

  // Black hair curling beneath cap
  ctx.fillStyle = "#1A1B20";
  ctx.beginPath();
  ctx.arc(-7, -112, 10.5, Math.PI * 0.55, Math.PI * 2.02);
  ctx.closePath();
  ctx.fill();

  // Forehead curls peeking above visor line
  ctx.beginPath();
  ctx.arc(-2, -116, 3.2, 0, TAU);
  ctx.arc(2.5, -116.5, 2.8, 0, TAU);
  ctx.fill();

  // Face oval
  ctx.fillStyle = C.skin;
  ctx.beginPath();
  ctx.ellipse(-4.5, -110.5, 8.8, 9.2, 0, 0, TAU);
  ctx.fill();

  // Small ear on left cheek
  ctx.beginPath();
  ctx.arc(-13, -110, 2.6, 0, TAU);
  ctx.fill();

  // Signature light-teal mask from reference courier
  ctx.fillStyle = C.maskTeal;
  ctx.beginPath();
  ctx.moveTo(-10, -111);
  ctx.lineTo(4.2, -110.5);
  ctx.quadraticCurveTo(3.8, -102.5, -4, -101.8);
  ctx.quadraticCurveTo(-10.5, -102, -10, -111);
  ctx.closePath();
  ctx.fill();

  // Yellow courier baseball cap + brim pointing forward
  ctx.fillStyle = C.capYellow;
  ctx.beginPath();
  ctx.arc(-6.5, -116.5, 11.2, Math.PI * 0.96, Math.PI * 2.02);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-16, -117.5);
  ctx.quadraticCurveTo(1, -120, 12, -115.5);
  ctx.quadraticCurveTo(3, -113.5, -16, -115.5);
  ctx.closePath();
  ctx.fill();

  // ── FRONT ARM & SHORT SLEEVE GRIPPING HANDLEBAR ──
  ctx.fillStyle = C.tealShade;
  ctx.beginPath();
  ctx.roundRect(-14, -95, 10, 9.5, 4);
  ctx.fill();

  ctx.strokeStyle = C.skin;
  ctx.lineWidth = 5.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-9, -89);
  ctx.lineTo(1, -93);
  ctx.lineTo(17, -104);
  ctx.stroke();

  // Closed hand on handlebar grip
  ctx.fillStyle = C.skin;
  ctx.beginPath();
  ctx.arc(18, -104.5, 3.2, 0, TAU);
  ctx.fill();

  ctx.restore();
}

export default function ParticleBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let raf = 0;
    let last = performance.now();
    let t = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = 1;

    let progress = 0.08;
    let wheelRot = 0;
    let bgCanvas = null;
    let hillCanvas = null;

    // Landmark location pin hopping cleanly between stationary skyline buildings
    let landmarkSeqIdx = 0;
    let fromTowerIdx = LANDMARK_SEQUENCE[0];
    let toTowerIdx = LANDMARK_SEQUENCE[0];
    let pinHopProgress = 1;
    let pinLandPulse = 0;
    let landmarkHopTimer = 0.65;

    // Parcels falling directly from the courier's bag onto 5 distinct spots along the road
    const roadParcels = [];
    const impactPuffs = [];
    let nextBagDropIdx = 0;
    let bagRestockTimer = 0;

    // Gentle mountain curve spanning viewport width
    const getHillY = (x) => {
      const baseEdge = h * 0.91;
      const peakRise = clamp(h * 0.17, 72, 160);
      const u = clamp((x + w * 0.12) / (w * 1.24), 0, 1);
      return baseEdge - peakRise * Math.pow(Math.sin(u * Math.PI), 1.45);
    };

    const clouds = [
      { xr: 0.25, yr: 0.44, sc: 0.85, speed: 6 },
      { xr: 0.62, yr: 0.36, sc: 1.05, speed: 4.5 },
      { xr: 0.85, yr: 0.48, sc: 0.72, speed: 7.5 },
    ];

    const rebuildStatic = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      bgCanvas = document.createElement("canvas");
      bgCanvas.width = canvas.width;
      bgCanvas.height = canvas.height;
      const bgCtx = bgCanvas.getContext("2d");
      if (bgCtx) {
        bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawStaticSkyAndRidge(bgCtx, w, h);
      }

      hillCanvas = document.createElement("canvas");
      hillCanvas.width = canvas.width;
      hillCanvas.height = canvas.height;
      const hillCtx = hillCanvas.getContext("2d");
      if (hillCtx) {
        hillCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawStaticMountainHill(hillCtx, w, h, getHillY);
      }
    };

    const CROSS_DURATION = 7.4;

    const advanceLandmarkHop = () => {
      landmarkSeqIdx = (landmarkSeqIdx + 1) % LANDMARK_SEQUENCE.length;
      fromTowerIdx = toTowerIdx;
      toTowerIdx = LANDMARK_SEQUENCE[landmarkSeqIdx];
      pinHopProgress = 0;
      pinLandPulse = 0;
    };

    const spawnParcelFromBag = (scootyX, scootyY, theta, linearSpeed, sc) => {
      const kickWave = Math.sin(t * 3.8);
      const kickAmt = kickWave > 0.25 ? Math.sin(((kickWave - 0.25) / 0.75) * Math.PI * 0.5) : 0;
      const bob = -kickAmt * 1.4 + Math.sin(t * 10) * 0.6;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const lx = -33 * sc;
      const ly = (-104 + bob) * sc;
      const spawnX = scootyX + lx * cosT - ly * sinT;
      const spawnY = scootyY + lx * sinT + ly * cosT;

      roadParcels.push({
        x: spawnX,
        y: spawnY,
        vx: linearSpeed * 0.14,
        vy: -28 * sc,
        angle: theta - 0.12,
        rotSpeed: -4.1,
        size: 18 * sc,
        bounces: 0,
        restTimer: 0,
        alpha: 1,
      });
      if (roadParcels.length > 5) roadParcels.shift();
      bagRestockTimer = 0.42;
    };

    const renderFrame = (dt) => {
      if (bgCanvas) {
        ctx.drawImage(bgCanvas, 0, 0, w, h);
      } else {
        ctx.fillStyle = C.sky;
        ctx.fillRect(0, 0, w, h);
      }

      const sc = clamp(Math.min(w, h) / 680, 0.62, 1.16);
      const span = w + 240 * sc;
      const linearSpeed = span / CROSS_DURATION;

      // Gentle drifting clouds in off-white sky (buildings & road remain fixed)
      for (const cl of clouds) {
        const cx = ((w * cl.xr + t * cl.speed) % (w + 160)) - 80;
        drawCloud(ctx, cx, h * cl.yr, cl.sc * sc);
      }

      // Advance only the landmark location pin hopping cleanly between buildings
      if (!reduce) {
        landmarkHopTimer -= dt;
        if (landmarkHopTimer <= 0) {
          advanceLandmarkHop();
          landmarkHopTimer = 2.15;
        }
        if (pinHopProgress < 1) {
          pinHopProgress = Math.min(1, pinHopProgress + dt / 0.48);
          if (pinHopProgress >= 1) pinLandPulse = 0.001;
        }
        if (pinLandPulse > 0 && pinLandPulse < 1) {
          pinLandPulse = Math.min(1, pinLandPulse + dt / 0.55);
          if (pinLandPulse >= 1) pinLandPulse = 0;
        }
      }

      // Draw moving NORO landmark location pin aligned over target building
      const fromAnchor = getTowerAnchor(fromTowerIdx, w, h, sc);
      const toAnchor = getTowerAnchor(toTowerIdx, w, h, sc);
      const hopU = pinHopProgress;
      const easedHop = hopU < 0.5 ? 4 * hopU * hopU * hopU : 1 - Math.pow(-2 * hopU + 2, 3) / 2;
      const hopArcLift = Math.sin(hopU * Math.PI) * 30 * sc;
      const pinX = lerp(fromAnchor.x, toAnchor.x, easedHop);
      const pinY = lerp(fromAnchor.pinY, toAnchor.pinY, easedHop) - hopArcLift;
      drawLocationPin(ctx, pinX, pinY, sc * 0.92, t, toAnchor.phase, pinLandPulse);

      if (hillCanvas) {
        ctx.drawImage(hillCanvas, 0, 0, w, h);
      }

      // Advance kick-scooter horizontally across static mountain curve & compute two-wheel fit
      const nextProgress = (progress + dt / CROSS_DURATION) % 1;
      if (nextProgress < progress) {
        nextBagDropIdx = 0;
      }
      progress = nextProgress;
      const scootyX = lerp(-120 * sc, w + 120 * sc, progress);

      const rearX = scootyX - 32 * sc;
      const frontX = scootyX + 36 * sc;
      const yR = getHillY(rearX);
      const yF = getHillY(frontX);
      const scootyY = (yR + yF) * 0.5 + 1.5; // +1.5px nestles tyres crisply into road surface
      const theta = Math.atan2(yF - yR, frontX - rearX);

      wheelRot += (linearSpeed * dt) / (16 * sc);

      if (bagRestockTimer > 0) {
        bagRestockTimer = Math.max(0, bagRestockTimer - dt);
      }

      const targetStopX =
        nextBagDropIdx < ROAD_DROP_X_RATIOS.length ? w * ROAD_DROP_X_RATIOS[nextBagDropIdx] : Infinity;

      if (!reduce && nextBagDropIdx < ROAD_DROP_X_RATIOS.length && scootyX >= targetStopX) {
        spawnParcelFromBag(scootyX, scootyY, theta, linearSpeed, sc);
        nextBagDropIdx += 1;
      }

      const distToStop = targetStopX - scootyX;
      const preWobbleWindow = linearSpeed * 0.36;
      const wobblePhase =
        !reduce && bagRestockTimer <= 0 && distToStop > 0 && distToStop < preWobbleWindow
          ? (1 - distToStop / preWobbleWindow) * Math.sin(t * 34) * 0.24
          : 0;

      const bagParcel = {
        show: bagRestockTimer <= 0.12,
        wobble: wobblePhase,
        scale: bagRestockTimer <= 0.12 ? clamp(1 - bagRestockTimer / 0.12, 0.2, 1) : 0,
      };

      // Update & draw parcels that fell from the courier's bag along the curved road
      const roadGravity = 680 * sc;
      for (let i = roadParcels.length - 1; i >= 0; i--) {
        const p = roadParcels[i];
        const half = p.size * 0.5;
        const slope = (getHillY(p.x + 8) - getHillY(p.x - 8)) / 16;
        const slopeAngle = Math.atan(slope);

        if (p.bounces < 2) {
          p.vy += roadGravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.angle += p.rotSpeed * dt;

          const newGroundY = getHillY(p.x);
          if (p.y + half >= newGroundY) {
            p.y = newGroundY - half;
            p.bounces += 1;
            p.vy = -Math.max(Math.abs(p.vy) * 0.44, 52 * sc);
            p.vx = p.vx * 0.65 + slope * 110 * sc;
            p.rotSpeed = -p.rotSpeed * 0.5;

            for (let k = -1; k <= 1; k += 2) {
              impactPuffs.push({
                x: p.x + k * 5 * sc,
                y: newGroundY - 2,
                vx: k * (24 + Math.random() * 14) * sc,
                vy: -(16 + Math.random() * 14) * sc,
                r: 2.8 * sc,
                alpha: 0.6,
              });
            }
          }
        } else {
          p.vx *= Math.exp(-4.5 * dt);
          p.x += p.vx * dt;
          const restGroundY = getHillY(p.x);
          p.y = restGroundY - half;
          p.angle = lerp(p.angle, slopeAngle, Math.min(1, dt * 10));
          p.restTimer += dt;
          if (p.restTimer > 2.2) {
            p.alpha -= dt * 1.6;
          }
        }

        if (p.alpha <= 0.02 || p.x < -80 || p.x > w + 80) {
          roadParcels.splice(i, 1);
          continue;
        }
        drawRoadParcel(ctx, p, getHillY(p.x), sc);
      }

      for (let i = impactPuffs.length - 1; i >= 0; i--) {
        const pf = impactPuffs[i];
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        pf.r += 16 * sc * dt;
        pf.alpha -= 1.8 * dt;
        if (pf.alpha <= 0.02) {
          impactPuffs.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(180, 185, 196, ${pf.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pf.x, pf.y, pf.r, 0, TAU);
        ctx.fill();
      }

      drawKickScooterCourier(ctx, scootyX, scootyY, theta, sc, wheelRot, t, bagParcel);
    };

    rebuildStatic();

    if (!reduce) {
      const loop = (now) => {
        const dt = Math.min((now - last) / 1000, 0.035);
        last = now;
        t += dt;
        renderFrame(dt);
        raf = requestAnimationFrame(loop);
      };
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else {
      progress = 0.25;
      const sc = clamp(Math.min(w, h) / 680, 0.62, 1.16);
      for (const rx of ROAD_DROP_X_RATIOS) {
        const x = w * rx;
        const groundY = getHillY(x);
        const size = 17 * sc;
        roadParcels.push({
          x,
          y: groundY - size * 0.5,
          vx: 0,
          vy: 0,
          angle: 0,
          size,
          bounces: 2,
          restTimer: 0,
          alpha: 1,
        });
      }
      renderFrame(0);
    }

    let resizeTimer;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        rebuildStatic();
        if (reduce) renderFrame(0);
      }, 80);
    };

    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="particle-bg"
        aria-hidden="true"
        style={{ background: C.sky }}
      />
      <img
        src={noroScooterEmblemImg}
        alt=""
        aria-hidden="true"
        className="particle-corner-emblem"
      />
    </>
  );
}
