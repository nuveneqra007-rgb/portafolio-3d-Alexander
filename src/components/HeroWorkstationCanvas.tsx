import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import gsap from 'gsap';

type HeroState =
  | 'INTRO_SWIVEL_OUT'
  | 'INTRO_WAVE'
  | 'INTRO_SWIVEL_BACK'
  | 'IDLE_MOUSE'
  | 'ERROR_ALERT'
  | 'TYPING_FIX';

const NOTIF_MSGS = [
  {
    title: 'Build failed · TypeError',
    sub: 'src/api/auth.ts:84',
    ok: 'Build passing · 0 errors',
    okSub: 'corregido · volviendo al diseño',
  },
  {
    title: '500 Internal Server Error',
    sub: 'POST /api/checkout',
    ok: '200 OK · Tests 18/18',
    okSub: 'resuelto · volviendo al diseño',
  },
  {
    title: 'Hydration mismatch',
    sub: 'HeroCanvas.tsx:142',
    ok: 'Deploy listo · Producción',
    okSub: 'verificado · volviendo al diseño',
  },
] as const;

interface HeroWorkstationCanvasProps {
  /** Progreso 0..1 del scroll del hero (transición "Zoom 3D al monitor"). */
  progressRef: RefObject<number>;
}

// Pose final de la cámara al terminar el zoom hacia el monitor (coordenadas de escena).
const ZOOM_END_POS = new THREE.Vector3(0.42, 1.38, 1.45);
const ZOOM_END_LOOK = new THREE.Vector3(0.45, 1.12, 0.12);

// Constantes de la máquina de estados y sincronización de monitores.
const INITIAL_IDLE_HOLD_SEC = 0.45;
const INTRO_SWIVEL_ANGLE_RAD = -2.24;
const INTRO_SWIVEL_OUT_SEC = 0.65;
const INTRO_SWIVEL_BACK_SEC = 0.7;
const WAVE_CROSSFADE_OUT_SEC = 0.35;
const IDLE_MOUSE_DURATION_SEC = 3.2;
const ERROR_ALERT_DURATION_SEC = 0.35;
const TYPING_KEY_WINDOW_START_SEC = 0.6;
const TYPING_KEY_WINDOW_END_SEC = 4.35;
const TYPING_GREEN_ALERT_SEC = 3.85;
const TYPING_STOP_DELAY_SEC = 0.38;
const MOUSE_MOTION_THRESHOLD = 0.0004;

const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

const detectSoftwareWebGL = (): boolean => {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
};

export default function HeroWorkstationCanvas({ progressRef }: HeroWorkstationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050505, 0.072);
    const camera = new THREE.PerspectiveCamera(31, window.innerWidth / window.innerHeight, 0.1, 40);

    // Pose base por dispositivo; la pose real se interpola con el scroll en cada frame.
    const basePos = new THREE.Vector3();
    const baseLook = new THREE.Vector3();
    const curLook = new THREE.Vector3();

    const applyCameraProgress = (p: number) => {
      const e = easeInOutQuad(Math.max(0, Math.min(1, p)));
      camera.position.lerpVectors(basePos, ZOOM_END_POS, e);
      curLook.lerpVectors(baseLook, ZOOM_END_LOOK, e);
      camera.lookAt(curLook);
    };

    const updateCamera = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      if (w < 640) {
        camera.fov = 50;
        basePos.set(-0.55, 2.55, 6.75);
        baseLook.set(0.62, 1.34, 0.34);
      } else if (w < 960) {
        camera.fov = 39;
        basePos.set(-0.70, 2.38, 5.75);
        baseLook.set(0.48, 1.18, 0.34);
      } else if (w < 1280) {
        camera.fov = 33;
        basePos.set(-1.30, 2.24, 4.78);
        baseLook.set(-0.20, 0.88, 0.28);
      } else {
        camera.fov = 31;
        basePos.set(-1.22, 2.18, 4.48);
        baseLook.set(-0.26, 0.88, 0.26);
      }
      applyCameraProgress(progressRef.current ?? 0);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, w < 640 ? 1.35 : 1.5)
      );
      renderer.setSize(w, h);
    };
    updateCamera();
    window.addEventListener('resize', updateCamera);

    // Lighting
    scene.add(new THREE.HemisphereLight(0xf0fdfa, 0x263240, 2.1));
    scene.add(new THREE.AmbientLight(0x8899aa, 1.15));

    const tealLight = new THREE.PointLight(0x2dd4bf, 5.8, 7.5, 1.25);
    tealLight.position.set(0.55, 1.32, 0.55);
    scene.add(tealLight);

    const keyFill = new THREE.DirectionalLight(0xfff7ed, 2.0);
    keyFill.position.set(-1.2, 2.4, 3.6);
    scene.add(keyFill);

    const rimLight = new THREE.DirectionalLight(0x5eead4, 1.35);
    rimLight.position.set(-2.5, 2.4, -2.0);
    scene.add(rimLight);

    // Live CanvasTextures
    const uiState = { cursorX: 285, cursorY: 172, cardX: 244, cardY: 152, guides: 0, codeScroll: 0 };
    const notifState = { visible: false, done: false, alpha: 0, msgIdx: 0 };

    const uiCanvas = document.createElement('canvas');
    uiCanvas.width = 512;
    uiCanvas.height = 310;
    const uctx = uiCanvas.getContext('2d')!;
    const uiTexture = new THREE.CanvasTexture(uiCanvas);
    uiTexture.colorSpace = THREE.SRGBColorSpace;

    const drawDesignMonitor = () => {
      uctx.fillStyle = '#0c1116';
      uctx.fillRect(0, 0, 512, 310);
      uctx.fillStyle = '#131a21';
      uctx.fillRect(0, 0, 512, 26);
      ['#ef4444', '#f59e0b', '#22c55e'].forEach((c, i) => {
        uctx.fillStyle = c;
        uctx.beginPath();
        uctx.arc(16 + i * 14, 13, 3.5, 0, Math.PI * 2);
        uctx.fill();
      });
      uctx.fillStyle = '#10161d';
      uctx.fillRect(0, 26, 36, 284);
      for (let i = 0; i < 6; i++) {
        uctx.fillStyle = i === 1 ? 'rgba(45,212,191,0.38)' : 'rgba(255,255,255,0.08)';
        uctx.fillRect(10, 44 + i * 28, 16, 16);
      }
      uctx.fillStyle = '#10161d';
      uctx.fillRect(410, 26, 102, 284);
      ['#2DD4BF', '#0F766E', '#E2E8F0', '#94A3B8', '#1E293B', '#38BDF8', '#818CF8', '#050505'].forEach(
        (c, i) => {
          uctx.fillStyle = c;
          uctx.fillRect(424 + (i % 4) * 19, 44 + Math.floor(i / 4) * 20, 14, 14);
        }
      );
      uctx.strokeStyle = 'rgba(255,255,255,0.14)';
      uctx.lineWidth = 1;
      uctx.strokeRect(58, 46, 330, 232);
      uctx.fillStyle = '#172029';
      uctx.fillRect(76, 66, 150, 92);
      uctx.strokeStyle = 'rgba(45,212,191,0.28)';
      uctx.strokeRect(76, 66, 150, 92);
      uctx.beginPath();
      uctx.moveTo(76, 66);
      uctx.lineTo(226, 158);
      uctx.stroke();
      uctx.fillStyle = 'rgba(255,255,255,0.28)';
      uctx.fillRect(244, 72, 110, 9);
      uctx.fillStyle = 'rgba(255,255,255,0.12)';
      uctx.fillRect(244, 90, 90, 6);
      uctx.fillRect(244, 104, 72, 6);
      uctx.fillStyle = '#172029';
      uctx.fillRect(76, 174, 70, 82);
      uctx.fillRect(156, 174, 70, 82);

      const cx = uiState.cardX;
      const cy = uiState.cardY;
      uctx.fillStyle = 'rgba(45, 212, 191, 0.16)';
      uctx.fillRect(cx, cy, 120, 92);
      uctx.strokeStyle = '#2DD4BF';
      uctx.lineWidth = 1.6;
      uctx.strokeRect(cx, cy, 120, 92);
      uctx.fillStyle = 'rgba(255,255,255,0.5)';
      uctx.fillRect(cx + 12, cy + 16, 68, 7);
      uctx.fillStyle = 'rgba(255,255,255,0.2)';
      uctx.fillRect(cx + 12, cy + 32, 90, 5);
      uctx.fillStyle = '#2DD4BF';
      uctx.fillRect(cx + 12, cy + 60, 48, 16);

      if (uiState.guides > 0.05) {
        uctx.strokeStyle = `rgba(45, 212, 191, ${(0.85 * uiState.guides).toFixed(2)})`;
        uctx.setLineDash([4, 3]);
        uctx.beginPath();
        uctx.moveTo(cx, 46);
        uctx.lineTo(cx, 278);
        uctx.moveTo(58, cy);
        uctx.lineTo(388, cy);
        uctx.stroke();
        uctx.setLineDash([]);
      }

      const mx = uiState.cursorX;
      const my = uiState.cursorY;
      uctx.fillStyle = '#ffffff';
      uctx.strokeStyle = '#050505';
      uctx.lineWidth = 1.8;
      uctx.beginPath();
      uctx.moveTo(mx, my);
      uctx.lineTo(mx + 15, my + 10);
      uctx.lineTo(mx + 8, my + 12);
      uctx.lineTo(mx + 5, my + 19);
      uctx.closePath();
      uctx.fill();
      uctx.stroke();
      uiTexture.needsUpdate = true;
    };

    const codeCanvas = document.createElement('canvas');
    codeCanvas.width = 360;
    codeCanvas.height = 280;
    const cctx = codeCanvas.getContext('2d')!;
    const codeTexture = new THREE.CanvasTexture(codeCanvas);
    codeTexture.colorSpace = THREE.SRGBColorSpace;

    const CODE_LINES = Array.from({ length: 36 }, (_, i) => ({
      indent: [0, 1, 2, 2, 3, 2, 1, 0, 1, 2][i % 10] * 16,
      segs: [
        { w: 28 + ((i * 19) % 44), c: i % 3 === 0 ? '#2DD4BF' : '#94a3b8' },
        { w: 36 + ((i * 29) % 72), c: i % 2 === 0 ? '#e2e8f0' : '#2DD4BF' },
        { w: 18 + ((i * 13) % 48), c: '#64748b' },
      ],
    }));

    const drawCodeMonitor = () => {
      cctx.fillStyle = '#0a0f14';
      cctx.fillRect(0, 0, 360, 280);
      cctx.fillStyle = '#111820';
      cctx.fillRect(0, 0, 360, 24);
      ['#ef4444', '#f59e0b', '#22c55e'].forEach((c, i) => {
        cctx.fillStyle = c;
        cctx.beginPath();
        cctx.arc(14 + i * 12, 12, 3, 0, Math.PI * 2);
        cctx.fill();
      });
      cctx.save();
      cctx.beginPath();
      cctx.rect(0, 24, 360, 256);
      cctx.clip();
      CODE_LINES.forEach((line, idx) => {
        const y = 40 + idx * 14 - uiState.codeScroll;
        if (y < 20 || y > 286) return;
        let x = 22 + line.indent;
        line.segs.forEach((s) => {
          cctx.fillStyle = s.c;
          cctx.fillRect(x, y, s.w, 5);
          x += s.w + 8;
        });
      });

      if (notifState.alpha > 0.02) {
        const cur = NOTIF_MSGS[notifState.msgIdx % NOTIF_MSGS.length];
        const accent = notifState.done ? '#10b981' : '#ef4444';
        const bgTint = notifState.done ? 'rgba(16, 185, 129, 0.24)' : 'rgba(239, 68, 68, 0.24)';
        cctx.globalAlpha = notifState.alpha;
        cctx.fillStyle = bgTint;
        cctx.strokeStyle = accent;
        cctx.lineWidth = 1.6;
        cctx.fillRect(142, 34, 206, 42);
        cctx.strokeRect(142, 34, 206, 42);
        cctx.fillStyle = accent;
        cctx.beginPath();
        cctx.arc(158, 55, 7, 0, Math.PI * 2);
        cctx.fill();
        cctx.fillStyle = '#ffffff';
        cctx.font = 'bold 10px sans-serif';
        cctx.fillText(notifState.done ? '✓' : '✕', 154.5, 58.5);
        cctx.fillStyle = '#f8fafc';
        cctx.font = 'bold 10.5px monospace';
        cctx.fillText(notifState.done ? cur.ok : cur.title, 171, 52);
        cctx.fillStyle = '#cbd5e1';
        cctx.font = '9px monospace';
        cctx.fillText(notifState.done ? 'Listo · 0 fallos' : cur.sub, 171, 66);
        cctx.globalAlpha = 1;
      }
      cctx.restore();
      codeTexture.needsUpdate = true;
    };

    const pillCanvas = document.createElement('canvas');
    pillCanvas.width = 440;
    pillCanvas.height = 114;
    const pctx = pillCanvas.getContext('2d')!;
    const pillTexture = new THREE.CanvasTexture(pillCanvas);
    pillTexture.colorSpace = THREE.SRGBColorSpace;

    const drawNotifPill = () => {
      pctx.clearRect(0, 0, 440, 114);
      const cur = NOTIF_MSGS[notifState.msgIdx % NOTIF_MSGS.length];
      const accent = notifState.done ? '#10b981' : '#ef4444';
      const fillBg = notifState.done ? 'rgba(6, 28, 22, 0.95)' : 'rgba(32, 10, 12, 0.95)';
      pctx.fillStyle = fillBg;
      pctx.strokeStyle = accent;
      pctx.lineWidth = 3.2;
      pctx.beginPath();
      pctx.roundRect(8, 8, 424, 86, 18);
      pctx.fill();
      pctx.stroke();
      pctx.beginPath();
      pctx.moveTo(206, 94);
      pctx.lineTo(234, 94);
      pctx.lineTo(220, 110);
      pctx.closePath();
      pctx.fillStyle = accent;
      pctx.fill();
      pctx.fillStyle = accent;
      pctx.beginPath();
      pctx.arc(42, 51, 15, 0, Math.PI * 2);
      pctx.fill();
      pctx.fillStyle = '#ffffff';
      pctx.font = 'bold 19px Inter, sans-serif';
      pctx.textAlign = 'center';
      pctx.textBaseline = 'middle';
      pctx.fillText(notifState.done ? '✓' : '✕', 42, 52);
      pctx.textAlign = 'left';
      pctx.textBaseline = 'alphabetic';
      pctx.fillStyle = '#ffffff';
      pctx.font = 'bold 20px Inter, sans-serif';
      pctx.fillText(notifState.done ? cur.ok : cur.title, 70, 47);
      pctx.fillStyle = notifState.done ? '#a7f3d0' : '#fca5a5';
      pctx.font = '14.5px monospace';
      pctx.fillText(notifState.done ? cur.okSub : cur.sub, 70, 73);
      pillTexture.needsUpdate = true;
    };

    drawDesignMonitor();
    drawCodeMonitor();
    drawNotifPill();

    // Unified Workstation
    const world = new THREE.Group();
    world.position.set(0.36, 0.0, 0.30);
    world.rotation.y = 2.02;
    scene.add(world);

    const matDesk = new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.68, metalness: 0.14 });
    const matMetal = new THREE.MeshStandardMaterial({ color: 0x242a34, roughness: 0.45, metalness: 0.42 });
    const matTealGlow = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.85,
      roughness: 0.3,
    });
    const matMug = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.35, metalness: 0.1 });

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.045, 0.96), matDesk);
    deskTop.position.set(-0.08, 0.6725, 0.72);
    world.add(deskTop);

    const legGeo = new THREE.BoxGeometry(0.06, 0.67, 0.82);
    [-1.12, 0.96].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, matMetal);
      leg.position.set(lx, 0.335, 0.72);
      world.add(leg);
    });

    const deskMat = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.006, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x0f1319, roughness: 0.92 })
    );
    deskMat.position.set(-0.04, 0.698, 0.52);
    world.add(deskMat);

    // Main Design Monitor
    const mon1 = new THREE.Group();
    mon1.position.set(0.24, 1.18, 0.94);
    mon1.rotation.y = Math.PI + 0.16;
    world.add(mon1);
    mon1.add(new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.62, 0.045), matMetal));
    const mon1Scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.56),
      new THREE.MeshBasicMaterial({ map: uiTexture })
    );
    mon1Scr.position.z = 0.025;
    mon1.add(mon1Scr);
    const mon1Stand = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.34, 0.042), matMetal);
    mon1Stand.position.set(0, -0.34, -0.02);
    mon1.add(mon1Stand);
    const mon1Base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.20), matMetal);
    mon1Base.position.set(0, -0.48, 0.01);
    mon1.add(mon1Base);

    // Secondary Code Monitor + Red/Green Notification Pill
    const mon2 = new THREE.Group();
    mon2.position.set(-0.74, 1.15, 0.72);
    mon2.rotation.y = Math.PI - 0.46;
    world.add(mon2);
    mon2.add(new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.56, 0.042), matMetal));
    const mon2Scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.50),
      new THREE.MeshBasicMaterial({ map: codeTexture })
    );
    mon2Scr.position.z = 0.024;
    mon2.add(mon2Scr);
    const mon2Stand = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.31, 0.04), matMetal);
    mon2Stand.position.set(0, -0.32, -0.02);
    mon2.add(mon2Stand);
    const mon2Base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.18), matMetal);
    mon2Base.position.set(0, -0.45, 0.01);
    mon2.add(mon2Base);

    const notifMat = new THREE.MeshBasicMaterial({
      map: pillTexture,
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    const notifMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.176), notifMat);
    notifMesh.position.set(0.0, 0.42, 0.06);
    notifMesh.scale.set(0.001, 0.001, 0.001);
    notifMesh.renderOrder = 10;
    mon2.add(notifMesh);

    const alertLight = new THREE.PointLight(0xef4444, 0, 2.8, 1.5);
    alertLight.position.set(0.0, 0.12, 0.35);
    mon2.add(alertLight);

    // 3D Mechanical Keyboard with Individual Keycaps
    const kb = new THREE.Group();
    kb.position.set(0.11, 0.703, 0.52);
    world.add(kb);
    kb.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.014, 0.145),
        new THREE.MeshStandardMaterial({ color: 0x161a21, roughness: 0.42, metalness: 0.55 })
      )
    );
    const kbGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.395, 0.125),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.55 })
    );
    kbGlow.rotation.x = -Math.PI / 2;
    kbGlow.position.y = 0.0075;
    kb.add(kbGlow);

    const keycapData: Array<{ x: number; y: number; z: number; sx: number; sz: number; accent: boolean }> = [];
    [
      { z: 0.048, n: 13, w: 0.024 },
      { z: 0.024, n: 13, w: 0.024 },
      { z: 0.0, n: 12, w: 0.025 },
      { z: -0.024, n: 11, w: 0.027 },
    ].forEach((r) => {
      const span = 0.37;
      const step = span / r.n;
      const sx = -span / 2 + step / 2;
      for (let i = 0; i < r.n; i++) {
        keycapData.push({
          x: sx + i * step,
          y: 0.012,
          z: r.z,
          sx: r.w,
          sz: 0.019,
          accent: (r.z > 0.04 && i === r.n - 1) || (r.z === 0 && i === 0),
        });
      }
    });
    keycapData.push({ x: 0, y: 0.012, z: -0.048, sx: 0.145, sz: 0.019, accent: false });
    const keyInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 0.009, 1),
      new THREE.MeshStandardMaterial({ color: 0x222832, roughness: 0.55, metalness: 0.18 }),
      keycapData.length
    );
    const dummy = new THREE.Object3D();
    const cNorm = new THREE.Color(0x252c38);
    const cAcc = new THREE.Color(0x2dd4bf);
    keycapData.forEach((k, idx) => {
      dummy.position.set(k.x, k.y, k.z);
      dummy.scale.set(k.sx, 1, k.sz);
      dummy.updateMatrix();
      keyInst.setMatrixAt(idx, dummy.matrix);
      keyInst.setColorAt(idx, k.accent ? cAcc : cNorm);
    });
    keyInst.instanceMatrix.needsUpdate = true;
    if (keyInst.instanceColor) keyInst.instanceColor.needsUpdate = true;
    kb.add(keyInst);

    // Mug + Sketchbook
    const mug = new THREE.Group();
    mug.position.set(0.54, 0.765, 0.54);
    world.add(mug);
    mug.add(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.054, 0.14, 20), matMug));
    const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.01, 10, 18, Math.PI), matMug);
    mugHandle.rotation.z = -Math.PI / 2;
    mugHandle.position.x = 0.056;
    mug.add(mugHandle);

    const book = new THREE.Group();
    book.position.set(0.60, 0.708, 0.78);
    book.rotation.y = 0.22;
    world.add(book);
    book.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.026, 0.35), matMetal));
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.03, 0.355), matTealGlow);
    band.position.x = 0.08;
    book.add(band);

    // 2-Piece Ergonomic Swivel Chair: fixed base + rotating upper assembly (seat + backrest + GLB)
    const chairBase = new THREE.Group();
    chairBase.position.set(0.0, 0.0, -0.04);
    world.add(chairBase);

    const cStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.42, 12), matMetal);
    cStem.position.set(0, 0.21, 0.01);
    chairBase.add(cStem);

    const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.035, 16), matMetal);
    cBase.position.set(0, 0.02, 0.01);
    chairBase.add(cBase);

    const chairSwivel = new THREE.Group();
    chairSwivel.position.set(0.0, 0.0, -0.04);
    world.add(chairSwivel);

    const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.46), matMetal);
    cSeat.position.set(0, 0.44, 0.02);
    chairSwivel.add(cSeat);

    const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.66, 0.065), matMetal);
    cBack.position.set(0, 0.80, -0.19);
    cBack.rotation.x = -0.08;
    chairSwivel.add(cBack);

    // Independent 3D Ergonomic Mouse
    const heroMouseObj = new THREE.Group();
    const mouseOrigin = new THREE.Vector3(-0.235, 0.711, 0.50);
    heroMouseObj.position.copy(mouseOrigin);
    world.add(heroMouseObj);

    const mouseShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 20, 14),
      new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.32, metalness: 0.28 })
    );
    mouseShell.scale.set(0.70, 0.40, 1.18);
    heroMouseObj.add(mouseShell);

    const mouseWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.014, 12), matTealGlow);
    mouseWheel.rotation.z = Math.PI / 2;
    mouseWheel.position.set(0, 0.015, 0.022);
    heroMouseObj.add(mouseWheel);

    // Minimalist Obsidian Studio Diorama (aditivo independiente, cero colisión con la estación)
    const roomDecor = new THREE.Group();
    roomDecor.name = 'roomDecor';
    world.add(roomDecor);

    const matRoomFloor = new THREE.MeshStandardMaterial({
      color: 0x090c10,
      roughness: 0.92,
      metalness: 0.05,
    });
    const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), matRoomFloor);
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.set(0, -0.002, 0);
    roomDecor.add(roomFloor);

    // Alfombra minimalista debajo de la estación con borde perimetral sutil
    const matRugOuter = new THREE.MeshStandardMaterial({
      color: 0x10151c,
      roughness: 0.96,
      metalness: 0.02,
    });
    const matRugInner = new THREE.MeshStandardMaterial({
      color: 0x0c1016,
      roughness: 0.96,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const rugBase = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.004, 1.95), matRugOuter);
    rugBase.position.set(0.0, 0.002, 0.42);
    roomDecor.add(rugBase);

    const rugInner = new THREE.Mesh(new THREE.PlaneGeometry(2.58, 1.78), matRugInner);
    rugInner.rotation.x = -Math.PI / 2;
    rugInner.position.set(0.0, 0.0044, 0.42);
    roomDecor.add(rugInner);

    // Pared trasera minimalista (18 cm detrás del escritorio)
    const matRoomWall = new THREE.MeshStandardMaterial({
      color: 0x0b0f14,
      roughness: 0.9,
      metalness: 0.05,
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.2, 0.06), matRoomWall);
    backWall.position.set(0.0, 1.6, 1.38);
    roomDecor.add(backWall);

    // Tira LED ambiental #2DD4BF detrás del escritorio + lavado sutil en pared trasera
    const matDeskLed = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.85,
    });
    const deskLedStrip = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.016, 0.016), matDeskLed);
    deskLedStrip.position.set(-0.08, 0.675, 1.21);
    roomDecor.add(deskLedStrip);

    const wallLedWash = new THREE.PointLight(0x2dd4bf, 0.75, 2.2, 2.0);
    wallLedWash.position.set(-0.08, 0.74, 1.27);
    roomDecor.add(wallLedWash);

    // Repisa flotante minimalista arriba de los monitores y la pastilla de notificación
    const matShelf = new THREE.MeshStandardMaterial({
      color: 0x1b1f27,
      roughness: 0.68,
      metalness: 0.14,
    });
    const wallShelf = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.032, 0.18), matShelf);
    wallShelf.position.set(0.48, 1.82, 1.26);
    roomDecor.add(wallShelf);

    // Planta geométrica minimalista sobre la repisa
    const shelfPlant = new THREE.Group();
    shelfPlant.position.set(0.86, 1.836, 1.26);
    roomDecor.add(shelfPlant);

    const matShelfPot = new THREE.MeshStandardMaterial({
      color: 0x1e2530,
      roughness: 0.72,
      metalness: 0.12,
    });
    const matShelfSoil = new THREE.MeshStandardMaterial({
      color: 0x0d1217,
      roughness: 0.95,
      metalness: 0.0,
    });
    const matLeafDark = new THREE.MeshStandardMaterial({
      color: 0x134e4a,
      roughness: 0.78,
      metalness: 0.04,
    });
    const matLeafMid = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.74,
      metalness: 0.05,
    });

    const shelfPot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.09, 12), matShelfPot);
    shelfPot.position.y = 0.045;
    shelfPlant.add(shelfPot);

    const shelfSoil = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 12), matShelfSoil);
    shelfSoil.position.y = 0.086;
    shelfPlant.add(shelfSoil);

    const shelfLeafGeo = new THREE.ConeGeometry(0.024, 0.13, 5);
    [
      { x: 0.0, z: 0.0, h: 1.18, rx: 0.06, rz: -0.05, ry: 0.2, mat: matLeafMid },
      { x: 0.018, z: -0.012, h: 0.96, rx: -0.28, rz: -0.22, ry: 1.4, mat: matLeafDark },
      { x: -0.018, z: -0.008, h: 1.02, rx: -0.22, rz: 0.26, ry: 2.5, mat: matLeafMid },
      { x: 0.004, z: 0.018, h: 0.88, rx: 0.3, rz: 0.14, ry: 4.1, mat: matLeafDark },
    ].forEach((leaf) => {
      const mesh = new THREE.Mesh(shelfLeafGeo, leaf.mat);
      mesh.scale.set(1, leaf.h, 0.55);
      mesh.position.set(leaf.x, 0.088 + 0.055 * leaf.h, leaf.z);
      mesh.rotation.set(leaf.rx, leaf.ry, leaf.rz);
      shelfPlant.add(mesh);
    });

    // Cuadro minimalista oscuro apoyado en la repisa (cara frontal orientada hacia -Z / cámara)
    const shelfFrameGroup = new THREE.Group();
    shelfFrameGroup.position.set(0.22, 1.976, 1.31);
    shelfFrameGroup.rotation.x = 0.06;
    roomDecor.add(shelfFrameGroup);

    const matFrameBody = new THREE.MeshStandardMaterial({
      color: 0x161c24,
      roughness: 0.62,
      metalness: 0.18,
    });
    const matFrameCanvas = new THREE.MeshStandardMaterial({
      color: 0x0c1117,
      roughness: 0.88,
      metalness: 0.04,
    });
    const matFrameAccent = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.55,
    });

    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.018), matFrameBody);
    shelfFrameGroup.add(frameOuter);

    const frameInner = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.004), matFrameCanvas);
    frameInner.position.z = -0.0085;
    shelfFrameGroup.add(frameInner);

    const frameAccentRing = new THREE.Mesh(new THREE.RingGeometry(0.048, 0.056, 32), matFrameAccent);
    frameAccentRing.rotation.y = Math.PI;
    frameAccentRing.position.set(0, 0.015, -0.0115);
    shelfFrameGroup.add(frameAccentRing);

    const frameAccentLine = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.006, 0.002), matFrameAccent);
    frameAccentLine.position.set(0, -0.065, -0.0115);
    shelfFrameGroup.add(frameAccentLine);

    // Torre PC minimalista en el piso fuera del paso de la silla
    const pcTowerGroup = new THREE.Group();
    pcTowerGroup.position.set(-1.32, 0.0, 0.72);
    roomDecor.add(pcTowerGroup);

    const matPcCase = new THREE.MeshStandardMaterial({
      color: 0x12161d,
      roughness: 0.5,
      metalness: 0.35,
    });
    const matPcTrim = new THREE.MeshStandardMaterial({
      color: 0x0b0e13,
      roughness: 0.65,
      metalness: 0.25,
    });
    const matPcLed = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });

    const pcBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.44), matPcCase);
    pcBody.position.y = 0.23;
    pcTowerGroup.add(pcBody);

    const pcTopVent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.006, 0.32), matPcTrim);
    pcTopVent.position.y = 0.462;
    pcTowerGroup.add(pcTopVent);

    const pcFrontLed = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.34, 0.008), matPcLed);
    pcFrontLed.position.set(0.11, 0.23, -0.22);
    pcTowerGroup.add(pcFrontLed);

    // Strict Finite State Machine & GLB Animation Control
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_u, l, t) => {
      const pct = Math.min(100, Math.round((l / Math.max(1, t)) * 100));
      window.dispatchEvent(new CustomEvent('hero3d-progress', { detail: pct }));
    };
    manager.onLoad = () => {
      window.dispatchEvent(new CustomEvent('hero3d-ready'));
    };

    const loader = new GLTFLoader(manager);
    let modelRoot: THREE.Object3D | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let rightHandBone: THREE.Object3D | null = null;
    let idleAction: THREE.AnimationAction | null = null;
    let typingAction: THREE.AnimationAction | null = null;
    let waveAction: THREE.AnimationAction | null = null;

    let heroState: HeroState = 'IDLE_MOUSE';
    let introStarted = false;
    let stateTimer = 0;
    let glbLoaded = false;
    let disposed = false;

    const delayedCalls = new Set<gsap.core.Tween>();

    const setHeroState = (next: HeroState) => {
      heroState = next;
      stateTimer = 0;
      canvas.dataset.heroState = next;
    };
    canvas.dataset.heroState = heroState;

    const scheduleDelay = (delaySec: number, callback: () => void) => {
      const call = gsap.delayedCall(delaySec, () => {
        delayedCalls.delete(call);
        if (!disposed) callback();
      });
      delayedCalls.add(call);
      return call;
    };

    const enterIntroWave = () => {
      if (disposed || !idleAction || !waveAction) return;
      setHeroState('INTRO_WAVE');
      waveAction.enabled = true;
      waveAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      idleAction.crossFadeTo(waveAction, 0.3, false);
    };

    const enterIntroSwivelBack = () => {
      if (disposed || !idleAction || !waveAction) return;
      setHeroState('INTRO_SWIVEL_BACK');

      idleAction.enabled = true;
      idleAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      waveAction.crossFadeTo(idleAction, WAVE_CROSSFADE_OUT_SEC, false);

      scheduleDelay(WAVE_CROSSFADE_OUT_SEC, () => {
        if (waveAction && heroState !== 'INTRO_WAVE') {
          waveAction.stop();
        }
      });

      gsap.killTweensOf(chairSwivel.rotation);
      gsap.to(chairSwivel.rotation, {
        y: 0,
        duration: INTRO_SWIVEL_BACK_SEC,
        ease: 'power2.inOut',
        onComplete: () => {
          if (!disposed && heroState === 'INTRO_SWIVEL_BACK') {
            setHeroState('IDLE_MOUSE');
          }
        },
      });
    };

    const enterIntroSwivelOut = () => {
      if (disposed || !idleAction || !waveAction) return;
      introStarted = true;
      setHeroState('INTRO_SWIVEL_OUT');
      heroMouseObj.position.copy(mouseOrigin);

      gsap.killTweensOf(chairSwivel.rotation);
      gsap.to(chairSwivel.rotation, {
        y: INTRO_SWIVEL_ANGLE_RAD,
        duration: INTRO_SWIVEL_OUT_SEC,
        ease: 'power2.inOut',
        onComplete: () => {
          if (!disposed && heroState === 'INTRO_SWIVEL_OUT') {
            enterIntroWave();
          }
        },
      });
    };

    const enterErrorAlert = () => {
      if (disposed || !idleAction || !typingAction || heroState !== 'IDLE_MOUSE') return;
      setHeroState('ERROR_ALERT');

      notifState.done = false;
      notifState.visible = true;
      drawNotifPill();

      gsap.killTweensOf([notifMesh.scale, notifMat, notifState, alertLight]);
      alertLight.color.setHex(0xef4444);
      gsap.to(alertLight, { intensity: 2.2, duration: 0.3, ease: 'power2.out' });
      gsap.to(notifMesh.scale, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'back.out(1.7)' });
      gsap.to(notifMat, { opacity: 1, duration: 0.28 });
      gsap.to(notifState, { alpha: 1, duration: 0.25 });
    };

    const enterTypingFix = () => {
      if (disposed || !idleAction || !typingAction || heroState !== 'ERROR_ALERT') return;
      setHeroState('TYPING_FIX');
      typingAction.enabled = true;
      typingAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      idleAction.crossFadeTo(typingAction, 0.3, false);
    };

    const triggerGreenSuccessAlert = () => {
      if (disposed || notifState.done) return;
      notifState.done = true;
      drawNotifPill();
      alertLight.color.setHex(0x10b981);
      gsap.killTweensOf([notifMesh.scale, alertLight]);
      gsap.fromTo(
        notifMesh.scale,
        { x: 0.94, y: 0.94, z: 0.94 },
        { x: 1.03, y: 1.03, z: 1.03, duration: 0.25, ease: 'back.out(2)' }
      );
      gsap.to(alertLight, { intensity: 2.4, duration: 0.25 });
    };

    const fadeOutNotifAlert = () => {
      gsap.killTweensOf([notifMesh.scale, notifMat, notifState, alertLight]);
      gsap.to(alertLight, { intensity: 0, duration: 0.35 });
      gsap.to(notifMesh.scale, { x: 0.82, y: 0.82, z: 0.82, duration: 0.32, ease: 'power2.in' });
      gsap.to(notifMat, { opacity: 0, duration: 0.3 });
      gsap.to(notifState, {
        alpha: 0,
        duration: 0.28,
        onComplete: () => {
          notifState.visible = false;
          notifState.msgIdx = (notifState.msgIdx + 1) % NOTIF_MSGS.length;
        },
      });
    };

    const onMixerFinished = (e: { action: THREE.AnimationAction }) => {
      if (disposed) return;

      if (e.action === waveAction && heroState === 'INTRO_WAVE') {
        enterIntroSwivelBack();
        return;
      }

      if (e.action === typingAction && heroState === 'TYPING_FIX' && idleAction) {
        setHeroState('IDLE_MOUSE');
        idleAction.enabled = true;
        idleAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
        typingAction.crossFadeTo(idleAction, 0.35, false);

        scheduleDelay(TYPING_STOP_DELAY_SEC, () => {
          if (typingAction && heroState !== 'TYPING_FIX') {
            typingAction.stop();
          }
        });

        fadeOutNotifAlert();
      }
    };

    loader.load('/models/alexander_station.glb', (gltf) => {
      if (disposed) return;

      const root = gltf.scene;
      modelRoot = root;
      root.position.set(0, 0, 0.04);

      root.traverse((obj) => {
        if (
          (obj as THREE.Bone).isBone &&
          (obj.name === 'mixamorigRightHand' || obj.name === 'mixamorig:RightHand')
        ) {
          rightHandBone = obj;
        }
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material;
          if (mat && !Array.isArray(mat)) {
            mat.side = THREE.DoubleSide;
          }
        }
      });

      chairSwivel.add(root);

      mixer = new THREE.AnimationMixer(root);
      const idleClip = gltf.animations.find((c) => c.name === 'desktop-idle') ?? gltf.animations[0];
      const typeClip = gltf.animations.find((c) => c.name === 'typing-burst') ?? gltf.animations[1];
      const waveClip = gltf.animations.find((c) => c.name === 'intro-wave') ?? gltf.animations[2];

      if (idleClip) {
        idleAction = mixer.clipAction(idleClip);
        idleAction.setLoop(THREE.LoopPingPong, Infinity);
        idleAction.play();
      }
      if (typeClip) {
        typingAction = mixer.clipAction(typeClip);
        typingAction.setLoop(THREE.LoopOnce, 1);
        typingAction.clampWhenFinished = true;
      }
      if (waveClip) {
        waveAction = mixer.clipAction(waveClip);
        waveAction.setLoop(THREE.LoopOnce, 1);
        waveAction.clampWhenFinished = true;
      } else {
        introStarted = true;
      }

      mixer.addEventListener('finished', onMixerFinished);
      glbLoaded = true;
      setHeroState('IDLE_MOUSE');
    });

    // Performance: pause rendering when tab hidden OR scrolled out of Hero viewport
    let tabVisible = document.visibilityState === 'visible';
    let inViewport = true;
    const onVisibilityChange = () => {
      tabVisible = document.visibilityState === 'visible';
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const observer = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    observer.observe(canvas);

    const handLocalPos = new THREE.Vector3();
    let lastFrameMs = performance.now();
    let rafId = 0;
    let swTimerId = 0;
    let prevNotifAlpha = -1;
    let prevNotifDone = notifState.done;

    const scheduleNextFrame = () => {
      if (disposed) return;
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(animate);
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          swTimerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          swTimerId = window.setTimeout(() => animate(performance.now()), 80);
        }
      };
      swTimerId = window.setTimeout(poll, 5);
    };

    const animate = (t: number) => {
      if (disposed) return;

      const scrollP = progressRef.current ?? 0;
      // Escena tapada por completo al final del zoom: no gastar GPU.
      if (!tabVisible || !inViewport || scrollP >= 0.995) {
        lastFrameMs = t;
        if (isSoftwareGl) {
          swTimerId = window.setTimeout(() => animate(performance.now()), 120);
        } else {
          rafId = requestAnimationFrame(animate);
        }
        return;
      }

      const rawDt = Math.max(0, (t - lastFrameMs) * 0.001);
      lastFrameMs = t;
      const dt = Math.min(rawDt, isSoftwareGl ? 0.16 : 0.05);
      applyCameraProgress(scrollP);
      if (mixer) mixer.update(dt);

      // State-machine time transitions
      if (glbLoaded) {
        if (heroState === 'IDLE_MOUSE') {
          stateTimer += dt;
          if (!introStarted) {
            if (stateTimer >= INITIAL_IDLE_HOLD_SEC) {
              enterIntroSwivelOut();
            }
          } else if (stateTimer >= IDLE_MOUSE_DURATION_SEC) {
            enterErrorAlert();
          }
        } else if (heroState === 'ERROR_ALERT') {
          stateTimer += dt;
          if (stateTimer >= ERROR_ALERT_DURATION_SEC) {
            enterTypingFix();
          }
        } else if (heroState === 'TYPING_FIX' && typingAction) {
          if (!notifState.done && typingAction.time >= TYPING_GREEN_ALERT_SEC) {
            triggerGreenSuccessAlert();
          }
        }
      }

      // Golden Rule: zero phantom motion on monitors
      let designDirty = false;
      let codeDirty = false;

      if (
        heroState === 'INTRO_SWIVEL_OUT' ||
        heroState === 'INTRO_WAVE' ||
        heroState === 'INTRO_SWIVEL_BACK'
      ) {
        heroMouseObj.position.copy(mouseOrigin);
        if (uiState.guides > 0) {
          uiState.guides *= Math.exp(-10 * dt);
          if (uiState.guides < 0.005) uiState.guides = 0;
          designDirty = true;
        }
      } else if (heroState === 'IDLE_MOUSE') {
        let mouseMovedThisFrame = false;

        if (rightHandBone) {
          world.updateMatrixWorld(true);
          rightHandBone.getWorldPosition(handLocalPos);
          world.worldToLocal(handLocalPos);

          const inMouseZone =
            handLocalPos.y <= 0.80 &&
            handLocalPos.x >= -0.36 &&
            handLocalPos.x <= -0.12 &&
            handLocalPos.z >= 0.30 &&
            handLocalPos.z <= 0.66;

          if (inMouseZone) {
            const prevMouseX = heroMouseObj.position.x;
            const prevMouseZ = heroMouseObj.position.z;
            const targetX = handLocalPos.x;
            const targetZ = handLocalPos.z + 0.09;
            const followAlpha = 1 - Math.exp(-18 * dt);

            heroMouseObj.position.x += (targetX - heroMouseObj.position.x) * followAlpha;
            heroMouseObj.position.z += (targetZ - heroMouseObj.position.z) * followAlpha;
            heroMouseObj.position.y = 0.711;

            const motion = Math.hypot(
              heroMouseObj.position.x - prevMouseX,
              heroMouseObj.position.z - prevMouseZ
            );

            if (motion > MOUSE_MOTION_THRESHOLD) {
              mouseMovedThisFrame = true;
              const dx = heroMouseObj.position.x - mouseOrigin.x;
              const dz = heroMouseObj.position.z - mouseOrigin.z;
              const targetCursorX = THREE.MathUtils.clamp(285 - dx * 950, 72, 372);
              const targetCursorY = THREE.MathUtils.clamp(172 + dz * 950, 56, 260);
              const targetCardX = THREE.MathUtils.clamp(244 - dx * 420, 170, 268);
              const targetCardY = THREE.MathUtils.clamp(152 + dz * 420, 118, 184);
              const cursorAlpha = 1 - Math.exp(-14 * dt);
              const cardAlpha = 1 - Math.exp(-11 * dt);

              uiState.cursorX += (targetCursorX - uiState.cursorX) * cursorAlpha;
              uiState.cursorY += (targetCursorY - uiState.cursorY) * cursorAlpha;
              uiState.cardX += (targetCardX - uiState.cardX) * cardAlpha;
              uiState.cardY += (targetCardY - uiState.cardY) * cardAlpha;
              uiState.guides +=
                (Math.min(1, Math.hypot(dx, dz) * 26) - uiState.guides) * (1 - Math.exp(-10 * dt));
              designDirty = true;
            }
          }
        }

        if (!mouseMovedThisFrame && uiState.guides > 0) {
          uiState.guides *= Math.exp(-8 * dt);
          if (uiState.guides < 0.005) uiState.guides = 0;
          designDirty = true;
        }
      } else if (heroState === 'TYPING_FIX') {
        if (uiState.guides > 0) {
          uiState.guides *= Math.exp(-10 * dt);
          if (uiState.guides < 0.005) uiState.guides = 0;
          designDirty = true;
        }

        if (
          typingAction &&
          typingAction.time >= TYPING_KEY_WINDOW_START_SEC &&
          typingAction.time <= TYPING_KEY_WINDOW_END_SEC
        ) {
          uiState.codeScroll = (uiState.codeScroll + dt * 36) % 190;
          codeDirty = true;
        }
      } else if (heroState === 'ERROR_ALERT') {
        if (uiState.guides > 0) {
          uiState.guides *= Math.exp(-10 * dt);
          if (uiState.guides < 0.005) uiState.guides = 0;
          designDirty = true;
        }
      }

      if (
        notifState.alpha !== prevNotifAlpha ||
        notifState.done !== prevNotifDone ||
        (notifState.visible && notifState.alpha > 0.02)
      ) {
        prevNotifAlpha = notifState.alpha;
        prevNotifDone = notifState.done;
        codeDirty = true;
      }

      tealLight.intensity = 5.4 + Math.sin(t * 0.0022) * 0.4;
      if (designDirty) drawDesignMonitor();
      if (codeDirty) drawCodeMonitor();

      renderer.render(scene, camera);
      scheduleNextFrame();
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(swTimerId);

      delayedCalls.forEach((c) => c.kill());
      delayedCalls.clear();
      gsap.killTweensOf([chairSwivel.rotation, notifMesh.scale, notifMat, notifState, alertLight]);

      if (mixer) {
        mixer.removeEventListener('finished', onMixerFinished);
        mixer.stopAllAction();
        if (modelRoot) {
          mixer.uncacheRoot(modelRoot);
        }
      }

      window.removeEventListener('resize', updateCamera);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer.disconnect();

      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>([uiTexture, codeTexture, pillTexture]);

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          geometries.add(mesh.geometry);
        }
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((mat) => {
            materials.add(mat);
            const stdMat = mat as THREE.MeshStandardMaterial;
            if (stdMat.map) textures.add(stdMat.map);
            if (stdMat.normalMap) textures.add(stdMat.normalMap);
            if (stdMat.roughnessMap) textures.add(stdMat.roughnessMap);
            if (stdMat.metalnessMap) textures.add(stdMat.metalnessMap);
            if (stdMat.emissiveMap) textures.add(stdMat.emissiveMap);
            if (stdMat.aoMap) textures.add(stdMat.aoMap);
          });
        }
      });

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((tex) => tex.dispose());
      renderer.dispose();
    };
  }, [progressRef]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-[1]" />;
}
