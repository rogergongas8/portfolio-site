    (function () {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let currentLang = 'es';
      /* The theme may already be restored from localStorage by the inline script in <head> */
      let isLightMode = document.documentElement.getAttribute('data-theme') === 'light';
      let shaderLampTarget = isLightMode ? 1.0 : 0.0;

      /* =====================================================
         HELPER: DUAL-ORIGIN SHARED-ELEMENT FOLD & UNFOLD ENGINE
         ===================================================== */
      function pulseTrigger(el) {
        if (!el) return;
        el.classList.remove('absorbed-pulse');
        void el.offsetWidth;
        el.classList.add('absorbed-pulse');
        setTimeout(() => el.classList.remove('absorbed-pulse'), 450);
      }

      function flyGhostToRect(sourceEl, targetTriggerEl, containerEl) {
        if (!sourceEl || !targetTriggerEl || !window.gsap || prefersReduced) {
          pulseTrigger(targetTriggerEl);
          return;
        }
        const host = containerEl || document.body;
        const isFixed = host === document.body;
        const hostRect = isFixed ? { left: 0, top: 0 } : host.getBoundingClientRect();
        const fromR = sourceEl.getBoundingClientRect();
        const toR = targetTriggerEl.getBoundingClientRect();
        if (fromR.width < 10 || fromR.height < 10 || toR.width < 4) return;

        const ghost = sourceEl.cloneNode(true);
        ghost.removeAttribute('id');
        ghost.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        /* Replace heavy iframes in short-lived 350ms ghost with dark surface for 60fps smoothness */
        ghost.querySelectorAll('iframe').forEach(f => f.remove());
        ghost.style.position = isFixed ? 'fixed' : 'absolute';
        ghost.style.left = `${fromR.left - hostRect.left}px`;
        ghost.style.top = `${fromR.top - hostRect.top}px`;
        ghost.style.width = `${fromR.width}px`;
        ghost.style.height = `${fromR.height}px`;
        ghost.style.right = 'auto';
        ghost.style.bottom = 'auto';
        ghost.style.margin = '0';
        ghost.style.zIndex = isFixed ? '105' : '60';
        ghost.style.pointerEvents = 'none';
        ghost.style.overflow = 'hidden';
        ghost.style.transformOrigin = 'top left';
        host.appendChild(ghost);

        gsap.to(ghost, {
          x: toR.left - fromR.left,
          y: toR.top - fromR.top,
          scaleX: Math.max(0.08, toR.width / fromR.width),
          scaleY: Math.max(0.08, toR.height / fromR.height),
          opacity: 0.06,
          filter: 'blur(5px)',
          duration: 0.36,
          ease: 'power3.inOut',
          onComplete: () => {
            ghost.remove();
            pulseTrigger(targetTriggerEl);
          }
        });
      }

      function unfoldFromRect(targetEl, triggerEl, delaySec = 0) {
        if (!targetEl || !triggerEl || !window.gsap || prefersReduced) return;
        gsap.killTweensOf(targetEl);
        gsap.set(targetEl, { clearProps: 'transform,opacity,filter,transformOrigin' });
        const fromR = triggerEl.getBoundingClientRect();
        const toR = targetEl.getBoundingClientRect();
        if (toR.width < 10 || toR.height < 10 || fromR.width < 4) return;

        gsap.set(targetEl, { transformOrigin: 'top left' });
        gsap.fromTo(targetEl,
          {
            x: fromR.left - toR.left,
            y: fromR.top - toR.top,
            scaleX: Math.max(0.08, Math.min(0.95, fromR.width / toR.width)),
            scaleY: Math.max(0.08, Math.min(0.95, fromR.height / toR.height)),
            opacity: 0.16,
            filter: 'blur(6px)'
          },
          {
            x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1, filter: 'blur(0px)',
            duration: 0.48,
            delay: delaySec,
            ease: 'expo.out',
            clearProps: 'transform,opacity,filter,transformOrigin'
          }
        );
      }

      /* =====================================================
         1. DISNEY / PIXAR LUXO LAMP + VERLET PHYSICS PULL-CORD + LIGHT SWEEP
         ===================================================== */
      const cordMainPath = document.getElementById('cordMainPath');
      const cordShadowPath = document.getElementById('cordShadowPath');
      const cordPendant = document.getElementById('cordPendant');
      const lampHeadGroup = document.getElementById('lampHeadGroup');
      const lampHintBadge = document.getElementById('lampHintBadge');
      const pixarLampRig = document.getElementById('pixarLampRig');
      if (isLightMode && lampHintBadge) {
        lampHintBadge.dataset.es = '☀ Luz encendida · Tira para apagar';
        lampHintBadge.dataset.en = '☀ Lamp ON · Pull to dim';
        lampHintBadge.textContent = lampHintBadge.dataset.es;
      }

      let pullSoundCtx = null;
      function playLampClickSound(turningOn) {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          if (!pullSoundCtx) pullSoundCtx = new Ctx();
          if (pullSoundCtx.state === 'suspended') pullSoundCtx.resume();
          const now = pullSoundCtx.currentTime;
          const osc = pullSoundCtx.createOscillator();
          const gain = pullSoundCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(turningOn ? 920 : 680, now);
          osc.frequency.exponentialRampToValueAtTime(turningOn ? 1480 : 390, now + 0.045);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
          osc.connect(gain);
          gain.connect(pullSoundCtx.destination);
          osc.start(now);
          osc.stop(now + 0.06);
        } catch (_) {}
      }

      function togglePortfolioLamp(originX, originY) {
        isLightMode = !isLightMode;
        shaderLampTarget = isLightMode ? 1.0 : 0.0;
        playLampClickSound(isLightMode);

        /* Cheerful Luxo head hop! */
        if (lampHeadGroup && window.gsap && !prefersReduced) {
          gsap.fromTo(lampHeadGroup, { rotation: -12 }, { rotation: isLightMode ? 4 : 0, duration: 0.55, ease: 'elastic.out(1.1, 0.45)' });
        }

        try { localStorage.setItem('rg-theme', isLightMode ? 'light' : 'dark'); } catch (_) {}
        const applyDomTheme = () => {
          document.documentElement.setAttribute('data-theme', isLightMode ? 'light' : 'dark');
          document.getElementById('metaThemeColor')?.setAttribute('content', isLightMode ? '#F2EEE7' : '#0D0C0A');
          if (window.__syncMacbookStudioLight) window.__syncMacbookStudioLight(isLightMode);
          if (lampHintBadge) {
            lampHintBadge.dataset.es = isLightMode ? '☀ Luz encendida · Tira para apagar' : '↓ Tira del cordón · Luz';
            lampHintBadge.dataset.en = isLightMode ? '☀ Lamp ON · Pull to dim' : '↓ Pull cord · Light';
            lampHintBadge.textContent = currentLang === 'es' ? lampHintBadge.dataset.es : lampHintBadge.dataset.en;
          }
        };

        /* Radial light wave expanding straight from the Pixar Lamp bulb! */
        if (document.startViewTransition && !prefersReduced) {
          const rigR = pixarLampRig?.getBoundingClientRect();
          const cx = originX ?? (rigR ? rigR.left + rigR.width * 0.48 : window.innerWidth * 0.82);
          const cy = originY ?? (rigR ? rigR.top + rigR.height * 0.36 : 180);
          const endRadius = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));
          const vt = document.startViewTransition(applyDomTheme);
          vt.ready.then(() => {
            document.documentElement.animate(
              { clipPath: [`circle(0px at ${cx}px ${cy}px)`, `circle(${endRadius}px at ${cx}px ${cy}px)`] },
              { duration: 620, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
            );
          }).catch(() => {});
        } else {
          applyDomTheme();
        }
      }

      /* Verlet Rope Simulation for the Lamp Cord (anchor at 155, 138 -> pendant at ~155, 275) */
      if (cordMainPath && cordPendant && pixarLampRig) {
        const N = 9;
        const segLen = 17.0;
        const anchor = { x: 155, y: 138 };
        const pts = [];
        for (let i = 0; i < N; i++) {
          pts.push({ x: anchor.x + (i === N - 1 ? 6 : 0), y: anchor.y + i * segLen, ox: anchor.x, oy: anchor.y + i * segLen });
        }

        let draggingCord = false;
        let dragTarget = { x: 155, y: 275 };
        let maxPullDeltaY = 0;
        let ropeActiveFrames = 140;

        function wakeRope(frames = 180) {
          ropeActiveFrames = Math.max(ropeActiveFrames, frames);
          if (!ropeRAF) ropeRAF = requestAnimationFrame(stepRope);
        }

        let ropeRAF = 0;
        function stepRope() {
          for (let i = 1; i < N; i++) {
            const p = pts[i];
            if (draggingCord && i === N - 1) {
              p.x = dragTarget.x;
              p.y = dragTarget.y;
              p.ox = p.x;
              p.oy = p.y;
              continue;
            }
            const vx = (p.x - p.ox) * 0.965;
            const vy = (p.y - p.oy) * 0.965;
            p.ox = p.x;
            p.oy = p.y;
            p.x += vx;
            p.y += vy + 0.52;
          }

          /* Distance constraints */
          const targetSeg = draggingCord
            ? Math.min(25, Math.max(segLen, Math.hypot(dragTarget.x - anchor.x, dragTarget.y - anchor.y) / (N - 1)))
            : segLen;
          for (let iter = 0; iter < 5; iter++) {
            pts[0].x = anchor.x;
            pts[0].y = anchor.y;
            if (draggingCord) {
              pts[N - 1].x = dragTarget.x;
              pts[N - 1].y = dragTarget.y;
            }
            for (let i = 0; i < N - 1; i++) {
              const a = pts[i], b = pts[i + 1];
              const dx = b.x - a.x, dy = b.y - a.y;
              const d = Math.hypot(dx, dy) || 0.001;
              const diff = (targetSeg - d) / d;
              if (i === 0) {
                if (!(draggingCord && i + 1 === N - 1)) { b.x += dx * diff; b.y += dy * diff; }
              } else if (draggingCord && i + 1 === N - 1) {
                a.x -= dx * diff; a.y -= dy * diff;
              } else {
                a.x -= dx * diff * 0.5; a.y -= dy * diff * 0.5;
                b.x += dx * diff * 0.5; b.y += dy * diff * 0.5;
              }
            }
          }

          /* Build smooth SVG quadratic path */
          let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
          for (let i = 1; i < N - 1; i++) {
            const xc = ((pts[i].x + pts[i + 1].x) * 0.5).toFixed(1);
            const yc = ((pts[i].y + pts[i + 1].y) * 0.5).toFixed(1);
            d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${xc} ${yc}`;
          }
          const end = pts[N - 1];
          const prev = pts[N - 2];
          d += ` L ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
          cordMainPath.setAttribute('d', d);
          cordShadowPath.setAttribute('d', d);

          const ang = Math.atan2(end.x - prev.x, end.y - prev.y) * (-180 / Math.PI) * 0.55;
          cordPendant.setAttribute('transform', `translate(${end.x.toFixed(1)}, ${end.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);

          if (draggingCord && lampHeadGroup) {
            const pullRatio = Math.min(1, Math.max(0, (end.y - 275) / 80));
            lampHeadGroup.style.transform = `rotate(${(-pullRatio * 14).toFixed(1)}deg)`;
          }

          if (draggingCord || ropeActiveFrames-- > 0) {
            ropeRAF = requestAnimationFrame(stepRope);
          } else {
            ropeRAF = 0;
          }
        }
        wakeRope(160);

        const svgEl = pixarLampRig.querySelector('svg');
        function clientToSvg(e) {
          const r = svgEl.getBoundingClientRect();
          return {
            x: ((e.clientX - r.left) / r.width) * 240,
            y: ((e.clientY - r.top) / r.height) * 410
          };
        }

        const startCordDrag = (e) => {
          e.preventDefault();
          e.currentTarget?.setPointerCapture?.(e.pointerId);
          draggingCord = true;
          maxPullDeltaY = 0;
          const p = clientToSvg(e);
          dragTarget.x = Math.max(95, Math.min(215, p.x));
          dragTarget.y = Math.max(230, Math.min(385, p.y));
          wakeRope(240);
        };
        cordPendant.addEventListener('pointerdown', startCordDrag);
        lampHintBadge?.addEventListener('pointerdown', startCordDrag);

        window.addEventListener('pointermove', (e) => {
          if (draggingCord) {
            const p = clientToSvg(e);
            dragTarget.x = Math.max(95, Math.min(215, p.x));
            dragTarget.y = Math.max(235, Math.min(380, p.y));
            maxPullDeltaY = Math.max(maxPullDeltaY, dragTarget.y - 275);
          } else if (!prefersReduced) {
            /* Gentle pendulum nudge when mouse passes near the hanging cord */
            const r = svgEl.getBoundingClientRect();
            if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
              const p = clientToSvg(e);
              const end = pts[N - 1];
              if (Math.hypot(p.x - end.x, p.y - end.y) < 36) {
                end.x += (p.x - end.x) * 0.08;
                wakeRope(140);
              }
            }
          }
        }, { passive: true });

        window.addEventListener('pointerup', () => {
          if (!draggingCord) return;
          draggingCord = false;
          if (lampHeadGroup) lampHeadGroup.style.transform = '';
          /* Pull down >= 24px OR quick tap toggles the lamp! */
          if (maxPullDeltaY >= 24 || maxPullDeltaY < 5) {
            togglePortfolioLamp();
          }
          /* Elastic recoil impulse */
          pts[N - 1].oy = pts[N - 1].y + 11;
          wakeRope(220);
        });

        /* Note: startCordDrag already handles click/drag on lampHintBadge via pointerup! */
      }

      /* =====================================================
         2. FULL-BODY ANIMATED 2K HD 3D ROGER CHARACTER
            Pure GPU 2048x2048 Compositing + 5-Tap Micro-Sharpen + Zero Halo + Whole-Body Rig
         ===================================================== */
      const webglCanvas = document.getElementById('rogerWebglCanvas');
      const hero3dStage = document.getElementById('hero3dStage');

      if (webglCanvas && hero3dStage) {
        const loadImg = (src) => new Promise((res, rej) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = rej;
          im.src = src;
        });

        Promise.all([
          loadImg('./assets/avatar/roger-sclera-2k.webp'),
          loadImg('./assets/avatar/roger-iris-2k.webp'),
          loadImg('./assets/avatar/roger-face-2k.webp'),
          loadImg('./assets/avatar/roger-depth.png'),
          loadImg('./assets/avatar/roger-normal.webp')
        ]).then(([imSclera, imIris, imFace, imDepth, imNormal]) => {
          let pointerNX = 0, pointerNY = 0;
          let lastPointerMoveAt = performance.now();
          let autoGazeX = 0, autoGazeY = 0;
          let eyeX = 0, eyeY = 0;
          let headX = 0, headY = 0;
          let bodyX = 0, bodyY = 0;
          let blinkAmt = 0, blinkTarget = 0;
          let lampMix = 0;
          let heroInView = true;

          let glOk = false;
          if (window.THREE) {
            try {
              const renderer = new THREE.WebGLRenderer({ canvas: webglCanvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
              const Q = window.RGQuality;
              Q?.checkRenderer(renderer.getContext());
              const heroDpr = () => Q ? Q.dpr([1, 1.5, 2]) : Math.min(window.devicePixelRatio || 1, 2);
              renderer.setPixelRatio(heroDpr());
              renderer.setSize(hero3dStage.clientWidth || 720, hero3dStage.clientHeight || 720, false);

              const scene = new THREE.Scene();
              const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 20);
              camera.position.set(0, 0.01, 4.16);

              const maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
              const makeSharpTex = (img) => {
                const tex = new THREE.Texture(img);
                tex.generateMipmaps = false;
                tex.minFilter = THREE.LinearFilter;
                tex.magFilter = THREE.LinearFilter;
                tex.anisotropy = maxAniso;
                tex.needsUpdate = true;
                return tex;
              };

              const faceTex = makeSharpTex(imFace);
              const scleraTex = makeSharpTex(imSclera);
              const irisTex = makeSharpTex(imIris);
              const depthTex = new THREE.Texture(imDepth); depthTex.needsUpdate = true;
              const normalTex = new THREE.Texture(imNormal); normalTex.needsUpdate = true;

              const uniforms = {
                uFaceMap: { value: faceTex },
                uScleraMap: { value: scleraTex },
                uIrisMap: { value: irisTex },
                uDepthMap: { value: depthTex },
                uNormalMap: { value: normalTex },
                uEyeOffset: { value: new THREE.Vector2(0, 0) },
                uBlink: { value: 0 },
                uBodyRot: { value: new THREE.Vector3(0, 0, 0) },
                uHeadDelta: { value: new THREE.Vector3(0, 0, 0) },
                uBreath: { value: 0 },
                uLampMix: { value: 0 },
                uCursor: { value: new THREE.Vector2(0, 0) }
              };

              const mat = new THREE.ShaderMaterial({
                transparent: true,
                uniforms,
                vertexShader: `
                  uniform sampler2D uDepthMap;
                  uniform vec3 uBodyRot;
                  uniform vec3 uHeadDelta;
                  uniform float uBreath;
                  varying vec2 vUv;
                  varying float vHeadW;
                  varying float vBodyW;

                  mat3 rotY(float a) {
                    float c = cos(a), s = sin(a);
                    return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
                  }
                  mat3 rotX(float a) {
                    float c = cos(a), s = sin(a);
                    return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
                  }
                  mat3 rotZ(float a) {
                    float c = cos(a), s = sin(a);
                    return mat3(c, -s, 0.0, s, c, 0.0, 0.0, 0.0, 1.0);
                  }

                  void main() {
                    vUv = uv;
                    float d = texture2D(uDepthMap, uv).r;
                    vec3 p = position;

                    /* Distortion-free 3D relief */
                    p.z += d * 0.085;

                    /* Subtle ribcage & blazer shoulder breathing */
                    float chestMask = smoothstep(0.0, 0.28, uv.y) * (1.0 - smoothstep(0.32, 0.48, uv.y));
                    float upperLift = smoothstep(0.04, 0.34, uv.y);
                    p.y += uBreath * 0.0085 * upperLift;
                    p.z += uBreath * 0.012 * chestMask;
                    p.x *= 1.0 + uBreath * 0.0045 * chestMask;

                    /* 1) Whole-body articulation from waist (suit, shoulders & head move together!) */
                    float wBody = smoothstep(0.0, 0.22, uv.y);
                    vBodyW = wBody;
                    vec3 waistPivot = vec3(0.0, -0.96, 0.02);
                    mat3 rBody = rotZ(uBodyRot.z * wBody) * rotX(uBodyRot.x * wBody) * rotY(uBodyRot.y * wBody);
                    vec3 pBody = waistPivot + rBody * (p - waistPivot);
                    pBody.x += uBodyRot.y * 0.24 * wBody;

                    /* 2) Smooth, wide cervical spine addition on top of the rotated body (ZERO neck twist!) */
                    float wHead = smoothstep(0.10, 0.56, uv.y);
                    vHeadW = wHead;
                    vec3 neckPivot = vec3(0.0, -0.22, 0.04);
                    mat3 rHead = rotZ(uHeadDelta.z * wHead) * rotX(uHeadDelta.x * wHead) * rotY(uHeadDelta.y * wHead);
                    vec3 finalPos = neckPivot + rHead * (pBody - neckPivot);

                    gl_Position = projectionMatrix * modelViewMatrix * vec4(finalPos, 1.0);
                  }
                `,
                fragmentShader: `
                  uniform sampler2D uFaceMap;
                  uniform sampler2D uScleraMap;
                  uniform sampler2D uIrisMap;
                  uniform sampler2D uNormalMap;
                  uniform vec2 uEyeOffset;
                  uniform float uBlink;
                  uniform vec3 uBodyRot;
                  uniform vec3 uHeadDelta;
                  uniform float uLampMix;
                  uniform vec2 uCursor;
                  varying vec2 vUv;
                  varying float vHeadW;
                  varying float vBodyW;

                  void main() {
                    /* Sample 2048x2048 face frame + 5-tap Contrast-Adaptive Micro-Sharpen for razor-sharp hair & suit wool */
                    vec4 fC = texture2D(uFaceMap, vUv);
                    float px = 1.0 / 2048.0;
                    vec3 fN = texture2D(uFaceMap, vUv + vec2(0.0,  px)).rgb;
                    vec3 fS = texture2D(uFaceMap, vUv + vec2(0.0, -px)).rgb;
                    vec3 fE = texture2D(uFaceMap, vUv + vec2( px, 0.0)).rgb;
                    vec3 fW = texture2D(uFaceMap, vUv + vec2(-px, 0.0)).rgb;
                    vec3 fAvg = 0.25 * (fN + fS + fE + fW);
                    vec3 sharpFace = clamp(fC.rgb + (fC.rgb - fAvg) * 0.42, 0.0, 1.0);

                    /* Composite 2K Sclera + 256px Irises + Procedural Eyelids strictly behind the real face cutout */
                    vec4 eyeLayer = texture2D(uScleraMap, vUv);
                    float irSize = 0.05430;
                    vec2 uvL = (vUv - (vec2(0.42139, 0.59325) + uEyeOffset)) / irSize + 0.5;
                    vec2 uvR = (vUv - (vec2(0.57837, 0.59318) + uEyeOffset)) / irSize + 0.5;
                    if (uvL.x > 0.0 && uvL.x < 1.0 && uvL.y > 0.0 && uvL.y < 1.0) {
                      vec4 irL = texture2D(uIrisMap, uvL);
                      eyeLayer.rgb = mix(eyeLayer.rgb, irL.rgb, irL.a);
                      eyeLayer.a = max(eyeLayer.a, irL.a);
                    }
                    if (uvR.x > 0.0 && uvR.x < 1.0 && uvR.y > 0.0 && uvR.y < 1.0) {
                      vec4 irR = texture2D(uIrisMap, uvR);
                      eyeLayer.rgb = mix(eyeLayer.rgb, irR.rgb, irR.a);
                      eyeLayer.a = max(eyeLayer.a, irR.a);
                    }

                    /* Smooth procedural Pixar eyelid on blink */
                    if (uBlink > 0.02 && eyeLayer.a > 0.05) {
                      float lidEdge = 0.625 - uBlink * 0.068;
                      if (vUv.y >= lidEdge) {
                        float tLid = clamp((0.625 - vUv.y) / max(0.001, uBlink * 0.068), 0.0, 1.0);
                        vec3 lidCol = mix(vec3(0.73, 0.46, 0.37), vec3(0.85, 0.59, 0.49), smoothstep(0.0, 0.82, tLid));
                        lidCol = mix(lidCol, vec3(0.16, 0.09, 0.07), smoothstep(0.86, 1.0, tLid));
                        float lidMask = smoothstep(lidEdge, lidEdge + 0.004, vUv.y);
                        eyeLayer.rgb = mix(eyeLayer.rgb, lidCol, lidMask);
                      }
                    }

                    /* Alpha-over: sharp 2K face frame on top of live 2K eye assembly */
                    float outA = fC.a + eyeLayer.a * (1.0 - fC.a);
                    if (outA < 0.035) discard;
                    vec3 baseRgb = (sharpFace * fC.a + eyeLayer.rgb * eyeLayer.a * (1.0 - fC.a)) / max(outA, 0.001);

                    vec3 n = normalize(texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0);
                    float totalYaw = uBodyRot.y * vBodyW + uHeadDelta.y * vHeadW;
                    float totalPitch = uBodyRot.x * vBodyW + uHeadDelta.x * vHeadW;
                    n.x += totalYaw * 0.48;
                    n.y -= totalPitch * 0.40;
                    n = normalize(n);

                    /* Warm Smoked-Champagne Studio Rim/Key Light (Dark Mode) */
                    vec3 studioDir = normalize(vec3(uCursor.x * 0.72 - 0.25, -uCursor.y * 0.52 + 0.38, 0.88));
                    float studioDiff = max(dot(n, studioDir), 0.0);
                    float rim = pow(1.0 - max(n.z, 0.0), 2.4);
                    vec3 nightShade = baseRgb * (0.94 + 0.12 * studioDiff) + vec3(0.14, 0.10, 0.05) * rim * (1.0 - uLampMix);

                    /* Warm Pixar Luxo Lamp Beam from Upper-Right (Light Mode) */
                    vec3 lampDir = normalize(vec3(0.76, 0.58, 0.62));
                    float lampDiff = max(dot(n, lampDir), 0.0);
                    vec3 halfV = normalize(lampDir + vec3(0.0, 0.0, 1.0));
                    float lampSpec = pow(max(dot(n, halfV), 0.0), 26.0) * 0.14;
                    vec3 warmLight = baseRgb * (0.94 + 0.20 * lampDiff) + vec3(1.0, 0.87, 0.60) * (lampDiff * 0.08 + lampSpec);

                    vec3 col = mix(nightShade, warmLight, uLampMix);
                    gl_FragColor = vec4(col, outA);
                  }
                `
              });

              const geo = new THREE.PlaneGeometry(1.98, 1.98, 176, 176);
              const mesh = new THREE.Mesh(geo, mat);
              scene.add(mesh);

              let dive = null;
              const resizeWebGL = () => {
                if (dive) {
                  /* Viaje: el lienzo ocupa la ventana y la cámara encuadra el rectángulo virtual del avatar */
                  renderer.setSize(dive.vw, dive.vh, false);
                  return;
                }
                const w = hero3dStage.clientWidth || 720;
                const h = hero3dStage.clientHeight || 720;
                renderer.setSize(w, h, false);
              };
              window.addEventListener('resize', resizeWebGL);

              /* assets/js/hilo.js entra y sale por la pupila: rect = {x, y, w} del avatar en px de ventana,
                 calm = 0..1 (1: mirada y cuerpo quietos, para que la pupila no se mueva del centro) */
              window.__heroDive = {
                set(rect, vw, vh, calm) {
                  const resized = !dive || dive.vw !== vw || dive.vh !== vh;
                  dive = { rect, vw, vh, calm };
                  if (resized) resizeWebGL();
                  camera.setViewOffset(rect.w, rect.w, -rect.x, -rect.y, vw, vh);
                  wake3D();
                }
              };

              /* Autonomous micro-saccades when mouse rests */
              (function scheduleMicroGaze() {
                setTimeout(() => {
                  if (performance.now() - lastPointerMoveAt > 2000) {
                    autoGazeX = (Math.random() - 0.5) * 0.32;
                    autoGazeY = (Math.random() - 0.5) * 0.18;
                  }
                  scheduleMicroGaze();
                }, 2200 + Math.random() * 1800);
              })();

              /* Scroll: as the hero leaves, Roger looks down at the content you're reading */
              let scrollLook = 0;
              const updateScrollLook = () => {
                const h = hero3dStage.offsetHeight || 700;
                const next = dive ? 0 : Math.max(0, Math.min(1, window.scrollY / (h * 0.9)));
                if (Math.abs(next - scrollLook) > 0.002) { scrollLook = next; wake3D(); }
              };
              window.addEventListener('scroll', updateScrollLook, { passive: true });

              /* Other scripts (assets/js/motion.js) can point his gaze at something: x,y in -1..1 */
              let gazeOverride = null;
              window.__heroGaze = {
                look(x, y) { gazeOverride = { x, y }; lastPointerMoveAt = performance.now(); wake3D(); },
                clear() { gazeOverride = null; wake3D(); }
              };

              let raf3d = 0, lastFrameAt = 0, lastRenderAt = 0, firstFrame = true;
              function animate3D(nowMs) {
                const now = performance.now();
                const t = (nowMs || now) * 0.001;
                /* Frame-time feedback for the quality governor (only between back-to-back frames) */
                if (lastFrameAt) Q?.sample(now - lastFrameAt);
                lastFrameAt = now;

                const tier = Q ? Q.tier : 2;
                const idleActive = (now - lastPointerMoveAt) > 1900;
                /* Idle breathing costs a full-screen shader pass per frame: 30 fps on mid, off on low */
                const animateIdle = !prefersReduced && tier > 0;
                const free = 1 - (dive ? dive.calm : 0);
                const goalX = free * (gazeOverride ? gazeOverride.x : (idleActive ? autoGazeX : pointerNX));
                const goalY = free * (gazeOverride ? gazeOverride.y : (idleActive ? autoGazeY : pointerNY)) * (1 - scrollLook) + scrollLook * 0.85;

                eyeX += (goalX - eyeX) * 0.22;
                eyeY += (goalY - eyeY) * 0.22;
                headX += (goalX - headX) * 0.095;
                headY += (goalY - headY) * 0.095;
                bodyX += (goalX - bodyX) * 0.052;
                bodyY += (goalY - bodyY) * 0.052;
                blinkAmt += (blinkTarget - blinkAmt) * 0.36;
                lampMix += (shaderLampTarget - lampMix) * 0.085;

                const breath = animateIdle ? Math.sin(t * 1.65) * free : 0;
                const swayBodyY = animateIdle ? Math.sin(t * 0.74) * 0.022 * free : 0;
                const swayBodyZ = animateIdle ? Math.cos(t * 0.52) * 0.012 * free : 0;
                const swayHeadY = animateIdle ? Math.sin(t * 0.74 - 0.42) * 0.015 * free : 0;
                const swayHeadX = animateIdle ? Math.cos(t * 0.62 - 0.30) * 0.010 * free : 0;

                uniforms.uEyeOffset.value.set(eyeX * 0.0126, -eyeY * 0.0080);
                uniforms.uBlink.value = blinkAmt;
                uniforms.uBodyRot.value.set(
                  bodyY * 0.042,
                  bodyX * 0.072 + swayBodyY,
                  -bodyX * 0.024 + swayBodyZ
                );
                uniforms.uHeadDelta.value.set(
                  headY * 0.045 + swayHeadX,
                  headX * 0.058 + swayHeadY,
                  -headX * 0.018
                );
                uniforms.uBreath.value = breath;
                uniforms.uLampMix.value = lampMix;
                uniforms.uCursor.value.set(headX, headY);

                /* Moving parts still easing toward their goal? */
                const moving = Math.abs(goalX - bodyX) + Math.abs(goalY - bodyY) + Math.abs(goalX - eyeX) + Math.abs(goalY - eyeY) > 0.004
                  || Math.abs(blinkTarget - blinkAmt) > 0.01 || Math.abs(shaderLampTarget - lampMix) > 0.004;
                const throttled = tier === 1 && idleActive && !moving && (now - lastRenderAt) < 30;
                if (!throttled) {
                  renderer.render(scene, camera);
                  lastRenderAt = now;
                  if (firstFrame) { firstFrame = false; hero3dStage.classList.add('is-ready'); }
                }
                /* Keep looping while something moves; when settled (or idle animation is off) sleep until woken */
                const keepGoing = heroInView && !document.hidden && (moving || animateIdle);
                raf3d = keepGoing ? requestAnimationFrame(animate3D) : 0;
                if (!raf3d) lastFrameAt = 0;
              }

              function wake3D() { if (!raf3d && heroInView) { lastFrameAt = 0; raf3d = requestAnimationFrame(animate3D); } }
              Q?.onChange(() => { renderer.setPixelRatio(heroDpr()); resizeWebGL(); wake3D(); });
              wake3D();

              if ('IntersectionObserver' in window) {
                new IntersectionObserver((entries) => {
                  heroInView = entries[0]?.isIntersecting ?? true;
                  if (heroInView) wake3D();
                }, { threshold: 0.02 }).observe(hero3dStage);
              }
              document.addEventListener('visibilitychange', () => { if (!document.hidden) wake3D(); });

              window.addEventListener('pointermove', (e) => {
                if (prefersReduced) return;
                lastPointerMoveAt = performance.now();
                const r = hero3dStage.getBoundingClientRect();
                const dx = (e.clientX - (r.left + r.width * 0.5)) / (window.innerWidth * 0.50);
                const dy = (e.clientY - (r.top + r.height * 0.40)) / (window.innerHeight * 0.50);
                pointerNX = Math.tanh(dx * 0.90);
                pointerNY = Math.tanh(dy * 0.90);
                wake3D();
              }, { passive: true });

              const trigger3DBlink = (dbl = false) => {
                if (dive && dive.calm > 0.2) return;
                blinkTarget = 1;
                wake3D();
                setTimeout(() => {
                  blinkTarget = 0;
                  wake3D();
                  if (dbl) {
                    setTimeout(() => {
                      blinkTarget = 1; wake3D();
                      setTimeout(() => { blinkTarget = 0; wake3D(); }, 115);
                    }, 105);
                  }
                }, 125);
              };

              (function loopBlink() {
                setTimeout(() => {
                  if (!document.hidden && heroInView) trigger3DBlink(false);
                  loopBlink();
                }, 3400 + Math.random() * 2400);
              })();

              hero3dStage.addEventListener('click', () => trigger3DBlink(true));
              new MutationObserver(wake3D).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
              glOk = true;
            } catch (_) {
              glOk = false;
            }
          }

          if (!glOk) {
            const ctx2d = webglCanvas.getContext('2d');
            ctx2d?.drawImage(imSclera, 0, 0, webglCanvas.width, webglCanvas.height);
            ctx2d?.drawImage(imFace, 0, 0, webglCanvas.width, webglCanvas.height);
            hero3dStage.classList.add('is-ready');
          }
        }).catch(() => { hero3dStage.classList.add('is-ready'); });
      }

      /* =====================================================
         3. NAV SLIDER, POPOVER, TOAST & MACBOOK OS
         ===================================================== */
      const navLinksBar = document.getElementById('navLinksBar');
      const navSlider = document.getElementById('navSlider');
      function refreshNavSlider() {
        if (!navSlider || !navLinksBar || window.innerWidth <= 720) return;
        const active = navLinksBar.querySelector('.nav-link.active');
        if (!active || !active.offsetWidth) {
          navSlider.style.opacity = '0';
          return;
        }
        navSlider.style.opacity = '1';
        navSlider.style.width = `${active.offsetWidth}px`;
        navSlider.style.transform = `translateX(${active.offsetLeft}px)`;
      }
      window.addEventListener('resize', refreshNavSlider);
      document.fonts?.ready.then(refreshNavSlider);
      setTimeout(refreshNavSlider, 120);

      /* Project video: visible pause/play control (WCAG 2.2.2). A manual pause sets
         data-user-paused so the lazy-media observer does not resume it. */
      document.querySelectorAll('[data-media-toggle]').forEach(btn => {
        const video = btn.parentElement.querySelector('video');
        if (!video) return;
        const sync = () => {
          const paused = video.dataset.userPaused === '1';
          btn.setAttribute('aria-pressed', String(paused));
          btn.classList.toggle('is-paused', paused);
          btn.setAttribute('aria-label', btn.dataset[`label${paused ? 'Play' : 'Pause'}${currentLang === 'en' ? 'En' : 'Es'}`]);
        };
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (video.dataset.userPaused === '1') {
            delete video.dataset.userPaused;
            video.play().catch(() => {});
          } else {
            video.dataset.userPaused = '1';
            video.pause();
          }
          sync();
        });
        if (prefersReduced) { video.dataset.userPaused = '1'; video.removeAttribute('autoplay'); video.pause(); }
        btn.__sync = sync;
        sync();
      });

      const copyToast = document.getElementById('copyToast');
      let toastTimer = null;
      function showToast(msg) {
        if (!copyToast) return;
        copyToast.textContent = msg;
        copyToast.classList.add('visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => copyToast.classList.remove('visible'), 2500);
      }
      document.querySelectorAll('.copy-email-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          try { await navigator.clipboard.writeText('roger.gonzalbo8@gmail.com'); } catch (_) {}
          showToast(currentLang === 'es' ? 'roger.gonzalbo8@gmail.com copiado' : 'roger.gonzalbo8@gmail.com copied');
        });
      });

      /* macOS Screen + Clock + Wallpaper + Dock Fisheye (Native 120Hz OS cursor for 100% sub-pixel precision!) */
      const mbScreen = document.getElementById('mbScreen');

      const macClock = document.getElementById('macClock');
      function updateMacClock() {
        if (!macClock) return;
        try {
          const fmt = new Intl.DateTimeFormat(currentLang === 'en' ? 'en-GB' : 'es-ES', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit' });
          macClock.textContent = 'BCN · ' + fmt.format(new Date()).replace('.', '');
        } catch (_) {}
      }
      updateMacClock();
      setInterval(updateMacClock, 30000);

      let auroraOn = false;
      document.getElementById('wpCycleBtn')?.addEventListener('click', (e) => {
        auroraOn = !auroraOn;
        mbScreen.classList.toggle('wp-aurora', auroraOn);
        e.currentTarget.textContent = auroraOn ? 'Fondo: Aurora' : 'Fondo: Sequoia';
      });

      const dock = document.getElementById('macosDock');
      const dockBtns = dock ? [...dock.querySelectorAll('.dock-app-btn')] : [];
      if (dock && !prefersReduced && window.matchMedia('(hover: hover)').matches) {
        dock.addEventListener('pointermove', (e) => {
          dockBtns.forEach(item => {
            const r = item.getBoundingClientRect();
            const boost = Math.max(0, 1 - Math.abs(e.clientX - (r.left + r.width / 2)) / 140);
            item.style.transform = `translateY(${(-boost * 10).toFixed(1)}px) scale(${(1 + boost * 0.22).toFixed(3)})`;
          });
        });
        dock.addEventListener('pointerleave', () => dockBtns.forEach(i => { i.style.transform = ''; }));
      }

      /* 1:1 SwiftUI CaseteNotchView Logic */
      const caseteNotch = document.getElementById('caseteNotch');
      const notchCoachmark = document.getElementById('notchCoachmark');
      const cTabIndicator = document.getElementById('cTabIndicator');
      let notchTimer = null;

      const openCasete = () => {
        clearTimeout(notchTimer);
        caseteNotch.classList.add('open');
        notchCoachmark?.classList.add('dismissed');
      };
      const closeCasete = () => {
        notchTimer = setTimeout(() => caseteNotch.classList.remove('open'), 220);
      };
      caseteNotch.addEventListener('pointerenter', openCasete);
      caseteNotch.addEventListener('pointerleave', closeCasete);

      function switchCaseteTab(idx) {
        document.querySelectorAll('[data-ctab]').forEach(b => b.classList.toggle('active', Number(b.dataset.ctab) === idx));
        document.querySelectorAll('[data-cpanel]').forEach(p => p.classList.toggle('active', Number(p.dataset.cpanel) === idx));
        if (cTabIndicator) cTabIndicator.style.transform = `translateX(${idx * 40}px)`;
      }
      document.querySelectorAll('[data-ctab]').forEach(b => b.addEventListener('click', () => switchCaseteTab(Number(b.dataset.ctab))));

      /* Casete Music Synth */
      let synthCtx = null, synthNodes = [], synthPlaying = false, cTrackIdx = 0;
      const cTracks = [
        { t: 'Midnight Telemetry', a: 'Roger Studio Synth · Lossless', g: 'linear-gradient(135deg, #2563EB, #0F172A)', acc: '#38BDF8', notes: [220, 277.18, 329.63, 415.3], p: '64%' },
        { t: 'Montmeló Sector 3', a: 'JuniorGP Ambient · Spatial', g: 'linear-gradient(135deg, #10B981, #064E3B)', acc: '#34D399', notes: [196, 246.94, 293.66, 369.99], p: '42%' },
        { t: 'Barcelona Night Ride', a: 'BcnMap Lo-Fi · 98 BPM', g: 'linear-gradient(135deg, #8B5CF6, #2E1065)', acc: '#A78BFA', notes: [174.61, 220, 261.63, 329.63], p: '81%' }
      ];
      function stopMusic() { synthNodes.forEach(n => { try { n.stop?.(); n.disconnect?.(); } catch (_) {} }); synthNodes = []; }
      function startMusic() {
        stopMusic();
        if (!synthPlaying) return;
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!synthCtx) synthCtx = new Ctx();
        if (synthCtx.state === 'suspended') synthCtx.resume();
        const master = synthCtx.createGain();
        master.gain.setValueAtTime(0.001, synthCtx.currentTime);
        master.gain.exponentialRampToValueAtTime(0.05, synthCtx.currentTime + 0.3);
        const f = synthCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 650;
        f.connect(master); master.connect(synthCtx.destination);
        synthNodes.push(master, f);
        cTracks[cTrackIdx].notes.forEach((freq, i) => {
          const o = synthCtx.createOscillator();
          o.type = i % 2 === 0 ? 'triangle' : 'sine';
          o.frequency.value = freq; o.detune.value = (i - 1.5) * 6;
          o.connect(f); o.start(); synthNodes.push(o);
        });
      }
      function updateCTrack() {
        const tr = cTracks[cTrackIdx];
        document.getElementById('cTrackTitle').textContent = tr.t;
        document.getElementById('cTrackArtist').textContent = tr.a;
        document.getElementById('cArtwork').style.background = tr.g;
        document.getElementById('cScrubberFill').style.width = tr.p;
        caseteNotch.style.setProperty('--casete-accent', tr.acc);
        if (synthPlaying) startMusic();
      }
      document.getElementById('cPlayBtn')?.addEventListener('click', () => {
        synthPlaying = !synthPlaying;
        document.getElementById('cPlayIcon').innerHTML = synthPlaying ? '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>' : '<path d="M8 5v14l11-7z"/>';
        if (synthPlaying) startMusic(); else stopMusic();
      });
      document.getElementById('cPrevBtn')?.addEventListener('click', () => { cTrackIdx = (cTrackIdx + 2) % 3; updateCTrack(); });
      document.getElementById('cNextBtn')?.addEventListener('click', () => { cTrackIdx = (cTrackIdx + 1) % 3; updateCTrack(); });

      /* Casete File Shelf Drag & Drop + Shortcuts */
      const cShelfRow = document.getElementById('cShelfRow');
      const cShelfCountLbl = document.getElementById('cShelfCountLbl');
      function dropIntoCasete(name) {
        openCasete();
        switchCaseteTab(1);
        const tile = document.createElement('div');
        tile.className = 'c-shelf-tile';
        tile.innerHTML = `<div class="c-shelf-box"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg></div><span class="c-shelf-name">${name}</span>`;
        cShelfRow.appendChild(tile);
        cShelfCountLbl.textContent = `${cShelfRow.children.length} archivos`;
      }
      document.getElementById('cShelfClearBtn')?.addEventListener('click', () => {
        cShelfRow.innerHTML = '';
        cShelfCountLbl.textContent = 'Bandeja vacía';
      });
      document.querySelectorAll('[data-drop-file]').forEach(el => {
        el.addEventListener('click', () => dropIntoCasete(el.dataset.dropFile));
        el.addEventListener('dragstart', (e) => { e.dataTransfer?.setData('text/plain', el.dataset.dropFile); caseteNotch.classList.add('drag-over'); });
        el.addEventListener('dragend', () => caseteNotch.classList.remove('drag-over'));
      });
      caseteNotch.addEventListener('dragover', (e) => { e.preventDefault(); caseteNotch.classList.add('drag-over'); });
      caseteNotch.addEventListener('drop', (e) => {
        e.preventDefault(); caseteNotch.classList.remove('drag-over');
        const f = e.dataTransfer?.getData('text/plain');
        if (f) dropIntoCasete(f);
      });
      document.querySelectorAll('[data-cshort]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.cshort;
          if (act === 'Escritorio') closeMacWindowToIcon();
          else if (act === 'Bloquear') {
            const v = document.getElementById('mbWakeVeil');
            if (v && window.gsap) gsap.fromTo(v, { opacity: 0.92 }, { opacity: 0, duration: 0.9, delay: 0.35 });
          }
          showToast(`Casete Shortcut: ${act}`);
        });
      });

      /* =====================================================
         4. REAL MACBOOK APPS (100% REAL IFRAMES, ZERO COPIES!)
         ===================================================== */
      const realMacApps = {
        aisearch:   { menu: 'Buscador IA', tag: 'Laravel · Claude · Ollama',          poster: './assets/projects/aisearch.webp' },
        qstack:     { menu: 'qstack',      tag: 'AI Governance · MCP Security · Python', poster: './assets/projects/qstack.webp' },
        agentworld: { menu: 'AgentWorld',  tag: 'Swift 6 · SwiftUI · MCP',            poster: './assets/projects/agentworld.webp' },
        bcnmap:     { menu: 'BcnMap',      tag: 'React · MapLibre · Laravel · Groq',  poster: './assets/projects/bcn.webp' },
        miaustico:  { menu: 'Miaustico',   tag: 'Next.js 16 · Supabase · Zustand',    poster: './assets/projects/mia.webp' },
        kpg:        { menu: 'KPG Race',    tag: 'Shopify Horizon · Liquid',           poster: './assets/projects/kpg.webp' },
        casete:     { menu: 'Casete',      tag: 'SwiftUI · AppKit · EventKit',        poster: './assets/projects/casete.webp' }
      };
      const showcaseOrder = ['agentworld', 'qstack', 'bcnmap', 'aisearch', 'miaustico', 'casete', 'kpg'];
      let showcaseStarted = false;

      /* Gestor de ventanas del MacBook: cada app abre su propia ventana, en vivo (iframe o app nativa en JS).
         Se pueden tener varias abiertas, moverlas por la barra de título, redimensionarlas por la esquina,
         minimizarlas al Dock y traerlas al frente. */
      const winTemplate = document.getElementById('macActiveWindow');
      const menubarAppName = document.getElementById('menubarAppName');
      const macosDesktopArea = document.getElementById('macosDesktopArea');
      const wins = new Map();
      const MAX_WINDOWS = 4;
      let zTop = 43, focusedKey = null, cascade = 0;

      /* Teclado: al abrir una ventana con el teclado el foco entra en ella, y al cerrarla vuelve al Dock */
      let keyboardNav = false;
      document.addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') keyboardNav = true; }, true);
      document.addEventListener('pointerdown', () => { keyboardNav = false; }, true);
      const FOCUSABLE = 'input:not([disabled]), textarea, button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
      function focusInto(el) {
        if (el.contains(document.activeElement)) return;
        const t = el.querySelector('.mac-win-body ' + FOCUSABLE.split(', ').join(', .mac-win-body ')) || el;
        if (t === el) el.setAttribute('tabindex', '-1');
        t.focus({ preventScroll: true });
      }
      function handBackFocus(el, key) {
        if (!el.contains(document.activeElement)) return;
        const icon = getIconEl(key) || document.querySelector('.desktop-app-tile');
        icon?.focus({ preventScroll: true });
      }
      function getIconEl(key) {
        return document.querySelector(`.dock-app-btn[data-dock-launch="${key}"]`)
          || document.querySelector(`.desktop-app-tile[data-mac-launch="${key}"]`);
      }
      const isWebProject = key => realMacApps[key] && !window.MacProjects?.LIVE[key]?.native;
      const menuName = key => isWebProject(key) ? 'Safari' : (realMacApps[key]?.menu || window.MacNative?.[key]?.menu || key);
      function syncMacIcons() {
        const open = new Set(wins.keys());
        if ([...open].some(k => isWebProject(k))) open.add('safari');
        document.querySelectorAll('.desktop-app-tile[data-mac-launch]').forEach(t => t.classList.toggle('window-open', open.has(t.dataset.macLaunch)));
        document.querySelectorAll('.dock-app-btn[data-dock-launch]').forEach(d => d.classList.toggle('active', open.has(d.dataset.dockLaunch)));
        macosDesktopArea?.classList.toggle('has-window', [...wins.values()].some(w => !w.min));
      }
      function focusWin(key) {
        const w = wins.get(key);
        if (!w) return;
        focusedKey = key;
        if (zTop >= 66) { zTop = 43; [...wins.values()].sort((a, b) => a.el.style.zIndex - b.el.style.zIndex).forEach(o => { o.el.style.zIndex = ++zTop; }); }
        w.el.style.zIndex = ++zTop; /* siempre por debajo del Dock (z-index 70) */
        wins.forEach((o, k) => o.el.classList.toggle('wm-focused', k === key));
        menubarAppName.textContent = menuName(key);
      }
      function focusTopmost() {
        const top = [...wins.entries()].filter(([, w]) => !w.min).sort((a, b) => b[1].el.style.zIndex - a[1].el.style.zIndex)[0];
        if (top) focusWin(top[0]); else { focusedKey = null; menubarAppName.textContent = 'Finder'; }
      }
      function closeWin(key) {
        const w = wins.get(key);
        if (!w) return;
        if (!w.min) flyGhostToRect(w.el, getIconEl(key), mbScreen);
        handBackFocus(w.el, key);
        w.el.remove();
        wins.delete(key);
        syncMacIcons(); focusTopmost();
      }
      function minimizeWin(key) {
        const w = wins.get(key);
        if (!w || w.min) return;
        flyGhostToRect(w.el, getIconEl(key), mbScreen);
        handBackFocus(w.el, key);
        w.min = true; w.el.classList.add('closed');
        syncMacIcons(); focusTopmost();
      }
      function restoreWin(key, trigger) {
        const w = wins.get(key);
        w.min = false; w.el.classList.remove('closed');
        syncMacIcons(); focusWin(key);
        unfoldFromRect(w.el, trigger || getIconEl(key));
        if (keyboardNav) requestAnimationFrame(() => focusInto(w.el));
      }

      /* Posición inicial en cascada; el tamaño deja ver el escritorio detrás si hay más de una ventana */
      function placeWin(el, size) {
        const dw = macosDesktopArea.clientWidth, dh = macosDesktopArea.clientHeight;
        if (size) {
          const w = Math.min(size.w, dw - 24), hgt = Math.min(size.h, dh - 90);
          Object.assign(el.style, { left: `${Math.round((dw - w) / 2)}px`, top: `${Math.max(8, Math.round((dh - 70 - hgt) / 2.6))}px`, width: `${w}px`, height: `${hgt}px`, right: 'auto', bottom: 'auto' });
          return;
        }
        const first = wins.size === 0;
        const w = first ? dw - 24 : Math.round(dw * 0.82), hgt = first ? dh - 84 : Math.round((dh - 84) * 0.88);
        const off = first ? 0 : (cascade++ % 5) * 26;
        Object.assign(el.style, { left: `${12 + off + (first ? 0 : 40)}px`, top: `${8 + off}px`, width: `${w}px`, height: `${hgt}px`, right: 'auto', bottom: 'auto' });
      }
      const screenScale = el => (el.getBoundingClientRect().width / el.offsetWidth) || 1;

      function makeDraggable(el, key) {
        const bar = el.querySelector('.mac-titlebar');
        bar.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 || e.target.closest('button, a') || el.classList.contains('maximized')) return;
          const s = screenScale(el), sx = e.clientX, sy = e.clientY, l0 = el.offsetLeft, t0 = el.offsetTop;
          const maxL = macosDesktopArea.clientWidth - 80, maxT = macosDesktopArea.clientHeight - 70;
          bar.setPointerCapture(e.pointerId);
          macosDesktopArea.classList.add('wm-dragging');
          const move = (ev) => {
            el.style.left = `${Math.min(maxL, Math.max(-el.offsetWidth + 120, l0 + (ev.clientX - sx) / s))}px`;
            el.style.top = `${Math.min(maxT, Math.max(0, t0 + (ev.clientY - sy) / s))}px`;
          };
          const up = () => { bar.removeEventListener('pointermove', move); macosDesktopArea.classList.remove('wm-dragging'); };
          bar.addEventListener('pointermove', move);
          bar.addEventListener('pointerup', up, { once: true });
          bar.addEventListener('pointercancel', up, { once: true });
        });
        bar.addEventListener('dblclick', (e) => { if (!e.target.closest('button, a')) toggleMax(key); });
        const grip = document.createElement('div');
        grip.className = 'wm-resize'; grip.setAttribute('aria-hidden', 'true');
        el.append(grip);
        grip.addEventListener('pointerdown', (e) => {
          if (el.classList.contains('maximized')) return;
          e.preventDefault();
          const s = screenScale(el), sx = e.clientX, sy = e.clientY, w0 = el.offsetWidth, h0 = el.offsetHeight;
          grip.setPointerCapture(e.pointerId);
          macosDesktopArea.classList.add('wm-dragging');
          const move = (ev) => {
            el.style.width = `${Math.max(360, w0 + (ev.clientX - sx) / s)}px`;
            el.style.height = `${Math.max(240, h0 + (ev.clientY - sy) / s)}px`;
          };
          const up = () => { grip.removeEventListener('pointermove', move); macosDesktopArea.classList.remove('wm-dragging'); };
          grip.addEventListener('pointermove', move);
          grip.addEventListener('pointerup', up, { once: true });
          grip.addEventListener('pointercancel', up, { once: true });
        });
      }
      function toggleMax(key) {
        const w = wins.get(key);
        if (!w) return;
        const el = w.el;
        if (el.classList.contains('wm-fixed')) return;
        if (el.classList.toggle('maximized')) { w.rect = el.getAttribute('style'); Object.assign(el.style, { left: '', top: '', width: '', height: '', right: '', bottom: '' }); }
        else if (w.rect) { const z = el.style.zIndex; el.setAttribute('style', w.rect); el.style.zIndex = z; }
      }

      function buildWin(key, body, setTitle) {
        const native = window.MacNative || {};
        const ctx = { open: (k) => openMacApp(k), projects: realMacApps, order: showcaseOrder, onTitle: setTitle };
        if (native[key]) { native[key].build(body, ctx); setTitle(native[key].bar); return; }
        if (!isWebProject(key)) { window.MacProjects.app(key).build(body, ctx); setTitle(`${realMacApps[key].menu} · réplica web`); return; }
        native.safari.build(body, { ...ctx, start: key });
      }

      function openMacApp(key, clickedEl, auto) {
        if (!realMacApps[key] && !window.MacNative?.[key]) return;
        const trigger = clickedEl || getIconEl(key);
        const coach = document.getElementById('notchCoachmark'); if (coach) coach.style.display = 'none';
        if (key === 'casete') openCasete();
        const existing = wins.get(key);
        if (existing) {
          if (existing.min) restoreWin(key, trigger);
          else if (focusedKey === key) minimizeWin(key);
          else focusWin(key);
          return;
        }
        if (wins.size >= MAX_WINDOWS) {
          const oldest = [...wins.entries()].sort((a, b) => a[1].el.style.zIndex - b[1].el.style.zIndex)[0][0];
          closeWin(oldest);
        }
        const el = winTemplate.cloneNode(true);
        el.removeAttribute('id');
        el.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        el.classList.remove('closed', 'maximized');
        el.classList.add('wm-win');
        el.dataset.kind = 'native';
        el.dataset.app = key;
        const body = el.querySelector('.mac-win-body');
        body.textContent = '';
        const title = document.createElement('span');
        title.className = 'wm-title';
        el.querySelector('.mac-win-pillbar')?.replaceWith(title);
        el.querySelector('.menubar-pill-btn')?.remove();
        el.setAttribute('aria-label', realMacApps[key]?.menu || window.MacNative[key].menu);
        el.querySelector('.tl-red').addEventListener('click', () => closeWin(key));
        el.querySelector('.tl-yellow').addEventListener('click', () => minimizeWin(key));
        el.querySelector('.tl-green').addEventListener('click', () => toggleMax(key));
        el.addEventListener('pointerdown', () => { if (focusedKey !== key) focusWin(key); }, true);
        const spec = window.MacNative?.[key];
        placeWin(el, spec?.size);
        if (spec?.fixed) el.classList.add('wm-fixed');
        winTemplate.parentNode.insertBefore(el, winTemplate);
        wins.set(key, { el, min: false });
        makeDraggable(el, key);
        buildWin(key, body, (t) => { title.textContent = t; });
        syncMacIcons(); focusWin(key);
        unfoldFromRect(el, trigger);
        if (keyboardNav && !auto) setTimeout(() => focusInto(el), 160); /* las apps enfocan su campo a los ~120 ms */
        const dockIcon = document.querySelector(`.dock-app-btn[data-dock-launch="${key}"]`);
        if (dockIcon && !prefersReduced) { dockIcon.classList.remove('bouncing'); void dockIcon.offsetWidth; dockIcon.classList.add('bouncing'); setTimeout(() => dockIcon.classList.remove('bouncing'), 1300); }
        window.dispatchEvent(new CustomEvent('mac:open', { detail: key }));
      }

      /* Al hacer clic dentro de un iframe la página pierde el foco: así sabemos qué ventana traer al frente */
      window.addEventListener('blur', () => setTimeout(() => {
        const f = document.activeElement;
        const w = f && f.tagName === 'IFRAME' && f.closest('.wm-win');
        if (w && w.dataset.app !== focusedKey) focusWin(w.dataset.app);
      }, 0));

      const userOpen = (key, el) => { showcaseStarted = true; openMacApp(key, el); };
      /* API para el sistema (menú de la manzana, Spotlight, Forzar salida…): assets/mac/system.js */
      window.MacWM = {
        open: (key) => userOpen(key, getIconEl(key)),
        focus: (key) => { const w = wins.get(key); if (!w) return; if (w.min) restoreWin(key); else focusWin(key); },
        close: closeWin, minimize: minimizeWin, toggleMax,
        closeAll: () => [...wins.keys()].forEach(closeWin),
        minimizeAll: () => [...wins.keys()].forEach(minimizeWin),
        focused: () => focusedKey,
        list: () => [...wins.entries()].map(([key, w]) => ({ key, min: w.min, name: realMacApps[key]?.menu || window.MacNative?.[key]?.menu || key })),
        projects: realMacApps, order: showcaseOrder,
        name: (key) => realMacApps[key]?.menu || window.MacNative?.[key]?.menu || key
      };
      document.querySelectorAll('.desktop-app-tile[data-mac-launch]').forEach(el => el.addEventListener('click', () => userOpen(el.dataset.macLaunch, el)));
      document.querySelectorAll('.dock-app-btn[data-dock-launch]').forEach(el => {
        el.addEventListener('click', () => userOpen(el.dataset.dockLaunch, el));
        if (!el.hasAttribute('aria-label') && el.title) el.setAttribute('aria-label', el.title);
      });

      /* El escritorio arranca limpio para no secuestrar el scroll del visitante con un iframe automático */
      window.__macShowcase = () => {};
      document.getElementById('showDesktopBtn')?.addEventListener('click', () => [...wins.keys()].forEach(minimizeWin));
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || !focusedKey || e.target.closest?.('input, textarea')) return;
        minimizeWin(focusedKey);
      });

      function scrollToZoomedMacbook() {
        const st = document.getElementById('stage');
        if (!st) return;
        window.scrollTo({ top: st.offsetTop + (st.offsetHeight - window.innerHeight) * 0.80, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
      /* Con teclado, tras el zoom el foco entra en el escritorio del Mac (antes de eso la pantalla está oculta) */
      function enterMacWithKeyboard() {
        scrollToZoomedMacbook();
        const t0 = performance.now();
        (function wait() {
          const tile = document.querySelector('.desktop-app-tile');
          if (tile && document.getElementById('mbScreenHomography')?.style.visibility === 'visible' && performance.now() - t0 > 500) { tile.focus({ preventScroll: true }); return; }
          if (performance.now() - t0 < 4000) setTimeout(wait, 120);
        })();
      }
      document.getElementById('enterMacCta')?.addEventListener('click', (e) => { e.preventDefault(); if (keyboardNav) enterMacWithKeyboard(); else scrollToZoomedMacbook(); });
      document.getElementById('macKeyboardEntry')?.addEventListener('click', enterMacWithKeyboard);
      const macbookHidden = () => window.matchMedia('(max-width: 720px)').matches;
      document.querySelectorAll('[data-jump-macbook]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (macbookHidden()) return;
          const k = btn.dataset.jumpMacbook;
          scrollToZoomedMacbook();
          setTimeout(() => userOpen(k, getIconEl(k)), 560);
        });
      });

      /* =====================================================
         5. WINDING CAREER PATH STATIONS (DUAL-ORIGIN FOLD & UNFOLD!)
         ===================================================== */
      const cvStations = {
        'quadis-se': {
          es: {
            kicker: 'Experiencia actual en Quadis',
            title: 'Software Engineer en Quadis',
            period: '06/2026 – Actualidad · Barcelona, España',
            summary: 'Desarrollo full-stack y mantenimiento evolutivo de las plataformas web principales del mayor grupo de concesionarios de automoción.',
            bullets: [
              'Desarrollo full-stack y mantenimiento de quadis.es, quadisdream.es y mercedesocasion.com utilizando PHP, Laravel, JavaScript y Vue.js.',
              'Implementación de nuevas funcionalidades, componentes UI/UX orientados a conversión, filtros de catálogo y captación de leads.',
              'Investigación e integración de soluciones de Inteligencia Artificial (LLMs) para mejorar la búsqueda de vehículos y la cualificación de clientes.'
            ],
            tags: ['PHP', 'Laravel', 'JavaScript', 'Vue.js', 'REST APIs', 'UX/UI', 'LLMs']
          },
          en: {
            kicker: 'Current role at Quadis',
            title: 'Software Engineer at Quadis',
            period: '06/2026 – Present · Barcelona, Spain',
            summary: 'Full-stack engineering and evolution of the flagship web platforms for Spain’s leading automotive dealership group.',
            bullets: [
              'Full-stack development and maintenance of quadis.es, quadisdream.es, and mercedesocasion.com with PHP, Laravel, JavaScript, and Vue.js.',
              'Building conversion-oriented UI/UX components, advanced search filter systems, and lead generation workflows.',
              'Researching and integrating LLM solutions to modernize natural-language vehicle search and lead capture.'
            ],
            tags: ['PHP', 'Laravel', 'JavaScript', 'Vue.js', 'REST APIs', 'UX/UI', 'LLMs']
          }
        },
        'quadis-data': {
          es: {
            kicker: 'Desarrollo web e ingeniería de datos',
            title: 'Software Development Intern · Quadis',
            period: '06/2025 – 05/2026 · Barcelona, España',
            summary: 'Un año uniendo el desarrollo web en PHP/Laravel con la automatización de pipelines de datos corporativos en la nube.',
            bullets: [
              'Desarrollo web en quadis.es y quadisdream.es con Laravel y PHP: componentes de interfaz, filtros de inventario y formularios de leads.',
              'Pipelines de datos en producción con Kestra integrando bases de datos Oracle y Snowflake vía FTP mediante scripts en Python y SQL.',
              'Aplicación interna de monitorización construida con Streamlit y desplegada con Docker en Microsoft Azure.'
            ],
            tags: ['Laravel', 'PHP', 'Kestra', 'Python', 'SQL', 'Oracle', 'Snowflake', 'Streamlit', 'Docker', 'Azure']
          },
          en: {
            kicker: 'Web & data engineering',
            title: 'Software Development Intern · Quadis',
            period: '06/2025 – 05/2026 · Barcelona, Spain',
            summary: 'Combining Laravel/PHP web development with automated enterprise data pipelines in production.',
            bullets: [
              'Web features on quadis.es and quadisdream.es with Laravel and PHP: UI components, search filters, and lead forms.',
              'Production data pipelines orchestrated with Kestra integrating Oracle and Snowflake via FTP with Python and SQL.',
              'Internal monitoring dashboard built in Streamlit and deployed on Microsoft Azure via Docker.'
            ],
            tags: ['Laravel', 'PHP', 'Kestra', 'Python', 'SQL', 'Oracle', 'Snowflake', 'Streamlit', 'Docker', 'Azure']
          }
        },
        'ai-arch': {
          es: {
            kicker: 'IA aplicada y ciberseguridad (2026)',
            title: 'Gobernanza de IA, MCP y Seguridad Aplicada',
            period: 'qstack · Claude · Amazon Bedrock · MCP · Ollama · Groq',
            summary: 'Diseño sistemas con IA centrados en fronteras deterministas de seguridad, latencia medida, coste predecible y cero alucinación sobre datos de negocio.',
            bullets: [
              'qstack (open source): framework de gobernanza y seguridad para agentes de código y MCP con reglas deny/ask/allow, linter estático en Python (check-policy.py) y modelado explícito de límites ante Prompt Injection.',
              'Buscador de vehículos con IA (paquete Composer en PHP/Laravel): benchmark sobre 50.000 coches reduciendo el tiempo de respuesta de 1,2 s (Claude Haiku) a 0,49 s a menos de la mitad de coste y 0 % de vehículos inventados.',
              'Certificaciones Anthropic (2026): Claude with Amazon Bedrock, Model Context Protocol: Advanced Topics, Claude Code 101 e Introduction to Claude Cowork.'
            ],
            tags: ['qstack Governance', 'Prompt Injection Defense', 'Claude', 'Amazon Bedrock', 'MCP', 'Python', 'Ollama', 'Groq']
          },
          en: {
            kicker: 'Applied AI & cybersecurity (2026)',
            title: 'AI Governance, MCP & Applied Security',
            period: 'qstack · Claude · Amazon Bedrock · MCP · Ollama · Groq',
            summary: 'Architecting pragmatic LLM systems around deterministic security boundaries, measured latency, predictable cost, and zero business-data hallucination.',
            bullets: [
              'qstack (open source): governance and security framework for coding agents & MCP featuring deny/ask/allow policies, a static Python linter (check-policy.py), and transparent threat-boundary documentation.',
              'AI Car Search (Laravel/PHP Composer plugin): benchmarked on 50,000 cars cutting latency from 1.2 s (Claude Haiku) to 0.49 s at less than half the cost with zero hallucinated inventory.',
              'Anthropic certifications (2026): Claude with Amazon Bedrock, Model Context Protocol: Advanced Topics, Claude Code 101, and Introduction to Claude Cowork.'
            ],
            tags: ['qstack Governance', 'Prompt Injection Defense', 'Claude', 'Amazon Bedrock', 'MCP', 'Python', 'Ollama', 'Groq']
          }
        },
        'beyond-quadis': {
          es: {
            kicker: 'Más allá del trabajo diario',
            title: 'Productos propios & clientes',
            period: 'macOS nativo · Full-Stack moderno · E-commerce',
            summary: 'Fuera de Quadis utilizo otros ecosistemas para lanzar aplicaciones de escritorio, SaaS y proyectos comerciales completos.',
            bullets: [
              'Desarrollo nativo para macOS con Swift 6, SwiftUI, AppKit, SwiftTerm y EventKit (AgentWorld y Casete).',
              'Aplicaciones web y entregas a clientes: Miaustico en Next.js 16 + TypeScript + Supabase y KPG Race Parts en Shopify Horizon + Liquid.'
            ],
            tags: ['Swift 6', 'SwiftUI & AppKit', 'React & Next.js 16', 'Nuxt', 'TypeScript', 'Supabase', 'Shopify Liquid']
          },
          en: {
            kicker: 'Beyond my day job',
            title: 'Independent Products & Clients',
            period: 'Native macOS · Modern Full-Stack · E-commerce',
            summary: 'Outside Quadis I build native Apple apps, modern full-stack products, and e-commerce for real clients.',
            bullets: [
              'Native macOS engineering with Swift 6, SwiftUI, AppKit, SwiftTerm, and EventKit (AgentWorld & Casete).',
              'Client & web products: Miaustico (Next.js 16 + TypeScript + Supabase) and KPG Race Parts (Shopify Horizon + Liquid).',
            ],
            tags: ['Swift 6', 'SwiftUI & AppKit', 'React & Next.js 16', 'Nuxt', 'TypeScript', 'Supabase', 'Shopify Liquid']
          }
        },
        'motogp': {
          es: {
            kicker: 'Origen en la alta competición',
            title: 'Mecánico de Competición · MotoGP Sports Entertainment Group',
            period: '03/2019 – 12/2024 · FIM JuniorGP World Championship',
            summary: 'Seis temporadas en el Mundial JuniorGP donde cada segundo en box y cada ajuste técnico tienen impacto directo en pista.',
            bullets: [
              'Mecánico de competición en el Junior GP World Championship: precisión milimétrica, trabajo coordinado en equipo y resolución de fallos bajo máxima presión.',
              'Esa cultura de fiabilidad, orden y calma en momentos críticos es la base de cómo diseño, depuro y mantengo software hoy.'
            ],
            tags: ['FIM JuniorGP', '6 Temporadas', 'Precisión bajo presión', 'Trabajo en equipo']
          },
          en: {
            kicker: 'Championship paddock roots',
            title: 'Racing Mechanic · MotoGP Sports Entertainment Group',
            period: '03/2019 – 12/2024 · FIM JuniorGP World Championship',
            summary: 'Six seasons in the JuniorGP World Championship working against the clock with zero margin for mechanical error.',
            bullets: [
              'Competition mechanic in the Junior GP World Championship: precision setup, teamwork, and rapid diagnostics under intense trackside pressure.',
              'That exact reliability mindset drives how I architect, debug, and ship production software today.'
            ],
            tags: ['FIM JuniorGP', '6 Seasons', 'Zero-error execution', 'Teamwork']
          }
        },
        'edu-certs': {
          es: {
            kicker: 'Formación, diseño e idiomas',
            title: 'Monlau FP, Diseño UX/UI & Idiomas',
            period: 'Barcelona · Formación reglada y continua',
            summary: 'Base sólida en desarrollo multiplataforma complementada con diseño de interfaces e inglés técnico.',
            bullets: [
              'CFGS Desarrollo de Aplicaciones Multiplataforma (DAM) — Monlau Formación Profesional (2024 – 2026).',
              'CFGM Mecánica y Técnico en Mecánica de Competición — Monlau Formación Profesional y Motorsport (2016 – 2019).',
              'Otros cursos: Figma UX/UI Design Advanced (Udemy, 2026) · English for IT B2 (OpenEDG, 2025).',
              'Idiomas: Español (nativo) · Catalán (nativo) · Inglés (B2 profesional).'
            ],
            tags: ['CFGS DAM', 'Figma UX/UI Advanced', 'Español Nativo', 'Català Natiu', 'English B2 IT']
          },
          en: {
            kicker: 'Education, UX/UI & languages',
            title: 'Monlau FP, UX/UI Design & Languages',
            period: 'Barcelona · Formal education & courses',
            summary: 'Multiplatform software engineering degree paired with advanced Figma UX/UI training.',
            bullets: [
              'Higher Technical Degree (CFGS) in Multiplatform App Development — Monlau Formación Profesional (2024 – 2026).',
              'Technical Degree in Mechanics & Competition Mechanics — Monlau Motorsport (2016 – 2019).',
              'Other courses: Figma UX/UI Design Advanced (Udemy, 2026) · English for IT B2 (OpenEDG, 2025).',
              'Languages: Spanish (native) · Catalan (native) · English (B2 working proficiency).'
            ],
            tags: ['CFGS DAM', 'Figma UX/UI Advanced', 'Spanish Native', 'Catalan Native', 'English B2 IT']
          }
        }
      };

      const cvStageCard = document.getElementById('cvStageCard');
      let activeCvKey = 'quadis-se';

      function renderStation(key) {
        const st = cvStations[key];
        if (!st || !cvStageCard) return;
        const d = st[currentLang] || st.es;
        cvStageCard.innerHTML = `<div class="reader-inner">
          <div class="reader-kicker">${d.kicker}</div>
          <h3 class="reader-title">${d.title}</h3>
          <div class="reader-period tabular">${d.period}</div>
          <p class="reader-summary">${d.summary}</p>
          <ul class="reader-bullets">${d.bullets.map(b => `<li>${b}</li>`).join('')}</ul>
          <div class="tag-row" style="margin-bottom:0;">${d.tags.map(t => `<span class="tech-pill">${t}</span>`).join('')}</div>
        </div>`;
      }

      function syncStationNodes(key) {
        document.querySelectorAll('.station-node').forEach(btn => {
          const on = btn.dataset.cvBox === key;
          btn.classList.toggle('active', on);
          btn.setAttribute('aria-selected', String(on));
          btn.tabIndex = on ? 0 : -1;
        });
        if (key && cvStageCard) cvStageCard.setAttribute('aria-labelledby', `tab-${key}`);
      }

      /* Station swap: the card stays in place. The old text fades out, the card
         eases to the new height and the new text fades in. Rapid clicks cancel
         the running swap and start from whatever is on screen. */
      let cvSwapId = 0;
      function swapStation(key) {
        const card = cvStageCard;
        const id = ++cvSwapId;
        if (prefersReduced || !card.animate) { renderStation(key); return; }
        card.getAnimations({ subtree: true }).forEach(a => a.cancel());
        const fromH = card.getBoundingClientRect().height;
        card.style.height = `${fromH}px`;
        card.style.overflow = 'hidden';
        const oldInner = card.querySelector('.reader-inner');
        const fadeOut = oldInner
          ? oldInner.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }],
              { duration: 130, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished.catch(() => {})
          : Promise.resolve();
        fadeOut.then(() => {
          if (id !== cvSwapId) return;
          renderStation(key);
          card.style.height = 'auto';
          const toH = card.getBoundingClientRect().height;
          card.style.height = `${fromH}px`;
          const inner = card.querySelector('.reader-inner');
          inner.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
            { duration: 240, delay: 40, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
          card.animate([{ height: `${fromH}px` }, { height: `${toH}px` }],
            { duration: 280, easing: 'cubic-bezier(.16,1,.3,1)' })
            .finished.catch(() => {}).then(() => {
              if (id !== cvSwapId) return;
              card.style.height = '';
              card.style.overflow = '';
            });
          card.style.height = `${toH}px`;
        });
      }

      function selectStation(btn) {
        const key = btn.dataset.cvBox;
        if (!cvStations[key] || key === activeCvKey) return;
        activeCvKey = key;
        syncStationNodes(key);
        swapStation(key);
        /* On narrow screens the stations are a horizontal strip: keep the chosen one in view */
        const track = btn.parentElement;
        if (track && track.scrollWidth > track.clientWidth + 4) {
          const left = btn.offsetLeft - (track.clientWidth - btn.offsetWidth) / 2;
          track.scrollTo({ left: Math.max(0, left), behavior: prefersReduced ? 'auto' : 'smooth' });
        }
      }

      const stationNodes = [...document.querySelectorAll('.station-node')];
      stationNodes.forEach((btn, i) => {
        btn.addEventListener('click', () => selectStation(btn));
        btn.addEventListener('keydown', (e) => {
          let j = null;
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % stationNodes.length;
          else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + stationNodes.length) % stationNodes.length;
          else if (e.key === 'Home') j = 0;
          else if (e.key === 'End') j = stationNodes.length - 1;
          if (j === null) return;
          e.preventDefault();
          stationNodes[j].focus();
          selectStation(stationNodes[j]);
        });
      });
      renderStation('quadis-se');

      /* Interactive Spotlight Tracking on Cards */
      document.querySelectorAll('.spotlight-card, .station-node, .cv-reader-card').forEach(card => {
        card.classList.add('spotlight-card');
        card.addEventListener('pointermove', (e) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
          card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
        }, { passive: true });
      });

      /* =====================================================
         5B. SCROLL-ILLUMINATED EDITORIAL MANIFESTO (WORD BY WORD)
         ===================================================== */
      const scrollManifestoEl = document.getElementById('scrollManifesto');
      let manifestoWords = [];
      let lastManifestoProgress = 0;

      function updateManifestoIllumination(prog) {
        lastManifestoProgress = prog;
        const total = manifestoWords.length;
        if (!total) return;
        const litFloat = prog * (total + 3);
        for (let i = 0; i < total; i++) {
          const w = manifestoWords[i];
          const delta = litFloat - i;
          if (delta >= 2.2) {
            w.className = w.dataset.key === '1' ? 'm-word m-key is-lit' : 'm-word is-lit';
          } else if (delta > 0) {
            w.className = w.dataset.key === '1' ? 'm-word m-key is-beam' : 'm-word is-beam';
          } else {
            w.className = w.dataset.key === '1' ? 'm-word m-key' : 'm-word';
          }
        }
      }

      function buildManifestoWords(lang) {
        if (!scrollManifestoEl) return;
        const raw = lang === 'en' ? scrollManifestoEl.dataset.manifestoEn : scrollManifestoEl.dataset.manifestoEs;
        if (!raw) return;
        /* Segments wrapped in |...| become highlighted key technical terms; attach trailing punctuation cleanly */
        const parts = raw.split('|');
        const tokens = [];
        parts.forEach((seg, idx) => {
          const isKey = idx % 2 === 1;
          seg.trim().split(/\s+/).filter(Boolean).forEach(word => {
            if (/^[,.;:!?]+$/.test(word) && tokens.length) {
              tokens[tokens.length - 1].word += word;
            } else {
              tokens.push({ word, isKey });
            }
          });
        });
        scrollManifestoEl.innerHTML = tokens.map(t => `<span class="m-word${t.isKey ? ' m-key' : ''}" data-key="${t.isKey ? '1' : '0'}">${t.word}</span>`).join(' ');
        manifestoWords = [...scrollManifestoEl.querySelectorAll('.m-word')];
        updateManifestoIllumination(prefersReduced ? 1 : lastManifestoProgress);
      }
      buildManifestoWords('es');

      /* Bilingual Switcher */
      const langBtns = document.querySelectorAll('[data-set-lang]');
      function applyLanguage(lang) {
        currentLang = lang;
        document.documentElement.lang = lang;
        langBtns.forEach(btn => {
          btn.classList.toggle('active', btn.dataset.setLang === lang);
          btn.setAttribute('aria-pressed', String(btn.dataset.setLang === lang));
        });
        ['aria-label', 'title', 'alt', 'href'].forEach(attr => {
          document.querySelectorAll(`[data-${lang}-${attr}]`).forEach(el => {
            el.setAttribute(attr, el.getAttribute(`data-${lang}-${attr}`));
          });
        });
        document.querySelectorAll('[data-media-toggle]').forEach(btn => btn.__sync?.());
        document.querySelectorAll('[data-es][data-en]').forEach(el => {
          el.textContent = lang === 'es' ? el.dataset.es : el.dataset.en;
        });
        document.querySelectorAll('[data-es-html][data-en-html]').forEach(el => {
          el.innerHTML = lang === 'es' ? el.dataset.esHtml : el.dataset.enHtml;
        });
        buildManifestoWords(lang);
        if (activeCvKey) renderStation(activeCvKey);
        setTimeout(refreshNavSlider, 30);
      }
      langBtns.forEach(btn => btn.addEventListener('click', () => applyLanguage(btn.dataset.setLang)));

      /* =====================================================
         6. TRUE 3D UNIBODY PBR MACBOOK PRO 16" (THREE.JS + HOMOGRAPHY RETINA OS)
         ===================================================== */
      const mb3dViewport = document.getElementById('mb3dViewport');
      const mbCanvas = document.getElementById('macbook3dCanvas');
      const mbScreenHomography = document.getElementById('mbScreenHomography');
      const mbGlassReflection = document.getElementById('mbGlassReflection');
      const mbWakeVeil = document.getElementById('mbWakeVeil');
      const stageSticky = document.getElementById('stageSticky');
      /* The zoomed-in controls are position:fixed; hide them once the MacBook scrolls out of view
         (the 3D loop stops rendering off-screen, so it never removes the zoomed-max class itself). */
      if (stageSticky && 'IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => stageSticky.classList.toggle('offstage', !e.isIntersecting), { threshold: 0.35 })
          .observe(stageSticky);
      }
      const lidReadout = document.getElementById('lidAngleReadout');
      const mbFinishBtn = document.getElementById('mbFinishBtn');
      const mbFinishSwatch = document.getElementById('mbFinishSwatch');
      const mbFinishLabel = document.getElementById('mbFinishLabel');
      const mbOrbitToggleBtn = document.getElementById('mbOrbitToggleBtn');

      /* Closed-form 2D Projective Homography mapping [0,W]x[0,H] -> 4 screen corners (p0=TL, p1=TR, p2=BL, p3=BR)
         Snaps to native 2D translate3d + scale when facing straight-on for 100% pixel-accurate Safari/Chrome iframe pointer events! */
      function computeHomographyMatrix3d(W, H, p0, p1, p2, p3) {
        const dx1 = p1.x - p3.x, dy1 = p1.y - p3.y;
        const dx2 = p2.x - p3.x, dy2 = p2.y - p3.y;
        const sx = p0.x - p1.x - p2.x + p3.x;
        const sy = p0.y - p1.y - p2.y + p3.y;
        const det = dx1 * dy2 - dx2 * dy1;
        if (Math.abs(det) < 1e-5) return null;

        let g = (sx * dy2 - dx2 * sy) / det;
        let h = (dx1 * sy - sx * dy1) / det;
        if (Math.abs(g / W) < 2.2e-5 && Math.abs(h / H) < 2.2e-5 && Math.abs(p1.y - p0.y) < 1.5 && Math.abs(p2.x - p0.x) < 1.5) {
          const scaleX = (p1.x - p0.x) / W;
          const scaleY = (p2.y - p0.y) / H;
          return `translate3d(${p0.x.toFixed(2)}px, ${p0.y.toFixed(2)}px, 0) scale(${scaleX.toFixed(6)}, ${scaleY.toFixed(6)})`;
        }
        const a = p1.x - p0.x + g * p1.x;
        const b = p2.x - p0.x + h * p2.x;
        const c = p0.x;
        const d = p1.y - p0.y + g * p1.y;
        const e = p2.y - p0.y + h * p2.y;
        const f = p0.y;

        return `matrix3d(${(a / W).toFixed(7)}, ${(d / W).toFixed(7)}, 0, ${(g / W).toFixed(9)}, ${(b / H).toFixed(7)}, ${(e / H).toFixed(7)}, 0, ${(h / H).toFixed(9)}, 0, 0, 1, 0, ${c.toFixed(2)}, ${f.toFixed(2)}, 0, 1)`;
      }

      /* Until the MacBook scene exists, remember the scroll progress so it starts in the right pose */
      let pendingMbProgress = 0;
      let setScrollProgress3D = (val) => { pendingMbProgress = val; };

      /* Building the MacBook (geometry, procedural textures, environment map) is the most expensive
         thing on the page, so it waits until the stage is close or the browser is idle, and never
         happens while the stage is hidden (phones). */
      let mbBuilt = false;
      function initMacbook3D() {
        if (mbBuilt || !(window.THREE && mbCanvas && mb3dViewport && mbScreenHomography)) return;
        if (!mb3dViewport.offsetWidth) return;
        mbBuilt = true;
        const mbRenderer = new THREE.WebGLRenderer({ canvas: mbCanvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
        const Qmb = window.RGQuality;
        Qmb?.checkRenderer(mbRenderer.getContext());
        const mbDpr = () => Qmb ? Qmb.dpr([0.75, 1, 1.5]) : Math.min(window.devicePixelRatio || 1, 1.5);
        mbRenderer.setPixelRatio(mbDpr());
        Qmb?.onChange(() => { mbRenderer.setPixelRatio(mbDpr()); resizeMbStage(); });
        mbRenderer.toneMapping = THREE.ACESFilmicToneMapping;
        mbRenderer.toneMappingExposure = 1.18;

        const mbScene = new THREE.Scene();
        const mbCam = new THREE.PerspectiveCamera(34, 1.6, 0.1, 30);

        /* Procedural Studio HDRI Softbox Environment for authentic Apple CNC Aluminum reflections */
        const pmrem = new THREE.PMREMGenerator(mbRenderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x12110F);
        const addSoftbox = (w, h, col, intensity, pos, look) => {
          const m = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(intensity), side: THREE.DoubleSide })
          );
          m.position.set(pos[0], pos[1], pos[2]);
          m.lookAt(look[0], look[1], look[2]);
          envScene.add(m);
        };
        addSoftbox(12, 7, 0xFFF8EC, 3.4, [0, 7.5, 1.5], [0, 0, 0]);
        addSoftbox(8, 5, 0xFFFFFF, 2.4, [-7.5, 3.5, 4.5], [0, 0, 0]);
        addSoftbox(8, 5, 0xEAEFF7, 2.5, [7.5, 4.2, -3.5], [0, 0, 0]);
        addSoftbox(10, 3, 0xE6D2AF, 1.5, [0, -1.5, 7.5], [0, 0, 0]);
        mbScene.environment = pmrem.fromScene(envScene, 0.035).texture;
        pmrem.dispose();

        /* Bead-blasted anodized micro-grain roughness texture */
        const grainCv = document.createElement('canvas');
        grainCv.width = 128; grainCv.height = 128;
        const gCtx = grainCv.getContext('2d');
        const gImg = gCtx.createImageData(128, 128);
        for (let i = 0; i < gImg.data.length; i += 4) {
          const v = 212 + Math.floor(Math.random() * 34);
          gImg.data[i] = v; gImg.data[i + 1] = v; gImg.data[i + 2] = v; gImg.data[i + 3] = 255;
        }
        gCtx.putImageData(gImg, 0, 0);
        const anodizedGrainTex = new THREE.CanvasTexture(grainCv);
        anodizedGrainTex.wrapS = anodizedGrainTex.wrapT = THREE.RepeatWrapping;
        anodizedGrainTex.repeat.set(8, 6);

        /* CNC Anodized Aluminum Materials (Space Black <-> Classic Silver) */
        const aluminumMat = new THREE.MeshStandardMaterial({
          color: 0x282624,
          metalness: 0.89,
          roughness: 0.25,
          roughnessMap: anodizedGrainTex,
          envMapIntensity: 1.55
        });
        const darkWellMat = new THREE.MeshStandardMaterial({
          color: 0x0F0F11,
          metalness: 0.32,
          roughness: 0.72,
          envMapIntensity: 0.7
        });
        const keycapMat = new THREE.MeshStandardMaterial({
          color: 0x17171A,
          metalness: 0.20,
          roughness: 0.40,
          envMapIntensity: 0.9
        });
        const keyBacklightMat = new THREE.MeshBasicMaterial({
          color: 0xF2F6FA,
          transparent: true,
          opacity: 0.0
        });
        const trackpadMat = new THREE.MeshPhysicalMaterial({
          color: 0x242220,
          metalness: 0.45,
          roughness: 0.20,
          clearcoat: 0.55,
          clearcoatRoughness: 0.18,
          envMapIntensity: 1.2
        });
        const portSlotMat = new THREE.MeshStandardMaterial({
          color: 0x060607,
          metalness: 0.65,
          roughness: 0.35
        });

        let isSilverFinish = false;
        mbFinishBtn?.addEventListener('click', () => {
          isSilverFinish = !isSilverFinish;
          aluminumMat.color.setHex(isSilverFinish ? 0xD2CFC8 : 0x282624);
          aluminumMat.roughness = isSilverFinish ? 0.21 : 0.25;
          trackpadMat.color.setHex(isSilverFinish ? 0xC6C3BC : 0x242220);
          mbFinishSwatch?.classList.toggle('silver', isSilverFinish);
          if (mbFinishLabel) mbFinishLabel.textContent = isSilverFinish ? 'Plata Studio' : 'Space Black';
          wakeMb3D();
        });

        function makeRoundedRectShape(w, h, r) {
          const s = new THREE.Shape();
          const hw = w * 0.5, hh = h * 0.5;
          s.moveTo(-hw + r, -hh);
          s.lineTo(hw - r, -hh);
          s.quadraticCurveTo(hw, -hh, hw, -hh + r);
          s.lineTo(hw, hh - r);
          s.quadraticCurveTo(hw, hh, hw - r, hh);
          s.lineTo(-hw + r, hh);
          s.quadraticCurveTo(-hw, hh, -hw, hh - r);
          s.lineTo(-hw, -hh + r);
          s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
          return s;
        }

        const macGroup = new THREE.Group();
        mbScene.add(macGroup);

        /* Soft Studio Ground Contact Shadow under the 4 rubber feet */
        const shadCv = document.createElement('canvas');
        shadCv.width = 512; shadCv.height = 512;
        const sCtx = shadCv.getContext('2d');
        const sGrad = sCtx.createRadialGradient(256, 256, 40, 256, 256, 245);
        sGrad.addColorStop(0, 'rgba(0,0,0,0.68)');
        sGrad.addColorStop(0.55, 'rgba(0,0,0,0.30)');
        sGrad.addColorStop(1, 'rgba(0,0,0,0)');
        sCtx.fillStyle = sGrad;
        sCtx.fillRect(0, 0, 512, 512);
        const shadowPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(5.1, 3.7),
          new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadCv), transparent: true, depthWrite: false, opacity: 0.85 })
        );
        shadowPlane.rotation.x = -Math.PI / 2;
        shadowPlane.position.y = -0.142;
        macGroup.add(shadowPlane);

        /* 1. UNIBODY CNC BASE CHASSIS (Top deck at y = 0.000, bottom at y = -0.123) */
        const baseGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(3.54, 2.46, 0.14), {
          depth: 0.095,
          bevelEnabled: true,
          bevelThickness: 0.014,
          bevelSize: 0.014,
          bevelSegments: 5,
          curveSegments: 18
        });
        const baseMesh = new THREE.Mesh(baseGeo, aluminumMat);
        baseMesh.rotation.x = Math.PI / 2;
        baseMesh.position.y = -0.014;
        macGroup.add(baseMesh);

        /* 4 Machined Rubber Feet */
        const footGeo = new THREE.CylinderGeometry(0.15, 0.14, 0.018, 24);
        [[-1.38, -0.92], [1.38, -0.92], [-1.38, 0.92], [1.38, 0.92]].forEach(([fx, fz]) => {
          const foot = new THREE.Mesh(footGeo, darkWellMat);
          foot.position.set(fx, -0.130, fz);
          macGroup.add(foot);
        });

        /* Front Thumb-Scoop Cutout Lip */
        const scoopMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.024, 0.042), portSlotMat);
        scoopMesh.position.set(0, -0.008, 1.236);
        macGroup.add(scoopMesh);

        /* Left & Right Side I/O Ports (MagSafe 3, 3x Thunderbolt 5, HDMI, SDXC, Audio) */
        const addSidePort = (sideX, zPos, zLen, yHeight, isRound = false) => {
          const geo = isRound
            ? new THREE.CylinderGeometry(yHeight * 0.5, yHeight * 0.5, 0.016, 16)
            : new THREE.BoxGeometry(0.016, yHeight, zLen);
          const m = new THREE.Mesh(geo, portSlotMat);
          if (isRound) m.rotation.z = Math.PI / 2;
          m.position.set(sideX, -0.056, zPos);
          macGroup.add(m);
        };
        /* Left flank: MagSafe 3 + 2x Thunderbolt 5 + 3.5mm Audio */
        addSidePort(-1.780, -0.82, 0.15, 0.028);
        addSidePort(-1.780, -0.56, 0.095, 0.024);
        addSidePort(-1.780, -0.37, 0.095, 0.024);
        addSidePort(-1.780, -0.18, 0.036, 0.030, true);
        /* Right flank: HDMI + Thunderbolt 5 + SDXC */
        addSidePort(1.780, -0.78, 0.16, 0.030);
        addSidePort(1.780, -0.52, 0.095, 0.024);
        addSidePort(1.780, -0.22, 0.24, 0.018);

        /* Recessed Double-Anodized Matte Black Keyboard Well */
        const kbWell = new THREE.Mesh(new THREE.ShapeGeometry(makeRoundedRectShape(2.82, 1.10, 0.045)), darkWellMat);
        kbWell.rotation.x = -Math.PI / 2;
        kbWell.position.set(0, 0.0014, -0.34);
        macGroup.add(kbWell);

        /* 78 Physical 3D Concave Keycaps + Dynamic Warm Backlight Underglow */
        const kbRows = [
          { z: -0.80, h: 0.115, keys: [1.35, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.05] },
          { z: -0.63, h: 0.155, keys: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5] },
          { z: -0.44, h: 0.155, keys: [1.45, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.05] },
          { z: -0.25, h: 0.155, keys: [1.72, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.78] },
          { z: -0.06, h: 0.155, keys: [2.22, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.28] },
          { z:  0.13, h: 0.155, keys: [1, 1, 1, 1.28, 5.14, 1.28, 1, 0.92, 0.92, 0.92] }
        ];
        const keyRects = [];
        const kbSpanW = 2.72;
        kbRows.forEach((row) => {
          const sumU = row.keys.reduce((a, b) => a + b, 0);
          const gap = 0.022;
          const netW = kbSpanW - gap * (row.keys.length - 1);
          let curX = -kbSpanW * 0.5;
          row.keys.forEach((u) => {
            const kw = (u / sumU) * netW;
            keyRects.push({ x: curX + kw * 0.5, z: row.z, w: kw, h: row.h });
            curX += kw + gap;
          });
        });

        const unitKeyGeo = new THREE.BoxGeometry(1, 0.015, 1);
        const unitGlowGeo = new THREE.PlaneGeometry(1.05, 1.05);
        const keyInst = new THREE.InstancedMesh(unitKeyGeo, keycapMat, keyRects.length);
        const glowInst = new THREE.InstancedMesh(unitGlowGeo, keyBacklightMat, keyRects.length);
        const dummy = new THREE.Object3D();
        keyRects.forEach((kr, idx) => {
          dummy.position.set(kr.x, 0.0095, kr.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(kr.w, 1, kr.h);
          dummy.updateMatrix();
          keyInst.setMatrixAt(idx, dummy.matrix);

          dummy.position.set(kr.x, 0.0022, kr.z);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.set(kr.w, kr.h, 1);
          dummy.updateMatrix();
          glowInst.setMatrixAt(idx, dummy.matrix);
        });
        macGroup.add(glowInst);
        macGroup.add(keyInst);

        /* Touch ID Ring on top-right key */
        const touchIdRing = new THREE.Mesh(
          new THREE.RingGeometry(0.036, 0.044, 24),
          new THREE.MeshStandardMaterial({ color: 0x8E8980, metalness: 0.92, roughness: 0.2 })
        );
        touchIdRing.rotation.x = -Math.PI / 2;
        const lastTopKey = keyRects[13];
        touchIdRing.position.set(lastTopKey.x, 0.0175, lastTopKey.z);
        macGroup.add(touchIdRing);

        /* Micro-Perforated Left & Right Speaker Grilles */
        const spkCv = document.createElement('canvas');
        spkCv.width = 64; spkCv.height = 256;
        const spCtx = spkCv.getContext('2d');
        spCtx.clearRect(0, 0, 64, 256);
        spCtx.fillStyle = 'rgba(10,10,12,0.72)';
        for (let py = 6; py < 252; py += 6) {
          for (let px = 8; px < 58; px += 6) {
            spCtx.beginPath(); spCtx.arc(px, py, 1.35, 0, Math.PI * 2); spCtx.fill();
          }
        }
        const spkTex = new THREE.CanvasTexture(spkCv);
        const spkMat = new THREE.MeshBasicMaterial({ map: spkTex, transparent: true, opacity: 0.85 });
        [-1.56, 1.56].forEach((sx) => {
          const spk = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 1.04), spkMat);
          spk.rotation.x = -Math.PI / 2;
          spk.position.set(sx, 0.0017, -0.34);
          macGroup.add(spk);
        });

        /* Force Touch Satin Glass Trackpad + Recessed Seam */
        const tpBorder = new THREE.Mesh(new THREE.ShapeGeometry(makeRoundedRectShape(1.56, 0.94, 0.055)), portSlotMat);
        tpBorder.rotation.x = -Math.PI / 2;
        tpBorder.position.set(0, 0.0014, 0.68);
        macGroup.add(tpBorder);

        const tpGlass = new THREE.Mesh(new THREE.ShapeGeometry(makeRoundedRectShape(1.545, 0.925, 0.052)), trackpadMat);
        tpGlass.rotation.x = -Math.PI / 2;
        tpGlass.position.set(0, 0.0019, 0.68);
        macGroup.add(tpGlass);

        /* Cylindrical Matte-Black Hinge Clutch Barrel */
        const hingeBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.88, 28), darkWellMat);
        hingeBarrel.rotation.z = Math.PI / 2;
        hingeBarrel.position.set(0, 0.002, -1.18);
        macGroup.add(hingeBarrel);

        /* 2. UNIBODY CNC DISPLAY LID (Hinged at y = 0.016, z = -1.19) */
        const lidPivot = new THREE.Group();
        lidPivot.position.set(0, 0.016, -1.19);
        macGroup.add(lidPivot);

        const lidGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(3.54, 2.46, 0.14), {
          depth: 0.032,
          bevelEnabled: true,
          bevelThickness: 0.010,
          bevelSize: 0.010,
          bevelSegments: 5,
          curveSegments: 18
        });
        const lidShellMesh = new THREE.Mesh(lidGeo, aluminumMat);
        lidShellMesh.rotation.x = Math.PI / 2;
        lidShellMesh.position.set(0, 0.042, 1.19);
        lidPivot.add(lidShellMesh);

        /* Mirror-Polished Vector Apple Emblem on Outer Lid */
        const apCv = document.createElement('canvas');
        apCv.width = 512; apCv.height = 512;
        const apCtx = apCv.getContext('2d');
        apCtx.clearRect(0, 0, 512, 512);
        apCtx.save();
        apCtx.translate(64, 48);
        apCtx.scale(16.2, 16.2);
        apCtx.fillStyle = '#FFFFFF';
        apCtx.fill(new Path2D('M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.08-.52 2.72-1.3Z'));
        apCtx.restore();
        const appleAlphaTex = new THREE.CanvasTexture(apCv);
        const appleMirrorMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(0.46, 0.46),
          new THREE.MeshPhysicalMaterial({
            color: 0xFFFFFF,
            alphaMap: appleAlphaTex,
            transparent: true,
            alphaTest: 0.12,
            metalness: 1.0,
            roughness: 0.03,
            clearcoat: 1.0,
            envMapIntensity: 2.6
          })
        );
        appleMirrorMesh.rotation.x = -Math.PI / 2;
        appleMirrorMesh.position.set(0, 0.0532, 1.19);
        lidPivot.add(appleMirrorMesh);

        /* Anti-Reflective Pitch-Black XDR Display Bezel + Glowing Sequoia Wallpaper Fallback Plane */
        const innerBezelGlass = new THREE.Mesh(
          new THREE.ShapeGeometry(makeRoundedRectShape(3.46, 2.38, 0.11)),
          new THREE.MeshBasicMaterial({ color: 0x050507 })
        );
        innerBezelGlass.rotation.x = Math.PI / 2;
        innerBezelGlass.position.set(0, -0.0012, 1.19);
        lidPivot.add(innerBezelGlass);

        const wpTex = new THREE.TextureLoader().load('./assets/mac/sequoia-wallpaper.webp', () => wakeMb3D());
        wpTex.colorSpace = THREE.SRGBColorSpace;
        const lcdBackingMat = new THREE.MeshBasicMaterial({ map: wpTex });
        const lcdBackingMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.38, 2.15), lcdBackingMat);
        lcdBackingMesh.rotation.x = Math.PI / 2;
        lcdBackingMesh.rotation.z = Math.PI;
        lcdBackingMesh.scale.x = -1;
        lcdBackingMesh.position.set(0, -0.0022, 1.195);
        lidPivot.add(lcdBackingMesh);

        /* Dynamic Studio Lights (Key + Rim + Back Edge Silhouette Kicker) */
        const keyLight = new THREE.DirectionalLight(0xFFFFFF, 2.4);
        keyLight.position.set(-3.5, 5.4, 4.2);
        mbScene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xEEF3F8, 2.2);
        rimLight.position.set(4.2, 4.0, -3.8);
        mbScene.add(rimLight);

        const backEdgeLight = new THREE.DirectionalLight(0xDCE6F0, 1.45);
        backEdgeLight.position.set(-2.2, 2.8, -4.8);
        mbScene.add(backEdgeLight);

        const screenBounceLight = new THREE.PointLight(0x7DA8E8, 0.0, 3.2);
        screenBounceLight.position.set(0, 0.55, -0.35);
        macGroup.add(screenBounceLight);

        window.__syncMacbookStudioLight = (lightOn) => {
          mbRenderer.toneMappingExposure = lightOn ? 1.34 : 1.22;
          keyLight.intensity = lightOn ? 2.85 : 2.4;
          wakeMb3D();
        };

        /* Exact 4 LCD Corners in lidPivot local space (3.38 x 2.15 -> ultra-slim Apple M4 Pro bezels!) */
        const lcdLocalTL = new THREE.Vector3(-1.69, -0.0025, 2.27);
        const lcdLocalTR = new THREE.Vector3( 1.69, -0.0025, 2.27);
        const lcdLocalBL = new THREE.Vector3(-1.69, -0.0025, 0.12);
        const lcdLocalBR = new THREE.Vector3( 1.69, -0.0025, 0.12);
        const tmpV = new THREE.Vector3();
        const tmpN = new THREE.Vector3();
        const tmpC = new THREE.Vector3();

        let scrollProg = prefersReduced ? 1 : 0;
        let smoothProg = scrollProg;
        let inspectMode = false;
        let userOrbitYaw = -0.44;
        let userOrbitPitch = 0.28;
        let draggingOrbit = false;
        let dragStart = { x: 0, y: 0, yaw: 0, pitch: 0 };
        let mouseStageX = 0, mouseStageY = 0;
        let stageInView = true;
        let mbRAF = 0;

        function setInspectMode(on) {
          inspectMode = on;
          mbOrbitToggleBtn?.classList.toggle('active', on);
          if (on) {
            userOrbitYaw = -0.46;
            userOrbitPitch = 0.26;
          }
          wakeMb3D();
        }
        mbOrbitToggleBtn?.addEventListener('click', () => setInspectMode(!inspectMode));

        mbCanvas.addEventListener('pointerdown', (e) => {
          draggingOrbit = true;
          mbCanvas.setPointerCapture?.(e.pointerId);
          if (!inspectMode && smoothProg > 0.52) setInspectMode(true);
          dragStart = { x: e.clientX, y: e.clientY, yaw: userOrbitYaw, pitch: userOrbitPitch };
          wakeMb3D();
        });
        window.addEventListener('pointermove', (e) => {
          const r = mb3dViewport.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            mouseStageX = ((e.clientX - (r.left + r.width * 0.5)) / (r.width * 0.5));
            mouseStageY = ((e.clientY - (r.top + r.height * 0.5)) / (r.height * 0.5));
            mouseStageX = Math.max(-1, Math.min(1, mouseStageX));
            mouseStageY = Math.max(-1, Math.min(1, mouseStageY));
          }
          if (draggingOrbit) {
            userOrbitYaw = Math.max(-1.05, Math.min(1.05, dragStart.yaw + (e.clientX - dragStart.x) * 0.0065));
            userOrbitPitch = Math.max(0.05, Math.min(0.68, dragStart.pitch + (e.clientY - dragStart.y) * 0.0045));
          }
          if (stageInView) wakeMb3D();
        }, { passive: true });
        window.addEventListener('pointerup', () => { draggingOrbit = false; });

        let vpW = 1200, vpH = 740;
        function resizeMbStage() {
          vpW = mb3dViewport.clientWidth || 1200;
          vpH = mb3dViewport.clientHeight || 720;
          mbCam.aspect = vpW / Math.max(1, vpH);
          mbCam.updateProjectionMatrix();
          mbRenderer.setSize(vpW, vpH, false);
          wakeMb3D();
        }
        window.addEventListener('resize', resizeMbStage);
        resizeMbStage();

        const smoothstep = (e0, e1, x) => {
          const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
          return t * t * (3 - 2 * t);
        };
        const lerp = (a, b, t) => a + (b - a) * t;

        function projectCorner(localVec) {
          tmpV.copy(localVec).applyMatrix4(lidPivot.matrixWorld).project(mbCam);
          return {
            x: (tmpV.x * 0.5 + 0.5) * vpW,
            y: (-tmpV.y * 0.5 + 0.5) * vpH
          };
        }

        let mbLastFrameAt = 0;
        function renderMbFrame() {
          const nowMb = performance.now();
          if (mbLastFrameAt) Qmb?.sample(nowMb - mbLastFrameAt);
          mbLastFrameAt = nowMb;
          smoothProg += (scrollProg - smoothProg) * 0.16;
          const p = inspectMode ? Math.max(smoothProg, 0.48) : smoothProg;

          /* Fluid overlapping choreography:
             - 0.02 -> 0.44: Lid opens smoothly 0° -> 92° and chassis glides straight-on
             - 0.24 -> 0.66: Camera glides seamlessly into full Retina Workstation (no pause!)
             - 0.66 -> 1.00: Generous 34% dwell plateau where the MacBook stays locked & interactive */
          const openT = inspectMode ? 1.0 : smoothstep(0.02, 0.44, p);
          const zoomT = inspectMode ? 0.0 : smoothstep(0.24, 0.66, p);

          /* Hinge opens from 0° (flush closed!) -> 94° mid-orbit -> 90° perpendicular at full workstation zoom */
          const midOpenRad = THREE.MathUtils.degToRad(94);
          const workOpenRad = Math.PI * 0.5;
          const lidRad = lerp(0, lerp(midOpenRad, workOpenRad, zoomT), openT);
          lidPivot.rotation.x = -lidRad;

          /* Chassis Yaw & Pitch */
          let targetYaw, targetPitch;
          if (inspectMode) {
            targetYaw = userOrbitYaw;
            targetPitch = 0;
          } else {
            const unboxYaw = -0.44; /* Dramatic 3/4 Apple Studio unboxing angle */
            const hoverParallaxYaw = mouseStageX * 0.045 * (1 - zoomT);
            targetYaw = lerp(unboxYaw, 0, smoothstep(0.04, 0.46, p)) + hoverParallaxYaw;
            targetPitch = mouseStageY * 0.022 * (1 - zoomT);
          }
          macGroup.rotation.y = targetYaw;
          macGroup.rotation.x = targetPitch;

          /* Subtle moving keylight reflection across the metal */
          keyLight.position.x = -3.2 + mouseStageX * 1.4;
          keyLight.position.y = 5.0 - mouseStageY * 0.8;

          /* Dynamic Keyboard Backlight + Screen Bounce Light */
          const glowStrength = smoothstep(0.14, 0.45, openT);
          keyBacklightMat.opacity = glowStrength * 0.62;
          screenBounceLight.intensity = glowStrength * 0.65;

          /* Camera Position & LookAt (places 3D MacBook cleanly below top header bar!) */
          const tanHalf = Math.tan(THREE.MathUtils.degToRad(mbCam.fov * 0.5));
          const distH = 1.34 / tanHalf;
          const distW = (1.84 / Math.max(0.52, mbCam.aspect)) / tanHalf;
          const workCamZ = -1.188 + Math.max(distH, distW);

          if (inspectMode) {
            const dist = Math.max(4.75, distW * 1.22);
            mbCam.position.set(0, 0.88 + Math.sin(userOrbitPitch) * dist, Math.cos(userOrbitPitch) * dist - 0.3);
            mbCam.lookAt(0, 1.18, -0.35);
          } else {
            const unboxCamY = 1.66, unboxCamZ = Math.max(4.15, distW * 1.08);
            const openCamY = 1.42, openCamZ = Math.max(4.10, distW * 1.06);
            const midY = lerp(unboxCamY, openCamY, openT);
            const midZ = lerp(unboxCamZ, openCamZ, openT);

            mbCam.position.set(
              0,
              lerp(midY, 1.32, zoomT),
              lerp(midZ, workCamZ, zoomT)
            );
            mbCam.lookAt(
              0,
              lerp(lerp(0.24, 1.14, openT), 1.32, zoomT),
              lerp(lerp(0.05, -0.55, openT), -1.188, zoomT)
            );
          }

          mbScene.updateMatrixWorld(true);
          mbRenderer.render(mbScene, mbCam);

          /* Project Live HTML #mbScreenHomography onto the 3D Inner Display Glass! */
          const degOpen = Math.round(THREE.MathUtils.radToDeg(lidRad));
          tmpN.set(0, -1, 0).applyQuaternion(lidPivot.getWorldQuaternion(new THREE.Quaternion()));
          lcdBackingMesh.getWorldPosition(tmpC);
          const toCam = tmpV.copy(mbCam.position).sub(tmpC).normalize();
          const facing = tmpN.dot(toCam);

          if (degOpen > 18 && facing > 0.08) {
            const pTL = projectCorner(lcdLocalTL);
            const pTR = projectCorner(lcdLocalTR);
            const pBL = projectCorner(lcdLocalBL);
            const pBR = projectCorner(lcdLocalBR);
            const matStr = computeHomographyMatrix3d(1280, 800, pTL, pTR, pBL, pBR);
            if (matStr) {
              const screenAlpha = smoothstep(18, 34, degOpen);
              mbScreenHomography.style.visibility = 'visible';
              mbScreenHomography.style.opacity = screenAlpha.toFixed(3);
              mbScreenHomography.style.transform = matStr;
              /* Only capture pointer/wheel inside the Mac screen once fully zoomed in (prevents scroll hijacking!) */
              mbScreenHomography.style.pointerEvents = (zoomT >= 0.88 && !draggingOrbit) ? 'auto' : 'none';
              if (mbWakeVeil) mbWakeVeil.style.opacity = (1 - smoothstep(20, 46, degOpen)).toFixed(3);
              if (mbGlassReflection) mbGlassReflection.style.opacity = (1 - zoomT * 0.85).toFixed(3);
            }
          } else {
            mbScreenHomography.style.visibility = 'hidden';
            mbScreenHomography.style.opacity = '0';
            mbScreenHomography.style.pointerEvents = 'none';
          }

          if (lidReadout) {
            if (inspectMode) {
              lidReadout.textContent = currentLang === 'en' ? '3D CHASSIS · DRAG TO ORBIT' : 'CHASIS 3D · ARRASTRA PARA ROTAR';
            } else if (zoomT > 0.65) {
              lidReadout.textContent = currentLang === 'en' ? 'MACOS SEQUOIA · LIVE WORKSTATION' : 'MACOS SEQUOIA · ESTACIÓN ACTIVA';
            } else {
              lidReadout.textContent = `UNIBODY 3D · ${degOpen}°`;
            }
          }
          stageSticky?.classList.toggle('zoomed-max', degOpen >= 14 || inspectMode);
          if (zoomT > 0.45 && degOpen >= 56) window.__macShowcase?.();

          const stillSettling = Math.abs(scrollProg - smoothProg) > 0.0006 || draggingOrbit;
          mbRAF = stillSettling ? requestAnimationFrame(renderMbFrame) : 0;
          if (!mbRAF) mbLastFrameAt = 0;
        }

        function wakeMb3D() {
          if (!mbRAF) mbRAF = requestAnimationFrame(renderMbFrame);
        }

        setScrollProgress3D = (val) => {
          scrollProg = val;
          if (inspectMode && Math.abs(val - smoothProg) > 0.06) setInspectMode(false);
          wakeMb3D();
        };

        if ('IntersectionObserver' in window) {
          new IntersectionObserver((entries) => {
            stageInView = entries[0]?.isIntersecting ?? true;
            if (stageInView) wakeMb3D();
          }, { threshold: 0.01 }).observe(mb3dViewport);
        }

        /* Ensure jumping to MacBook exits 3D orbit inspect mode for straight-on app interaction */
        document.getElementById('enterMacCta')?.addEventListener('click', () => setInspectMode(false));
        document.querySelectorAll('[data-jump-macbook]').forEach(b => b.addEventListener('click', () => setInspectMode(false)));

        if (isLightMode) window.__syncMacbookStudioLight?.(true);
        setScrollProgress3D(pendingMbProgress);
        wakeMb3D();
      }

      if (mb3dViewport) {
        if ('IntersectionObserver' in window) {
          const nearStage = new IntersectionObserver((entries) => {
            if (entries.some(e => e.isIntersecting)) { initMacbook3D(); if (mbBuilt) nearStage.disconnect(); }
          }, { rootMargin: '150% 0px 150% 0px' });
          nearStage.observe(mb3dViewport);
        } else {
          initMacbook3D();
        }
        /* Idle build a few seconds after load so the first scroll into the stage is smooth */
        window.addEventListener('load', () => {
          const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1));
          setTimeout(() => idle(() => initMacbook3D(), { timeout: 4000 }), 3500);
        });
        window.addEventListener('resize', () => { if (!mbBuilt) initMacbook3D(); }, { passive: true });
      }

      /* =====================================================
         7. GSAP SCROLL CHOREOGRAPHY (MANIFESTO + 3D MACBOOK + REVEALS)
         ===================================================== */
      if (window.gsap && window.ScrollTrigger && !prefersReduced) {
        gsap.registerPlugin(ScrollTrigger);

        /* Hero intro timeline lives in assets/js/motion.js */

        /* Word-by-word Scroll Illumination below the Hero! */
        if (scrollManifestoEl) {
          ScrollTrigger.create({
            trigger: scrollManifestoEl,
            start: 'top 82%',
            end: 'bottom 42%',
            scrub: 0.35,
            onUpdate: (self) => updateManifestoIllumination(self.progress)
          });
        }

        /* 3D Unibody MacBook Pro Scroll Choreography */
        ScrollTrigger.create({
          trigger: '#stage',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.35,
          onUpdate: (self) => setScrollProgress3D(self.progress)
        });

        gsap.utils.toArray('.reveal-up').forEach(el => {
          gsap.from(el, {
            y: 24, opacity: 0, duration: 0.72, ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true }
          });
        });

        /* Deterministic nav active-state spy (immune to ScrollTrigger refresh & details toggle) */
        const navSections = ['stage', 'work', 'cv', 'contact']
          .map(id => ({ id, el: document.getElementById(id) }))
          .filter(s => s.el)
          .sort((a, b) => a.el.getBoundingClientRect().top - b.el.getBoundingClientRect().top);
        let lastNavId = null;
        let navTick = false;
        function syncActiveNav() {
          navTick = false;
          const y = window.scrollY;
          const vh = window.innerHeight;
          const maxScroll = document.documentElement.scrollHeight - vh;
          let activeId = null;
          if (maxScroll > 100 && y >= maxScroll - 60) {
            activeId = 'contact';
          } else {
            const probe = y + vh * 0.42;
            for (const s of navSections) {
              const top = s.el.getBoundingClientRect().top + y;
              if (probe >= top) activeId = s.id;
            }
          }
          if (activeId !== lastNavId) {
            lastNavId = activeId;
            document.querySelectorAll('[data-nav]').forEach(l => l.classList.toggle('active', l.dataset.nav === activeId));
            refreshNavSlider();
          }
        }
        window.addEventListener('scroll', () => {
          if (!navTick) { navTick = true; requestAnimationFrame(syncActiveNav); }
        }, { passive: true });
        window.addEventListener('resize', syncActiveNav, { passive: true });
        syncActiveNav();
      } else {
        updateManifestoIllumination(1);
        setScrollProgress3D(1);
      }
    })();
