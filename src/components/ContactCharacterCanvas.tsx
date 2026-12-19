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
    scene.fog = new THREE.FogExp2(0x050505, 0.105);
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

    // Entorno nocturno minimalista (diorama aditivo independiente, debajo del aro 3D)
    const contactRoomDecor = new THREE.Group();
    contactRoomDecor.name = 'contactRoomDecor';
    scene.add(contactRoomDecor);

    const matContactFloor = new THREE.MeshStandardMaterial({
      color: 0x080b0f,
      roughness: 0.94,
      metalness: 0.04,
    });
    const contactFloor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), matContactFloor);
    contactFloor.rotation.x = -Math.PI / 2;
    contactFloor.position.set(0, -0.004, 0);
    contactRoomDecor.add(contactFloor);

    const matContactWall = new THREE.MeshStandardMaterial({
      color: 0x0a0e13,
      roughness: 0.92,
      metalness: 0.04,
    });
    const contactBackWall = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 3.6), matContactWall);
    contactBackWall.position.set(0, 1.75, -1.45);
    contactRoomDecor.add(contactBackWall);

    // Guiño arquitectónico coherente con el Hero: zócalo oscuro + franja discreta de listones + línea vertical #2DD4BF
    const matContactBaseboard = new THREE.MeshStandardMaterial({
      color: 0x10151c,
      roughness: 0.84,
      metalness: 0.08,
    });
    const contactBaseboard = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.09, 0.024), matContactBaseboard);
    contactBaseboard.position.set(0, 0.041, -1.438);
    contactRoomDecor.add(contactBaseboard);

    const contactSlatCount = 11;
    const contactSlatGeo = new THREE.BoxGeometry(0.036, 3.1, 0.02);
    const matContactSlat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.05,
    });
    const contactSlatsInst = new THREE.InstancedMesh(contactSlatGeo, matContactSlat, contactSlatCount);
    const cSlatDummy = new THREE.Object3D();
    const cSlatColA = new THREE.Color(0x11161d);
    const cSlatColB = new THREE.Color(0x171d26);
    const cSlatMix = new THREE.Color();
    for (let i = 0; i < contactSlatCount; i++) {
      cSlatDummy.position.set(0.38 + i * 0.068, 1.62, -1.438);
      cSlatDummy.updateMatrix();
      contactSlatsInst.setMatrixAt(i, cSlatDummy.matrix);
      cSlatMix.copy(cSlatColA).lerp(cSlatColB, ((i * 29) % 10) / 10);
      contactSlatsInst.setColorAt(i, cSlatMix);
    }
    contactSlatsInst.instanceMatrix.needsUpdate = true;
    if (contactSlatsInst.instanceColor) contactSlatsInst.instanceColor.needsUpdate = true;
    contactSlatsInst.computeBoundingSphere();
    contactRoomDecor.add(contactSlatsInst);

    const contactAccentLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.007, 2.95, 0.007),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.34,
      })
    );
    contactAccentLine.position.set(0.325, 1.54, -1.436);
    contactRoomDecor.add(contactAccentLine);

    const cGlowCanvas = document.createElement('canvas');
    cGlowCanvas.width = 64;
    cGlowCanvas.height = 128;
    const cgCtx = cGlowCanvas.getContext('2d')!;
    const cgGrad = cgCtx.createLinearGradient(0, 0, 64, 0);
    cgGrad.addColorStop(0.0, 'rgba(45, 212, 191, 0.0)');
    cgGrad.addColorStop(0.5, 'rgba(45, 212, 191, 0.55)');
    cgGrad.addColorStop(1.0, 'rgba(45, 212, 191, 0.0)');
    cgCtx.fillStyle = cgGrad;
    cgCtx.fillRect(0, 0, 64, 128);
    const contactGlowTex = new THREE.CanvasTexture(cGlowCanvas);
    contactGlowTex.colorSpace = THREE.SRGBColorSpace;

    const contactAccentGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 2.9),
      new THREE.MeshBasicMaterial({
        map: contactGlowTex,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    contactAccentGlow.position.set(0.325, 1.54, -1.432);
    contactRoomDecor.add(contactAccentGlow);

    // Lámpara de pie minimalista a la izquierda trasera (encuadrada dentro del frustum sin recortarse)
    const floorLamp = new THREE.Group();
    floorLamp.position.set(-0.74, 0, -0.68);
    contactRoomDecor.add(floorLamp);

    const matLampMetal = new THREE.MeshStandardMaterial({
      color: 0x161c24,
      roughness: 0.45,
      metalness: 0.55,
    });
    const matLampShadeOuter = new THREE.MeshStandardMaterial({
      color: 0x151a22,
      roughness: 0.78,
      metalness: 0.08,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.14,
      side: THREE.FrontSide,
    });
    const matLampShadeInner = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      roughness: 0.65,
      metalness: 0.0,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.7,
      side: THREE.BackSide,
    });
    const matLampBulb = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.25,
      emissive: 0xfde68a,
      emissiveIntensity: 0.9,
    });

    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.02, 20), matLampMetal);
    lampBase.position.y = 0.01;
    floorLamp.add(lampBase);

    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.52, 10), matLampMetal);
    lampStem.position.y = 0.76;
    floorLamp.add(lampStem);

    const lampShadeGeo = new THREE.CylinderGeometry(0.11, 0.17, 0.24, 20, 1, true);
    const lampShadeOuter = new THREE.Mesh(lampShadeGeo, matLampShadeOuter);
    lampShadeOuter.position.y = 1.52;
    floorLamp.add(lampShadeOuter);

    const lampShadeInner = new THREE.Mesh(lampShadeGeo, matLampShadeInner);
    lampShadeInner.position.y = 1.52;
    lampShadeInner.scale.set(0.985, 0.99, 0.985);
    floorLamp.add(lampShadeInner);

    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), matLampBulb);
    lampBulb.position.y = 1.46;
    floorLamp.add(lampBulb);

    const lampLight = new THREE.PointLight(0xfde68a, 0.85, 3.8, 1.8);
    lampLight.position.set(-0.74, 1.42, -0.68);
    contactRoomDecor.add(lampLight);

    // Planta minimalista alta en maceta al fondo derecho
    const tallPlant = new THREE.Group();
    tallPlant.position.set(0.74, 0, -0.78);
    contactRoomDecor.add(tallPlant);

    const matTallPot = new THREE.MeshStandardMaterial({
      color: 0x1b222c,
      roughness: 0.72,
      metalness: 0.12,
    });
    const matTallSoil = new THREE.MeshStandardMaterial({
      color: 0x0c1015,
      roughness: 0.95,
      metalness: 0.0,
    });
    const matTallLeafA = new THREE.MeshStandardMaterial({
      color: 0x115e59,
      roughness: 0.76,
      metalness: 0.05,
    });
    const matTallLeafB = new THREE.MeshStandardMaterial({
      color: 0x134e4a,
      roughness: 0.8,
      metalness: 0.04,
    });

    const tallPot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.28, 14), matTallPot);
    tallPot.position.y = 0.14;
    tallPlant.add(tallPot);

    const tallPotRim = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.134, 0.024, 14), matTallPot);
    tallPotRim.position.y = 0.275;
    tallPlant.add(tallPotRim);

    const tallSoil = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.012, 14), matTallSoil);
    tallSoil.position.y = 0.268;
    tallPlant.add(tallSoil);

    const tallLeafGeo = new THREE.ConeGeometry(0.052, 0.56, 5);
    [
      { x: 0.0, z: 0.0, sy: 1.08, rx: 0.05, rz: -0.04, ry: 0.3, mat: matTallLeafA },
      { x: 0.045, z: 0.02, sy: 0.92, rx: 0.24, rz: -0.26, ry: 1.2, mat: matTallLeafB },
      { x: -0.048, z: 0.028, sy: 0.96, rx: 0.22, rz: 0.28, ry: 2.4, mat: matTallLeafA },
      { x: 0.028, z: -0.045, sy: 0.84, rx: -0.28, rz: -0.18, ry: 3.8, mat: matTallLeafB },
      { x: -0.032, z: -0.038, sy: 0.78, rx: -0.24, rz: 0.22, ry: 5.1, mat: matTallLeafA },
    ].forEach((leaf) => {
      const blade = new THREE.Mesh(tallLeafGeo, leaf.mat);
      blade.scale.set(1, leaf.sy, 0.42);
      blade.position.set(leaf.x, 0.26 + 0.24 * leaf.sy, leaf.z);
      blade.rotation.set(leaf.rx, leaf.ry, leaf.rz);
      tallPlant.add(blade);
    });

    contactRoomDecor.traverse((obj) => {
      obj.castShadow = false;
    });

    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25));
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
        // Evaluar primer frame de postura para precalentar matrices de skinning antes de compilar shaders
        mixer.update(0);

        const finishWarmup = () => {
          if (disposed) return;
          // 1 frame silencioso de precalentamiento para subir texturas a VRAM antes de entrar al viewport
          renderer.render(scene, camera);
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
        };

        // Compilación asíncrona de shaders (KHR_parallel_shader_compile) para 0 frisados al hacer scroll
        if (typeof renderer.compileAsync === 'function') {
          renderer
            .compileAsync(scene, camera)
            .then(finishWarmup)
            .catch(finishWarmup);
        } else {
          renderer.compile(scene, camera);
          finishWarmup();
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

      // Transición cálida de la lámpara de pie y luz principal al despertar el personaje
      const isAwake = charState === 'waving' || charState === 'awake';
      const lightAlpha = 1 - Math.exp(-3.2 * dt);
      lampLight.intensity = THREE.MathUtils.lerp(lampLight.intensity, isAwake ? 1.45 : 0.85, lightAlpha);
      keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, isAwake ? 2.45 : 2.25, lightAlpha);
      matLampShadeInner.emissiveIntensity = THREE.MathUtils.lerp(
        matLampShadeInner.emissiveIntensity,
        isAwake ? 1.05 : 0.7,
        lightAlpha
      );
      matLampShadeOuter.emissiveIntensity = THREE.MathUtils.lerp(
        matLampShadeOuter.emissiveIntensity,
        isAwake ? 0.24 : 0.14,
        lightAlpha
      );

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

    // 1) Precarga en tiempo ocioso (requestIdleCallback) + margen amplio (1400px)
    //    Evita descargar/parsear/compilar el GLB justo en la transición Proyectos -> Contacto
    const idleWin = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idlePreloadId = 0;
    let idleFallbackTimer = 0;
    if (typeof idleWin.requestIdleCallback === 'function') {
      idlePreloadId = idleWin.requestIdleCallback(
        () => {
          if (!disposed) loadCharacterModel();
        },
        { timeout: 2200 }
      );
    } else {
      idleFallbackTimer = window.setTimeout(() => {
        if (!disposed) loadCharacterModel();
      }, 1600);
    }

    const lazyLoadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadCharacterModel();
          lazyLoadObserver.disconnect();
        }
      },
      { rootMargin: '1400px 0px 1400px 0px', threshold: 0 }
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

      if (idlePreloadId && typeof idleWin.cancelIdleCallback === 'function') {
        idleWin.cancelIdleCallback(idlePreloadId);
      }
      if (idleFallbackTimer) {
        window.clearTimeout(idleFallbackTimer);
      }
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
      const textures = new Set<THREE.Texture>([contactGlowTex]);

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
      className="relative w-full h-[380px] sm:h-[440px] lg:h-[clamp(440px,76vh,680px)] flex items-end justify-center select-none overflow-hidden"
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

      {/* z z Z flotando sobre la cabeza mientras está en contact-sleep (pausado al despertar) */}
      {isSleeping && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[12%] sm:top-[11%] left-[55%] z-20 transition-opacity duration-500 ease-out"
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
      )}

      {/* Canvas WebGL transparente del personaje de pie */}
      <canvas
        ref={canvasRef}
        aria-label="Personaje 3D de Alexander saludando"
        className="relative z-10 w-full h-full block"
      />

      {/* Fundido perimetral hacia #050505 para integrar el diorama sin borde rectangular */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[15]"
        style={{
          background:
            'radial-gradient(ellipse 68% 68% at 50% 52%, rgba(5,5,5,0) 54%, rgba(5,5,5,0.68) 82%, #050505 100%)',
        }}
      />
    </div>
  );
}
