import * as THREE from "three";
import { GPUComputationRenderer } from "three/addons/misc/GPUComputationRenderer.js";

/* GPGPU flocking birds, based on the official three.js example "webgl_gpgpu_birds".
   Bird positions and velocities are computed on the GPU, so 1000+ birds run smoothly. */

const canvas = document.querySelector("#bird-canvas");
const hero = document.querySelector("#home");
if (canvas && hero) init();

function init() {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 700px)").matches;

  const WIDTH = small ? 16 : 32;      // 16x16 = 256 birds on phones, 32x32 = 1024 on desktop
  const BIRDS = WIDTH * WIDTH;
  const BOUNDS = 800;
  const BOUNDS_HALF = BOUNDS / 2;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (e) {
    canvas.style.display = "none"; // no WebGL: the page still looks fine
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, 1, 1, 3000);
  camera.position.z = 350;

  // ---------- Shaders ----------
  const velocityShader = /* glsl */ `
    uniform float time;
    uniform float delta;
    uniform float separationDistance;
    uniform float alignmentDistance;
    uniform float cohesionDistance;
    uniform vec3 predator;
    const float PI = 3.141592653589793;
    const float PI_2 = PI * 2.0;
    const float UPPER_BOUNDS = BOUNDS;
    const float SPEED_LIMIT = 9.0;

    void main() {
      float width = resolution.x;
      float height = resolution.y;
      float zoneRadius = separationDistance + alignmentDistance + cohesionDistance;
      float separationThresh = separationDistance / zoneRadius;
      float alignmentThresh = (separationDistance + alignmentDistance) / zoneRadius;
      float zoneRadiusSquared = zoneRadius * zoneRadius;

      vec2 uv = gl_FragCoord.xy / resolution.xy;
      vec3 selfPosition = texture2D(texturePosition, uv).xyz;
      vec3 selfVelocity = texture2D(textureVelocity, uv).xyz;
      vec3 velocity = selfVelocity;
      float limit = SPEED_LIMIT;
      float f, dist, distSquared, percent;
      vec3 dir, birdPosition, birdVelocity;

      // Pointer acts as a "predator": nearby birds scatter away from it
      dir = predator * UPPER_BOUNDS - selfPosition;
      dir.z = 0.;
      dist = length(dir);
      distSquared = dist * dist;
      float preyRadius = 150.0;
      float preyRadiusSq = preyRadius * preyRadius;
      if (dist < preyRadius) {
        f = (distSquared / preyRadiusSq - 1.0) * delta * 100.;
        velocity += normalize(dir) * f;
        limit += 5.0;
      }

      // Gently pull the flock towards the centre
      dir = selfPosition;
      dir.y *= 2.5;
      velocity -= normalize(dir) * delta * 5.;

      for (float y = 0.0; y < height; y++) {
        for (float x = 0.0; x < width; x++) {
          vec2 ref = vec2(x + 0.5, y + 0.5) / resolution.xy;
          birdPosition = texture2D(texturePosition, ref).xyz;
          dir = birdPosition - selfPosition;
          dist = length(dir);
          if (dist < 0.0001) continue;
          distSquared = dist * dist;
          if (distSquared > zoneRadiusSquared) continue;
          percent = distSquared / zoneRadiusSquared;

          if (percent < separationThresh) {                 // separation
            f = (separationThresh / percent - 1.0) * delta;
            velocity -= normalize(dir) * f;
          } else if (percent < alignmentThresh) {           // alignment
            float adjusted = (percent - separationThresh) / (alignmentThresh - separationThresh);
            birdVelocity = texture2D(textureVelocity, ref).xyz;
            f = (0.5 - cos(adjusted * PI_2) * 0.5 + 0.5) * delta;
            velocity += normalize(birdVelocity) * f;
          } else {                                          // cohesion
            float threshDelta = 1.0 - alignmentThresh;
            float adjusted = threshDelta == 0. ? 1. : (percent - alignmentThresh) / threshDelta;
            f = (0.5 - (cos(adjusted * PI_2) * -0.5 + 0.5)) * delta;
            velocity += normalize(dir) * f;
          }
        }
      }

      if (length(velocity) > limit) velocity = normalize(velocity) * limit;
      gl_FragColor = vec4(velocity, 1.0);
    }`;

  const positionShader = /* glsl */ `
    uniform float time;
    uniform float delta;
    void main() {
      vec2 uv = gl_FragCoord.xy / resolution.xy;
      vec4 tmpPos = texture2D(texturePosition, uv);
      vec3 position = tmpPos.xyz;
      vec3 velocity = texture2D(textureVelocity, uv).xyz;
      float phase = tmpPos.w;
      phase = mod(phase + delta + length(velocity.xz) * delta * 3. + max(velocity.y, 0.0) * delta * 6., 62.83);
      gl_FragColor = vec4(position + velocity * delta * 15., phase);
    }`;

  const birdVertexShader = /* glsl */ `
    attribute vec2 reference;
    attribute float birdVertex;
    attribute vec3 birdColor;
    uniform sampler2D texturePosition;
    uniform sampler2D textureVelocity;
    varying vec3 vColor;
    varying float z;

    void main() {
      vec4 tmpPos = texture2D(texturePosition, reference);
      vec3 pos = tmpPos.xyz;
      vec3 velocity = normalize(texture2D(textureVelocity, reference).xyz);
      vec3 newPosition = position;

      if (birdVertex == 4.0 || birdVertex == 7.0) {
        newPosition.y = sin(tmpPos.w) * 5.;     // flap wing tips
      }
      newPosition = mat3(modelMatrix) * newPosition;

      velocity.z *= -1.;
      float xz = length(velocity.xz);
      float x = sqrt(1. - velocity.y * velocity.y);
      float cosry = velocity.x / xz;
      float sinry = velocity.z / xz;
      float cosrz = x;
      float sinrz = velocity.y;
      mat3 maty = mat3(cosry, 0, -sinry, 0, 1, 0, sinry, 0, cosry);
      mat3 matz = mat3(cosrz, sinrz, 0, -sinrz, cosrz, 0, 0, 0, 1);
      newPosition = maty * matz * newPosition;
      newPosition += pos;

      z = newPosition.z;
      vColor = birdColor;
      gl_Position = projectionMatrix * viewMatrix * vec4(newPosition, 1.0);
    }`;

  // Same depth shading as the example (far birds fade), using the profile's bright blue and mint palette
  const birdFragmentShader = /* glsl */ `
    varying vec3 vColor;
    varying float z;
    void main() {
      float shade = 0.2 + (1000. - z) / 1000. * vColor.x;
      vec3 mint = vec3(0.47, 0.88, 0.76);
      vec3 blue = vec3(0.56, 0.66, 1.0);
      vec3 tint = mix(blue, mint, vColor.y);
      gl_FragColor = vec4(tint * (0.55 + shade), clamp(shade * 1.25, 0.15, 1.0));
    }`;

  // ---------- GPU computation ----------
  const gpu = new GPUComputationRenderer(WIDTH, WIDTH, renderer);
  const dtPosition = gpu.createTexture();
  const dtVelocity = gpu.createTexture();

  const pos = dtPosition.image.data;
  for (let i = 0; i < pos.length; i += 4) {
    pos[i] = Math.random() * BOUNDS - BOUNDS_HALF;
    pos[i + 1] = Math.random() * BOUNDS - BOUNDS_HALF;
    pos[i + 2] = Math.random() * BOUNDS - BOUNDS_HALF;
    pos[i + 3] = 1;
  }
  const vel = dtVelocity.image.data;
  for (let i = 0; i < vel.length; i += 4) {
    vel[i] = (Math.random() - 0.5) * 10;
    vel[i + 1] = (Math.random() - 0.5) * 10;
    vel[i + 2] = (Math.random() - 0.5) * 10;
    vel[i + 3] = 1;
  }

  const velocityVariable = gpu.addVariable("textureVelocity", velocityShader, dtVelocity);
  const positionVariable = gpu.addVariable("texturePosition", positionShader, dtPosition);
  gpu.setVariableDependencies(velocityVariable, [positionVariable, velocityVariable]);
  gpu.setVariableDependencies(positionVariable, [positionVariable, velocityVariable]);

  const posU = positionVariable.material.uniforms;
  const velU = velocityVariable.material.uniforms;
  posU.time = { value: 0 };
  posU.delta = { value: 0 };
  velU.time = { value: 1 };
  velU.delta = { value: 0 };
  velU.separationDistance = { value: 20 };
  velU.alignmentDistance = { value: 20 };
  velU.cohesionDistance = { value: 20 };
  velU.predator = { value: new THREE.Vector3(10000, 10000, 0) };
  velocityVariable.material.defines.BOUNDS = BOUNDS.toFixed(2);
  velocityVariable.wrapS = velocityVariable.wrapT = THREE.RepeatWrapping;
  positionVariable.wrapS = positionVariable.wrapT = THREE.RepeatWrapping;

  const error = gpu.init();
  if (error !== null) {
    console.warn("Bird animation disabled:", error);
    canvas.style.display = "none";
    return;
  }

  // ---------- Bird geometry (3 triangles per bird: body + 2 wings) ----------
  const geometry = new THREE.BufferGeometry();
  const tri = 3;
  const points = BIRDS * tri * 3;
  const vertices = new THREE.BufferAttribute(new Float32Array(points * 3), 3);
  const colors = new THREE.BufferAttribute(new Float32Array(points * 3), 3);
  const refs = new THREE.BufferAttribute(new Float32Array(points * 2), 2);
  const birdVertex = new THREE.BufferAttribute(new Float32Array(points), 1);
  geometry.setAttribute("position", vertices);
  geometry.setAttribute("birdColor", colors);
  geometry.setAttribute("reference", refs);
  geometry.setAttribute("birdVertex", birdVertex);

  const shape = [0, 0, -20, 0, 4, -20, 0, 0, 30,      // body
                 0, 0, -15, -20, 0, 0, 0, 0, 15,      // left wing
                 0, 0, 15, 20, 0, 0, 0, 0, -15];      // right wing
  let k = 0;
  for (let b = 0; b < BIRDS; b++) for (let n = 0; n < shape.length; n++) vertices.array[k++] = shape[n];

  const shadeOf = new Float32Array(BIRDS).map(() => 0.4 + Math.random() * 0.4); // brightness per bird
  const tintOf = new Float32Array(BIRDS).map(() => Math.random());               // blue-to-mint mix per bird
  for (let v = 0; v < points; v++) {
    const bird = Math.floor(v / 9);
    colors.array[v * 3] = shadeOf[bird];
    colors.array[v * 3 + 1] = tintOf[bird];
    colors.array[v * 3 + 2] = 0;
    refs.array[v * 2] = (bird % WIDTH) / WIDTH;
    refs.array[v * 2 + 1] = Math.floor(bird / WIDTH) / WIDTH;
    birdVertex.array[v] = v % 9;
  }
  geometry.scale(0.2, 0.2, 0.2);

  const material = new THREE.ShaderMaterial({
    uniforms: { texturePosition: { value: null }, textureVelocity: { value: null } },
    vertexShader: birdVertexShader,
    fragmentShader: birdFragmentShader,
    side: THREE.DoubleSide,
    transparent: true
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.y = Math.PI / 2;
  mesh.matrixAutoUpdate = false;
  mesh.frustumCulled = false;
  mesh.updateMatrix();
  scene.add(mesh);

  // ---------- Sizing ----------
  function resize() {
    const w = Math.max(1, hero.clientWidth);
    const h = Math.max(1, hero.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(hero);
  resize();

  // ---------- Pointer (acts as the predator the birds avoid) ----------
  function setPredator(x, y) {
    const rect = hero.getBoundingClientRect();
    const inside = x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    if (!inside) return velU.predator.value.set(10000, 10000, 0);
    const ndcX = ((x - rect.left) / rect.width) * 2 - 1;
    const ndcY = -(((y - rect.top) / rect.height) * 2 - 1);
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    velU.predator.value.set((ndcX * halfH * camera.aspect) / BOUNDS, (ndcY * halfH) / BOUNDS, 0);
  }
  addEventListener("pointermove", (e) => setPredator(e.clientX, e.clientY), { passive: true });
  document.addEventListener("pointerleave", () => velU.predator.value.set(10000, 10000, 0));

  // ---------- Loop (paused when hero is off-screen or tab is hidden) ----------
  let last = performance.now();
  let visible = true;
  let running = false;

  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, 0.1);
    last = now;
    posU.time.value = velU.time.value = now;
    posU.delta.value = velU.delta.value = delta;
    gpu.compute();
    material.uniforms.texturePosition.value = gpu.getCurrentRenderTarget(positionVariable).texture;
    material.uniforms.textureVelocity.value = gpu.getCurrentRenderTarget(velocityVariable).texture;
    renderer.render(scene, camera);
  }
  function start() {
    if (running || reducedMotion) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  if (reducedMotion) {
    // One still frame, no animation
    posU.delta.value = velU.delta.value = 0.016;
    gpu.compute();
    material.uniforms.texturePosition.value = gpu.getCurrentRenderTarget(positionVariable).texture;
    material.uniforms.textureVelocity.value = gpu.getCurrentRenderTarget(velocityVariable).texture;
    renderer.render(scene, camera);
    return;
  }

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); }).observe(hero);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
