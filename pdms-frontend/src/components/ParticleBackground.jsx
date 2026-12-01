import { useEffect, useRef } from "react";

/**
 * NORO — Minimalist Mountain Skyline & Scooty Delivery Backdrop
 * ─────────────────────────────────────────────────────────────────────────────
 * Inspired by clean modern vector UI scenes:
 *  • Light off-white sky (#FAFAFA) with drifting clouds, pale-grey layered
 *    mountains & skyline silhouettes, and gently bobbing NORO location pins
 *  • Smooth curved mountain road arch spanning across the viewport
 *  • Mountain-hugging kick-scooter courier (red/black frame, amber delivery
 *    pack, yellow cap, active kick-push motion) aligned mathematically to the
 *    mountain tangent (yR, yF, atan2) with parcels wobbling & falling onto
 *    the curved road behind it
 *  • MBE-style NORO DELIVERY mascot pinned cleanly in the top-left corner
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

/**
 * Crimson zooming delivery-scooter emblem pinned in the top-left corner,
 * rendered as clean transparent-cutout vector art matching Pin 706924472750265762.
 */
function drawCornerMascot(ctx, x, y, sc, t) {
  const emblemRed = "#C12127";
  const labelInk = "#1E222B";
  const streakPulse = 0.84 + 0.16 * Math.sin(t * 4.5);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);

  // Tapering aerodynamic speed lines streaming off to the top-left
  ctx.save();
  ctx.fillStyle = emblemRed;
  ctx.globalAlpha = streakPulse;
  const streaks = [
    [[-108, -28], [-2, -62], [-3, -59.5]],
    [[-130, -2], [-22, -32], [-21, -29.2]],
    [[-64, -18], [-20, -28], [-19.5, -26]],
  ];
  for (const pts of streaks) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Tilted wheelie frame (-12.5deg upward right) for box, chassis & wheels
  ctx.save();
  ctx.rotate(-0.218);

  ctx.fillStyle = emblemRed;

  // Detached top cargo box lid bar + main rear delivery crate
  ctx.beginPath();
  ctx.roundRect(-84, -30, 62, 6.5, 1.5);
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(-82, -21, 58, 39, 2);
  ctx.fill();

  // Rear wheel ring (seamlessly tucked under rear tail cowl with clean transparent hub cutout)
  ctx.beginPath();
  ctx.moveTo(-48, 22);
  ctx.lineTo(-42, 46);
  ctx.lineTo(-10, 46);
  ctx.arc(-26, 46, 16.5, 0, TAU, false);
  ctx.arc(-26, 46, 6.5, 0, TAU, true);
  ctx.fill("evenodd");

  // Scooter main body: rear tail, floorboard, front leg-shield, handlebar bulb & fender
  ctx.beginPath();
  ctx.moveTo(-54, 22);
  ctx.quadraticCurveTo(-48, 34, -52, 45);
  ctx.quadraticCurveTo(-24, 46, 8, 45);
  ctx.lineTo(44, 44);
  ctx.quadraticCurveTo(50, 44, 49, 36);
  ctx.quadraticCurveTo(46, 12, 34, -6);
  ctx.quadraticCurveTo(45, -8, 46, -14);
  ctx.quadraticCurveTo(45, -21, 35, -20);
  ctx.lineTo(25, -18);
  ctx.quadraticCurveTo(22, -13, 28, -9);
  ctx.quadraticCurveTo(36, 10, 32, 30);
  ctx.quadraticCurveTo(20, 37, -12, 37);
  ctx.lineTo(-18, 22);
  ctx.closePath();
  ctx.fill();

  // Curved front fender over lifted front wheel
  ctx.beginPath();
  ctx.arc(68, 42, 23.5, -Math.PI * 0.88, -Math.PI * 0.16);
  ctx.arc(68, 42, 18.5, -Math.PI * 0.16, -Math.PI * 0.88, true);
  ctx.closePath();
  ctx.fill();

  // Front wheel ring (clean transparent hub cutout)
  ctx.beginPath();
  ctx.arc(68, 42, 16.5, 0, TAU, false);
  ctx.arc(68, 42, 6.8, 0, TAU, true);
  ctx.fill("evenodd");

  // Subtle rider seat bump + rider legs reaching floorboard cleanly
  ctx.beginPath();
  ctx.moveTo(-22, 22);
  ctx.quadraticCurveTo(-18, 14, -6, 15);
  ctx.lineTo(-2, 24);
  ctx.closePath();
  ctx.fill();

  // Front & back legs inside scooter bay (crisp separation cut from chest/seat)
  ctx.beginPath();
  ctx.moveTo(4, 15);
  ctx.lineTo(20, 14);
  ctx.quadraticCurveTo(24, 14, 24, 20);
  ctx.lineTo(22, 40);
  ctx.lineTo(17, 40);
  ctx.lineTo(17, 21);
  ctx.lineTo(10, 22);
  ctx.lineTo(6, 40);
  ctx.lineTo(1, 40);
  ctx.closePath();
  ctx.fill();

  // Rider torso + windblown coat tails leaning forward cleanly to grip handlebar (30, -16)
  ctx.beginPath();
  ctx.moveTo(-24, 6);
  ctx.quadraticCurveTo(-14, -8, -4, -22);
  ctx.quadraticCurveTo(4, -28, 12, -23);
  ctx.lineTo(20, -18);
  ctx.lineTo(31, -17);
  ctx.quadraticCurveTo(34, -15, 31, -12);
  ctx.lineTo(18, -11);
  ctx.lineTo(6, 12);
  ctx.quadraticCurveTo(-6, 14, -12, 6);
  ctx.quadraticCurveTo(-20, 10, -24, 6);
  ctx.closePath();
  ctx.fill();

  // Sculpted helmeted rider head (clean gap above collar)
  ctx.beginPath();
  ctx.moveTo(4, -30);
  ctx.bezierCurveTo(-4, -44, 0, -64, 18, -64);
  ctx.bezierCurveTo(32, -64, 38, -50, 34, -38);
  ctx.quadraticCurveTo(31, -29, 24, -27);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Crisp subtle NORO DELIVERY caption anchored neatly below emblem
  ctx.fillStyle = labelInk;
  ctx.font = "900 12px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("NORO DELIVERY", 0, 66);

  ctx.restore();
}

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

/** Minimalist orange-red location pin hovering over the skyline/mountain landmarks. */
function drawLocationPin(ctx, x, y, sc, t, phase) {
  const bob = Math.sin(t * 2.4 + phase) * 5 * sc;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(sc, sc);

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

/** Paint soft pale-grey mountain peaks & distant city skyline baked onto static canvas. */
function drawStaticBackdrop(ctx, w, h, hillY) {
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

  // Soft minimalist urban towers & mountain foothills (matching pin light-grey layer)
  const towers = [
    { xr: 0.14, wr: 0.055, hr: 0.24, spire: false },
    { xr: 0.22, wr: 0.045, hr: 0.30, spire: true },
    { xr: 0.33, wr: 0.065, hr: 0.22, spire: false },
    { xr: 0.51, wr: 0.050, hr: 0.34, spire: true },
    { xr: 0.61, wr: 0.060, hr: 0.25, spire: false },
    { xr: 0.72, wr: 0.048, hr: 0.31, spire: true },
    { xr: 0.82, wr: 0.058, hr: 0.23, spire: false },
    { xr: 0.91, wr: 0.046, hr: 0.27, spire: false },
  ];

  for (const tw of towers) {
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

  // Main curved foreground mountain dome along bottom of screen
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

  // Clean smooth road shoulder ribbon running directly along the mountain ridge
  ctx.strokeStyle = C.roadStrip;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-20, hillY(-20) + 1.5);
  for (let x = -10; x <= w + 20; x += 12) {
    ctx.lineTo(x, hillY(x) + 1.5);
  }
  ctx.stroke();

  // Subtle dashed center path inside the mountain crest curve
  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 16]);
  ctx.beginPath();
  ctx.moveTo(-20, hillY(-20) + 14);
  for (let x = -10; x <= w + 20; x += 12) {
    ctx.lineTo(x, hillY(x) + 14);
  }
  ctx.stroke();
  ctx.setLineDash([]);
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

/** Draw a tumbling or bouncing parcel plus its ground contact shadow on the mountain curve. */
function drawFallingParcel(ctx, p, groundY, sc) {
  if (p.alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = p.alpha;

  // Mountain-hugging contact shadow below parcel
  const heightAboveGround = Math.max(0, groundY - (p.y + p.size * 0.5));
  const elevFactor = clamp(1 - heightAboveGround / (110 * sc), 0.16, 1);
  ctx.fillStyle = `rgba(30, 34, 43, ${(0.22 * elevFactor).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(p.x, groundY + 1.5, p.size * 0.65 * elevFactor, 3.2 * elevFactor, 0, 0, TAU);
  ctx.fill();

  // Rotating cardboard box
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  drawParcelBox(ctx, p.size);

  ctx.restore();
}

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

    let progress = 0.14;
    let wheelRot = 0;
    let bgCanvas = null;

    // Active falling/bouncing parcels and tiny dust puffs along the mountain curve
    const fallingParcels = [];
    const impactPuffs = [];
    let dropTimer = 0.85;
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

    const pins = [
      { xr: 0.51, hrOff: -0.36, phase: 0 },
      { xr: 0.72, hrOff: -0.31, phase: 1.8 },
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
        drawStaticBackdrop(bgCtx, w, h, getHillY);
      }
    };

    const CROSS_DURATION = 7.4;

    const renderFrame = (dt) => {
      if (bgCanvas) {
        ctx.drawImage(bgCanvas, 0, 0, w, h);
      } else {
        ctx.fillStyle = C.sky;
        ctx.fillRect(0, 0, w, h);
      }

      const sc = clamp(Math.min(w, h) / 680, 0.62, 1.16);

      // Gentle drifting clouds in off-white sky
      for (const cl of clouds) {
        const cx = ((w * cl.xr + t * cl.speed) % (w + 160)) - 80;
        drawCloud(ctx, cx, h * cl.yr, cl.sc * sc);
      }

      // Bobbing NORO location pins over skyline/mountain landmarks
      for (const pin of pins) {
        drawLocationPin(ctx, w * pin.xr, h * (0.82 + pin.hrOff), sc * 0.9, t, pin.phase);
      }

      // Top-left zooming NORO delivery scooter emblem
      const mascotSc = clamp(Math.min(w, h) / 1080, 0.42, 0.82);
      drawCornerMascot(ctx, 18 + 132 * mascotSc, 20 + 68 * mascotSc, mascotSc, t);

      // Advance kick-scooter horizontally across mountain & compute exact two-wheel surface fit
      progress = (progress + dt / CROSS_DURATION) % 1;
      const span = w + 240 * sc;
      const scootyX = lerp(-120 * sc, w + 120 * sc, progress);

      const rearX = scootyX - 32 * sc;
      const frontX = scootyX + 36 * sc;
      const yR = getHillY(rearX);
      const yF = getHillY(frontX);
      const scootyY = (yR + yF) * 0.5 + 1.5; // +1.5px nestles tyres crisply into road surface
      const theta = Math.atan2(yF - yR, frontX - rearX);

      const linearSpeed = span / CROSS_DURATION;
      wheelRot += (linearSpeed * dt) / (16 * sc);

      // Parcel drop timing & backpack wobble anticipation while riding onscreen
      const canDrop = !reduce && scootyX > 70 * sc && scootyX < w - 100 * sc;
      if (bagRestockTimer > 0) {
        bagRestockTimer = Math.max(0, bagRestockTimer - dt);
      }
      if (canDrop) {
        dropTimer -= dt;
        if (dropTimer <= 0) {
          // Exact world coordinates of the parcel atop the amber delivery backpack
          const kickWave = Math.sin(t * 3.8);
          const kickAmt = kickWave > 0.25 ? Math.sin(((kickWave - 0.25) / 0.75) * Math.PI * 0.5) : 0;
          const bob = -kickAmt * 1.4 + Math.sin(t * 10) * 0.6;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);
          const lx = -33 * sc;
          const ly = (-104 + bob) * sc;
          const spawnX = scootyX + lx * cosT - ly * sinT;
          const spawnY = scootyY + lx * sinT + ly * cosT;

          fallingParcels.push({
            x: spawnX,
            y: spawnY,
            vx: linearSpeed * 0.16, // trails cleanly backward relative to moving scooter
            vy: -95 * sc,
            angle: theta - 0.12,
            rotSpeed: -4.2,
            size: 18 * sc,
            bounces: 0,
            restTimer: 0,
            alpha: 1,
          });
          if (fallingParcels.length > 4) fallingParcels.shift();

          bagRestockTimer = 0.55;
          dropTimer = 1.95;
        }
      }

      const preWobbleWindow = 0.42;
      const wobblePhase =
        canDrop && dropTimer < preWobbleWindow
          ? (1 - dropTimer / preWobbleWindow) * Math.sin(t * 34) * 0.22
          : 0;
      const bagParcel = {
        show: bagRestockTimer <= 0.12,
        wobble: wobblePhase,
        scale: bagRestockTimer <= 0.12 ? clamp(1 - bagRestockTimer / 0.12, 0.2, 1) : 0,
      };

      // Update & draw falling/bouncing parcels along exact mountain curve
      const gravity = 690 * sc;
      for (let i = fallingParcels.length - 1; i >= 0; i--) {
        const p = fallingParcels[i];
        const half = p.size * 0.5;
        const slope = (getHillY(p.x + 8) - getHillY(p.x - 8)) / 16;
        const slopeAngle = Math.atan(slope);

        if (p.bounces < 2) {
          p.vy += gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.angle += p.rotSpeed * dt;

          const newGroundY = getHillY(p.x);
          if (p.y + half >= newGroundY) {
            p.y = newGroundY - half;
            p.bounces += 1;
            p.vy = -Math.max(Math.abs(p.vy) * 0.44, 52 * sc);
            p.vx = p.vx * 0.65 + slope * 115 * sc;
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
          // Settled: slide gently along mountain contour before fading out cleanly
          p.vx *= Math.exp(-4.5 * dt);
          p.x += p.vx * dt;
          const restGroundY = getHillY(p.x);
          p.y = restGroundY - half;
          p.angle = lerp(p.angle, slopeAngle, Math.min(1, dt * 10));
          p.restTimer += dt;
          if (p.restTimer > 1.25) {
            p.alpha -= dt * 1.9;
          }
        }

        if (p.alpha <= 0.02 || p.x < -80 || p.x > w + 80) {
          fallingParcels.splice(i, 1);
          continue;
        }
        drawFallingParcel(ctx, p, getHillY(p.x), sc);
      }

      // Update & draw lightweight ground impact dust puffs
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
    <canvas
      ref={canvasRef}
      className="particle-bg"
      aria-hidden="true"
      style={{ background: C.sky }}
    />
  );
}
