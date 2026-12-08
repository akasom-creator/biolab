import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { InhibitionType } from '@/src/types/biolab';

interface EnzymeKinetics3DViewportProps {
  enzymeName: string;
  substrateConcMm: number;
  inhibitionType: InhibitionType;
  inhibitorConcMm: number;
  currentVelocity: number;
  apparentVmax: number;
  thermalActivityFactor: number;
  phActivityFactor: number;
  heightClass?: string;
}

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function EnzymeKinetics3DViewport({
  enzymeName,
  substrateConcMm,
  inhibitionType,
  inhibitorConcMm,
  currentVelocity,
  apparentVmax,
  thermalActivityFactor,
  phActivityFactor,
  heightClass = 'h-[350px]',
}: EnzymeKinetics3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [resetCounter, setResetCounter] = useState(0);

  const stateRef = useRef({
    substrateConcMm,
    inhibitionType,
    inhibitorConcMm,
    currentVelocity,
    apparentVmax,
    thermalActivityFactor,
    phActivityFactor,
    isPlaying,
  });

  stateRef.current = {
    substrateConcMm,
    inhibitionType,
    inhibitorConcMm,
    currentVelocity,
    apparentVmax,
    thermalActivityFactor,
    phActivityFactor,
    isPlaying,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 350;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101b2b);
    scene.fog = new THREE.FogExp2(0x101b2b, 0.035);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 2.2, 9.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.8));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.5);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x06b6d4, 0.9);
    rimLight.position.set(-6, -3, -5);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.5;
    controls.maxDistance = 16;

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    // Composite multi-part Globular Enzyme Assembly (THREE.Group)
    const enzymeGroup = new THREE.Group();
    scene.add(enzymeGroup);

    const proteinMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      roughness: 0.38,
      metalness: 0.12,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    });
    const activeSiteMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.22,
      metalness: 0.45,
      emissive: 0x0891b2,
      emissiveIntensity: 0.3,
    });
    const allostericMat = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      roughness: 0.28,
      metalness: 0.4,
    });
    const helixRibbonMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.25,
      metalness: 0.65,
    });
    materials.push(proteinMat, activeSiteMat, allostericMat, helixRibbonMat);

    // Core enzyme body lobes forming a distinct catalytic cleft at +Y
    const lobeGeo = new THREE.SphereGeometry(1.45, 28, 24);
    const leftLobe = new THREE.Mesh(lobeGeo, proteinMat);
    leftLobe.position.set(-0.95, -0.15, 0);
    leftLobe.scale.set(1.0, 1.15, 0.95);

    const rightLobe = new THREE.Mesh(lobeGeo, proteinMat);
    rightLobe.position.set(0.95, -0.15, 0);
    rightLobe.scale.set(1.0, 1.15, 0.95);

    const baseCore = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 1.35, 28), proteinMat);
    baseCore.position.set(0, -0.95, 0);

    // Active site catalytic pocket lining (facing top-front)
    const pocketRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.18, 16, 36), activeSiteMat);
    pocketRing.rotation.x = Math.PI / 2;
    pocketRing.position.set(0, 0.58, 0.1);

    // Catalytic triad spheres inside pocket
    const residueGeo = new THREE.SphereGeometry(0.16, 16, 16);
    const res1 = new THREE.Mesh(residueGeo, activeSiteMat);
    res1.position.set(-0.35, 0.3, 0.18);
    const res2 = new THREE.Mesh(residueGeo, activeSiteMat);
    res2.position.set(0.35, 0.3, 0.18);
    const res3 = new THREE.Mesh(residueGeo, activeSiteMat);
    res3.position.set(0, 0.18, -0.2);

    // Allosteric regulatory pocket on lower-left flank
    const allostericRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.12, 12, 28),
      allostericMat,
    );
    allostericRing.rotation.y = Math.PI / 2;
    allostericRing.position.set(-2.22, -0.45, 0.1);

    // Alpha-helix structural ribbon wraps
    const ribbonPoints: THREE.Vector3[] = [];
    for (let t = 0; t <= 24; t++) {
      const a = (t / 24) * Math.PI * 2.4;
      ribbonPoints.push(
        new THREE.Vector3(Math.cos(a) * 1.95, -0.9 + (t / 24) * 1.5, Math.sin(a) * 1.35),
      );
    }
    const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPoints);
    const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 48, 0.08, 10, false);
    const ribbonMesh = new THREE.Mesh(ribbonGeo, helixRibbonMat);

    geometries.push(lobeGeo, baseCore.geometry, pocketRing.geometry, residueGeo, allostericRing.geometry, ribbonGeo);
    enzymeGroup.add(leftLobe, rightLobe, baseCore, pocketRing, res1, res2, res3, allostericRing, ribbonMesh);

    // Substrate, Product, and Inhibitor pools
    const substrateGeo = new THREE.IcosahedronGeometry(0.24, 1);
    const substrateMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.25,
      metalness: 0.2,
      emissive: 0x15803d,
      emissiveIntensity: 0.3,
    });
    const productGeo = new THREE.OctahedronGeometry(0.18, 0);
    const productMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.2,
      metalness: 0.4,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
    });
    const inhibitorGeo = new THREE.BoxGeometry(0.44, 0.44, 0.44);
    const inhibitorMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.35,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
    });
    geometries.push(substrateGeo, productGeo, inhibitorGeo);
    materials.push(substrateMat, productMat, inhibitorMat);

    const maxSubstrates = 14;
    const substrates = Array.from({ length: maxSubstrates }, (_, idx) => {
      const m = new THREE.Mesh(substrateGeo, substrateMat);
      const angle = (idx / maxSubstrates) * Math.PI * 2;
      m.position.set(Math.cos(angle) * 3.8, 1.4 + (idx % 3) * 0.7, Math.sin(angle) * 2.5);
      m.userData = { angle, radius: 3.0 + (idx % 3) * 0.6, speed: 0.5 + (idx % 4) * 0.15 };
      scene.add(m);
      return m;
    });

    const maxProducts = 8;
    const products = Array.from({ length: maxProducts }, (_, idx) => {
      const m = new THREE.Mesh(productGeo, productMat);
      m.position.set((idx - 3.5) * 0.6, 2.2, 0.5);
      m.userData = { phase: idx / maxProducts };
      scene.add(m);
      return m;
    });

    const maxInhibitors = 6;
    const inhibitors = Array.from({ length: maxInhibitors }, (_, idx) => {
      const m = new THREE.Mesh(inhibitorGeo, inhibitorMat);
      m.position.set(-3.2, -0.5 + idx * 0.6, 1.5);
      m.userData = { angle: idx * 1.1 };
      scene.add(m);
      return m;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const st = stateRef.current;

      const activityNorm = st.apparentVmax > 0 ? Math.min(1, st.currentVelocity / st.apparentVmax) : 0;
      const structuralIntegrity = Math.max(0.35, st.thermalActivityFactor * st.phActivityFactor);

      // Conformational unfolding visual cue at extreme temperature/pH
      const unfoldSpread = (1 - structuralIntegrity) * 0.65;
      leftLobe.position.x = THREE.MathUtils.damp(leftLobe.position.x, -0.95 - unfoldSpread, 5, dt);
      rightLobe.position.x = THREE.MathUtils.damp(rightLobe.position.x, 0.95 + unfoldSpread, 5, dt);

      // Noncompetitive allosteric pocket compression
      const pocketCompression =
        st.inhibitionType === 'noncompetitive' && st.inhibitorConcMm > 0 ? 0.72 : 1.0;
      pocketRing.scale.x = THREE.MathUtils.damp(pocketRing.scale.x, pocketCompression, 5, dt);

      if (st.isPlaying) {
        const t = clock.elapsedTime;
        enzymeGroup.rotation.y = Math.sin(t * 0.35) * 0.28;

        const visibleSubstrates = Math.max(
          1,
          Math.min(maxSubstrates, Math.round((st.substrateConcMm / 12) * maxSubstrates)),
        );
        substrates.forEach((m, i) => {
          m.visible = i < visibleSubstrates;
          if (!m.visible) return;
          if (i === 0 && st.inhibitionType !== 'competitive' && activityNorm > 0.08) {
            // Docked substrate pulsing inside active site
            const cycle = (t * (0.8 + activityNorm * 1.6)) % 1;
            const yDock = cycle < 0.5 ? THREE.MathUtils.lerp(2.6, 0.78, cycle * 2) : 0.78;
            m.position.set(0, yDock, 0.1);
            m.rotation.y += dt * 2.2;
          } else {
            const a = m.userData.angle + t * m.userData.speed;
            m.position.set(
              Math.cos(a) * m.userData.radius,
              1.1 + Math.sin(t * 1.4 + i) * 0.9,
              Math.sin(a) * (m.userData.radius * 0.7),
            );
            m.rotation.x += dt * 1.1;
          }
        });

        // Product turnover stream proportional to reaction rate v
        const activeProducts = Math.round(activityNorm * maxProducts);
        products.forEach((p, i) => {
          p.visible = i < activeProducts;
          if (!p.visible) return;
          const phase = (p.userData.phase + t * (0.35 + activityNorm * 0.85)) % 1;
          p.position.set(
            Math.sin(phase * Math.PI * 2 + i) * (0.4 + phase * 2.2),
            0.75 + phase * 2.8,
            Math.cos(phase * Math.PI + i) * 0.8,
          );
          p.scale.setScalar(1 - phase * 0.55);
        });

        // Inhibitor docking visualization
        const showInhibitors = st.inhibitionType !== 'none' && st.inhibitorConcMm > 0;
        const visibleInhibitors = showInhibitors
          ? Math.max(1, Math.min(maxInhibitors, Math.round(st.inhibitorConcMm * 1.2)))
          : 0;

        inhibitors.forEach((inh, i) => {
          inh.visible = i < visibleInhibitors;
          if (!inh.visible) return;
          if (i === 0) {
            if (st.inhibitionType === 'competitive') {
              // Occupies active site cleft directly
              inh.position.lerp(new THREE.Vector3(0, 0.82, 0.12), 1 - Math.exp(-5 * dt));
            } else if (st.inhibitionType === 'noncompetitive') {
              // Docks in allosteric pocket
              inh.position.lerp(new THREE.Vector3(-2.35, -0.45, 0.1), 1 - Math.exp(-5 * dt));
            } else {
              // Uncompetitive binds atop the ES complex
              inh.position.lerp(new THREE.Vector3(0.2, 1.32, 0.25), 1 - Math.exp(-5 * dt));
            }
          } else {
            const a = inh.userData.angle + t * 0.55;
            inh.position.set(Math.cos(a) * 3.4, -0.4 + Math.sin(t + i) * 1.1, Math.sin(a) * 2.8);
          }
          inh.rotation.y += dt * 0.9;
        });
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 350;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, [resetCounter]);

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-800 bg-[#101B2B]`}>
      <div ref={mountRef} className="w-full h-full" aria-label={`3D Catalytic Model of ${enzymeName}`} />

      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-lg bg-[#101B2B]/85 px-3 py-1.5 text-xs text-slate-200 border border-white/10">
        <span className="font-medium text-white">{enzymeName} Active-Site Model</span>
        <span className="text-slate-400">·</span>
        <span className="font-mono text-[11px] text-slate-300">
          Substrate (green) · Product (cyan) · Inhibitor (amber)
        </span>
      </div>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-lg bg-[#101B2B]/90 px-2.5 py-1.5 border border-white/15">
        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {isPlaying ? 'Pause' : 'Resume'}
        </button>
        <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setResetCounter((c) => c + 1)}
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          Reset Camera
        </button>
      </div>
    </div>
  );
}
