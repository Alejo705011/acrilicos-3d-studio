/* =========================================================
   Acrílicos 3D Studio — Interactive 3D Acrylic Letters Spotlight
   - Deep black base (#070708)
   - Dense non-word uppercase letters & numbers in real 3D perspective
   - Dark beveled acrylic look (4%–8% idle opacity for 100% legibility)
   - Smooth lerped warm gold spotlight (#FDD701) revealing beveled edges
   - Offscreen pre-rendered layers -> locked 60 FPS with minimal CPU
   - Responsive resize + slow subtle automatic light pulse on touch/mobile
   ========================================================= */

(() => {
  const canvas = document.getElementById("bgLetters3D");
  if (!canvas) return;

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouchDevice =
    window.matchMedia("(hover: none), (pointer: coarse)").matches ||
    "ontouchstart" in window;

  // Heavy consonant + digit pool so dense rows never form accidental readable words
  const CONSONANTS = "BCDFGHJKLMNPQRSTVWXZ";
  const SPARSE_VOWELS = "AEIOU";
  const DIGITS = "23456789";

  const CONFIG = {
    bgHex: "#070708",
    spotlightHex: "#FDD701",
    lerpFactor: 0.085,        // Smooth fluid cursor lag
    spotlightRadius: 310,     // Main warm gold reveal radius
    coreRadius: 155,          // Inner specular acrylic highlight radius
    mobilePulseSpeed: 0.00032 // Very slow, subtle ambient sweep on mobile/idle
  };

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let isPageHidden = false;

  // Offscreen pre-rendered layers (computed only on init & resize)
  let baseCanvas = null;      // Idle dark acrylic letters (4%–8% opacity)
  let litCanvas = null;       // Warm gold beveled acrylic letters (#FDD701)
  let specCanvas = null;      // Crisp specular acrylic rim highlights
  let maskCanvas = null;      // Reusable offscreen buffer for spotlight masking
  let maskCtx = null;

  const pointer = {
    x: window.innerWidth * 0.42,
    y: window.innerHeight * 0.48,
    tx: window.innerWidth * 0.42,
    ty: window.innerHeight * 0.48,
    hasMoved: false,
    lastMoveAt: 0,
    intensity: isTouchDevice ? 0.52 : 0.0,
    targetIntensity: isTouchDevice ? 0.52 : 0.0
  };

  // Deterministic PRNG so grid stays visually stable
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Generate dense random char avoiding consecutive duplicates or readable vowel runs
  function pickNonWordChar(rand, prevChar, prevPrevChar) {
    const isPrevVowel = SPARSE_VOWELS.includes(prevChar);
    const r = rand();
    let ch = "X";

    if (r < 0.08) {
      ch = DIGITS[Math.floor(rand() * DIGITS.length)];
    } else if (!isPrevVowel && r < 0.22) {
      ch = SPARSE_VOWELS[Math.floor(rand() * SPARSE_VOWELS.length)];
    } else {
      ch = CONSONANTS[Math.floor(rand() * CONSONANTS.length)];
    }

    if (ch === prevChar || ch === prevPrevChar) {
      ch = CONSONANTS[(CONSONANTS.indexOf(ch) + 5 + Math.floor(rand() * 7)) % CONSONANTS.length];
    }
    return ch;
  }

  // Real 3D camera projection onto an angled architectural plane
  function makeProjector(w, h) {
    const focal = Math.max(w, h) * 0.88;
    const pitch = 0.84;   // ~48 deg architectural tilt (depth receding upward)
    const roll = 0.22;    // ~12.6 deg subtle diagonal slant like the reference
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const cosR = Math.cos(roll);
    const sinR = Math.sin(roll);

    const camDist = focal * 1.18;
    const cx = w * 0.5;
    const cy = h * 0.54;

    return (u, v, zLift = 0) => {
      // Plane coordinates rotated gently in 2D first
      const rx = u * cosR - v * sinR;
      const ry = u * sinR + v * cosR;

      // Tilt plane into 3D space (v < 0 goes deeper away from camera; v > 0 comes closer)
      const x3 = rx;
      const y3 = ry * cosP - zLift * sinP;
      const z3 = camDist - ry * sinP - zLift * cosP;

      if (z3 <= 80) return null;
      const scale = focal / z3;
      return {
        x: cx + x3 * scale,
        y: cy + y3 * scale,
        scale,
        z: z3
      };
    };
  }

  function createLayerCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    return c;
  }

  function rebuildLayers() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    baseCanvas = createLayerCanvas(width, height);
    litCanvas = createLayerCanvas(width, height);
    specCanvas = createLayerCanvas(width, height);
    maskCanvas = createLayerCanvas(width, height);

    const baseCtx = baseCanvas.getContext("2d");
    const litCtx = litCanvas.getContext("2d");
    const specCtx = specCanvas.getContext("2d");
    maskCtx = maskCanvas.getContext("2d");

    baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    litCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    specCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fill base layer with deep #070708
    baseCtx.fillStyle = CONFIG.bgHex;
    baseCtx.fillRect(0, 0, width, height);

    const project = makeProjector(width, height);
    const rand = mulberry32(3032026);

    // Tight, dense letter soup spacing (almost touching like the reference)
    const stepU = width < 768 ? 42 : 48;
    const stepV = width < 768 ? 44 : 50;
    const cols = Math.ceil((Math.max(width, height) * 2.6) / stepU);
    const rows = Math.ceil((Math.max(width, height) * 2.7) / stepV);
    const halfCols = Math.ceil(cols / 2);
    const halfRows = Math.ceil(rows / 2);

    const glyphFont = '700 54px "Space Grotesk", "Montserrat", system-ui, sans-serif';
    [baseCtx, litCtx, specCtx].forEach((c) => {
      c.font = glyphFont;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineJoin = "round";
    });

    // Draw back-to-front (far rows at top -> near rows at bottom) for true 3D overlap
    for (let r = -halfRows - 8; r <= halfRows + 6; r++) {
      let prev1 = "";
      let prev2 = "";
      const v = r * stepV;

      for (let c = -halfCols - 4; c <= halfCols + 4; c++) {
        const ch = pickNonWordChar(rand, prev1, prev2);
        prev2 = prev1;
        prev1 = ch;

        const u = c * stepU;
        const p0 = project(u, v, 0);
        if (!p0) continue;

        // Cull off-screen cells with generous margin
        const margin = 95 * p0.scale;
        if (
          p0.x < -margin ||
          p0.x > width + margin ||
          p0.y < -margin ||
          p0.y > height + margin
        ) {
          continue;
        }

        // Compute exact local perspective affine matrix from projected tangent vectors
        const px = project(u + stepU, v, 0);
        const py = project(u, v + stepV, 0);
        if (!px || !py) continue;

        const mA = (px.x - p0.x) / stepU;
        const mB = (px.y - p0.y) / stepU;
        const mC = (py.x - p0.x) / stepV;
        const mD = (py.y - p0.y) / stepV;

        // Depth fade so distant upper horizon fades naturally into #070708
        const depthNorm = Math.max(0.18, Math.min(1, (p0.scale - 0.32) / 0.88));
        const depthShift = 3.8 * p0.scale; // Acrylic thickness in screen pixels

        // --- LAYER 1: IDLE DARK ACRYLIC (4% to 8% visibility) ---
        baseCtx.save();
        baseCtx.transform(mA, mB, mC, mD, p0.x, p0.y);
        // Subtle extruded shadow
        baseCtx.fillStyle = `rgba(0, 0, 0, ${(0.35 * depthNorm).toFixed(3)})`;
        baseCtx.fillText(ch, 0, 3.2);
        // Dark acrylic body
        baseCtx.fillStyle = `rgba(255, 255, 255, ${(0.018 * depthNorm).toFixed(4)})`;
        baseCtx.fillText(ch, 0, 0);
        // Subtle acrylic bevel contour (between 4% and 7.5% alpha)
        baseCtx.strokeStyle = `rgba(255, 255, 255, ${(0.068 * depthNorm).toFixed(4)})`;
        baseCtx.lineWidth = 1.25;
        baseCtx.strokeText(ch, 0, 0);
        baseCtx.restore();

        // --- LAYER 2: LIT ACRYLIC BEVEL & 3D EXTRUSION (#FDD701) ---
        litCtx.save();
        // Extrusion walls (3 subtle stacked slices for tactile acrylic thickness)
        for (let s = 3; s >= 1; s--) {
          const offset = (s / 3) * depthShift;
          litCtx.save();
          litCtx.transform(mA, mB, mC, mD, p0.x, p0.y + offset);
          litCtx.fillStyle = s === 3
            ? `rgba(18, 12, 2, ${(0.88 * depthNorm).toFixed(3)})`
            : `rgba(115, 78, 8, ${(0.42 * depthNorm).toFixed(3)})`;
          litCtx.fillText(ch, 0, 0);
          litCtx.strokeStyle = `rgba(185, 132, 12, ${(0.32 * depthNorm).toFixed(3)})`;
          litCtx.lineWidth = 1.3;
          litCtx.strokeText(ch, 0, 0);
          litCtx.restore();
        }

        // Top acrylic smoked-glass face
        litCtx.transform(mA, mB, mC, mD, p0.x, p0.y);
        litCtx.fillStyle = `rgba(28, 22, 8, ${(0.72 * depthNorm).toFixed(3)})`;
        litCtx.fillText(ch, 0, 0);

        // Warm gold acrylic bevel outline (#FDD701)
        litCtx.strokeStyle = `rgba(253, 215, 1, ${(0.76 * depthNorm).toFixed(3)})`;
        litCtx.lineWidth = 1.85;
        litCtx.strokeText(ch, 0, 0);
        litCtx.restore();

        // --- LAYER 3: CRISP SPECULAR GLASS RIM (inner core highlight) ---
        specCtx.save();
        specCtx.transform(mA, mB, mC, mD, p0.x - 0.6 * p0.scale, p0.y - 0.8 * p0.scale);
        specCtx.strokeStyle = `rgba(255, 245, 185, ${(0.92 * depthNorm).toFixed(3)})`;
        specCtx.lineWidth = 1.25;
        specCtx.strokeText(ch, 0, 0);
        // Subtle glossy sheen inside acrylic letter face
        specCtx.fillStyle = `rgba(253, 215, 1, ${(0.18 * depthNorm).toFixed(3)})`;
        specCtx.fillText(ch, 0, 0);
        specCtx.restore();
      }
    }
  }

  function render(now) {
    if (isPageHidden) {
      rafId = null;
      return;
    }

    // Mobile / idle gentle automatic light pulse
    const idleMs = now - pointer.lastMoveAt;
    if (isTouchDevice || (!pointer.hasMoved && !reducedMotion) || idleMs > 5500) {
      const t = now * CONFIG.mobilePulseSpeed;
      pointer.tx = width * (0.5 + Math.sin(t) * 0.28);
      pointer.ty = height * (0.46 + Math.cos(t * 0.78) * 0.2);
      // Gentle breathing intensity on mobile or idle desktop
      const pulse = 0.42 + (Math.sin(t * 1.6) + 1) * 0.14;
      pointer.targetIntensity = reducedMotion ? 0.35 : pulse;
    } else {
      pointer.targetIntensity = 1.0;
    }

    // Smooth fluid lerp tracking
    pointer.x += (pointer.tx - pointer.x) * CONFIG.lerpFactor;
    pointer.y += (pointer.ty - pointer.y) * CONFIG.lerpFactor;
    pointer.intensity += (pointer.targetIntensity - pointer.intensity) * 0.06;

    // 1. Draw pre-rendered dark acrylic base layer (#070708 + 4–8% letters)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(baseCanvas, 0, 0);

    const px = pointer.x * dpr;
    const py = pointer.y * dpr;
    const rOuter = CONFIG.spotlightRadius * dpr;
    const rCore = CONFIG.coreRadius * dpr;
    const inten = pointer.intensity;

    if (inten > 0.01) {
      // 2. Soft warm golden floor glow beneath the illuminated acrylic letters
      const floorGrad = ctx.createRadialGradient(px, py, rCore * 0.05, px, py, rOuter * 1.08);
      floorGrad.addColorStop(0, `rgba(253, 215, 1, ${(0.22 * inten).toFixed(3)})`);
      floorGrad.addColorStop(0.35, `rgba(253, 185, 10, ${(0.11 * inten).toFixed(3)})`);
      floorGrad.addColorStop(0.7, `rgba(180, 115, 0, ${(0.035 * inten).toFixed(3)})`);
      floorGrad.addColorStop(1, "rgba(7, 7, 8, 0)");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 3. Mask & composite lit gold beveled acrylic letters inside spotlight radius
      maskCtx.setTransform(1, 0, 0, 1, 0, 0);
      maskCtx.globalCompositeOperation = "source-over";
      maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      maskCtx.drawImage(litCanvas, 0, 0);

      maskCtx.globalCompositeOperation = "destination-in";
      const litMask = maskCtx.createRadialGradient(px, py, rCore * 0.1, px, py, rOuter);
      litMask.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * inten).toFixed(3)})`);
      litMask.addColorStop(0.45, `rgba(255, 255, 255, ${(0.52 * inten).toFixed(3)})`);
      litMask.addColorStop(0.78, `rgba(255, 255, 255, ${(0.14 * inten).toFixed(3)})`);
      litMask.addColorStop(1, "rgba(255, 255, 255, 0)");
      maskCtx.fillStyle = litMask;
      maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);

      ctx.drawImage(maskCanvas, 0, 0);

      // 4. Mask & composite crisp specular rim highlights right under the cursor focus
      maskCtx.globalCompositeOperation = "source-over";
      maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      maskCtx.drawImage(specCanvas, 0, 0);

      maskCtx.globalCompositeOperation = "destination-in";
      const specMask = maskCtx.createRadialGradient(px, py, 0, px, py, rCore);
      specMask.addColorStop(0, `rgba(255, 255, 255, ${(0.9 * inten).toFixed(3)})`);
      specMask.addColorStop(0.55, `rgba(255, 255, 255, ${(0.34 * inten).toFixed(3)})`);
      specMask.addColorStop(1, "rgba(255, 255, 255, 0)");
      maskCtx.fillStyle = specMask;
      maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(maskCanvas, 0, 0);
      ctx.restore();
    }

    // 5. Built-in subtle dark edge vignette + slight horizon depth fade
    const vigGrad = ctx.createRadialGradient(
      canvas.width * 0.5,
      canvas.height * 0.52,
      Math.min(canvas.width, canvas.height) * 0.22,
      canvas.width * 0.5,
      canvas.height * 0.5,
      Math.max(canvas.width, canvas.height) * 0.78
    );
    vigGrad.addColorStop(0, "rgba(7, 7, 8, 0.08)");
    vigGrad.addColorStop(0.65, "rgba(7, 7, 8, 0.42)");
    vigGrad.addColorStop(1, "rgba(7, 7, 8, 0.88)");
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(render);
    }
  }

  // Pointer tracking (desktop)
  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.hasMoved = true;
      pointer.lastMoveAt = performance.now();
    },
    { passive: true }
  );

  window.addEventListener("mouseleave", () => {
    pointer.hasMoved = false;
  });

  // Responsive recalculation on resize
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      rebuildLayers();
      if (reducedMotion) render(performance.now());
    }, 140);
  });

  // Pause animation when tab is hidden to save CPU/battery
  document.addEventListener("visibilitychange", () => {
    isPageHidden = document.hidden;
    if (!isPageHidden && !rafId && !reducedMotion) {
      rafId = window.requestAnimationFrame(render);
    }
  });

  // Wait briefly for display font if available, then build & start
  const start = () => {
    rebuildLayers();
    if (reducedMotion) {
      render(performance.now());
    } else {
      rafId = window.requestAnimationFrame(render);
    }
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start).catch(start);
  } else {
    start();
  }
})();
