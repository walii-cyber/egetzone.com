import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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

export function Hero3DScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pointerTarget = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = mount.clientWidth || 480;
    const height = mount.clientHeight || 270;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#11141F');
    scene.fog = new THREE.FogExp2('#11141F', 0.055);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 2.35, 6.4);
    camera.lookAt(0, 0.75, 0);

    const hemi = new THREE.HemisphereLight('#93C5FD', '#1E1A16', 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF3DC', 2.4);
    keyLight.position.set(4.5, 7, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const warmBack = new THREE.DirectionalLight('#F59E0B', 1.3);
    warmBack.position.set(-4, 3, -3.5);
    scene.add(warmBack);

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

    const diorama = new THREE.Group();
    scene.add(diorama);

    // Materials
    const stoneMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1F2433', roughness: 0.78, metalness: 0.08 })
    );
    const stoneTopMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#2D3448', roughness: 0.65, metalness: 0.12 })
    );
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#D1D5DB', roughness: 0.22, metalness: 0.88 })
    );
    const hazardMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#F04438', roughness: 0.35, metalness: 0.25 })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.2, metalness: 0.92 })
    );
    const portalGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FDE68A',
        emissive: '#F59E0B',
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );
    const darkBodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#171923', roughness: 0.46, metalness: 0.22 })
    );
    const scarfMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.4, metalness: 0.1 })
    );
    const eyeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        emissive: '#FFFFFF',
        emissiveIntensity: 0.3,
        roughness: 0.15,
      })
    );

    // Stone Stage Bridge (left slab, drop-away trap slab, right slab)
    const leftDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.5, 1.8)), stoneMat);
    leftDeck.position.set(-1.6, 0, 0);
    leftDeck.castShadow = true;
    leftDeck.receiveShadow = true;
    diorama.add(leftDeck);

    const trapDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.48, 1.76)), stoneTopMat);
    trapDeck.position.set(0.05, 0, 0);
    trapDeck.castShadow = true;
    trapDeck.receiveShadow = true;
    diorama.add(trapDeck);

    const rightDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.5, 1.8)), stoneMat);
    rightDeck.position.set(1.75, 0, 0);
    rightDeck.castShadow = true;
    rightDeck.receiveShadow = true;
    diorama.add(rightDeck);

    // Composite 3D Golden Exit Door Archway on Right Deck (y = 0.25)
    const doorGroup = new THREE.Group();
    doorGroup.position.set(2.2, 0.25, 0);
    diorama.add(doorGroup);

    const frameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.35, 0.24)), brassMat);
    frameL.position.set(-0.38, 0.675, 0);
    const frameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.35, 0.24)), brassMat);
    frameR.position.set(0.38, 0.675, 0);
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.94, 0.16, 0.28)), brassMat);
    lintel.position.set(0, 1.38, 0);
    const portalCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 1.24, 0.1)), portalGlowMat);
    portalCore.position.set(0, 0.62, 0);
    doorGroup.add(frameL, frameR, lintel, portalCore);

    // Composite 3D Hero Automaton on Left Deck (y = 0.25)
    const hero = new THREE.Group();
    hero.position.set(-1.55, 0.25, 0.15);
    hero.rotation.y = 0.35;
    diorama.add(hero);

    const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.74, 0.58)), darkBodyMat);
    torso.position.y = 0.37;
    torso.castShadow = true;
    const headband = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.61, 0.14, 0.61)), scarfMat);
    headband.position.y = 0.56;
    const scarfTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.12, 0.14)), scarfMat);
    scarfTail.position.set(-0.42, 0.54, 0);
    scarfTail.rotation.z = -0.25;
    const eyeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.15, 0.12)), eyeMat);
    eyeL.position.set(0.28, 0.38, 0.12);
    const eyeR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.15, 0.12)), eyeMat);
    eyeR.position.set(0.28, 0.38, -0.12);
    hero.add(torso, headband, scarfTail, eyeL, eyeR);

    // Composite 3D Rotating Sawblade emerging beside Right Deck
    const sawGroup = new THREE.Group();
    sawGroup.position.set(1.15, 0.34, 0.32);
    diorama.add(sawGroup);

    const sawDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24)),
      steelMat
    );
    sawDisc.rotation.x = Math.PI / 2;
    sawDisc.castShadow = true;
    sawGroup.add(sawDisc);

    const sawHub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 16)),
      hazardMat
    );
    sawHub.rotation.x = Math.PI / 2;
    sawGroup.add(sawHub);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.18, 4)), hazardMat);
      tooth.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0);
      tooth.rotation.z = a - Math.PI / 2;
      sawGroup.add(tooth);
    }

    // 3D Conical Spikes on Right Deck
    for (let i = 0; i < 2; i++) {
      const sp = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.34, 4)), steelMat);
      sp.position.set(1.38 + i * 0.25, 0.42, -0.35);
      sp.castShadow = true;
      diorama.add(sp);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let rotX = 0;
    let rotY = 0;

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

      // Smooth damped pointer tilt
      rotY = THREE.MathUtils.damp(rotY, pointerTarget.current.x * 0.26, 6, dt);
      rotX = THREE.MathUtils.damp(rotX, pointerTarget.current.y * 0.12, 6, dt);
      diorama.rotation.y = rotY + Math.sin(elapsed * 0.45) * 0.08;
      diorama.rotation.x = rotX;

      // Animate trap slab dipping & returning periodically
      const cycle = elapsed % 3.6;
      if (cycle > 1.2 && cycle < 2.2) {
        const p = (cycle - 1.2) / 1.0;
        trapDeck.position.y = -Math.sin(p * Math.PI) * 0.95;
        trapDeck.rotation.z = Math.sin(p * Math.PI) * 0.14;
      } else {
        trapDeck.position.y = THREE.MathUtils.damp(trapDeck.position.y, 0, 8, dt);
        trapDeck.rotation.z = THREE.MathUtils.damp(trapDeck.rotation.z, 0, 8, dt);
      }

      // Hero idle hop + scarf wave
      hero.position.y = 0.25 + Math.abs(Math.sin(elapsed * 3.1)) * 0.14;
      scarfTail.rotation.z = -0.22 + Math.sin(elapsed * 8) * 0.14;

      // Saw spin
      sawGroup.rotation.z = -elapsed * 5.2;

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const handleResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 480;
      const h = mount.clientHeight || 270;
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
  }, []);

  return (
    <div
      ref={mountRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        pointerTarget.current = { x: nx, y: ny };
      }}
      onPointerLeave={() => {
        pointerTarget.current = { x: 0, y: 0 };
      }}
      className="w-full aspect-video rounded-md overflow-hidden border border-white/10 bg-[#11141F]"
      aria-label="Interactive 3D Stage Diorama"
    />
  );
}
