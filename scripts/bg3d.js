/**
 * DoyoonLab 2026 WebGL2 Custom GLSL 3D Organic Liquid-Glass Engine
 * - Zero external dependencies (~9 KB), Raymarched SDF organic prism glass + Fresnel dispersion
 * - Frame-rate independent exponential damping (mouse + scroll camera orbit)
 * - Live Light / Dark(High-Contrast) uniform morphing, DPR cap, visibility pause, reduced-motion safe
 */
(function(){
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'dl-bg-3d';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    zIndex: '-1',
    pointerEvents: 'none',
    display: 'block'
  });
  document.body.prepend(canvas);

  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, powerPreference: 'high-performance' })
          || canvas.getContext('webgl', { antialias: false, alpha: true, powerPreference: 'high-performance' });
  if (!gl) { canvas.remove(); return; }

  const isGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

  const VS = isGL2 ? `#version 300 es
    in vec2 aPos;
    out vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  ` : `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FS_BODY = `
    precision highp float;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec2 uMouse;
    uniform float uScroll;
    uniform float uDark;

    mat2 rot(float a) {
      float s = sin(a), c = cos(a);
      return mat2(c, -s, s, c);
    }

    float smin(float a, float b, float k) {
      float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
      return mix(b, a, h) - k * h * (1.0 - h);
    }

    float sdTorus(vec3 p, vec2 t) {
      vec2 q = vec2(length(p.xz) - t.x, p.y);
      return length(q) - t.y;
    }

    // Organic living 3D liquid-glass sculpture (motion + connection)
    float map(vec3 p) {
      float t = uTime * 0.55;

      // Global scroll & cursor physical orbit
      p.xz *= rot(uScroll * 1.45 + uMouse.x * 0.42 + t * 0.16);
      p.yz *= rot(uMouse.y * 0.34 - uScroll * 0.45 + sin(t * 0.35) * 0.14);

      // Gentle liquid surface ripple (analytic harmonic fBm)
      float wave = sin(p.x * 2.4 + t * 1.3) * sin(p.y * 2.2 - t * 1.1) * sin(p.z * 2.3 + t * 0.9);
      float micro = sin(p.x * 5.2 - t * 1.6) * cos(p.z * 4.8 + t * 1.2) * 0.032;

      // 1) Central morphing prism core
      vec3 p0 = p - vec3(sin(t * 0.6) * 0.18, cos(t * 0.5) * 0.14, 0.0);
      float dCore = length(p0) - (1.02 + wave * 0.11 + micro);

      // 2) Flowing orbital liquid ribbon (twisted torus)
      vec3 p1 = p;
      p1.xy *= rot(t * 0.38 + p.z * 0.45);
      p1.yz *= rot(0.85 + sin(t * 0.4) * 0.25);
      float dRing = sdTorus(p1, vec2(1.52, 0.23 + 0.035 * sin(t * 1.4 + p.x * 2.5)));

      // 3) Orbiting satellite droplet 1 & 2
      vec3 s1 = vec3(cos(t * 0.85) * 1.58, sin(t * 0.72) * 0.92, sin(t * 0.85) * 1.15);
      float dSat1 = length(p - s1) - (0.36 + micro * 0.8);

      vec3 s2 = vec3(-sin(t * 0.68) * 1.35, cos(t * 0.91) * 1.05, cos(t * 0.68) * 1.25);
      float dSat2 = length(p - s2) - (0.28 + micro * 0.6);

      float d = smin(dCore, dRing, 0.48);
      d = smin(d, dSat1, 0.52);
      d = smin(d, dSat2, 0.45);
      return d;
    }

    vec3 calcNormal(vec3 p) {
      const vec2 e = vec2(0.0025, -0.0025);
      return normalize(
        e.xyy * map(p + e.xyy) +
        e.yyx * map(p + e.yyx) +
        e.yxy * map(p + e.yxy) +
        e.xxx * map(p + e.xxx)
      );
    }

    // Iridescent Google-grade spectral prism palette
    vec3 prismPalette(float t, float dark) {
      vec3 a = mix(vec3(0.45, 0.58, 0.98), vec3(0.28, 0.38, 0.82), dark);
      vec3 b = vec3(0.36, 0.34, 0.46);
      vec3 c = vec3(1.0, 1.0, 1.0);
      vec3 d = vec3(0.02, 0.24, 0.56);
      return a + b * cos(6.28318 * (c * t + d));
    }

    // Volumetric soft bokeh orbs (smooth circular DoF, zero boxy pixels)
    vec3 softBokeh(vec2 uv, float dark) {
      vec3 col = vec3(0.0);
      for (int i = 0; i < 10; i++) {
        float fi = float(i);
        float speed = 0.14 + mod(fi * 0.07, 0.18);
        vec2 pos = vec2(
          sin(fi * 2.13 + uTime * speed) * 0.82 + uMouse.x * (0.08 + fi * 0.012),
          cos(fi * 1.71 - uTime * speed * 0.85) * 0.58 - uScroll * (0.18 + fi * 0.03) + uMouse.y * 0.07
        );
        pos.y = mod(pos.y + 1.1, 2.2) - 1.1;
        float dist = length(uv - pos);
        float rad = 0.045 + mod(fi * 0.037, 0.11);
        float glow = smoothstep(rad, rad * 0.08, dist);
        vec3 bCol = prismPalette(fi * 0.17 + uTime * 0.04, dark);
        col += bCol * glow * mix(0.09, 0.14, dark);
      }
      return col;
    }

    vec4 renderScene(vec2 fragCoord) {
      vec2 uv = (fragCoord - 0.5 * uRes) / min(uRes.x, uRes.y);
      vec2 screenUv = fragCoord / uRes;

      // Ambient studio backdrop gradient (Light editorial / Dark studio)
      vec3 bgLight = mix(vec3(0.975, 0.985, 1.0), vec3(0.935, 0.958, 0.996), screenUv.y);
      bgLight += vec3(0.04, 0.06, 0.12) * exp(-length(uv - vec2(0.45, 0.22)) * 2.0);
      vec3 bgDark = mix(vec3(0.035, 0.047, 0.078), vec3(0.065, 0.085, 0.155), screenUv.y);
      vec3 bg = mix(bgLight, bgDark, uDark);

      // Soft volumetric bokeh in background depth
      bg += softBokeh(uv, uDark);

      // Camera positioned slightly right-shifted on desktop so Hero text stays ultra-legible
      float desktopShift = smoothstep(760.0, 1240.0, uRes.x) * 0.42;
      vec3 ro = vec3(-desktopShift + uMouse.x * 0.28, -uMouse.y * 0.22, 4.35);
      vec3 rd = normalize(vec3(uv, -1.65));

      // Raymarching loop (optimized 56 steps)
      float t = 0.0;
      float hit = 0.0;
      vec3 p = ro;
      for (int i = 0; i < 56; i++) {
        p = ro + rd * t;
        float d = map(p);
        if (d < 0.0022) { hit = 1.0; break; }
        if (t > 9.5) break;
        t += d * 0.88;
      }

      vec3 col = bg;
      if (hit > 0.5) {
        vec3 n = calcNormal(p);
        vec3 v = -rd;

        // Key + Rim + Cursor interactive light
        vec3 l1 = normalize(vec3(1.6 + uMouse.x * 1.4, 2.0 - uMouse.y * 1.2, 2.4));
        vec3 l2 = normalize(vec3(-2.1, -1.2, 1.5));

        float diff1 = max(dot(n, l1), 0.0);
        float diff2 = max(dot(n, l2), 0.0);
        float spec1 = pow(max(dot(reflect(-l1, n), v), 0.0), 42.0);
        float spec2 = pow(max(dot(reflect(-l2, n), v), 0.0), 22.0);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.1);

        // Iridescent dispersion across normal & view angle
        float iridPhase = dot(n, v) * 0.72 + p.y * 0.22 + uTime * 0.09 + uScroll * 0.35;
        vec3 glassTint = prismPalette(iridPhase, uDark);
        vec3 rimTint = prismPalette(iridPhase + 0.32, uDark);

        // Simulated refraction transmission of background + specular sheen
        vec3 refracted = mix(bg, glassTint, mix(0.36, 0.56, uDark));
        vec3 lit = refracted * (0.72 + diff1 * 0.42 + diff2 * 0.18);
        lit += rimTint * fresnel * mix(0.62, 0.95, uDark);
        lit += vec3(1.0, 0.99, 1.0) * spec1 * mix(0.75, 0.92, uDark);
        lit += vec3(0.45, 0.88, 0.96) * spec2 * 0.32;

        // Subtle chromatic edge shift
        float edgeMask = smoothstep(0.45, 0.98, fresnel);
        lit += vec3(0.16, 0.04, 0.26) * edgeMask * mix(0.28, 0.55, uDark);

        // Soft glass transparency blend so text over canvas remains crisp
        float glassAlpha = mix(0.54, 0.78, uDark) * (0.58 + 0.42 * fresnel);
        col = mix(bg, lit, glassAlpha);
      }

      // Subtle vignette & tone polish
      float vig = smoothstep(1.65, 0.35, length(uv));
      col = mix(col * mix(0.97, 0.84, uDark), col, vig);

      return vec4(col, 1.0);
    }
  `;

  const FS = isGL2 ? `#version 300 es
    ${FS_BODY}
    out vec4 outColor;
    void main() { outColor = renderScene(gl_FragCoord.xy); }
  ` : `
    ${FS_BODY}
    void main() { gl_FragColor = renderScene(gl_FragCoord.xy); }
  `;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  const vs = compile(gl.VERTEX_SHADER, VS);
  const fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) { canvas.remove(); return; }

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    canvas.remove();
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, 'uRes');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uMouse = gl.getUniformLocation(prog, 'uMouse');
  const uScroll = gl.getUniformLocation(prog, 'uScroll');
  const uDark = gl.getUniformLocation(prog, 'uDark');

  let w = 0, h = 0;
  function resize() {
    // Cap internal resolution for crisp 60fps across all laptops & phones
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    w = Math.max(1, Math.floor(window.innerWidth * dpr));
    h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Frame-independent exponential damping state
  let targetMx = 0, targetMy = 0, mx = 0, my = 0;
  let targetScroll = 0, scrollVal = 0;
  let darkVal = document.body.classList.contains('hc') ? 1 : 0;

  window.addEventListener('pointermove', function(e) {
    targetMx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2.0;
    targetMy = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2.0;
  }, { passive: true });

  function readScroll() {
    const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetScroll = Math.min(1, Math.max(0, window.scrollY / maxS));
  }
  readScroll();
  window.addEventListener('scroll', readScroll, { passive: true });

  let rafId = 0, lastTs = performance.now(), elapsed = 0;
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    elapsed += dt;

    const k = 1.0 - Math.exp(-5.5 * dt);
    mx += (targetMx - mx) * k;
    my += (targetMy - my) * k;
    scrollVal += (targetScroll - scrollVal) * (1.0 - Math.exp(-7.0 * dt));
    const targetDark = document.body.classList.contains('hc') ? 1.0 : 0.0;
    darkVal += (targetDark - darkVal) * (1.0 - Math.exp(-8.0 * dt));

    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uMouse, mx, my);
    gl.uniform1f(uScroll, scrollVal);
    gl.uniform1f(uDark, darkVal);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    rafId = requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
    } else {
      lastTs = performance.now();
      rafId = requestAnimationFrame(frame);
    }
  });

  rafId = requestAnimationFrame(frame);

  // ===== Specular 3D Tilt Cards (Spring physics + radial cursor specular sheen) =====
  const canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (canHover) {
    document.addEventListener('pointermove', function(e) {
      const card = e.target && e.target.closest && e.target.closest('.hero-board, .app-card, .trust-item, .res-card, .card-mini');
      if (!card) return;
      const r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * 7.0;  // max ±3.5 deg subtle editorial tilt
      const ry = (px - 0.5) * 7.0;
      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      card.style.transform = `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
    }, { passive: true });

    document.addEventListener('pointerout', function(e) {
      const card = e.target && e.target.closest && e.target.closest('.hero-board, .app-card, .trust-item, .res-card, .card-mini');
      if (!card) return;
      if (e.relatedTarget && card.contains(e.relatedTarget)) return;
      card.style.transform = '';
    }, { passive: true });
  }
})();
