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

    const mobileHiddenObjects: THREE.Object3D[] = [];
    const syncMobileVisibility = (w: number) => {
      const mobile = w < 768;
      mobileHiddenObjects.forEach((obj) => {
        obj.visible = !mobile;
      });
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
      syncMobileVisibility(w);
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

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.045, 0.96), matDesk);
    deskTop.position.set(-0.08, 0.6725, 0.72);
    world.add(deskTop);

    const legGeo = new THREE.BoxGeometry(0.06, 0.67, 0.82);
    [-1.12, 0.96].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, matMetal);
      leg.position.set(lx, 0.335, 0.72);
      world.add(leg);
    });

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const proceduralTextures: THREE.CanvasTexture[] = [];
    const registerCanvasTex = (c: HTMLCanvasElement, repeatX = 1, repeatY = 1) => {
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      if (repeatX !== 1 || repeatY !== 1) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
      }
      proceduralTextures.push(tex);
      return tex;
    };

    // Procedural CanvasTexture: matte charcoal felt desk mat
    const deskMatCanvas = document.createElement('canvas');
    deskMatCanvas.width = 256;
    deskMatCanvas.height = 128;
    const dmCtx = deskMatCanvas.getContext('2d')!;
    dmCtx.fillStyle = '#10151c';
    dmCtx.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 256; x += 2) {
        const v = 15 + (((x * 13 + y * 29) ^ (x * 7)) & 7);
        dmCtx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 9})`;
        dmCtx.fillRect(x, y, 2, 2);
      }
    }
    dmCtx.strokeStyle = 'rgba(255,255,255,0.06)';
    dmCtx.lineWidth = 1.5;
    dmCtx.setLineDash([4, 3]);
    dmCtx.strokeRect(5, 5, 246, 118);
    dmCtx.setLineDash([]);
    const deskMatTex = registerCanvasTex(deskMatCanvas);

    const deskMat = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.006, 0.48),
      new THREE.MeshStandardMaterial({ map: deskMatTex, roughness: 0.94, metalness: 0.02 })
    );
    deskMat.position.set(-0.04, 0.698, 0.52);
    world.add(deskMat);

    // Main Design Monitor (coordenadas y rotación exactas intactas; soporte viejo reemplazado por brazo articulado doble)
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

    // Barra de luz LED montada sobre el borde superior del monitor principal
    const lightBarGroup = new THREE.Group();
    lightBarGroup.position.set(0, 0.324, 0.024);
    const matLightBarBody = new THREE.MeshStandardMaterial({
      color: 0x151921,
      roughness: 0.42,
      metalness: 0.58,
    });
    const lightBarTube = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.46, 12), matLightBarBody);
    lightBarTube.rotation.z = Math.PI / 2;
    lightBarGroup.add(lightBarTube);
    const lightBarClip = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.036, 0.052), matLightBarBody);
    lightBarClip.position.set(0, -0.012, -0.032);
    lightBarGroup.add(lightBarClip);
    const lightBarEmit = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.004, 0.009),
      new THREE.MeshBasicMaterial({ color: 0xfff1d0 })
    );
    lightBarEmit.position.set(0, -0.011, 0.004);
    lightBarGroup.add(lightBarEmit);
    mon1.add(lightBarGroup);

    // Secondary Code Monitor + Red/Green Notification Pill (coordenadas y rotación exactas intactas)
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

    // Minimalist Nocturnal Developer Studio Diorama (aditivo independiente, cero colisión con la estación)
    const roomDecor = new THREE.Group();
    roomDecor.name = 'roomDecor';
    world.add(roomDecor);

    const matRoomFloor = new THREE.MeshStandardMaterial({
      color: 0x090c10,
      roughness: 0.92,
      metalness: 0.05,
    });
    const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 9.5), matRoomFloor);
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.set(0, -0.002, 0);
    roomDecor.add(roomFloor);

    // Procedural CanvasTexture: alfombra de área tejida oscura con doble ribete definido
    const rugCanvas = document.createElement('canvas');
    rugCanvas.width = 512;
    rugCanvas.height = 512;
    const rgCtx = rugCanvas.getContext('2d')!;
    rgCtx.fillStyle = '#0f141b';
    rgCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 4) {
      rgCtx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.08)';
      rgCtx.fillRect(0, y, 512, 2);
    }
    for (let x = 0; x < 512; x += 6) {
      rgCtx.fillStyle = x % 12 === 0 ? 'rgba(148,163,184,0.025)' : 'rgba(0,0,0,0.05)';
      rgCtx.fillRect(x, 0, 2, 512);
    }
    rgCtx.strokeStyle = '#202a36';
    rgCtx.lineWidth = 10;
    rgCtx.strokeRect(14, 14, 484, 484);
    rgCtx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
    rgCtx.lineWidth = 2;
    rgCtx.strokeRect(28, 28, 456, 456);
    const rugTex = registerCanvasTex(rugCanvas);

    const matRugTex = new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.95,
      metalness: 0.02,
    });
    const rugBase = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.005, 1.95), matRugTex);
    rugBase.position.set(0.0, 0.0025, 0.42);
    roomDecor.add(rugBase);

    // Pared trasera y pared lateral izquierda (esquina arquitectónica del estudio)
    const matRoomWall = new THREE.MeshStandardMaterial({
      color: 0x0b0f14,
      roughness: 0.9,
      metalness: 0.05,
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.2, 0.06), matRoomWall);
    backWall.position.set(0.0, 1.6, 1.38);
    roomDecor.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.2, 4.4), matRoomWall);
    leftWall.position.set(2.28, 1.6, -0.78);
    roomDecor.add(leftWall);

    // Zócalo / rodapié oscuro continuo en la unión pared-suelo
    const matBaseboard = new THREE.MeshStandardMaterial({
      color: 0x10151c,
      roughness: 0.82,
      metalness: 0.08,
    });
    const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.095, 0.024), matBaseboard);
    backBaseboard.position.set(0.0, 0.0475, 1.342);
    roomDecor.add(backBaseboard);

    const leftBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.095, 4.4), matBaseboard);
    leftBaseboard.position.set(2.242, 0.0475, -0.78);
    roomDecor.add(leftBaseboard);

    // Ventana alta con persianas venecianas en la pared izquierda (arriba del texto izquierdo)
    const windowGroup = new THREE.Group();
    windowGroup.position.set(2.245, 1.74, -0.78);
    roomDecor.add(windowGroup);

    const matWinFrame = new THREE.MeshStandardMaterial({
      color: 0x121821,
      roughness: 0.58,
      metalness: 0.35,
    });
    const winGlassCanvas = document.createElement('canvas');
    winGlassCanvas.width = 128;
    winGlassCanvas.height = 64;
    const wgCtx = winGlassCanvas.getContext('2d')!;
    const wgGrad = wgCtx.createLinearGradient(0, 0, 0, 64);
    wgGrad.addColorStop(0, '#0f2936');
    wgGrad.addColorStop(0.55, '#0a1f29');
    wgGrad.addColorStop(1, '#07131a');
    wgCtx.fillStyle = wgGrad;
    wgCtx.fillRect(0, 0, 128, 64);
    const winGlassTex = registerCanvasTex(winGlassCanvas);

    const winGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 0.44),
      new THREE.MeshBasicMaterial({ map: winGlassTex })
    );
    winGlass.rotation.y = -Math.PI / 2;
    winGlass.position.x = -0.002;
    windowGroup.add(winGlass);

    // Marco perimetral oscuro de la ventana
    const winFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 1.58), matWinFrame);
    winFrameTop.position.set(-0.015, 0.23, 0);
    windowGroup.add(winFrameTop);
    const winFrameBot = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 1.6), matWinFrame);
    winFrameBot.position.set(-0.02, -0.23, 0);
    windowGroup.add(winFrameBot);
    [-0.77, 0.77].forEach((zOff) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.49, 0.032), matWinFrame);
      side.position.set(-0.015, 0, zOff);
      windowGroup.add(side);
    });

    // Lamas / persianas venecianas entreabiertas
    const blindSlatGeo = new THREE.BoxGeometry(0.024, 0.005, 1.5);
    const matBlindSlat = new THREE.MeshStandardMaterial({
      color: 0x161d26,
      roughness: 0.65,
      metalness: 0.2,
    });
    for (let i = 0; i < 7; i++) {
      const slat = new THREE.Mesh(blindSlatGeo, matBlindSlat);
      slat.position.set(-0.024, -0.165 + i * 0.055, 0);
      slat.rotation.z = 0.42;
      windowGroup.add(slat);
    }

    // Haces diagonales muy tenues de luz nocturna azul-petróleo (CanvasTexture + AdditiveBlending)
    const beamCanvas = document.createElement('canvas');
    beamCanvas.width = 256;
    beamCanvas.height = 128;
    const bmCtx = beamCanvas.getContext('2d')!;
    const bmGrad = bmCtx.createLinearGradient(0, 0, 256, 0);
    bmGrad.addColorStop(0.0, 'rgba(45, 212, 191, 0.0)');
    bmGrad.addColorStop(0.08, 'rgba(56, 189, 200, 0.55)');
    bmGrad.addColorStop(0.45, 'rgba(20, 120, 140, 0.24)');
    bmGrad.addColorStop(1.0, 'rgba(10, 40, 56, 0.0)');
    bmCtx.fillStyle = bmGrad;
    bmCtx.fillRect(0, 0, 256, 128);
    // Suave desvanecimiento vertical en bordes superior/inferior del haz
    bmCtx.globalCompositeOperation = 'destination-in';
    const bmVert = bmCtx.createLinearGradient(0, 0, 0, 128);
    bmVert.addColorStop(0.0, 'rgba(255,255,255,0)');
    bmVert.addColorStop(0.25, 'rgba(255,255,255,1)');
    bmVert.addColorStop(0.75, 'rgba(255,255,255,1)');
    bmVert.addColorStop(1.0, 'rgba(255,255,255,0)');
    bmCtx.fillStyle = bmVert;
    bmCtx.fillRect(0, 0, 256, 128);
    bmCtx.globalCompositeOperation = 'source-over';
    const beamTex = registerCanvasTex(beamCanvas);

    const beamGeo = new THREE.PlaneGeometry(2.1, 0.42);
    const beamConfigs = [
      { y: 1.56, z: -0.96, opacity: 0.085, desktopOnly: false },
      { y: 1.44, z: -0.52, opacity: 0.075, desktopOnly: false },
      { y: 1.32, z: -0.14, opacity: 0.065, desktopOnly: true },
    ];
    beamConfigs.forEach((cfg) => {
      const matBeam = new THREE.MeshBasicMaterial({
        map: beamTex,
        transparent: true,
        opacity: cfg.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beam = new THREE.Mesh(beamGeo, matBeam);
      beam.position.set(1.38, cfg.y, cfg.z);
      beam.rotation.y = Math.PI;
      beam.rotation.z = 0.44;
      beam.rotation.x = 0.16;
      roomDecor.add(beam);
      if (cfg.desktopOnly) mobileHiddenObjects.push(beam);
    });

    // Paneles acústicos verticales de listones (1 solo InstancedMesh = 1 draw call)
    const slatBacking = new THREE.Mesh(
      new THREE.PlaneGeometry(3.45, 3.05),
      new THREE.MeshStandardMaterial({ color: 0x070a0e, roughness: 0.96, metalness: 0.0 })
    );
    slatBacking.rotation.y = Math.PI;
    slatBacking.position.set(-0.48, 1.58, 1.346);
    roomDecor.add(slatBacking);

    const slatCount = 46;
    const slatGeo = new THREE.BoxGeometry(0.042, 3.02, 0.026);
    const matSlat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.06,
    });
    const slatsInst = new THREE.InstancedMesh(slatGeo, matSlat, slatCount);
    const slatDummy = new THREE.Object3D();
    const slatColA = new THREE.Color(0x161b22);
    const slatColB = new THREE.Color(0x1c222b);
    const slatColMix = new THREE.Color();
    for (let i = 0; i < slatCount; i++) {
      const sx = 1.2 - i * 0.074;
      slatDummy.position.set(sx, 1.58, 1.335);
      slatDummy.rotation.set(0, 0, 0);
      slatDummy.scale.set(1, 1, 1);
      slatDummy.updateMatrix();
      slatsInst.setMatrixAt(i, slatDummy.matrix);
      slatColMix.copy(slatColA).lerp(slatColB, ((i * 37) % 10) / 10);
      slatsInst.setColorAt(i, slatColMix);
    }
    slatsInst.instanceMatrix.needsUpdate = true;
    if (slatsInst.instanceColor) slatsInst.instanceColor.needsUpdate = true;
    slatsInst.computeBoundingSphere();
    roomDecor.add(slatsInst);

    // Procedural CanvasTexture: baked turquoise radial/vertical wall glow (cero luces costosas)
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 256;
    glowCanvas.height = 256;
    const glCtx = glowCanvas.getContext('2d')!;
    const glGrad = glCtx.createRadialGradient(128, 128, 4, 128, 128, 128);
    glGrad.addColorStop(0.0, 'rgba(45, 212, 191, 0.85)');
    glGrad.addColorStop(0.35, 'rgba(45, 212, 191, 0.28)');
    glGrad.addColorStop(0.75, 'rgba(15, 118, 110, 0.06)');
    glGrad.addColorStop(1.0, 'rgba(5, 5, 5, 0.0)');
    glCtx.fillStyle = glGrad;
    glCtx.fillRect(0, 0, 256, 256);
    const tealGlowTex = registerCanvasTex(glowCanvas);

    // Canal LED vertical oculto #2DD4BF entre los listones acústicos y la pared lisa
    const matTealLedBasic = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.9,
    });
    const vertLedStrip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 2.95, 0.012), matTealLedBasic);
    vertLedStrip.position.set(1.27, 1.56, 1.34);
    roomDecor.add(vertLedStrip);

    const vertWallGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 2.85),
      new THREE.MeshBasicMaterial({
        map: tealGlowTex,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    vertWallGlow.rotation.y = Math.PI;
    vertWallGlow.position.set(1.27, 1.56, 1.33);
    roomDecor.add(vertWallGlow);

    // Tira LED horizontal ambiental detrás del escritorio + baked glow en la pared trasera
    const deskLedStrip = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.015, 0.015), matTealLedBasic);
    deskLedStrip.position.set(-0.08, 0.675, 1.21);
    roomDecor.add(deskLedStrip);

    const deskWallGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.45, 0.82),
      new THREE.MeshBasicMaterial({
        map: tealGlowTex,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    deskWallGlow.rotation.y = Math.PI;
    deskWallGlow.position.set(-0.08, 0.78, 1.318);
    roomDecor.add(deskWallGlow);

    // Halo suave de la Monitor Light Bar sobre el deskMat (CanvasTexture, AdditiveBlending)
    const warmPoolCanvas = document.createElement('canvas');
    warmPoolCanvas.width = 256;
    warmPoolCanvas.height = 128;
    const wpCtx = warmPoolCanvas.getContext('2d')!;
    const wpGrad = wpCtx.createRadialGradient(128, 64, 6, 128, 64, 124);
    wpGrad.addColorStop(0.0, 'rgba(255, 241, 208, 0.65)');
    wpGrad.addColorStop(0.45, 'rgba(255, 236, 195, 0.22)');
    wpGrad.addColorStop(1.0, 'rgba(255, 236, 195, 0.0)');
    wpCtx.fillStyle = wpGrad;
    wpCtx.fillRect(0, 0, 256, 128);
    const warmPoolTex = registerCanvasTex(warmPoolCanvas);

    const lightBarDeskPool = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.42),
      new THREE.MeshBasicMaterial({
        map: warmPoolTex,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    lightBarDeskPool.rotation.x = -Math.PI / 2;
    lightBarDeskPool.position.set(0.02, 0.702, 0.54);
    roomDecor.add(lightBarDeskPool);

    // Brazo articulado doble sujeto al borde trasero del escritorio conectando ambos monitores sin moverlos
    const armGroup = new THREE.Group();
    roomDecor.add(armGroup);
    const matArmMetal = new THREE.MeshStandardMaterial({
      color: 0x1c222b,
      roughness: 0.42,
      metalness: 0.52,
    });
    const armClamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.095), matArmMetal);
    armClamp.position.set(-0.18, 0.675, 1.18);
    armGroup.add(armClamp);

    const armPole = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.54, 12), matArmMetal);
    armPole.position.set(-0.18, 0.96, 1.16);
    armGroup.add(armPole);

    const armCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.055, 12), matArmMetal);
    armCollar.position.set(-0.18, 1.16, 1.16);
    armGroup.add(armCollar);

    const addArmSegment = (a: THREE.Vector3, b: THREE.Vector3, thickness = 0.024) => {
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const seg = new THREE.Mesh(new THREE.BoxGeometry(thickness, thickness * 1.15, len), matArmMetal);
      seg.position.copy(a).addScaledVector(dir, 0.5);
      seg.lookAt(b);
      armGroup.add(seg);
      const joint = new THREE.Mesh(new THREE.CylinderGeometry(thickness * 0.72, thickness * 0.72, 0.044, 10), matArmMetal);
      joint.position.copy(b);
      armGroup.add(joint);
    };

    const poleMount = new THREE.Vector3(-0.18, 1.16, 1.16);
    const elbow1 = new THREE.Vector3(0.06, 1.18, 1.13);
    const mon1Back = new THREE.Vector3(0.236, 1.18, 0.965);
    addArmSegment(poleMount, elbow1);
    addArmSegment(elbow1, mon1Back, 0.02);

    const elbow2 = new THREE.Vector3(-0.52, 1.15, 1.04);
    const mon2Back = new THREE.Vector3(-0.729, 1.15, 0.742);
    addArmSegment(poleMount, elbow2);
    addArmSegment(elbow2, mon2Back, 0.02);

    // Placas VESA traseras en cada monitor
    const vesaPlateGeo = new THREE.BoxGeometry(0.11, 0.11, 0.012);
    const vesa1 = new THREE.Mesh(vesaPlateGeo, matArmMetal);
    vesa1.position.copy(mon1Back);
    vesa1.rotation.y = Math.PI + 0.16;
    armGroup.add(vesa1);

    const vesa2 = new THREE.Mesh(vesaPlateGeo, matArmMetal);
    vesa2.position.copy(mon2Back);
    vesa2.rotation.y = Math.PI - 0.46;
    armGroup.add(vesa2);

    // Soporte con audífonos over-ear en el extremo derecho del escritorio (fuera del recorrido del mouse)
    const headphonesGroup = new THREE.Group();
    headphonesGroup.position.set(-1.04, 0.695, 0.48);
    headphonesGroup.rotation.y = 0.42;
    roomDecor.add(headphonesGroup);

    const matHpDark = new THREE.MeshStandardMaterial({
      color: 0x171d26,
      roughness: 0.46,
      metalness: 0.4,
    });
    const matHpPad = new THREE.MeshStandardMaterial({
      color: 0x0e1218,
      roughness: 0.88,
      metalness: 0.05,
    });
    const hpBase = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.012, 16), matHpDark);
    hpBase.position.y = 0.006;
    headphonesGroup.add(hpBase);

    const hpStem = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.23, 0.015), matHpDark);
    hpStem.position.set(0, 0.125, -0.01);
    headphonesGroup.add(hpStem);

    const hpCradle = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.012, 0.032), matHpDark);
    hpCradle.position.set(0, 0.242, 0);
    headphonesGroup.add(hpCradle);

    const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.0085, 8, 18, Math.PI), matHpDark);
    hpBand.position.set(0, 0.175, 0);
    headphonesGroup.add(hpBand);

    const earCupGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.024, 14);
    const earRingGeo = new THREE.TorusGeometry(0.028, 0.0028, 6, 16);
    [-0.068, 0.068].forEach((ex) => {
      const cup = new THREE.Mesh(earCupGeo, matHpPad);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(ex, 0.145, 0);
      headphonesGroup.add(cup);
      const ring = new THREE.Mesh(earRingGeo, matTealGlow);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(ex + Math.sign(ex) * 0.013, 0.145, 0);
      headphonesGroup.add(ring);
    });

    // Vaso térmico / termo de café negro mate con fino anillo #2DD4BF al alcance de la mano derecha
    const tumblerGroup = new THREE.Group();
    tumblerGroup.position.set(-0.54, 0.695, 0.58);
    roomDecor.add(tumblerGroup);

    const matTumblerBody = new THREE.MeshStandardMaterial({
      color: 0x11151b,
      roughness: 0.76,
      metalness: 0.16,
    });
    const matTumblerLid = new THREE.MeshStandardMaterial({
      color: 0x1b212a,
      roughness: 0.45,
      metalness: 0.3,
    });
    const tumblerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.031, 0.155, 16), matTumblerBody);
    tumblerBody.position.y = 0.0775;
    tumblerGroup.add(tumblerBody);

    const tumblerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.0375, 0.008, 16), matTealGlow);
    tumblerRing.position.y = 0.132;
    tumblerGroup.add(tumblerRing);

    const tumblerLid = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.0375, 0.018, 16), matTumblerLid);
    tumblerLid.position.y = 0.164;
    tumblerGroup.add(tumblerLid);

    // Libreta de bocetos/wireframes abierta + stylus en el lado derecho/frontal visible del escritorio
    const notebookGroup = new THREE.Group();
    notebookGroup.position.set(-0.79, 0.695, 0.44);
    notebookGroup.rotation.y = -0.24;
    notebookGroup.scale.setScalar(0.88);
    roomDecor.add(notebookGroup);

    const matNbCover = new THREE.MeshStandardMaterial({
      color: 0x151a22,
      roughness: 0.72,
      metalness: 0.12,
    });
    const nbCover = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.006, 0.21), matNbCover);
    nbCover.position.y = 0.003;
    notebookGroup.add(nbCover);

    const nbCanvas = document.createElement('canvas');
    nbCanvas.width = 512;
    nbCanvas.height = 256;
    const nbCtx = nbCanvas.getContext('2d')!;
    nbCtx.fillStyle = '#e7e1d3';
    nbCtx.fillRect(0, 0, 512, 256);
    // Pliegue central
    const spineGrad = nbCtx.createLinearGradient(244, 0, 268, 0);
    spineGrad.addColorStop(0, 'rgba(20,24,30,0)');
    spineGrad.addColorStop(0.5, 'rgba(20,24,30,0.28)');
    spineGrad.addColorStop(1, 'rgba(20,24,30,0)');
    nbCtx.fillStyle = spineGrad;
    nbCtx.fillRect(244, 0, 24, 256);
    // Wireframes UI página izquierda
    nbCtx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
    nbCtx.lineWidth = 2;
    nbCtx.strokeRect(24, 24, 200, 122);
    nbCtx.strokeRect(36, 36, 176, 18);
    nbCtx.strokeRect(36, 64, 80, 68);
    nbCtx.strokeRect(126, 64, 86, 30);
    nbCtx.strokeRect(126, 102, 86, 30);
    nbCtx.strokeStyle = 'rgba(15, 118, 110, 0.72)';
    nbCtx.beginPath();
    nbCtx.moveTo(36, 170);
    nbCtx.lineTo(188, 170);
    nbCtx.moveTo(36, 188);
    nbCtx.lineTo(154, 188);
    nbCtx.moveTo(36, 206);
    nbCtx.lineTo(204, 206);
    nbCtx.stroke();
    // Wireframes móviles página derecha
    nbCtx.strokeStyle = 'rgba(30, 41, 59, 0.52)';
    nbCtx.strokeRect(284, 28, 86, 134);
    nbCtx.strokeRect(390, 28, 92, 134);
    nbCtx.strokeRect(294, 42, 66, 34);
    nbCtx.strokeRect(294, 86, 66, 26);
    nbCtx.strokeRect(294, 120, 66, 28);
    nbCtx.strokeStyle = 'rgba(15, 118, 110, 0.75)';
    nbCtx.beginPath();
    nbCtx.arc(436, 86, 22, 0, Math.PI * 2);
    nbCtx.stroke();
    nbCtx.strokeRect(284, 184, 198, 42);
    const nbTex = registerCanvasTex(nbCanvas);

    const nbPages = new THREE.Mesh(
      new THREE.BoxGeometry(0.286, 0.008, 0.196),
      new THREE.MeshStandardMaterial({ map: nbTex, roughness: 0.9, metalness: 0.0 })
    );
    nbPages.position.y = 0.01;
    notebookGroup.add(nbPages);

    const stylusGroup = new THREE.Group();
    stylusGroup.position.set(0.06, 0.019, 0.012);
    stylusGroup.rotation.set(0, -0.45, Math.PI / 2);
    const matStylus = new THREE.MeshStandardMaterial({
      color: 0x161b24,
      roughness: 0.36,
      metalness: 0.48,
    });
    const stylusBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.145, 8), matStylus);
    stylusGroup.add(stylusBody);
    const stylusNib = new THREE.Mesh(new THREE.ConeGeometry(0.0042, 0.018, 8), matStylus);
    stylusNib.position.y = 0.081;
    stylusGroup.add(stylusNib);
    const stylusRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 8), matTealGlow);
    stylusRing.position.y = -0.045;
    stylusGroup.add(stylusRing);
    notebookGroup.add(stylusGroup);

    // Cableado discreto low-poly (TubeGeometry 8x4) desde detrás de los monitores hacia el gabinete PC
    const matCable = new THREE.MeshStandardMaterial({
      color: 0x0d1117,
      roughness: 0.85,
      metalness: 0.08,
    });
    [
      [
        new THREE.Vector3(0.18, 1.06, 0.99),
        new THREE.Vector3(-0.18, 0.84, 1.17),
        new THREE.Vector3(-0.62, 0.56, 1.15),
        new THREE.Vector3(-1.26, 0.32, 0.92),
      ],
      [
        new THREE.Vector3(-0.66, 1.04, 0.79),
        new THREE.Vector3(-0.74, 0.72, 1.13),
        new THREE.Vector3(-1.02, 0.44, 1.06),
        new THREE.Vector3(-1.29, 0.24, 0.92),
      ],
      [
        new THREE.Vector3(-0.18, 0.65, 1.18),
        new THREE.Vector3(-0.58, 0.42, 1.14),
        new THREE.Vector3(-0.96, 0.18, 0.98),
        new THREE.Vector3(-0.96, 0.04, 0.91),
      ],
    ].forEach((pts, idx) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.0052, 4, false), matCable);
      roomDecor.add(cable);
      if (idx === 2) mobileHiddenObjects.push(cable);
    });

    // Repisa flotante mejorada arriba de los monitores y de la pastilla de notificación
    const matShelf = new THREE.MeshStandardMaterial({
      color: 0x1b1f27,
      roughness: 0.68,
      metalness: 0.14,
    });
    const wallShelf = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.032, 0.18), matShelf);
    wallShelf.position.set(0.48, 1.82, 1.26);
    roomDecor.add(wallShelf);

    // Planta en maceta + hojas colgantes (InstancedMesh = 1 draw call) cayendo por el borde frontal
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

    // Hojas colgantes en 1 solo InstancedMesh cayendo suavemente sobre el borde -Z de la repisa
    const trailDefs = [
      { x: -0.03, y: 0.04, z: -0.068, s: 0.95, rx: 0.5, ry: 0.2, rz: 0.3 },
      { x: -0.05, y: -0.01, z: -0.095, s: 1.0, rx: 0.8, ry: 0.5, rz: 0.25 },
      { x: -0.06, y: -0.06, z: -0.105, s: 0.9, rx: 1.0, ry: -0.2, rz: 0.2 },
      { x: -0.055, y: -0.115, z: -0.108, s: 0.82, rx: 1.15, ry: 0.3, rz: -0.1 },
      { x: -0.048, y: -0.165, z: -0.106, s: 0.72, rx: 1.2, ry: -0.3, rz: 0.15 },
      { x: 0.012, y: 0.035, z: -0.072, s: 0.95, rx: 0.55, ry: -0.3, rz: -0.25 },
      { x: 0.028, y: -0.018, z: -0.098, s: 1.05, rx: 0.9, ry: 0.2, rz: -0.2 },
      { x: 0.034, y: -0.072, z: -0.106, s: 0.92, rx: 1.1, ry: -0.4, rz: 0.1 },
      { x: 0.026, y: -0.125, z: -0.108, s: 0.8, rx: 1.18, ry: 0.4, rz: -0.15 },
      { x: 0.032, y: -0.18, z: -0.104, s: 0.68, rx: 1.25, ry: 0.1, rz: 0.12 },
      { x: 0.052, y: 0.025, z: -0.058, s: 0.88, rx: 0.6, ry: -0.5, rz: -0.35 },
      { x: 0.072, y: -0.03, z: -0.094, s: 0.84, rx: 1.0, ry: 0.3, rz: -0.25 },
      { x: 0.078, y: -0.088, z: -0.102, s: 0.74, rx: 1.15, ry: -0.2, rz: -0.1 },
    ];
    const trailLeafGeo = new THREE.SphereGeometry(0.018, 6, 5);
    const matTrailLeaf = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.76,
      metalness: 0.04,
    });
    const trailLeavesInst = new THREE.InstancedMesh(trailLeafGeo, matTrailLeaf, trailDefs.length);
    const trailDummy = new THREE.Object3D();
    const trailColA = new THREE.Color(0x134e4a);
    const trailColB = new THREE.Color(0x0f766e);
    trailDefs.forEach((td, i) => {
      trailDummy.position.set(td.x, td.y, td.z);
      trailDummy.rotation.set(td.rx, td.ry, td.rz);
      trailDummy.scale.set(0.85 * td.s, 1.55 * td.s, 0.25 * td.s);
      trailDummy.updateMatrix();
      trailLeavesInst.setMatrixAt(i, trailDummy.matrix);
      trailLeavesInst.setColorAt(i, i % 2 === 0 ? trailColA : trailColB);
    });
    trailLeavesInst.instanceMatrix.needsUpdate = true;
    if (trailLeavesInst.instanceColor) trailLeavesInst.instanceColor.needsUpdate = true;
    trailLeavesInst.computeBoundingSphere();
    shelfPlant.add(trailLeavesInst);

    // Portarretratos con diseño geométrico abstracto procedural (CanvasTexture)
    const shelfFrameGroup = new THREE.Group();
    shelfFrameGroup.position.set(0.18, 1.976, 1.31);
    shelfFrameGroup.rotation.x = 0.06;
    roomDecor.add(shelfFrameGroup);

    const artCanvas = document.createElement('canvas');
    artCanvas.width = 256;
    artCanvas.height = 256;
    const aCtx = artCanvas.getContext('2d')!;
    aCtx.fillStyle = '#0b1016';
    aCtx.fillRect(0, 0, 256, 256);
    aCtx.fillStyle = '#141d27';
    aCtx.fillRect(28, 34, 118, 146);
    aCtx.strokeStyle = 'rgba(45, 212, 191, 0.75)';
    aCtx.lineWidth = 4;
    aCtx.beginPath();
    aCtx.arc(148, 118, 54, 0, Math.PI * 2);
    aCtx.stroke();
    aCtx.fillStyle = 'rgba(45, 212, 191, 0.22)';
    aCtx.beginPath();
    aCtx.arc(148, 118, 30, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
    aCtx.lineWidth = 2.5;
    aCtx.beginPath();
    aCtx.moveTo(42, 208);
    aCtx.lineTo(212, 208);
    aCtx.moveTo(42, 220);
    aCtx.lineTo(146, 220);
    aCtx.stroke();
    const artTex = registerCanvasTex(artCanvas);

    const matFrameBody = new THREE.MeshStandardMaterial({
      color: 0x161c24,
      roughness: 0.62,
      metalness: 0.18,
    });
    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.018), matFrameBody);
    shelfFrameGroup.add(frameOuter);

    const frameArtPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.24),
      new THREE.MeshBasicMaterial({ map: artTex })
    );
    frameArtPlane.rotation.y = Math.PI;
    frameArtPlane.position.z = -0.01;
    shelfFrameGroup.add(frameArtPlane);

    // Objeto decorativo minimalista sobre la repisa (esfera oscura + anillo metálico)
    const shelfOrnament = new THREE.Group();
    shelfOrnament.position.set(0.54, 1.836, 1.25);
    roomDecor.add(shelfOrnament);

    const matOrnamentDark = new THREE.MeshStandardMaterial({
      color: 0x141922,
      roughness: 0.35,
      metalness: 0.62,
    });
    const ornBase = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.012, 14), matOrnamentDark);
    ornBase.position.y = 0.006;
    shelfOrnament.add(ornBase);

    const ornSphere = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), matOrnamentDark);
    ornSphere.position.y = 0.056;
    shelfOrnament.add(ornSphere);

    const ornRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.05, 0.0045, 8, 22),
      new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.35, metalness: 0.55 })
    );
    ornRing.position.y = 0.056;
    ornRing.rotation.set(0.52, 0.4, 0.25);
    shelfOrnament.add(ornRing);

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

    // Switch / Router de red compacto en el suelo junto al gabinete PC (desktop)
    const networkSwitchGroup = new THREE.Group();
    networkSwitchGroup.position.set(-1.04, 0.0, 0.62);
    roomDecor.add(networkSwitchGroup);
    mobileHiddenObjects.push(networkSwitchGroup);

    const switchChassis = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.042, 0.13), matPcCase);
    switchChassis.position.y = 0.021;
    networkSwitchGroup.add(switchChassis);

    const antGeo = new THREE.CylinderGeometry(0.003, 0.004, 0.11, 6);
    [-0.072, 0.072].forEach((ax) => {
      const ant = new THREE.Mesh(antGeo, matPcTrim);
      ant.position.set(ax, 0.088, 0.052);
      ant.rotation.x = 0.16;
      networkSwitchGroup.add(ant);
    });

    const microLedGeo = new THREE.BoxGeometry(0.007, 0.005, 0.004);
    [-0.058, -0.036, -0.014, 0.008].forEach((lx) => {
      const led = new THREE.Mesh(microLedGeo, matPcLed);
      led.position.set(lx, 0.024, -0.066);
      networkSwitchGroup.add(led);
    });

    // Garantizar cero castShadow y congelar matrices estáticas en toda la decoración (ahorra CPU por frame)
    roomDecor.updateMatrixWorld(true);
    roomDecor.traverse((obj) => {
      obj.castShadow = false;
      obj.matrixAutoUpdate = false;
    });
    syncMobileVisibility(window.innerWidth);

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

    // Performance: pause rendering completely when tab hidden OR scrolled out of Hero viewport
    let tabVisible = document.visibilityState === 'visible';
    let inViewport = true;
    let isLoopActive = false;

    const handLocalPos = new THREE.Vector3();
    let lastFrameMs = performance.now();
    let rafId = 0;
    let swTimerId = 0;
    let prevNotifAlpha = -1;
    let prevNotifDone = notifState.done;
    let prevScrollP = progressRef.current ?? 0;
    let lastDesignUploadMs = 0;
    let lastCodeUploadMs = 0;
    let pendingDesignDirty = false;
    let pendingCodeDirty = false;

    const shouldRender = () =>
      !disposed && tabVisible && inViewport && (progressRef.current ?? 0) < 0.995;

    const wakeLoop = () => {
      if (isLoopActive || !shouldRender()) return;
      isLoopActive = true;
      lastFrameMs = performance.now();
      rafId = requestAnimationFrame(animate);
    };

    const onVisibilityChange = () => {
      tabVisible = document.visibilityState === 'visible';
      if (tabVisible) wakeLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onScrollWake = () => {
      wakeLoop();
    };
    window.addEventListener('scroll', onScrollWake, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? true;
        if (inViewport) wakeLoop();
      },
      { threshold: 0.02 }
    );
    observer.observe(canvas);

    const scheduleNextFrame = () => {
      if (!shouldRender()) {
        isLoopActive = false;
        return;
      }
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(animate);
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (!shouldRender()) {
          if (sync) gl.deleteSync(sync);
          isLoopActive = false;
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
      if (!shouldRender()) {
        isLoopActive = false;
        return;
      }

      const scrollP = progressRef.current ?? 0;
      const isScrolling = Math.abs(scrollP - prevScrollP) > 0.0012;
      prevScrollP = scrollP;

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
      let designDirty = pendingDesignDirty;
      let codeDirty = pendingCodeDirty;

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
          rightHandBone.updateWorldMatrix(true, false);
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

      // Throttle CanvasTexture GPU uploads (~16 FPS) & pause uploads during active scroll zoom
      if (designDirty && !isScrolling && t - lastDesignUploadMs >= 60) {
        drawDesignMonitor();
        lastDesignUploadMs = t;
        pendingDesignDirty = false;
      } else {
        pendingDesignDirty = designDirty;
      }

      if (codeDirty && !isScrolling && t - lastCodeUploadMs >= 60) {
        drawCodeMonitor();
        lastCodeUploadMs = t;
        pendingCodeDirty = false;
      } else {
        pendingCodeDirty = codeDirty;
      }

      renderer.render(scene, camera);
      scheduleNextFrame();
    };

    wakeLoop();

    return () => {
      disposed = true;
      isLoopActive = false;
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
      window.removeEventListener('scroll', onScrollWake);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer.disconnect();

      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>([uiTexture, codeTexture, pillTexture, ...proceduralTextures]);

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
