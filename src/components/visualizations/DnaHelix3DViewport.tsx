import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Eye, Pause, Play, RotateCcw } from 'lucide-react';
import { getComplementBase } from '@/src/lib/calculations/dnaEngine';

export type Dna3DMode =
  | 'duplex'
  | 'cleavage'
  | 'denatured'
  | 'hybridized'
  | 'pcr-anneal'
  | 'pcr-extend';

interface DnaHelix3DViewportProps {
  sequence: string; // Display slice (typically 18–26 nt)
  mode?: Dna3DMode;
  highlightStart?: number;
  highlightLength?: number;
  cutOffset?: number;
  label?: string;
  heightClass?: string;
}

const BASE_COLORS: Record<string, number> = {
  A: 0x16a34a, // Adenine - emerald
  T: 0xf59e0b, // Thymine - amber
  G: 0x2563eb, // Guanine - cobalt
  C: 0x06b6d4, // Cytosine - cyan
};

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

export function DnaHelix3DViewport({
  sequence,
  mode = 'duplex',
  highlightStart = -1,
  highlightLength = 0,
  cutOffset = -1,
  label = '3D B-DNA Molecular Model',
  heightClass = 'h-[360px]',
}: DnaHelix3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [autoSpin, setAutoSpin] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'groove' | 'cleavage'>('overview');
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    sequence,
    mode,
    highlightStart,
    highlightLength,
    cutOffset,
    autoSpin,
    cameraPreset,
  });

  propsRef.current = {
    sequence,
    mode,
    highlightStart,
    highlightLength,
    cutOffset,
    autoSpin,
    cameraPreset,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101b2b);
    scene.fog = new THREE.FogExp2(0x101b2b, 0.032);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(0, 1.8, 13.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.85);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.45);
    keyLight.position.set(7, 10, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-8, -4, -6);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5;
    controls.maxDistance = 24;
    controls.enablePan = false;

    let userInteracting = false;
    controls.addEventListener('start', () => {
      userInteracting = true;
    });

    const dnaRoot = new THREE.Group();
    scene.add(dnaRoot);

    // Subtle reference lab stage grid beneath molecule
    const stageDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 7.0, 0.14, 48),
      new THREE.MeshStandardMaterial({
        color: 0x16243a,
        roughness: 0.72,
        metalness: 0.25,
      }),
    );
    stageDisk.position.y = -5.6;
    scene.add(stageDisk);

    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(6.75, 0.035, 12, 64),
      new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        roughness: 0.3,
        metalness: 0.8,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.35,
      }),
    );
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = -5.52;
    scene.add(ringMesh);

    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];

    const seq = (propsRef.current.sequence || 'ATGCGAATTCGCTAGCATGC').slice(0, 24).toUpperCase();
    const bpCount = seq.length;
    const radius = 1.65;
    const risePerBp = 0.42;
    const twistPerBp = (Math.PI * 2) / 10.4; // B-DNA ~10.4 bp per turn
    const totalHeight = (bpCount - 1) * risePerBp;

    const strand1Group = new THREE.Group();
    const strand2Group = new THREE.Group();
    const probeGroup = new THREE.Group();
    const cleavagePlaneGroup = new THREE.Group();
    dnaRoot.add(strand1Group, strand2Group, probeGroup, cleavagePlaneGroup);

    const backboneMat1 = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      metalness: 0.35,
      clearcoat: 0.6,
    });
    const backboneMat2 = new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      roughness: 0.3,
      metalness: 0.35,
      clearcoat: 0.6,
    });
    const probeBackboneMat = new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.25,
    });
    const phosphateMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.25,
      metalness: 0.65,
    });
    const hBondMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.5,
      metalness: 0.1,
      transparent: true,
      opacity: 0.65,
    });
    materialsToDispose.push(
      backboneMat1,
      backboneMat2,
      probeBackboneMat,
      phosphateMat,
      hBondMat,
    );

    const points1: THREE.Vector3[] = [];
    const points2: THREE.Vector3[] = [];
    const probePoints: THREE.Vector3[] = [];

    const sphereGeo = new THREE.SphereGeometry(0.16, 16, 16);
    const rungGeo = new THREE.CylinderGeometry(0.085, 0.085, 1, 12);
    const hBondGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.36, 8);
    geometriesToDispose.push(sphereGeo, rungGeo, hBondGeo);

    const hBondMeshes: THREE.Mesh[] = [];
    const basePairs: {
      idx: number;
      mesh1: THREE.Mesh;
      mesh2: THREE.Mesh;
      isCleavedLower: boolean;
    }[] = [];

    for (let i = 0; i < bpCount; i++) {
      const y = i * risePerBp - totalHeight / 2;
      const angle = i * twistPerBp;
      const p1 = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const p2 = new THREE.Vector3(
        Math.cos(angle + Math.PI) * radius,
        y,
        Math.sin(angle + Math.PI) * radius,
      );
      points1.push(p1);
      points2.push(p2);

      const base1 = seq[i];
      const base2 = getComplementBase(base1);
      const isHighlighted =
        propsRef.current.highlightStart >= 0 &&
        i >= propsRef.current.highlightStart &&
        i < propsRef.current.highlightStart + propsRef.current.highlightLength;

      const isCleavedLower =
        propsRef.current.cutOffset >= 0 && i >= propsRef.current.cutOffset;

      // Phosphate bead on strand 1 & 2
      const phos1 = new THREE.Mesh(sphereGeo, phosphateMat);
      phos1.position.copy(p1);
      strand1Group.add(phos1);

      const phos2 = new THREE.Mesh(sphereGeo, phosphateMat);
      phos2.position.copy(p2);
      strand2Group.add(phos2);

      // Base 1 half-rung
      const mat1 = new THREE.MeshStandardMaterial({
        color: BASE_COLORS[base1] ?? 0x94a3b8,
        roughness: 0.32,
        metalness: 0.18,
        emissive: isHighlighted ? BASE_COLORS[base1] ?? 0x2563eb : 0x000000,
        emissiveIntensity: isHighlighted ? 0.45 : 0,
      });
      const mat2 = new THREE.MeshStandardMaterial({
        color: BASE_COLORS[base2] ?? 0x94a3b8,
        roughness: 0.32,
        metalness: 0.18,
        emissive: isHighlighted ? BASE_COLORS[base2] ?? 0x06b6d4 : 0x000000,
        emissiveIntensity: isHighlighted ? 0.45 : 0,
      });
      materialsToDispose.push(mat1, mat2);

      const center = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      const dir = new THREE.Vector3().subVectors(center, p1);
      const halfLen = dir.length() - 0.18;

      const rung1 = new THREE.Mesh(rungGeo, mat1);
      rung1.scale.set(1, halfLen, 1);
      rung1.position.copy(p1).lerp(center, 0.48);
      rung1.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      strand1Group.add(rung1);

      const dir2 = new THREE.Vector3().subVectors(center, p2);
      const rung2 = new THREE.Mesh(rungGeo, mat2);
      rung2.scale.set(1, halfLen, 1);
      rung2.position.copy(p2).lerp(center, 0.48);
      rung2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir2.clone().normalize());
      strand2Group.add(rung2);

      // Hydrogen bond bridge
      const hBond = new THREE.Mesh(hBondGeo, hBondMat);
      hBond.position.copy(center);
      hBond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      dnaRoot.add(hBond);
      hBondMeshes.push(hBond);

      basePairs.push({ idx: i, mesh1: rung1, mesh2: rung2, isCleavedLower });

      if (isHighlighted) {
        probePoints.push(p2.clone());
      }
    }

    // Smooth backbone tubes
    if (points1.length >= 2) {
      const curve1 = new THREE.CatmullRomCurve3(points1);
      const tube1Geo = new THREE.TubeGeometry(curve1, bpCount * 6, 0.085, 10, false);
      geometriesToDispose.push(tube1Geo);
      strand1Group.add(new THREE.Mesh(tube1Geo, backboneMat1));

      const curve2 = new THREE.CatmullRomCurve3(points2);
      const tube2Geo = new THREE.TubeGeometry(curve2, bpCount * 6, 0.085, 10, false);
      geometriesToDispose.push(tube2Geo);
      strand2Group.add(new THREE.Mesh(tube2Geo, backboneMat2));
    }

    // Labeled probe / primer short segment when highlighted
    if (probePoints.length >= 2) {
      const probeCurve = new THREE.CatmullRomCurve3(probePoints);
      const probeTube = new THREE.TubeGeometry(probeCurve, 28, 0.11, 10, false);
      geometriesToDispose.push(probeTube);
      probeGroup.add(new THREE.Mesh(probeTube, probeBackboneMat));
    }

    // Cleavage ring plane indicator when cutOffset >= 0
    if (propsRef.current.cutOffset >= 0 && propsRef.current.cutOffset < bpCount) {
      const cutY = propsRef.current.cutOffset * risePerBp - totalHeight / 2 - risePerBp * 0.5;
      const cutDiscGeo = new THREE.RingGeometry(1.9, 2.35, 36);
      const cutDiscMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      });
      geometriesToDispose.push(cutDiscGeo);
      materialsToDispose.push(cutDiscMat);
      const cutDisc = new THREE.Mesh(cutDiscGeo, cutDiscMat);
      cutDisc.rotation.x = Math.PI / 2;
      cutDisc.position.y = cutY;
      cleavagePlaneGroup.add(cutDisc);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let strandSeparation = 0;
    let probeOffset = 2.6;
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
      const cur = propsRef.current;

      if (cur.autoSpin) {
        dnaRoot.rotation.y += dt * 0.42;
      }

      // Target conformational state based on active simulation mode
      const targetSep =
        cur.mode === 'denatured'
          ? 2.2
          : cur.mode === 'hybridized' || cur.mode === 'pcr-anneal'
            ? 1.5
            : cur.mode === 'pcr-extend'
              ? 0.55
              : 0;

      strandSeparation = THREE.MathUtils.damp(strandSeparation, targetSep, 4.5, dt);
      strand1Group.position.x = -strandSeparation * 0.5;
      strand2Group.position.x = strandSeparation * 0.5;

      const targetProbeOffset =
        cur.mode === 'hybridized' || cur.mode === 'pcr-anneal' ? -strandSeparation * 0.5 + 0.18 : 3.2;
      probeOffset = THREE.MathUtils.damp(probeOffset, targetProbeOffset, 4.5, dt);
      probeGroup.visible =
        cur.mode === 'hybridized' || cur.mode === 'pcr-anneal' || cur.mode === 'pcr-extend';
      probeGroup.position.x = probeOffset;

      cleavagePlaneGroup.visible = cur.mode === 'cleavage';

      // Fade hydrogen bonds as strands separate
      const hBondVis = Math.max(0, 1 - strandSeparation / 1.4);
      hBondMat.opacity = hBondVis * 0.65;
      hBondMeshes.forEach((m) => {
        m.visible = hBondVis > 0.05;
      });

      // Subtle cleavage separation on cleaved mode
      if (cur.mode === 'cleavage') {
        strand1Group.position.y = Math.sin(clock.elapsedTime * 2) * 0.05;
        strand2Group.position.y = Math.sin(clock.elapsedTime * 2) * 0.05;
      } else {
        strand1Group.position.y = 0;
        strand2Group.position.y = 0;
      }

      // Smooth camera preset transitions unless user grabbed OrbitControls
      if (!userInteracting) {
        const targetPos =
          cur.cameraPreset === 'groove'
            ? new THREE.Vector3(4.5, 0.5, 6.2)
            : cur.cameraPreset === 'cleavage'
              ? new THREE.Vector3(0, 0.4, 8.2)
              : new THREE.Vector3(0, 1.8, 13.5);
        camera.position.lerp(targetPos, 1 - Math.exp(-4 * dt));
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
      const h = container.clientHeight || 360;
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
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, [sequence, highlightStart, highlightLength, cutOffset]);

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-800 bg-[#101B2B]`}>
      {/* Dedicated isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full" aria-label={label} />

      {/* Top-left subtle specimen readout */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-lg bg-[#101B2B]/85 px-3 py-1.5 text-xs text-slate-200 border border-white/10">
        <span className="font-medium text-white">{label}</span>
        <span className="text-slate-400">·</span>
        <span className="font-mono text-[11px] text-cyan-300">
          A (green) · T (amber) · G (blue) · C (cyan)
        </span>
      </div>

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#101B2B]/90 text-sm text-slate-200">
          3D WebGL context paused. Restoring molecular renderer...
        </div>
      )}

      {/* Compact bottom control bar (unobstructed center viewport) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-lg bg-[#101B2B]/90 px-2.5 py-1.5 border border-white/15">
        <button
          type="button"
          onClick={() => setAutoSpin((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
        >
          {autoSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {autoSpin ? 'Pause' : 'Rotate'}
        </button>
        <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setCameraPreset('overview')}
          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            cameraPreset === 'overview'
              ? 'bg-[#2563EB] text-white'
              : 'text-slate-300 hover:bg-white/10'
          }`}
        >
          <RotateCcw className="w-3 h-3" />
          Overview
        </button>
        <button
          type="button"
          onClick={() => setCameraPreset('groove')}
          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            cameraPreset === 'groove'
              ? 'bg-[#2563EB] text-white'
              : 'text-slate-300 hover:bg-white/10'
          }`}
        >
          <Eye className="w-3 h-3" />
          Groove Detail
        </button>
      </div>
    </div>
  );
}
