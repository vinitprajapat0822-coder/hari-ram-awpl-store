"use client";

/* eslint-disable @next/next/no-img-element -- Original local WebP fallback must remain unmodified. */

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { Box, X } from "lucide-react";

const BASE_PATH = "/hari-ram-awpl-store";
type Vec3 = { x: number; y: number; z: number; set(x: number, y: number, z: number): void };
type Node3D = { position: Vec3; rotation: Vec3; add(...children: Node3D[]): void };
type Disposable = { dispose(): void };
type Geometry = Disposable & { setAttribute(name: string, value: unknown): void };
type Mesh = Node3D & { castShadow: boolean; receiveShadow: boolean };
type Scene = Node3D & { background: unknown; environment?: unknown; fog?: unknown };
type Camera = { aspect: number; position: Vec3; lookAt(x: number, y: number, z: number): void; updateProjectionMatrix(): void };
type Renderer = {
  shadowMap: { enabled: boolean; type: unknown };
  toneMapping: unknown;
  toneMappingExposure: number;
  outputColorSpace?: unknown;
  setPixelRatio(value: number): void;
  setSize(width: number, height: number, updateStyle?: boolean): void;
  render(scene: Scene, camera: Camera): void;
  dispose(): void;
};
type Texture = Disposable & { mapping: unknown; needsUpdate: boolean };
type Light = Node3D & {
  castShadow: boolean;
  shadow: {
    mapSize: { width: number; height: number };
    camera: { near: number; far: number; left: number; right: number; top: number; bottom: number };
    bias: number;
  };
};
type ThreeRuntime = Record<string, unknown>;
type GLTFScene = { scene: Node3D };
type GLTFLoaderApi = {
  setDRACOLoader(loader: unknown): void;
  setMeshoptDecoder(decoder: unknown): void;
  loadAsync(url: string): Promise<GLTFScene>;
};
type DracoLoaderApi = { setDecoderPath(path: string): void };
declare global { interface Window { THREE?: ThreeRuntime } }
type Props = { productName: string; packSize: string; imageSrc?: string; modelSrc?: string; lang: "en" | "hi" };

let threePromise: Promise<void> | null = null;
function loadThree(): Promise<void> {
  if (window.THREE?.WebGLRenderer) return Promise.resolve();
  if (!threePromise) {
    const moduleUrl = "https://esm.sh/three@0.152.2";
    const reflectorUrl = "https://esm.sh/three@0.152.2/examples/jsm/objects/Reflector.js";
    threePromise = import(/* webpackIgnore: true */ moduleUrl).then(async (moduleValue) => {
      window.THREE = moduleValue as ThreeRuntime;
      try {
        const reflectorModule = await import(/* webpackIgnore: true */ reflectorUrl);
        window.THREE = Object.assign({}, moduleValue, { Reflector: reflectorModule.Reflector }) as ThreeRuntime;
      } catch {
        // The PBR floor remains available when the optional planar-reflector addon is offline.
      }
      if (!window.THREE.WebGLRenderer) throw new Error("Three.js runtime unavailable.");
    }).catch((error: unknown) => {
      threePromise = null;
      throw error;
    });
  }
  return threePromise;
}

async function loadGlbModel(modelSrc: string): Promise<Node3D> {
  const loaderBase = "https://esm.sh/three@0.152.2/examples/jsm/loaders/";
  const meshoptUrl = "https://cdn.jsdelivr.net/npm/meshoptimizer@0.18.1/meshopt_decoder.module.js";
  const [gltfModule, dracoModule, meshoptModule] = await Promise.all([
    import(/* webpackIgnore: true */ (loaderBase + "GLTFLoader.js")),
    import(/* webpackIgnore: true */ (loaderBase + "DRACOLoader.js")),
    import(/* webpackIgnore: true */ meshoptUrl),
  ]);
  const GLTFLoader = gltfModule.GLTFLoader as new () => GLTFLoaderApi;
  const DRACOLoader = dracoModule.DRACOLoader as new () => DracoLoaderApi;
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");
  loader.setDRACOLoader(draco);
  const meshoptDecoder = meshoptModule.MeshoptDecoder as { ready: Promise<void> };
  await meshoptDecoder.ready;
  loader.setMeshoptDecoder(meshoptDecoder);
  const gltf = await loader.loadAsync(modelSrc);
  return gltf.scene;
}
function make<T>(api: ThreeRuntime, key: string, ...args: unknown[]): T {
  const constructor = api[key];
  if (typeof constructor !== "function") throw new Error("Three.js constructor unavailable: " + key);
  return Reflect.construct(constructor, args) as T;
}
function createLabel(api: ThreeRuntime, name: string, pack: string): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 700;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas label context unavailable.");
  context.fillStyle = "#FAF8F5"; context.fillRect(0, 0, 512, 700);
  context.fillStyle = "#0D4C3C"; context.fillRect(0, 0, 512, 130);
  context.fillStyle = "#C69B3C"; context.fillRect(0, 130, 512, 12);
  context.fillStyle = "#FAF8F5"; context.font = "800 28px system-ui"; context.fillText("HARI RAM AWPL", 26, 78);
  context.fillStyle = "#1A2E22"; context.font = "800 32px system-ui";
  let line = ""; let y = 260;
  for (const word of name.trim().split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (context.measureText(next).width > 455 && line) { context.fillText(line, 26, y); line = word; y += 48; }
    else line = next;
  }
  if (line) context.fillText(line, 26, y);
  context.fillStyle = "#0D4C3C"; context.font = "600 25px system-ui"; context.fillText(pack || "Pack size not recorded", 26, 610);
  context.fillStyle = "#C69B3C"; context.fillRect(26, 650, 460, 9);
  const texture = make<Texture>(api, "CanvasTexture", canvas);
  texture.needsUpdate = true;
  if (api.SRGBColorSpace !== undefined) (texture as Texture & { colorSpace?: unknown }).colorSpace = api.SRGBColorSpace;
  return texture;
}
function HdriEnvPreset(api: ThreeRuntime): Texture {
  const width = 256; const height = 128; const pixels = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const u = x / width; const v = y / height;
    const horizon = Math.max(0, 1 - Math.abs(v - 0.52) * 2.5);
    const panels = (u > .12 && u < .21 && v > .13 && v < .82 ? 4.2 : 0)
      + (u > .69 && u < .77 && v > .2 && v < .9 ? 3.3 : 0)
      + (u > .42 && u < .49 && v > .28 && v < .62 ? 2.1 : 0);
    const value = .12 + horizon * .28 + panels; const i = (y * width + x) * 4;
    pixels[i] = value * .76; pixels[i + 1] = value * .9; pixels[i + 2] = value * .78; pixels[i + 3] = 1;
  }
  const texture = make<Texture>(api, "DataTexture", pixels, width, height, api.RGBAFormat, api.FloatType);
  texture.mapping = api.EquirectangularReflectionMapping; texture.needsUpdate = true; return texture;
}
function PbrBottleMaterial(api: ThreeRuntime): Disposable {
  return make<Disposable>(api, "MeshPhysicalMaterial", {
    color: "#0D4C3C", roughness: .34, metalness: .08,
    clearcoat: .46, clearcoatRoughness: .2, envMapIntensity: 1.25,
  });
}

function ContactShadowRig(api: ThreeRuntime, scene: Scene) {
  scene.add(make<Node3D>(api, "HemisphereLight", "#FAF8F5", "#0D4C3C", 1.7));
  const key = make<Light>(api, "DirectionalLight", "#FAF8F5", 3);
  key.position.set(-3.4, 5.1, 4.4); key.castShadow = true;
  key.shadow.mapSize.width = 1024; key.shadow.mapSize.height = 1024;
  key.shadow.camera.near = .1; key.shadow.camera.far = 16;
  key.shadow.camera.left = -3; key.shadow.camera.right = 3;
  key.shadow.camera.top = 3; key.shadow.camera.bottom = -3;
  key.shadow.bias = -.00015; scene.add(key);
  const fill = make<Node3D>(api, "PointLight", "#C69B3C", 24, 8, 2);
  fill.position.set(2.8, 2.6, 2.1); scene.add(fill);
}

function StudioPedestal(api: ThreeRuntime, scene: Scene, resources: Disposable[]) {
  const floorGeo = make<Geometry>(api, "PlaneGeometry", 9, 9);
  const floorMat = make<Disposable>(api, "MeshPhysicalMaterial", {
    color: "#1A2E22", roughness: .2, metalness: .62, clearcoat: .5, envMapIntensity: 1.4,
  });
  resources.push(floorGeo, floorMat);
  const floor = make<Mesh>(api, "Mesh", floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.y = .08; floor.receiveShadow = true;
  scene.add(floor);
}

function PlanarReflectionFloor(api: ThreeRuntime, scene: Scene, resources: Disposable[]) {
  const reflectGeo = make<Geometry>(api, "PlaneGeometry", 9, 9);
  try {
    const reflection = make<Mesh & Disposable>(api, "Reflector", reflectGeo, {
      clipBias: .003, textureWidth: 512, textureHeight: 512, color: 0x778878,
    });
    reflection.rotation.x = -Math.PI / 2;
    reflection.position.y = .082;
    reflection.receiveShadow = true;
    resources.push(reflectGeo, reflection);
    scene.add(reflection);
  } catch {
    const reflectMat = make<Disposable>(api, "MeshPhysicalMaterial", {
      color: "#0D4C3C", roughness: .2, metalness: .54, transparent: true, opacity: .34, side: api.DoubleSide,
    });
    resources.push(reflectGeo, reflectMat);
    const reflection = make<Mesh>(api, "Mesh", reflectGeo, reflectMat);
    reflection.rotation.x = -Math.PI / 2;
    reflection.position.y = .082;
    scene.add(reflection);
  }
}

function SubtleMistVolume(api: ThreeRuntime, scene: Scene, resources: Disposable[]) {
  const fogGeo = make<Geometry>(api, "PlaneGeometry", 7, 2.5);
  const fogMat = make<Disposable>(api, "ShaderMaterial", {
    transparent: true, depthWrite: false, side: api.DoubleSide, uniforms: {},
    vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: "varying vec2 vUv;void main(){float band=1.0-smoothstep(.05,.95,abs(vUv.y-.42));float wisps=.5+.5*sin(vUv.x*18.0+sin(vUv.y*7.0));gl_FragColor=vec4(.82,.89,.79,band*wisps*.075);}",
  });
  resources.push(fogGeo, fogMat);
  const fog = make<Mesh>(api, "Mesh", fogGeo, fogMat);
  fog.position.set(0, .68, -1.6); scene.add(fog);
}

function MicroDustParticles(api: ThreeRuntime, scene: Scene, resources: Disposable[]) {
  const positions: number[] = [];
  for (let i = 0; i < 54; i += 1) {
    const angle = i * 2.399963;
    const radius = .65 + (i % 7) * .17;
    positions.push(Math.cos(angle) * radius, .18 + (i % 11) * .17, Math.sin(angle) * radius * .5);
  }
  const particleGeo = make<Geometry>(api, "BufferGeometry");
  particleGeo.setAttribute("position", make<unknown>(api, "Float32BufferAttribute", new Float32Array(positions), 3));
  const particleMat = make<Disposable>(api, "PointsMaterial", {
    color: "#C69B3C", size: .028, transparent: true, opacity: .72, sizeAttenuation: true,
  });
  resources.push(particleGeo, particleMat);
  scene.add(make<Node3D>(api, "Points", particleGeo, particleMat));
}

function PackHeroScene(api: ThreeRuntime, canvas: HTMLCanvasElement, host: HTMLElement, name: string, pack: string, model: Node3D | null): () => void {
  const renderer = make<Renderer>(api, "WebGLRenderer", { canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  const scene = make<Scene>(api, "Scene");
  scene.background = make<unknown>(api, "Color", "#1A2E22");
  scene.fog = make<unknown>(api, "FogExp2", "#1A2E22", .045);
  const camera = make<Camera>(api, "PerspectiveCamera", 34, 1, .1, 60);
  camera.position.set(0, 1.8, 5.4); camera.lookAt(0, .76, 0);
  const resources: Disposable[] = [];
  try { const hdr = HdriEnvPreset(api); scene.environment = hdr; resources.push(hdr); } catch { /* Lights remain a valid fallback if float HDR textures are unsupported. */ }
  ContactShadowRig(api, scene);
  const root = make<Node3D>(api, "Group"); root.position.set(0, .96, 0); scene.add(root);

  if (model) {
    root.add(model);
  } else {
      const bodyGeo = make<Geometry>(api, "BoxGeometry", .98, 1.56, .5);
      const bodyMat = PbrBottleMaterial(api);
      resources.push(bodyGeo, bodyMat);
      const body = make<Mesh>(api, "Mesh", bodyGeo, bodyMat); body.castShadow = true; body.receiveShadow = true; root.add(body);
      const labelGeo = make<Geometry>(api, "PlaneGeometry", .74, 1.18); const labelMap = createLabel(api, name, pack);
      const labelMat = make<Disposable>(api, "MeshPhysicalMaterial", { map: labelMap, roughness: .68, metalness: .02, clearcoat: .12, side: api.DoubleSide });
      resources.push(labelGeo, labelMap, labelMat);
      const label = make<Mesh>(api, "Mesh", labelGeo, labelMat); label.position.set(0, .02, .255); root.add(label);
      const lidGeo = make<Geometry>(api, "BoxGeometry", 1, .075, .52);
      const goldMat = make<Disposable>(api, "MeshPhysicalMaterial", { color: "#C69B3C", roughness: .24, metalness: .76, clearcoat: .7 });
      resources.push(lidGeo, goldMat);
      const lid = make<Mesh>(api, "Mesh", lidGeo, goldMat); lid.position.set(0, .82, 0); lid.castShadow = true; root.add(lid);
  }

  StudioPedestal(api, scene, resources);
  PlanarReflectionFloor(api, scene, resources);
  SubtleMistVolume(api, scene, resources);
  MicroDustParticles(api, scene, resources);

  renderer.shadowMap.enabled = true; renderer.shadowMap.type = api.PCFSoftShadowMap;
  renderer.toneMapping = api.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  if (api.SRGBColorSpace !== undefined) renderer.outputColorSpace = api.SRGBColorSpace;
  let disposed = false;
  const render = () => {
    if (!disposed) renderer.render(scene, camera);
  };
  const resize = () => {
    const width = Math.max(280, host.clientWidth); const height = Math.max(280, host.clientHeight);
    camera.aspect = width / height; camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 1), 1.5)); renderer.setSize(width, height, false);
    render();
  };
  const observer = new ResizeObserver(resize); observer.observe(host); resize();
  let dragging = false; let lastX = 0; let lastY = 0;
  const down = (event: PointerEvent) => { dragging = true; lastX = event.clientX; lastY = event.clientY; canvas.setPointerCapture?.(event.pointerId); };
  const move = (event: PointerEvent) => {
    if (!dragging) return;
    root.rotation.y += (event.clientX - lastX) * .008;
    root.rotation.x = Math.max(-.22, Math.min(.22, root.rotation.x + (event.clientY - lastY) * .004));
    lastX = event.clientX; lastY = event.clientY;
    render();
  };
  const end = () => { dragging = false; };
  canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
  return () => {
    disposed = true; observer.disconnect();
    canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", end); canvas.removeEventListener("pointercancel", end);
    resources.forEach((resource) => resource.dispose()); renderer.dispose();
  };
}

function WebpFallbackBoundary({ imageSrc, productName, lang }: { imageSrc: string; productName: string; lang: "en" | "hi" }) {
  const hindi = lang === "hi";
  return (
    <div className="product-3d-modal__fallback" role="status" data-testid="product-3d-webp-fallback">
      {imageSrc
        ? <img data-testid="product-3d-fallback-image" src={imageSrc} alt={productName + (hindi ? " की मूल उत्पाद तस्वीर" : " original product photo")} />
        : <span>{hindi ? "मूल उत्पाद तस्वीर उपलब्ध नहीं है।" : "Original product photo is not available."}</span>}
      <p>{hindi
        ? "3D उपलब्ध नहीं है। मूल तस्वीर में कोई रंग परिवर्तन नहीं किया गया है।"
        : "3D is unavailable. Original product photography is shown without color or lighting changes."}</p>
    </div>
  );
}

export default function Product3DShowcase({ productName, packSize, imageSrc = "", modelSrc, lang }: Props) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const hindi = lang === "hi";
  const safeImage = imageSrc.startsWith("/products/") ? BASE_PATH + imageSrc : imageSrc;

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    let cancelled = false;
    let cleanupScene: (() => void) | null = null;
    const start = async () => {
      try {
        await loadThree();
        const canvas = canvasRef.current;
        const host = canvas?.parentElement;
        const api = window.THREE;
        if (cancelled || !canvas || !host || !api) return;
        const safeModelSrc = modelSrc ? (modelSrc.startsWith("/") ? BASE_PATH + modelSrc : modelSrc) : "";
        const model = safeModelSrc ? await loadGlbModel(safeModelSrc) : null;
        if (cancelled) return;
        cleanupScene = PackHeroScene(api, canvas, host, productName, packSize, model);
        if (!cancelled) setStatus("ready");
      } catch {
        if (!cancelled) setStatus("fallback");
      }
    };
    void start();
    return () => {
      cancelled = true; cleanupScene?.(); document.body.style.overflow = previousOverflow; previousFocus.current?.focus();
    };
  }, [open, packSize, productName, modelSrc]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setOpen(false); return; }
    if (event.key !== "Tab") return;
    event.stopPropagation();
    if (!dialogRef.current) return;
    const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])'))
      .filter((element) => element.getClientRects().length > 0);
    const first = focusable[0]; const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };

  return (
    <>
      <button type="button" className="product-3d-preview-trigger" onClick={() => { setStatus("loading"); setOpen(true); }}
        aria-haspopup="dialog" aria-expanded={open} data-testid="open-3d-preview">
        <Box size={15} aria-hidden="true" />{hindi ? "3D पैक प्रीव्यू" : "3D pack preview"}
      </button>
      {open && (
        <div className="product-3d-modal-overlay" data-gesture-ignore data-testid="product-3d-showcase"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section ref={dialogRef} className="product-3d-modal" role="dialog" aria-modal="true"
            aria-labelledby="product-3d-title" tabIndex={-1} onKeyDown={onKeyDown}>
            <header className="product-3d-modal__header">
              <div>
                <p className="product-3d-modal__eyebrow">{hindi ? "वैकल्पिक 3D दृश्य" : "OPTIONAL 3D VIEW"}</p>
                <h2 id="product-3d-title">{hindi ? "पैक का 3D प्रीव्यू" : "3D pack preview"}</h2>
                <p>{productName} · {packSize}</p>
              </div>
              <button ref={closeRef} type="button" className="product-3d-modal__close"
                aria-label={hindi ? "3D दृश्य बंद करें" : "Close 3D preview"} onClick={() => setOpen(false)}>
                <X size={19} aria-hidden="true" />
              </button>
            </header>
            <div className="product-3d-modal__stage" data-viewer-status={status}>
              <canvas ref={canvasRef} className="product-3d-canvas"
                aria-label={hindi ? "घुमाने योग्य 3D पैक अवधारणा" : "Interactive 3D pack concept; drag to rotate"}
                aria-hidden={status !== "ready"} />
              {status === "loading" && <p className="product-3d-modal__status" role="status">
                {hindi ? "वैकल्पिक 3D इंजन लोड हो रहा है…" : "Loading optional 3D engine…"}
              </p>}
              {status === "fallback" && <WebpFallbackBoundary imageSrc={safeImage} productName={productName} lang={lang} />}
            </div>
            {status === "ready" && <p className="product-3d-modal__note">
              {hindi ? "यह सामान्यीकृत 3D अवधारणा है, आधिकारिक पैक की नई तस्वीर नहीं।" : "Illustrative 3D concept only; it is not an official pack image."}
            </p>}
            {safeImage && status === "ready" && <div className="product-3d-modal__source">
              <img src={safeImage} alt={hindi ? "मूल उत्पाद तस्वीर" : "Original product photo"} />
              <span>{hindi ? "मूल उत्पाद तस्वीर" : "Original product photo"}</span>
            </div>}
          </section>
        </div>
      )}
    </>
  );
}
