import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { LevelDef } from '../game/types';

interface StageClear3DProps {
  clearedLevel: LevelDef;
  clearTimeSec: number;
  stageDeaths: number;
  onContinue: () => void;
  onReplay: () => void;
}

const _obj = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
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

export function StageClear3D({
  clearedLevel,
  clearTimeSec,
  stageDeaths,
  onContinue,
  onReplay,
}: StageClear3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onContinue]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = mount.clientWidth || 560;
    const height = mount.clientHeight || 300;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E1119');
    scene.fog = new THREE.FogExp2('#0E1119', 0.06);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 2.35, 6.2);
    camera.lookAt(0, 1.05, 0);

    // 3-Point Studio Lighting Rig
    const hemi = new THREE.HemisphereLight('#93C5FD', '#1E1B18', 0.8);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF5E0', 2.4);
    keyLight.position.set(4, 7, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#F59E0B', 1.4);
    rimLight.position.set(-4, 3, -4);
    scene.add(rimLight);

    // Track disposables cleanly
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // Ground disc
    const floorGeo = trackGeo(new THREE.CircleGeometry(8, 48));
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#141824', roughness: 0.78, metalness: 0.15 })
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Composite Trophy Pedestal + Hero Automaton + Floating Crown Emblem
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const stoneMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1E2433', roughness: 0.72, metalness: 0.1 })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.22, metalness: 0.92 })
    );
    const darkBodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#171923', roughness: 0.48, metalness: 0.2 })
    );
    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: clearedLevel.palette.accent,
        roughness: 0.35,
        metalness: 0.15,
      })
    );
    const eyeWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        roughness: 0.15,
        emissive: '#FFFFFF',
        emissiveIntensity: 0.35,
      })
    );
    const pupilMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#090B10', roughness: 0.2, metalness: 0.4 })
    );

    // Pedestal Lathe profile
    const lathePts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.45, 0),
      new THREE.Vector2(1.38, 0.22),
      new THREE.Vector2(1.12, 0.32),
      new THREE.Vector2(1.12, 0.62),
      new THREE.Vector2(1.22, 0.72),
      new THREE.Vector2(0, 0.72),
    ];
    const pedGeo = trackGeo(new THREE.LatheGeometry(lathePts, 36));
    const pedMesh = new THREE.Mesh(pedGeo, stoneMat);
    pedMesh.castShadow = true;
    pedMesh.receiveShadow = true;
    stageGroup.add(pedMesh);

    const ringGeo = trackGeo(new THREE.TorusGeometry(1.17, 0.045, 16, 48));
    const ringMesh = new THREE.Mesh(ringGeo, brassMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.68;
    stageGroup.add(ringMesh);

    // Composite Hero Figurine sitting flush on pedestal (y = 0.72)
    const heroGroup = new THREE.Group();
    heroGroup.position.y = 0.72;
    stageGroup.add(heroGroup);

    const torsoGeo = trackGeo(new THREE.BoxGeometry(0.74, 0.94, 0.74));
    const torso = new THREE.Mesh(torsoGeo, darkBodyMat);
    torso.position.y = 0.47;
    torso.castShadow = true;
    heroGroup.add(torso);

    const bandGeo = trackGeo(new THREE.BoxGeometry(0.77, 0.18, 0.77));
    const band = new THREE.Mesh(bandGeo, accentMat);
    band.position.y = 0.72;
    band.castShadow = true;
    heroGroup.add(band);

    // Scarf tail ribbon behind torso
    const scarfGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.14, 0.46));
    const scarf = new THREE.Mesh(scarfGeo, accentMat);
    scarf.position.set(0, 0.7, -0.52);
    scarf.rotation.x = 0.28;
    heroGroup.add(scarf);

    // Eyes
    const eyeGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.19, 0.06));
    const leftEye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    leftEye.position.set(-0.16, 0.48, 0.37);
    const rightEye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    rightEye.position.set(0.16, 0.48, 0.37);
    heroGroup.add(leftEye, rightEye);

    const pupGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.09, 0.04));
    const leftPup = new THREE.Mesh(pupGeo, pupilMat);
    leftPup.position.set(-0.14, 0.48, 0.395);
    const rightPup = new THREE.Mesh(pupGeo, pupilMat);
    rightPup.position.set(0.18, 0.48, 0.395);
    heroGroup.add(leftPup, rightPup);

    // Floating Beveled Golden Star Emblem above hero
    const starShape = new THREE.Shape();
    const outerR = 0.42;
    const innerR = 0.2;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const starGeo = trackGeo(
      new THREE.ExtrudeGeometry(starShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.03,
        bevelThickness: 0.03,
      })
    );
    starGeo.center();
    const starMesh = new THREE.Mesh(starGeo, brassMat);
    starMesh.position.y = 2.25;
    starMesh.castShadow = true;
    stageGroup.add(starMesh);

    // Instanced 3D Tumbling Confetti Ribbons
    const CONFETTI_COUNT = 64;
    const confGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.06, 0.02));
    const confMat = trackMat(
      new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.35 })
    );
    const confetti = new THREE.InstancedMesh(confGeo, confMat, CONFETTI_COUNT);
    confetti.frustumCulled = false;

    const paletteColors = ['#F59E0B', '#F04438', '#10B981', '#F7F3EA', '#38BDF8'];
    const tmpColor = new THREE.Color();
    const confData = Array.from({ length: CONFETTI_COUNT }, (_, i) => {
      tmpColor.set(paletteColors[i % paletteColors.length]);
      confetti.setColorAt(i, tmpColor);
      return {
        angle: (i / CONFETTI_COUNT) * Math.PI * 2 + Math.random() * 0.4,
        radius: 1.5 + Math.random() * 2.2,
        y: 0.4 + Math.random() * 3.0,
        speedY: 0.55 + Math.random() * 0.85,
        spinX: (Math.random() - 0.5) * 6,
        spinY: (Math.random() - 0.5) * 6,
        orbitSpeed: 0.45 + Math.random() * 0.5,
      };
    });
    if (confetti.instanceColor) confetti.instanceColor.needsUpdate = true;
    scene.add(confetti);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let scaleProgress = 0.01;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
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
      const elapsed = clock.getElapsedTime();

      // Smooth damped entrance scale
      scaleProgress = THREE.MathUtils.damp(scaleProgress, 1, 7.5, dt);
      stageGroup.scale.setScalar(scaleProgress);
      stageGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.35 + elapsed * 0.25;

      // Hero happy bounce
      heroGroup.position.y = 0.72 + Math.abs(Math.sin(elapsed * 4.2)) * 0.22;
      scarf.rotation.x = 0.25 + Math.sin(elapsed * 9) * 0.14;

      // Floating star spin
      starMesh.position.y = 2.25 + Math.sin(elapsed * 2.8) * 0.1;
      starMesh.rotation.y = elapsed * 2.1;

      // Update confetti
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        const c = confData[i];
        c.y += c.speedY * dt;
        c.angle += c.orbitSpeed * dt;
        if (c.y > 3.6) c.y = 0.1;

        _obj.position.set(
          Math.cos(c.angle) * c.radius,
          c.y,
          Math.sin(c.angle) * c.radius
        );
        _obj.rotation.set(elapsed * c.spinX, elapsed * c.spinY, c.angle);
        _obj.updateMatrix();
        confetti.setMatrixAt(i, _obj.matrix);
      }
      confetti.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const handleResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 560;
      const h = mount.clientHeight || 300;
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
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [clearedLevel]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#161A25] border border-white/15 rounded-xl overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.8)]">
        {/* Isolated 3D WebGL Celebration Viewport */}
        <div
          ref={mountRef}
          className="w-full h-[260px] sm:h-[300px] bg-[#0E1119]"
          aria-label="3D Stage Clear Trophy Celebration"
        />

        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <div className="text-xs font-mono-num text-[#F59E0B]">
                Milestone Cleared · Stage {String(clearedLevel.id).padStart(2, '0')}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F7F3EA] mt-0.5">
                {clearedLevel.name}
              </h2>
            </div>

            <div className="flex items-center gap-5 text-xs font-mono-num text-[#98A0B3]">
              <div>
                <span className="text-[#F7F3EA] font-bold text-sm">
                  {clearTimeSec.toFixed(1)}s
                </span>{' '}
                Time
              </div>
              <div>
                <span className="text-[#F04438] font-bold text-sm">{stageDeaths}</span>{' '}
                Deaths
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onReplay}
              className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/12 text-[#F7F3EA] font-medium text-sm rounded-md inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay Stage</span>
            </button>

            <button
              type="button"
              onClick={onContinue}
              className="px-6 py-2.5 bg-[#F04438] hover:bg-[#DC2626] text-white font-semibold text-sm rounded-md inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Next Stage ({clearedLevel.id + 1})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
