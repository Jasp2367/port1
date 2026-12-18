/* ==========================================================================
   JASPREET SINGH PORTFOLIO — INTERACTIVE MOTION & 3D PLANET ENGINE
   Bulletproof for GitHub Pages:
   - Error-isolated initializers (no single failure can break the page)
   - Vivid Three.js WebGL 3D rotating planet + multi-ring orbit + starfield
   - Automatic backup CDN + zero-dependency Canvas 2D 3D fallback if WebGL/CDN fails
   ========================================================================== */

function safeInit(name, fn) {
  try {
    fn();
  } catch (err) {
    console.warn(`[Portfolio] ${name} skipped:`, err);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  safeInit('CurrentYear', initCurrentYear);
  safeInit('ThemeToggle', initThemeToggle);
  safeInit('StudioBackdrop', initStudioBackdrop);
  safeInit('ScrollProgressAndNavbar', initScrollProgressAndNavbar);
  safeInit('MobileMenu', initMobileMenu);
  safeInit('RevealAndSkillMeters', initRevealAndSkillMeters);
  safeInit('SpotlightAndTiltCards', initSpotlightAndTiltCards);
  safeInit('MagneticButtons', initMagneticButtons);
  safeInit('SkillFilter', initSkillFilter);
  safeInit('DetailModal', initDetailModal);
  safeInit('CopyToClipboard', initCopyToClipboard);
});

/* --------------------------------------------------------------------------
   1. Footer Year
   -------------------------------------------------------------------------- */
function initCurrentYear() {
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

/* --------------------------------------------------------------------------
   1b. Dark / Light Theme Switcher (Moon & Sun Toggle + LocalStorage Sync)
   -------------------------------------------------------------------------- */
function initThemeToggle() {
  const toggleBtn = document.getElementById('theme-switch');
  const root = document.documentElement;
  let transitionTimer = null;

  function getCurrentTheme() {
    return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme, animate = false) {
    const isLight = theme === 'light';

    if (animate) {
      root.classList.add('theme-transitioning');
      clearTimeout(transitionTimer);
      transitionTimer = setTimeout(() => {
        root.classList.remove('theme-transitioning');
      }, 480);
    }

    root.setAttribute('data-theme', theme);

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-checked', String(isLight));
      toggleBtn.setAttribute(
        'aria-label',
        isLight ? 'Switch to dark mode' : 'Switch to light mode'
      );
    }

    try {
      localStorage.setItem('js-studio-theme', theme);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }

    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
  }

  applyTheme(getCurrentTheme(), false);

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const nextTheme = getCurrentTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme, true);
    });
  }
}

/* --------------------------------------------------------------------------
   2. Interactive 3D Rotating Planet & Starfield Backdrop
   Strategy:
   1) If THREE is loaded & WebGL works -> render high-contrast Three.js scene
   2) If THREE failed from primary CDN -> try backup jsDelivr CDN briefly
   3) If WebGL or all CDNs are unavailable -> render matching native 2D Canvas 3D planet
   -------------------------------------------------------------------------- */
function initStudioBackdrop() {
  const canvas = document.getElementById('studio-canvas');
  if (!canvas) return;

  if (typeof THREE !== 'undefined') {
    if (startThreeScene(canvas)) return;
  }

  // Try backup CDN once, otherwise seamlessly start native 2D Canvas 3D engine
  let started = false;
  const fallbackStart = () => {
    if (started) return;
    started = true;
    startCanvas2DPlanetFallback(canvas);
  };

  const backupTimer = setTimeout(fallbackStart, 1800);

  const backupScript = document.createElement('script');
  backupScript.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js';
  backupScript.async = true;
  backupScript.onload = () => {
    clearTimeout(backupTimer);
    if (!started && typeof THREE !== 'undefined') {
      if (startThreeScene(canvas)) {
        started = true;
        return;
      }
    }
    fallbackStart();
  };
  backupScript.onerror = () => {
    clearTimeout(backupTimer);
    fallbackStart();
  };
  document.head.appendChild(backupScript);
}

/* --------------------------------------------------------------------------
   2a. Three.js WebGL 3D Rotating Planet (Vivid Lighting — No Dark Unlit Metal!)
   -------------------------------------------------------------------------- */
function startThreeScene(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    console.warn('[Portfolio] WebGL unavailable, switching to native 2D 3D renderer:', err);
    return false;
  }

  if (!renderer || !renderer.getContext()) {
    return false;
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 7.6);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  // Rich 4-Point Studio Lighting + Hemisphere Fill so planet facets always pop clearly
  const hemiLight = new THREE.HemisphereLight(0xa5b4fc, 0x1e1b4b, 1.35);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xc7d2fe, 1.85);
  keyLight.position.set(6, 5, 6);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x38bdf8, 2.8, 30);
  rimLight.position.set(-5.5, -2.5, 4.5);
  scene.add(rimLight);

  const accentLight = new THREE.PointLight(0xc084fc, 2.4, 28);
  accentLight.position.set(2, 5.5, -2);
  scene.add(accentLight);

  // Planet Group
  const planetGroup = new THREE.Group();
  planetGroup.position.set(2.2, 0.15, -0.4);
  scene.add(planetGroup);

  // 1) Faceted Low-Poly Planet Core (MeshPhongMaterial stays luminous without an envMap)
  const coreGeo = new THREE.IcosahedronGeometry(1.62, 2);
  const coreMat = new THREE.MeshPhongMaterial({
    color: 0x3b4488,
    emissive: 0x16193b,
    specular: 0x93c5fd,
    shininess: 55,
    flatShading: true
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  planetGroup.add(coreMesh);

  // 2) Luminous Geometric Wireframe Cage
  const wireGeo = new THREE.IcosahedronGeometry(1.78, 1);
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x818cf8,
    wireframe: true,
    transparent: true,
    opacity: 0.42
  });
  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  planetGroup.add(wireMesh);

  // 3) Soft Atmospheric Halo Shell
  const haloGeo = new THREE.SphereGeometry(1.96, 32, 32);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x818cf8,
    transparent: true,
    opacity: 0.08,
    side: THREE.BackSide
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  planetGroup.add(haloMesh);

  // 4) Primary Planetary Ring
  const ring1Geo = new THREE.TorusGeometry(2.48, 0.032, 16, 128);
  const ring1Mat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.58
  });
  const ring1Mesh = new THREE.Mesh(ring1Geo, ring1Mat);
  ring1Mesh.rotation.x = Math.PI * 0.39;
  ring1Mesh.rotation.y = Math.PI * 0.14;
  planetGroup.add(ring1Mesh);

  // 5) Secondary Outer Accent Ring
  const ring2Geo = new THREE.TorusGeometry(2.92, 0.016, 16, 128);
  const ring2Mat = new THREE.MeshBasicMaterial({
    color: 0xc084fc,
    transparent: true,
    opacity: 0.42
  });
  const ring2Mesh = new THREE.Mesh(ring2Geo, ring2Mat);
  ring2Mesh.rotation.x = Math.PI * 0.39;
  ring2Mesh.rotation.y = Math.PI * 0.14;
  planetGroup.add(ring2Mesh);

  // 6) Orbiting Satellites / Moons
  const moonPivot1 = new THREE.Group();
  moonPivot1.rotation.x = Math.PI * 0.39;
  moonPivot1.rotation.y = Math.PI * 0.14;
  const moon1 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.14, 1),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  moon1.position.set(2.48, 0, 0);
  moonPivot1.add(moon1);
  planetGroup.add(moonPivot1);

  const moonPivot2 = new THREE.Group();
  moonPivot2.rotation.x = Math.PI * 0.39;
  moonPivot2.rotation.y = Math.PI * 0.14;
  const moon2 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.09, 1),
    new THREE.MeshBasicMaterial({ color: 0xc084fc })
  );
  moon2.position.set(-2.92, 0, 0);
  moonPivot2.add(moon2);
  planetGroup.add(moonPivot2);

  // 7) Multi-Depth Starfield Particles
  const particleCount = 240;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 20;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 15;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 11 - 2.5;
  }
  const particlesGeo = new THREE.BufferGeometry();
  particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particlesMat = new THREE.PointsMaterial({
    color: 0xa5b4fc,
    size: 0.055,
    transparent: true,
    opacity: 0.72
  });
  const particles = new THREE.Points(particlesGeo, particlesMat);
  scene.add(particles);

  // Theme Sync
  function applyThreeTheme(theme) {
    const isLight = theme === 'light';
    if (isLight) {
      hemiLight.color.setHex(0xffffff);
      hemiLight.groundColor.setHex(0xc7d2fe);
      hemiLight.intensity = 1.3;
      keyLight.color.setHex(0xffffff);
      keyLight.intensity = 1.45;
      rimLight.color.setHex(0x0284c7);
      rimLight.intensity = 2.0;
      accentLight.color.setHex(0x9333ea);
      accentLight.intensity = 1.6;

      coreMat.color.setHex(0xc7d2fe);
      coreMat.emissive.setHex(0x4338ca);
      coreMat.emissiveIntensity = 0.12;
      coreMat.specular.setHex(0xffffff);

      wireMat.color.setHex(0x4f46e5);
      wireMat.opacity = 0.34;
      haloMat.color.setHex(0x6366f1);
      haloMat.opacity = 0.07;

      ring1Mat.color.setHex(0x0284c7);
      ring1Mat.opacity = 0.52;
      ring2Mat.color.setHex(0x9333ea);
      ring2Mat.opacity = 0.38;

      moon1.material.color.setHex(0x0284c7);
      moon2.material.color.setHex(0x9333ea);

      particlesMat.color.setHex(0x4f46e5);
      particlesMat.opacity = 0.45;
    } else {
      hemiLight.color.setHex(0xa5b4fc);
      hemiLight.groundColor.setHex(0x1e1b4b);
      hemiLight.intensity = 1.35;
      keyLight.color.setHex(0xc7d2fe);
      keyLight.intensity = 1.85;
      rimLight.color.setHex(0x38bdf8);
      rimLight.intensity = 2.8;
      accentLight.color.setHex(0xc084fc);
      accentLight.intensity = 2.4;

      coreMat.color.setHex(0x3b4488);
      coreMat.emissive.setHex(0x1b1f4b);
      coreMat.emissiveIntensity = 0.75;
      coreMat.specular.setHex(0x93c5fd);

      wireMat.color.setHex(0x818cf8);
      wireMat.opacity = 0.44;
      haloMat.color.setHex(0x818cf8);
      haloMat.opacity = 0.09;

      ring1Mat.color.setHex(0x38bdf8);
      ring1Mat.opacity = 0.6;
      ring2Mat.color.setHex(0xc084fc);
      ring2Mat.opacity = 0.42;

      moon1.material.color.setHex(0x38bdf8);
      moon2.material.color.setHex(0xc084fc);

      particlesMat.color.setHex(0xa5b4fc);
      particlesMat.opacity = 0.72;
    }
  }

  applyThreeTheme(document.documentElement.getAttribute('data-theme') || 'dark');
  window.addEventListener('themechange', (e) => {
    applyThreeTheme(e.detail?.theme || 'dark');
  });

  // Pointer & Scroll State
  const mouse = { targetX: 0, targetY: 0, currentX: 0, currentY: 0 };
  let scrollProgress = 0;

  window.addEventListener('pointermove', (e) => {
    mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
  }, { passive: true });

  window.addEventListener('scroll', () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = window.scrollY / maxScroll;
  }, { passive: true });

  function updateLayoutOffset() {
    const isNarrow = window.innerWidth < 900;
    planetGroup.position.x = isNarrow ? 0.35 : 2.25;
    planetGroup.scale.setScalar(isNarrow ? 0.68 : 1.0);
  }
  updateLayoutOffset();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    updateLayoutOffset();
  });

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();

    mouse.currentX += (mouse.targetX - mouse.currentX) * 0.05;
    mouse.currentY += (mouse.targetY - mouse.currentY) * 0.05;

    if (!prefersReducedMotion) {
      coreMesh.rotation.y = elapsed * 0.22 + mouse.currentX * 0.45 + scrollProgress * 2.2;
      coreMesh.rotation.x = elapsed * 0.1 + mouse.currentY * 0.32 + scrollProgress * 1.1;

      wireMesh.rotation.y = -elapsed * 0.13 + mouse.currentX * 0.55 + scrollProgress * 1.8;
      wireMesh.rotation.x = elapsed * 0.08 + mouse.currentY * 0.32;

      ring1Mesh.rotation.z = elapsed * 0.2 + scrollProgress * 1.6;
      ring2Mesh.rotation.z = -elapsed * 0.14 - scrollProgress * 1.2;

      moonPivot1.rotation.z = elapsed * 0.65;
      moonPivot2.rotation.z = -elapsed * 0.42;

      planetGroup.position.y = 0.15 + Math.sin(elapsed * 0.85) * 0.14 - scrollProgress * 0.9;
      particles.rotation.y = elapsed * 0.03 + mouse.currentX * 0.08;
      particles.rotation.x = mouse.currentY * 0.06;
    }

    renderer.render(scene, camera);
  }

  animate();
  return true;
}

/* --------------------------------------------------------------------------
   2b. Zero-Dependency Native 2D Canvas 3D-Projected Rotating Planet Fallback
   Guarantees the rotating planet, wireframe, orbital rings & starfield render
   even if Three.js CDN is blocked or WebGL is disabled.
   -------------------------------------------------------------------------- */
function startCanvas2DPlanetFallback(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Generate Icosahedron Vertices & Edges in 3D
  const phi = (1 + Math.sqrt(5)) / 2;
  const rawVerts = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ].map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return [x / len, y / len, z / len];
  });

  const edges = [];
  for (let i = 0; i < rawVerts.length; i++) {
    for (let j = i + 1; j < rawVerts.length; j++) {
      const dist = Math.hypot(
        rawVerts[i][0] - rawVerts[j][0],
        rawVerts[i][1] - rawVerts[j][1],
        rawVerts[i][2] - rawVerts[j][2]
      );
      if (dist < 1.15) edges.push([i, j]);
    }
  }

  // Generate Starfield
  const stars = Array.from({ length: 140 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.6 + 0.5,
    depth: Math.random() * 0.7 + 0.3,
    phase: Math.random() * Math.PI * 2
  }));

  const mouse = { targetX: 0, targetY: 0, currentX: 0, currentY: 0 };
  let scrollProgress = 0;

  window.addEventListener('pointermove', (e) => {
    mouse.targetX = (e.clientX / width) * 2 - 1;
    mouse.targetY = (e.clientY / height) * 2 - 1;
  }, { passive: true });

  window.addEventListener('scroll', () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - height);
    scrollProgress = window.scrollY / maxScroll;
  }, { passive: true });

  function rotate3D([x, y, z], ax, ay) {
    const cosY = Math.cos(ay), sinY = Math.sin(ay);
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const cosX = Math.cos(ax), sinX = Math.sin(ax);
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    return [x1, y2, z2];
  }

  let startTime = performance.now();

  function draw(now) {
    requestAnimationFrame(draw);
    const t = prefersReducedMotion ? 0 : (now - startTime) * 0.001;

    mouse.currentX += (mouse.targetX - mouse.currentX) * 0.05;
    mouse.currentY += (mouse.targetY - mouse.currentY) * 0.05;

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    ctx.clearRect(0, 0, width, height);

    // 1) Draw Starfield
    for (const s of stars) {
      const sx = ((s.x * width + mouse.currentX * 26 * s.depth + width) % width);
      const sy = ((s.y * height + mouse.currentY * 22 * s.depth - scrollProgress * 120 * s.depth + height * 2) % height);
      const twinkle = 0.45 + 0.55 * Math.sin(t * 1.4 + s.phase);
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fillStyle = isLight
        ? `rgba(79, 70, 229, ${(0.35 * twinkle).toFixed(2)})`
        : `rgba(165, 180, 252, ${(0.65 * twinkle).toFixed(2)})`;
      ctx.fill();
    }

    // Planet center & size
    const isNarrow = width < 900;
    const cx = isNarrow ? width * 0.56 : width * 0.72;
    const cy = height * 0.47 + Math.sin(t * 0.9) * 10 - scrollProgress * 110;
    const radius = Math.min(width, height) * (isNarrow ? 0.18 : 0.17);

    // 2) Atmospheric Glow Halo
    const halo = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius * 2.1);
    if (isLight) {
      halo.addColorStop(0, 'rgba(99, 102, 241, 0.22)');
      halo.addColorStop(0.55, 'rgba(14, 165, 233, 0.08)');
      halo.addColorStop(1, 'rgba(99, 102, 241, 0)');
    } else {
      halo.addColorStop(0, 'rgba(129, 140, 248, 0.34)');
      halo.addColorStop(0.55, 'rgba(56, 189, 248, 0.12)');
      halo.addColorStop(1, 'rgba(129, 140, 248, 0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // 3) Back Half of Orbital Rings
    const tilt = -0.32 + mouse.currentY * 0.08;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.56, radius * 0.44, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = isLight ? 'rgba(2, 132, 199, 0.45)' : 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.84, radius * 0.54, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = isLight ? 'rgba(147, 51, 234, 0.32)' : 'rgba(192, 132, 252, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // 4) Shaded 3D Planet Sphere
    const sphereGrad = ctx.createRadialGradient(
      cx - radius * 0.35, cy - radius * 0.35, radius * 0.1,
      cx, cy, radius
    );
    if (isLight) {
      sphereGrad.addColorStop(0, '#eef2ff');
      sphereGrad.addColorStop(0.45, '#a5b4fc');
      sphereGrad.addColorStop(1, '#4338ca');
    } else {
      sphereGrad.addColorStop(0, '#818cf8');
      sphereGrad.addColorStop(0.42, '#312e81');
      sphereGrad.addColorStop(1, '#0c0e1c');
    }
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = sphereGrad;
    ctx.fill();

    // 5) Rotating 3D Icosahedron Wireframe Cage
    const rotY = t * 0.35 + mouse.currentX * 0.6 + scrollProgress * 2.2;
    const rotX = t * 0.18 + mouse.currentY * 0.4;
    const projected = rawVerts.map((v) => {
      const [rx, ry, rz] = rotate3D(v, rotX, rotY);
      const scale = radius * 1.12;
      return [cx + rx * scale, cy + ry * scale, rz];
    });

    ctx.lineWidth = 1.15;
    for (const [a, b] of edges) {
      const pa = projected[a];
      const pb = projected[b];
      const depthAlpha = ((pa[2] + pb[2]) * 0.5 + 1.2) / 2.2;
      ctx.strokeStyle = isLight
        ? `rgba(79, 70, 229, ${(0.18 + depthAlpha * 0.38).toFixed(2)})`
        : `rgba(129, 140, 248, ${(0.22 + depthAlpha * 0.52).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      ctx.stroke();
    }

    // Glowing vertices on front side
    for (const [px, py, pz] of projected) {
      if (pz > 0) {
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = isLight ? 'rgba(2, 132, 199, 0.75)' : 'rgba(56, 189, 248, 0.85)';
        ctx.fill();
      }
    }

    // 6) Front Half of Orbital Rings + Orbiting Moons
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.56, radius * 0.44, 0, 0, Math.PI);
    ctx.strokeStyle = isLight ? 'rgba(2, 132, 199, 0.65)' : 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.84, radius * 0.54, 0, 0, Math.PI);
    ctx.strokeStyle = isLight ? 'rgba(147, 51, 234, 0.45)' : 'rgba(192, 132, 252, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Moon 1
    const m1Angle = t * 0.7;
    const m1x = Math.cos(m1Angle) * radius * 1.56;
    const m1y = Math.sin(m1Angle) * radius * 0.44;
    ctx.beginPath();
    ctx.arc(m1x, m1y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? '#0284c7' : '#38bdf8';
    ctx.fill();

    // Moon 2
    const m2Angle = -t * 0.45 + 2.2;
    const m2x = Math.cos(m2Angle) * radius * 1.84;
    const m2y = Math.sin(m2Angle) * radius * 0.54;
    ctx.beginPath();
    ctx.arc(m2x, m2y, 4, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? '#9333ea' : '#c084fc';
    ctx.fill();

    ctx.restore();
  }

  requestAnimationFrame(draw);
}

/* --------------------------------------------------------------------------
   3. Scroll Progress Bar & Floating Navbar with Sliding Active Pill
   -------------------------------------------------------------------------- */
function initScrollProgressAndNavbar() {
  const progressEl = document.getElementById('scroll-progress');
  const navbar = document.querySelector('.navbar');
  const navLinksWrap = document.getElementById('nav-links');
  const navPill = document.getElementById('nav-pill');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = navLinks
    .map((link) => document.getElementById(link.dataset.section))
    .filter(Boolean);

  function movePillTo(el) {
    if (!navPill || !navLinksWrap || !el) return;
    const wrapRect = navLinksWrap.getBoundingClientRect();
    const linkRect = el.getBoundingClientRect();
    if (linkRect.width === 0) return;
    navPill.style.width = `${linkRect.width}px`;
    navPill.style.transform = `translateX(${linkRect.left - wrapRect.left}px)`;
    navPill.style.opacity = '1';
  }

  function setActiveLink(sectionId) {
    let activeEl = null;
    navLinks.forEach((link) => {
      const isMatch = link.dataset.section === sectionId;
      link.classList.toggle('active', isMatch);
      if (isMatch) activeEl = link;
    });
    if (activeEl) movePillTo(activeEl);
  }

  navLinks.forEach((link) => {
    link.addEventListener('mouseenter', () => movePillTo(link));
  });

  if (navLinksWrap) {
    navLinksWrap.addEventListener('mouseleave', () => {
      const current = navLinks.find((l) => l.classList.contains('active'));
      if (current) movePillTo(current);
    });
  }

  const initialActive = navLinks.find((l) => l.classList.contains('active'));
  if (initialActive) {
    requestAnimationFrame(() => movePillTo(initialActive));
    window.addEventListener('load', () => movePillTo(initialActive));
  }

  window.addEventListener('resize', () => {
    const current = navLinks.find((l) => l.classList.contains('active'));
    if (current) movePillTo(current);
  });

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressEl) {
      progressEl.style.width = `${(scrollY / maxScroll) * 100}%`;
    }
    if (navbar) {
      navbar.classList.toggle('scrolled', scrollY > 36);
    }

    const offset = window.innerHeight * 0.38;
    let currentSection = sections[0]?.id || 'hero';
    for (const sec of sections) {
      if (scrollY + offset >= sec.offsetTop) {
        currentSection = sec.id;
      }
    }
    setActiveLink(currentSection);
  }, { passive: true });
}

/* --------------------------------------------------------------------------
   4. Mobile Drawer Menu
   -------------------------------------------------------------------------- */
function initMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  if (!btn || !drawer) return;

  const toggle = (force) => {
    const isOpen = typeof force === 'boolean' ? force : !drawer.classList.contains('open');
    drawer.classList.toggle('open', isOpen);
    btn.classList.toggle('open', isOpen);
    btn.setAttribute('aria-expanded', String(isOpen));
    drawer.setAttribute('aria-hidden', String(!isOpen));
    document.body.classList.toggle('modal-open', isOpen);
  };

  btn.addEventListener('click', () => toggle());

  drawer.querySelectorAll('.mobile-link').forEach((link) => {
    link.addEventListener('click', () => toggle(false));
  });
}

/* --------------------------------------------------------------------------
   5. Scroll-Triggered Reveal Animations & Animated Proficiency Bars
   -------------------------------------------------------------------------- */
function initRevealAndSkillMeters() {
  const revealEls = document.querySelectorAll('.reveal-up');

  function revealElement(el) {
    el.classList.add('is-visible');
    el.querySelectorAll('.meter-fill').forEach((bar) => {
      const targetWidth = bar.dataset.width;
      if (targetWidth) {
        bar.style.width = `${targetWidth}%`;
      }
    });
  }

  if (!('IntersectionObserver' in window)) {
    revealEls.forEach(revealElement);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        revealElement(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
  );

  revealEls.forEach((el) => observer.observe(el));
}

/* --------------------------------------------------------------------------
   6. Cursor-Tracking Spotlight Bento Cards & Subtle 3D Tilt
   -------------------------------------------------------------------------- */
function initSpotlightAndTiltCards() {
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!finePointer) return;

  document.querySelectorAll('.spotlight-card').forEach((card) => {
    const isTiltable = card.classList.contains('tilt-card') && !reducedMotion;

    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);

      if (isTiltable) {
        const rotateY = ((x / rect.width) - 0.5) * 6;
        const rotateX = ((y / rect.height) - 0.5) * -6;
        card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`;
      }
    });

    card.addEventListener('pointerleave', () => {
      if (isTiltable) {
        card.style.transform = '';
      }
    });
  });
}

/* --------------------------------------------------------------------------
   7. Magnetic Buttons
   -------------------------------------------------------------------------- */
function initMagneticButtons() {
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!finePointer || reducedMotion) return;

  document.querySelectorAll('.magnetic').forEach((el) => {
    const strength = parseFloat(el.dataset.strength) || 0.25;

    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      const offsetX = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const offsetY = (e.clientY - (rect.top + rect.height / 2)) * strength;
      el.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0)`;
    });

    el.addEventListener('pointerleave', () => {
      el.style.transform = 'translate3d(0, 0, 0)';
    });
  });
}

/* --------------------------------------------------------------------------
   8. Filterable Skills Matrix
   -------------------------------------------------------------------------- */
function initSkillFilter() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const skillCards = document.querySelectorAll('.skill-card');
  if (!filterBtns.length) return;

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;

      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });

      skillCards.forEach((card) => {
        const matches = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-hidden', !matches);

        if (matches) {
          card.classList.add('is-visible');
          card.querySelectorAll('.meter-fill').forEach((bar) => {
            const targetWidth = bar.dataset.width;
            bar.style.width = '0%';
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                bar.style.width = `${targetWidth}%`;
              });
            });
          });
        }
      });
    });
  });
}

/* --------------------------------------------------------------------------
   9. Scale-and-Blur Detail Modal
   -------------------------------------------------------------------------- */
function initDetailModal() {
  const modal = document.getElementById('detail-modal');
  const closeBtn = document.getElementById('modal-close');
  const kickerEl = document.getElementById('modal-kicker');
  const titleEl = document.getElementById('modal-title');
  const subtitleEl = document.getElementById('modal-subtitle');
  const listEl = document.getElementById('modal-list');
  const tagsEl = document.getElementById('modal-tags');

  if (!modal) return;

  const modalContent = {
    'pillar-3d': {
      kicker: '3D ART PIPELINE',
      title: 'Blender Production Workflow',
      subtitle: 'End-to-end creation of game-ready 3D assets tailored for real-time rendering and first-person perspectives.',
      bullets: [
        'Hard-surface and environment modelling optimized for real-time frame budgets.',
        'Clean UV mapping and texturing for sharp visual fidelity up close.',
        'Studio lighting, camera staging, rigging, and animation inside Blender.'
      ],
      tags: ['Blender', 'Modelling', 'UV Mapping', 'Texturing', 'Rigging', 'Animation']
    },
    'pillar-game': {
      kicker: 'GAME DEVELOPMENT & 2D',
      title: 'Stylized 2D & 3D Game Worlds',
      subtitle: 'Combining interactive engine development with expressive 2D art direction.',
      bullets: [
        'Developing gameplay mechanics, scenes, and environments in Godot.',
        'Creating 2D animations and visual assets in Krita.',
        'Focused on distinctive art styles across both 2D and 3D pipelines.'
      ],
      tags: ['Godot', 'Krita 2D Animation', 'Environment Art', 'Game Design']
    },
    'pillar-ai': {
      kicker: 'AI & SOFTWARE ENGINEERING',
      title: 'Programming & AI-Driven Workflows',
      subtitle: 'Grounded in Computer Systems engineering with modern AI-assisted development.',
      bullets: [
        'Hands-on experience with Claude Code for AI-assisted coding and AI-driven projects.',
        'Proficient in Python, intermediate in C/C++, HTML, CSS, and JavaScript, with foundational Java and SQL/Oracle.',
        'Complemented by DaVinci Resolve video editing and advanced Office productivity tools.'
      ],
      tags: ['Claude Code', 'Python', 'C/C++', 'HTML/CSS/JS', 'DaVinci Resolve']
    },
    'exp-sketchfab': {
      kicker: 'JUNE 2024 — PRESENT · ONLINE',
      title: '3D Asset Artist (Independent) — Sketchfab',
      subtitle: 'Independent 3D production focused on game-ready weaponry and interactive real-time showcase assets.',
      bullets: [
        'Create 3D models, primarily firearms, designed specifically for first-person shooter (FPS) games.',
        'Handle modelling, UV unwrapping, texturing, and presentation staging in Blender.',
        'Publish completed, game-ready assets on Sketchfab for inspection and distribution.'
      ],
      tags: ['Sketchfab', 'Blender', 'FPS Firearms', 'Game-Ready Assets']
    },
    'exp-fiverr': {
      kicker: 'JULY 2023 — FEBRUARY 2024 · ONLINE',
      title: 'Freelance Front-End Designer — Fiverr',
      subtitle: 'Client-facing web interface design and front-end implementation.',
      bullets: [
        'Designed custom websites and clean user interfaces for a range of clients.',
        'Delivered responsive front-end implementations using HTML, CSS, and JavaScript.',
        'Collaborated directly with clients from initial layout concepts to final delivery.'
      ],
      tags: ['Fiverr', 'HTML5', 'CSS3', 'JavaScript', 'UI Design']
    }
  };

  function openModal(id) {
    const data = modalContent[id];
    if (!data) return;

    kickerEl.textContent = data.kicker;
    titleEl.textContent = data.title;
    subtitleEl.textContent = data.subtitle;
    listEl.innerHTML = data.bullets.map((item) => `<li>${item}</li>`).join('');
    tagsEl.innerHTML = data.tags.map((tag) => `<span class="tech-pill">${tag}</span>`).join('');

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  document.querySelectorAll('.modal-trigger').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      openModal(trigger.dataset.modal);
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeModal();
    }
  });
}

/* --------------------------------------------------------------------------
   10. One-Click Copy Contact + Toast Feedback
   -------------------------------------------------------------------------- */
function initCopyToClipboard() {
  const toast = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2400);
  }

  document.querySelectorAll('.copy-trigger').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      const label = btn.dataset.label || 'Text';
      if (!value) return;

      try {
        await navigator.clipboard.writeText(value);
        showToast(`${label} copied: ${value}`);
      } catch {
        const temp = document.createElement('textarea');
        temp.value = value;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        showToast(`${label} copied: ${value}`);
      }
    });
  });
}
