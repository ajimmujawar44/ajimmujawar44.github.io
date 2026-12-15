import * as THREE from "three";

// Lightweight flocking birds for the portfolio hero. No external 3D models required.
const canvas = document.querySelector("#bird-canvas");
const hero = document.querySelector("#home");
if (!canvas || !hero) throw new Error("Bird animation container was not found.");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSmallScreen = window.matchMedia("(max-width: 700px)").matches;
const COUNT = reducedMotion ? 0 : (isSmallScreen ? 18 : 34);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
camera.position.set(0, 0, 17);
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !isSmallScreen });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.25 : 1.7));
renderer.setClearColor(0x000000, 0);

const birdMaterial = new THREE.MeshStandardMaterial({
  color: 0x8debd2, roughness: 0.55, metalness: 0.12,
  side: THREE.DoubleSide, flatShading: true
});
const bodyMaterial = new THREE.MeshStandardMaterial({
  color: 0xb6c8ff, roughness: 0.6, metalness: 0.08
});
const birds = [];
const pointer = new THREE.Vector2(999, 999);
const clock = new THREE.Clock();
const bounds = { x: 8.8, y: 3.5, z: 3.0 };

function makeWing(sign) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(sign * 0.72, 0.12);
  shape.lineTo(sign * 0.30, -0.12);
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), birdMaterial);
  mesh.position.x = sign * 0.02;
  return mesh;
}

function makeBird(index) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 6), bodyMaterial);
  body.scale.set(1.45, 0.58, 0.62);
  group.add(body);
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  group.add(leftWing, rightWing);
  const scale = 0.65 + Math.random() * 0.55;
  group.scale.setScalar(scale);
  scene.add(group);
  const angle = Math.random() * Math.PI * 2;
  const speed = 0.75 + Math.random() * 0.65;
  const bird = {
    group, leftWing, rightWing,
    velocity: new THREE.Vector3(Math.cos(angle) * speed, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.3),
    phase: Math.random() * Math.PI * 2,
    seed: index
  };
  group.position.set((Math.random() - 0.5) * bounds.x * 1.8, (Math.random() - 0.5) * bounds.y * 1.8, (Math.random() - 0.5) * bounds.z);
  birds.push(bird);
}

for (let i = 0; i < COUNT; i++) makeBird(i);

function resize() {
  const width = Math.max(1, hero.clientWidth);
  const height = Math.max(1, hero.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.position.z = width < 700 ? 19 : 17;
  camera.updateProjectionMatrix();
  bounds.x = Math.max(5.2, width / 105);
  bounds.y = Math.max(2.3, height / 145);
}
const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(hero);
resize();

window.addEventListener("pointermove", (event) => {
  const rect = hero.getBoundingClientRect();
  if (event.clientY < rect.top || event.clientY > rect.bottom || event.clientX < rect.left || event.clientX > rect.right) {
    pointer.set(999, 999);
    return;
  }
  pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -(((event.clientY - rect.top) / rect.height) * 2 - 1));
}, { passive: true });
window.addEventListener("pointerleave", () => pointer.set(999, 999));

const clockwise = new THREE.Vector3();
function animate() {
  requestAnimationFrame(animate);
  if (COUNT === 0) return;
  const delta = Math.min(clock.getDelta(), 0.035);
  const time = clock.elapsedTime;
  const pointerWorld = new THREE.Vector3(pointer.x * bounds.x, pointer.y * bounds.y, 0);

  for (let i = 0; i < birds.length; i++) {
    const bird = birds[i];
    const position = bird.group.position;
    const cohesion = new THREE.Vector3();
    const separation = new THREE.Vector3();
    let neighbours = 0;

    for (let j = 0; j < birds.length; j++) {
      if (i === j) continue;
      const other = birds[j].group.position;
      const distance = position.distanceTo(other);
      if (distance < 3.0) { cohesion.add(other); neighbours++; }
      if (distance > 0.001 && distance < 1.05) separation.add(position.clone().sub(other).normalize().divideScalar(distance));
    }
    if (neighbours) cohesion.divideScalar(neighbours).sub(position).multiplyScalar(0.12);

    const steer = new THREE.Vector3();
    steer.add(cohesion).addScaledVector(separation, 0.72);
    steer.x += Math.sin(time * 0.34 + bird.seed) * 0.10;
    steer.y += Math.cos(time * 0.28 + bird.seed * 1.7) * 0.08;

    // Gently steer away from the pointer when it is inside the hero area.
    if (pointer.x < 2 && pointer.y < 2) {
      const away = position.clone().sub(pointerWorld);
      const distance = away.length();
      if (distance < 3.4) steer.add(away.normalize().multiplyScalar((3.4 - distance) * 0.42));
    }

    // Soft boundary steering keeps the flock in view.
    if (position.x > bounds.x) steer.x -= 1.0;
    if (position.x < -bounds.x) steer.x += 1.0;
    if (position.y > bounds.y) steer.y -= 0.8;
    if (position.y < -bounds.y) steer.y += 0.8;
    if (position.z > bounds.z) steer.z -= 0.25;
    if (position.z < -bounds.z) steer.z += 0.25;

    bird.velocity.addScaledVector(steer, delta).clampLength(0.55, 1.65);
    position.addScaledVector(bird.velocity, delta * 1.65);
    bird.group.rotation.z = Math.atan2(bird.velocity.y, bird.velocity.x) * 0.42;
    bird.group.rotation.y = -bird.velocity.z * 0.25;

    const flap = Math.sin(time * 8.5 + bird.phase) * 0.58;
    bird.leftWing.rotation.z = -flap;
    bird.rightWing.rotation.z = flap;
  }
  renderer.render(scene, camera);
}
if (!reducedMotion && COUNT > 0) animate();
else renderer.render(scene, camera);

window.addEventListener("pagehide", () => {
  resizeObserver.disconnect();
  renderer.dispose();
  birds.forEach((bird) => scene.remove(bird.group));
});
