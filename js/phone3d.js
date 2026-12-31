/* The 3D feature phone and the dot-matrix signal field behind it. */
import * as THREE from "three";
import { RoomEnvironment } from "../vendor/RoomEnvironment.js";
import { COLS, ROWS } from "./ussd.js";

const INK = "#171c10", LCD = "#c8d94a", RED = "#e8502a";
const W = 2.5, H = 5.5, KEYS = [["1", ""], ["2", "abc"], ["3", "def"], ["4", "ghi"], ["5", "jkl"], ["6", "mno"], ["7", "pqrs"], ["8", "tuv"], ["9", "wxyz"], ["*", "+"], ["0", "_"], ["#", ""]];

function slab(w, h, d, r, bevel = 0.06) {
  const s = new THREE.Shape(), x = w / 2 - bevel, y = h / 2 - bevel;
  r = Math.min(r, x, y);
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 20 });
  g.translate(0, 0, bevel);
  return g;
}

function label(draw, w, h) {
  const c = document.createElement("canvas");
  c.width = w * 200; c.height = h * 200;
  const x = c.getContext("2d");
  x.textAlign = "center"; x.textBaseline = "middle";
  draw(x, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  m.raycast = () => {};
  return m;
}

/* The LCD ------------------------------------------------------------------ */
function makeScreen(phone) {
  const c = document.createElement("canvas");
  c.width = 520; c.height = 440;
  const x = c.getContext("2d"), tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = (signal) => {
    x.fillStyle = LCD; x.fillRect(0, 0, 520, 440);
    x.fillStyle = INK;
    for (let i = 0; i < 4; i++) { x.globalAlpha = i < signal ? 1 : 0.18; x.fillRect(22 + i * 14, 34 - i * 6, 9, 10 + i * 6); }
    x.globalAlpha = 1;
    x.fillRect(452, 18, 42, 24); x.fillRect(494, 25, 6, 10);
    x.font = "400 34px VT323, monospace"; x.textAlign = "center"; x.textBaseline = "alphabetic";
    x.fillText(phone.mode === "snake" ? `Score ${phone.snake.score}` : phone.mode === "idle" ? "ALVIN UG" : CODE_TITLE, 260, 42);
    x.fillRect(20, 58, 480, 3);
    if (phone.mode === "snake" && !phone.snake.over) {
      const s = 24, ox = 20, oy = 78;
      x.lineWidth = 3; x.strokeStyle = INK; x.strokeRect(ox - 4, oy - 4, COLS * s + 8, ROWS * s + 8);
      phone.snake.body.forEach(([a, b]) => x.fillRect(ox + a * s + 1, oy + b * s + 1, s - 2, s - 2));
      const [fx, fy] = phone.snake.food; x.fillRect(ox + fx * s + 8, oy + fy * s + 2, 8, 20); x.fillRect(ox + fx * s + 2, oy + fy * s + 8, 20, 8);
    } else {
      x.textAlign = "left";
      const idle = phone.mode === "idle", big = idle && phone.dialled;
      x.font = `400 ${big ? 88 : 54}px VT323, monospace`;
      phone.text.split("\n").forEach((l, i) => x.fillText(l, 26, (big ? 220 : idle ? 170 : 108) + i * 50, 470));
    }
    tex.needsUpdate = true;
  };
  return { tex, draw };
}
const CODE_TITLE = "*256#";

/* The field: square pixels, with a ripple from every key and the pointer ---- */
function makeField() {
  const u = {
    res: { value: new THREE.Vector2() }, time: { value: 0 }, cell: { value: 16 },
    mouse: { value: new THREE.Vector2(-9999, -9999) }, rip: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -99)) },
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: "void main(){gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader: `
      uniform vec2 res,mouse; uniform float time,cell; uniform vec3 rip[6];
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec2 id=floor(gl_FragCoord.xy/cell), c=(id+.5)*cell, q=abs(fract(gl_FragCoord.xy/cell)-.5);
        float hills=noise(id*.055+vec2(time*.05,0.))*.65+noise(id*.13-vec2(0.,time*.04))*.35;
        vec2 at=gl_FragCoord.xy/res; float calm=res.x>res.y?smoothstep(.38,.6,at.x):1.-smoothstep(.42,.6,at.y);
        float v=smoothstep(.42,.86,hills)*mix(.16,.66,calm);
        for(int i=0;i<6;i++){float age=time-rip[i].z;
          if(age<3.2){float d=distance(c,rip[i].xy)/cell-age*20.;v+=exp(-d*d*.4)*(1.-age/3.2)*mix(.4,.9,calm);}}
        v+=smoothstep(cell*8.,0.,distance(c,mouse))*.55;
        float s=clamp(v,.09,1.)*.46;
        float on=step(max(q.x,q.y),s);
        vec3 bg=vec3(.784,.851,.29), dot=mix(vec3(.70,.775,.225),vec3(.50,.585,.12),clamp(v,0.,1.));
        gl_FragColor=vec4(mix(bg,dot,on),1.);
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10; m.raycast = () => {};
  let n = 0;
  return { m, u, ripple(x, y) { u.rip.value[n++ % 6].set(x, y, u.time.value); } };
}

export function mountPhone({ canvas, hero, stage, phone, still, onKey }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  camera.position.z = 16;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const sun = new THREE.DirectionalLight("#fff6d8", 3.2); sun.position.set(-8, 9, 5); scene.add(sun);
  const rim = new THREE.DirectionalLight(LCD, 2.4); rim.position.set(6, -2, -3); scene.add(rim);

  const field = makeField(); scene.add(field.m);
  const rig = new THREE.Group(), body = new THREE.Group(); rig.add(body); scene.add(rig);

  const shell = new THREE.MeshPhysicalMaterial({ color: "#20271a", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const face = new THREE.MeshPhysicalMaterial({ color: "#12160d", roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.3 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#39422e", roughness: 0.55 });
  const orange = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.45 });
  const green = new THREE.MeshStandardMaterial({ color: "#7fa32a", roughness: 0.45 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); body.add(m); return m; };

  add(slab(W, H, 0.6, 0.62, 0.16), shell, 0, 0, -0.42);
  add(slab(W - 0.06, H - 0.06, 0.16, 0.6, 0.05), orange, 0, 0, -0.21); // the seam
  add(slab(W, H, 0.3, 0.62, 0.12), shell, 0, 0, -0.12);
  add(slab(0.34, 0.75, 0.42, 0.16, 0.08), shell, 0.86, H / 2 + 0.2, -0.36); // the antenna
  add(slab(W - 0.3, 2.42, 0.06, 0.34, 0.025), face, 0, 1.28, 0.17);
  for (let i = -3; i <= 3; i++) add(slab(0.05, 0.13, 0.02, 0.02, 0.005), rubber, i * 0.1, 2.33, 0.225);
  const screen = makeScreen(phone);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.625), new THREE.MeshBasicMaterial({ map: screen.tex, toneMapped: false }));
  glass.position.set(0, 1.27, 0.235); body.add(glass);
  const brand = label((x, w, h) => { x.fillStyle = LCD; x.font = "600 40px 'Instrument Sans', sans-serif"; x.fillText("Alvin", w / 2, h / 2); }, 0.9, 0.28);
  brand.position.set(0, 0.25, 0.236); body.add(brand);

  const keys = {};
  const key = (id, w, h, x, y, mat, draw) => {
    const g = new THREE.Group(); g.position.set(x, y, 0.13); body.add(g);
    const m = new THREE.Mesh(slab(w, h, 0.17, 0.15, 0.055), mat.clone()); m.userData.key = id; g.add(m);
    const l = label(draw, w, h); l.position.z = 0.175; g.add(l);
    keys[id] = { g, m, push: 0, hot: 0 };
  };
  const cream = "#f3f5e6";
  const soft = (icon) => (x, w, h) => { x.strokeStyle = cream; x.lineWidth = 9; x.lineCap = "round"; x.beginPath(); icon(x, w / 2, h / 2); x.stroke(); };
  key("call", 0.62, 0.3, -0.72, -0.2, green, soft((x, a, b) => { x.arc(a, b - 16, 26, 0.75, 2.4); }));
  key("back", 0.62, 0.3, 0, -0.2, rubber, soft((x, a, b) => { x.moveTo(a + 18, b); x.lineTo(a - 18, b); x.lineTo(a - 5, b - 13); x.moveTo(a - 18, b); x.lineTo(a - 5, b + 13); }));
  key("end", 0.62, 0.3, 0.72, -0.2, orange, soft((x, a, b) => { x.arc(a, b + 18, 26, 3.9, 5.5); }));
  KEYS.forEach(([d, t], i) => key(d, 0.64, 0.4, ((i % 3) - 1) * 0.72, -0.66 - Math.floor(i / 3) * 0.51, rubber, (x, w, h) => {
    x.fillStyle = cream; x.font = "600 50px 'Instrument Sans', sans-serif"; x.fillText(d, t ? w * 0.34 : w / 2, h * (d === "*" ? 0.62 : 0.53));
    x.font = "500 23px 'Instrument Sans', sans-serif"; x.globalAlpha = 0.8; if (t) x.fillText(t, w * 0.68, h * 0.53);
  }));
  const meshes = Object.values(keys).map((k) => k.m);

  /* Size: the phone fills the .stage box, wherever the layout puts it */
  let base = { x: 0, y: 0, s: 1 }, box;
  const resize = () => {
    box = hero.getBoundingClientRect();
    const r = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(box.width, box.height, false);
    camera.aspect = box.width / box.height; camera.updateProjectionMatrix();
    const unit = (2 * Math.tan((14 * Math.PI) / 180) * 16) / box.height;
    base = { x: (r.left + r.width / 2 - box.left - box.width / 2) * unit, y: -(r.top + r.height / 2 - box.top - box.height / 2) * unit, s: Math.min(r.height / 6.6, r.width / 3.3) * unit };
    field.u.res.value.set(box.width * dpr, box.height * dpr);
    field.u.cell.value = (box.width < 700 ? 13 : 17) * dpr;
    dirty = true;
  };

  /* Pointer */
  const ray = new THREE.Raycaster(), at = new THREE.Vector2();
  let aim = { x: 0, y: 0 }, tilt = { x: 0, y: 0 }, spin = still ? 0 : -2.6, dirty = true, hover = null, visible = true, drag = null, yaw = 0;
  const hit = (e) => {
    box = canvas.getBoundingClientRect();
    at.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(at, camera);
    return ray.intersectObjects(meshes, false)[0]?.object.userData.key || null;
  };
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" && !drag) return;
    const k = hit(e), d = renderer.getPixelRatio();
    if (k !== hover) { hover = k; canvas.style.cursor = k ? "pointer" : ""; dirty = true; }
    aim = { x: at.x, y: at.y };
    if (drag) yaw = drag.yaw + (e.clientX - drag.x) * 0.009;
    if (!still) field.u.mouse.value.set((e.clientX - box.left) * d, (box.bottom - e.clientY) * d);
  });
  hero.addEventListener("pointerleave", () => { hover = null; aim = { x: 0, y: 0 }; field.u.mouse.value.set(-9999, -9999); dirty = true; });
  // The browser would move focus off the phone after a click, which stops typing.
  canvas.addEventListener("mousedown", (e) => e.preventDefault());
  canvas.addEventListener("pointerdown", (e) => {
    const k = hit(e);
    if (k || ray.intersectObject(body, true).length) stage.focus({ preventScroll: true });
    if (k) { e.preventDefault(); onKey(k); }
    else if (!still && e.pointerType !== "touch") drag = { x: e.clientX, yaw };
  });
  addEventListener("pointerup", () => { drag = null; });

  const api = {
    /** Push a key in, and send a ripple out from it. */
    push(id) {
      const k = keys[id]; if (!k) return;
      k.push = 1; dirty = true;
      if (still) return;
      const p = k.g.getWorldPosition(new THREE.Vector3()).project(camera), r = field.u.res.value;
      field.ripple((p.x / 2 + 0.5) * r.x, (p.y / 2 + 0.5) * r.y);
    },
    focus(id) { for (const k in keys) keys[k].hot = k === id ? 1 : 0; dirty = true; },
    redraw() { screen.draw(4); dirty = true; },
  };

  const clock = new THREE.Clock();
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05), t = (field.u.time.value += dt);
    const ease = 1 - Math.exp(-dt * 6);
    let moving = false;
    for (const id in keys) {
      const k = keys[id];
      if (k.push > 0) { k.push = Math.max(0, k.push - dt * 5); moving = true; }
      k.g.position.z = 0.13 - 0.09 * k.push;
      k.m.material.emissive.set(LCD); k.m.material.emissiveIntensity = k.hot ? 0.45 : id === hover ? 0.18 : 0;
    }
    if (!still) {
      const out = Math.min(1, Math.max(0, scrollY / box.height));
      tilt.x += (aim.y * 0.16 - tilt.x) * ease; tilt.y += (aim.x * 0.32 - tilt.y) * ease;
      spin += (0 - spin) * (1 - Math.exp(-dt * 2.4)); if (!drag) yaw += (0 - yaw) * (1 - Math.exp(-dt * 1.6));
      body.rotation.set(-0.12 - tilt.x + out * 0.5, -0.3 + tilt.y + spin + yaw + out * 1.6, 0.07 + Math.sin(t * 0.7) * 0.012);
      body.position.y = Math.sin(t * 0.9) * 0.07;
    } else body.rotation.set(-0.1, -0.24, 0.05);
    rig.position.set(base.x, base.y, 0); rig.scale.setScalar(base.s);
    if (visible && (!still || dirty || moving)) { renderer.render(scene, camera); dirty = false; }
  };
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; renderer.setAnimationLoop(visible ? frame : null); clock.getDelta(); }).observe(hero);
  resize(); api.redraw(); renderer.setAnimationLoop(frame);
  return api;
}
