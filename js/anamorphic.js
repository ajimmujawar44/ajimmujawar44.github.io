import * as THREE from "three";

/* Anamorphic light streaks: glowing lights that stretch into long horizontal flares,
   like the three.js "anamorphic" post-processing look. Written as one lightweight
   fragment shader, so it works in every browser (no WebGPU needed). */

const canvas = document.querySelector("#light-canvas");
const stage = canvas && canvas.parentElement;
if (canvas && stage) init();

function init() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  } catch (e) {
    stage.style.display = "none"; // no WebGL: skip the visual
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uPointerAmt: { value: 0 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uPointer;
      uniform float uPointerAmt;

      // One light: bright core + thin long horizontal streak + soft haze
      vec3 flare(vec2 p, vec2 c, vec3 col, float power) {
        vec2 d = p - c;
        float core   = 0.00055 / (dot(d, d) + 0.00022);
        float streak = exp(-abs(d.y) * 95.0) * exp(-abs(d.x) * 1.5) * 0.30;
        float haze   = exp(-abs(d.y) * 13.0) * exp(-abs(d.x) * 3.0) * 0.06;
        vec3 streakCol = col * vec3(0.55, 0.8, 1.25);       // anamorphic flares lean blue
        return power * (col * core + streakCol * streak + col * haze);
      }

      void main() {
        float aspect = uRes.x / uRes.y;
        vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
        vec3 mint = vec3(0.47, 0.88, 0.76);
        vec3 blue = vec3(0.56, 0.66, 1.0);
        vec3 col = vec3(0.0);

        for (int i = 0; i < 5; i++) {
          float fi = float(i);
          float x = sin(uTime * 0.14 + fi * 1.7) * aspect * 0.40;
          float y = -0.06 + sin(uTime * 0.30 + fi * 2.3) * 0.05;
          float pulse = 0.75 + 0.25 * sin(uTime * 0.9 + fi * 3.1);
          vec3 c = mix(mint, blue, fract(fi * 0.37 + 0.1));
          col += flare(p, vec2(x, y), c, pulse);
        }

        // Light that follows the cursor
        col += flare(p, uPointer, vec3(0.8, 1.0, 0.95), 1.15 * uPointerAmt);

        // Faint horizon line
        float line = exp(-abs(p.y + 0.06) * 240.0) * 0.10 * smoothstep(aspect * 0.5, 0.0, abs(p.x));
        col += blue * line;

        col = 1.0 - exp(-col * 1.35);                        // soft tone-mapping
        float a = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
        gl_FragColor = vec4(col / max(a, 0.001), a);
      }`
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  function resize() {
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  // Pointer: smoothly drifts toward the cursor while it is over the visual
  const target = new THREE.Vector2(0, 0);
  let hovering = false;
  addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    hovering = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (hovering) {
      const aspect = r.width / r.height;
      target.set(((e.clientX - r.left) / r.width - 0.5) * aspect, -((e.clientY - r.top) / r.height - 0.5));
    }
  }, { passive: true });

  function draw(time) {
    uniforms.uTime.value = time;
    uniforms.uPointer.value.lerp(target, 0.08);
    uniforms.uPointerAmt.value += ((hovering ? 1 : 0) - uniforms.uPointerAmt.value) * 0.06;
    renderer.render(scene, camera);
  }

  if (reduced) { draw(3); return; }

  let visible = true, running = false;
  const t0 = performance.now();
  function loop(now) {
    if (!visible || document.hidden) { running = false; return; }
    requestAnimationFrame(loop);
    draw((now - t0) / 1000);
  }
  function start() { if (!running) { running = true; requestAnimationFrame(loop); } }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(stage);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
