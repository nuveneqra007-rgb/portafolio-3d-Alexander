import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

type ContactCharState = 'unloaded' | 'sleeping' | 'waving' | 'awake';

interface ContactCharacterCanvasProps {
  /** Referencia a la sección #contact para lazy-load (<=350px) y coreografía (threshold 0.35). */
  sectionRef: RefObject<HTMLElement | null>;
}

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

export default function ContactCharacterCanvas({ sectionRef }: ContactCharacterCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isSleeping, setIsSleeping] = useState(true);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const sectionEl = sectionRef.current ?? stage;
    if (!stage || !canvas || !sectionEl) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
    camera.position.set(0, 1.05, 3.65);
    camera.lookAt(0, 0.92, 0);

    // Iluminación estudio cálida + rim light #2DD4BF
    scene.add(new THREE.HemisphereLight(0xf0fdfa, 0x1e293b, 1.85));
    scene.add(new THREE.AmbientLight(0x8899aa, 0.65));

    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.25);
    keyLight.position.set(1.8, 2.8, 3.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 1.15);
    fillLight.position.set(-2.0, 2.0, 2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 1.9);
    rimLight.position.set(-1.9, 2.2, -2.5);
    scene.add(rimLight);

    const floorBounce = new THREE.PointLight(0x2dd4bf, 1.6, 4.2, 1.6);
    floorBounce.position.set(0, 0.24, 0.42);
    scene.add(floorBounce);

    // Aro 3D real en el piso exactamente debajo de los pies (y = 0.004) para que nunca se desfase
    const floorGroup = new THREE.Group();
    floorGroup.position.set(0, 0.004, 0.03);
    const outerRingGeo = new THREE.RingGeometry(0.46, 0.49, 64);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    floorGroup.add(outerRing);

    const innerRingGeo = new THREE.RingGeometry(0.35, 0.365, 64);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xe6f7fa,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    floorGroup.add(innerRing);

    const discGeo = new THREE.CircleGeometry(0.47, 48);
    const discMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
    });
    const discMesh = new THREE.Mesh(discGeo, discMat);
    discMesh.rotation.x = -Math.PI / 2;
    discMesh.position.y = -0.002;
    floorGroup.add(discMesh);
    scene.add(floorGroup);

    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
    };
    syncSize();

    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(stage);

    let disposed = false;
    let glbRequested = false;
    let glbLoaded = false;
    let wakeTriggered = false;
    let wakePendingAfterLoad = false;
    let charState: ContactCharState = 'unloaded';

    let modelRoot: THREE.Object3D | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let sleepAct: THREE.AnimationAction | null = null;
    let waveAct: THREE.AnimationAction | null = null;
    let awakeAct: THREE.AnimationAction | null = null;

    let tabVisible = document.visibilityState === 'visible';
    let inViewport = false;
    let loopActive = false;
    let rafId = 0;
    let swTimerId = 0;
    let lastFrameMs = performance.now();
    const activeTimeouts = new Set<number>();

    const setCharState = (next: ContactCharState) => {
      charState = next;
      canvas.dataset.contactState = next;
    };
    setCharState('unloaded');

    const scheduleTimeout = (ms: number, fn: () => void) => {
      const id = window.setTimeout(() => {
        activeTimeouts.delete(id);
        if (!disposed) fn();
      }, ms);
      activeTimeouts.add(id);
      return id;
    };

    const startWakeChoreography = () => {
      if (disposed || charState !== 'sleeping') return;
      if (!sleepAct || !waveAct) {
        setIsSleeping(false);
        setCharState('awake');
        return;
      }

      setIsSleeping(false);
      setCharState('waving');

      waveAct.enabled = true;
      waveAct.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      sleepAct.crossFadeTo(waveAct, 0.4, false);
    };

    const onMixerFinished = (e: { action: THREE.AnimationAction }) => {
      if (disposed || e.action !== waveAct || charState !== 'waving' || !awakeAct) return;

      setCharState('awake');
      awakeAct.enabled = true;
      awakeAct.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      waveAct.crossFadeTo(awakeAct, 0.45, false);

      scheduleTimeout(500, () => {
        if (waveAct && charState !== 'waving') {
          waveAct.stop();
        }
      });
    };

    const loadCharacterModel = () => {
      if (glbRequested || disposed) return;
      glbRequested = true;

      const loader = new GLTFLoader();
      loader.load('/models/alexander_contact.glb', (gltf) => {
        if (disposed) return;

        const root = gltf.scene;
        modelRoot = root;
        root.position.set(0, 0, 0);

        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mat = (obj as THREE.Mesh).material;
            if (mat && !Array.isArray(mat)) {
              mat.side = THREE.DoubleSide;
            }
          }
        });

        scene.add(root);

        mixer = new THREE.AnimationMixer(root);
        const sleepClip = gltf.animations.find((c) => c.name === 'contact-sleep') ?? gltf.animations[0];
        const waveClip = gltf.animations.find((c) => c.name === 'contact-wave') ?? gltf.animations[1];
        const awakeClip = gltf.animations.find((c) => c.name === 'contact-awake') ?? gltf.animations[2];

        if (sleepClip) {
          sleepAct = mixer.clipAction(sleepClip);
          sleepAct.setLoop(THREE.LoopRepeat, Infinity);
          sleepAct.play();
        }
        if (waveClip) {
          waveAct = mixer.clipAction(waveClip);
          waveAct.setLoop(THREE.LoopOnce, 1);
          waveAct.clampWhenFinished = true;
        }
        if (awakeClip) {
          awakeAct = mixer.clipAction(awakeClip);
          awakeAct.setLoop(THREE.LoopRepeat, Infinity);
        }

        mixer.addEventListener('finished', onMixerFinished);
        glbLoaded = true;
        setCharState('sleeping');

        if (wakePendingAfterLoad) {
          wakePendingAfterLoad = false;
          scheduleTimeout(320, () => {
            startWakeChoreography();
          });
        }

        if (inViewport && tabVisible) {
          startLoop();
        }
      });
    };

    const stopLoop = () => {
      loopActive = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (swTimerId) {
        window.clearTimeout(swTimerId);
        swTimerId = 0;
      }
    };

    const scheduleNextFrame = () => {
      if (disposed || !loopActive) return;
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(animate);
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed || !loopActive) {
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

    const animate = (now: number) => {
      if (disposed || !loopActive) return;

      if (!inViewport || !tabVisible) {
        stopLoop();
        return;
      }

      const rawDt = Math.max(0, (now - lastFrameMs) * 0.001);
      lastFrameMs = now;
      const dt = Math.min(rawDt, isSoftwareGl ? 0.16 : 0.05);

      if (mixer) {
        mixer.update(dt);
      }

      renderer.render(scene, camera);
      scheduleNextFrame();
    };

    const startLoop = () => {
      if (disposed || loopActive || !inViewport || !tabVisible) return;
      loopActive = true;
      lastFrameMs = performance.now();
      rafId = requestAnimationFrame(animate);
    };

    const onVisibilityChange = () => {
      tabVisible = document.visibilityState === 'visible';
      if (tabVisible && inViewport) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // 1) Lazy load GLB solo cuando #contact esté a <= 350px del viewport
    const lazyLoadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadCharacterModel();
          lazyLoadObserver.disconnect();
        }
      },
      { rootMargin: '350px 0px 350px 0px', threshold: 0 }
    );
    lazyLoadObserver.observe(sectionEl);

    // 2) Coreografía de despertar al llegar a #contact (threshold 0.35, una sola vez)
    const wakeObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !wakeTriggered) {
          wakeTriggered = true;
          wakeObserver.disconnect();
          loadCharacterModel();
          if (glbLoaded) {
            startWakeChoreography();
          } else {
            wakePendingAfterLoad = true;
          }
        }
      },
      { threshold: 0.35 }
    );
    wakeObserver.observe(sectionEl);

    // 3) Pausa automática de WebGL fuera del viewport
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? false;
        if (inViewport && tabVisible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(stage);

    return () => {
      disposed = true;
      stopLoop();

      activeTimeouts.forEach((id) => window.clearTimeout(id));
      activeTimeouts.clear();

      lazyLoadObserver.disconnect();
      wakeObserver.disconnect();
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);

      if (mixer) {
        mixer.removeEventListener('finished', onMixerFinished);
        mixer.stopAllAction();
        if (modelRoot) {
          mixer.uncacheRoot(modelRoot);
        }
      }

      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>();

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
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [sectionRef]);

  return (
    <div
      ref={stageRef}
      className="relative w-full h-[380px] sm:h-[440px] lg:h-[clamp(440px,76vh,680px)] flex items-end justify-center select-none"
    >
      <style>{`
        @keyframes contactSleepZ {
          0% {
            opacity: 0;
            transform: translate3d(0, 10px, 0) scale(0.75);
          }
          28% {
            opacity: 0.92;
          }
          75% {
            opacity: 0.72;
          }
          100% {
            opacity: 0;
            transform: translate3d(18px, -36px, 0) scale(1.12);
          }
        }
        .contact-sleep-z {
          opacity: 0;
          will-change: transform, opacity;
          animation: contactSleepZ 2.7s ease-out infinite;
        }
      `}</style>

      {/* Halo ambiental sutil detrás del personaje */}
      <div
        aria-hidden="true"
        className="absolute inset-x-8 top-[16%] bottom-[12%] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 58% 62% at 50% 54%, rgba(45, 212, 191, 0.11) 0%, rgba(5, 5, 5, 0) 72%)',
        }}
      />

      {/* Aro 3D ahora renderizado en Three.js exactamente debajo de los pies */}

      {/* z z Z flotando sobre la cabeza mientras está en contact-sleep */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[12%] sm:top-[11%] left-[55%] z-20 transition-opacity duration-500 ease-out"
        style={{ opacity: isSleeping ? 1 : 0 }}
      >
        <span
          className="contact-sleep-z font-plex absolute left-0 top-6 text-xs font-medium text-[#2DD4BF]"
          style={{ animationDelay: '0s' }}
        >
          z
        </span>
        <span
          className="contact-sleep-z font-plex absolute left-4 top-3 text-sm font-medium text-[#2DD4BF]/90"
          style={{ animationDelay: '0.85s' }}
        >
          z
        </span>
        <span
          className="contact-sleep-z font-plex absolute left-9 top-0 text-lg font-semibold text-white"
          style={{ animationDelay: '1.7s' }}
        >
          Z
        </span>
      </div>

      {/* Canvas WebGL transparente del personaje de pie */}
      <canvas
        ref={canvasRef}
        aria-label="Personaje 3D de Alexander saludando"
        className="relative z-10 w-full h-full block"
      />
    </div>
  );
}
