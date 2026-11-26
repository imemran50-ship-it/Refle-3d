import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ArmoryAudioEngine } from '../rifle/audio';
import type { FinishId } from '../rifle/finishes';
import { createRifleAssembly, type RifleAssembly } from '../rifle/model';
import { createRifleTextures } from '../rifle/textures';
import {
  CAMERA_PRESETS,
  PART_SPECS,
  TOTAL_FILM_DURATION_SEC,
  clamp01,
  getCameraPoseAtProgress,
  getPartTransformState,
  type CameraPresetId,
  type RiflePartId,
} from '../rifle/timeline';

export interface RifleViewportHandle {
  seekTo: (progress: number) => void;
  startVideoExport: () => void;
  cancelVideoExport: () => void;
}

export interface RifleViewportProps {
  isPlaying: boolean;
  playbackSpeed: number;
  finishId: FinishId;
  cameraPreset: CameraPresetId;
  explodeAmount: number;
  isMuted: boolean;
  initialProgress: number;
  onProgressChange: (progress: number) => void;
  onPlaybackEnd: () => void;
  onUserOrbitStart: () => void;
  onHoverPartChange: (partId: RiflePartId | null) => void;
  onExportStateChange: (state: { active: boolean; progress: number; error: string | null }) => void;
  onTimecodeDomSync?: (progress: number) => void;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _rayPointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

export const RifleViewport = forwardRef<RifleViewportHandle, RifleViewportProps>(
  function RifleViewport(props, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);

    // Keep latest props in refs so the WebGL loop & renderer never tear down
    const propsRef = useRef(props);
    propsRef.current = props;

    const progressRef = useRef(clamp01(props.initialProgress));
    const audioRef = useRef<ArmoryAudioEngine | null>(null);
    const assemblyRef = useRef<RifleAssembly | null>(null);
    const presetTransitionRef = useRef<Exclude<CameraPresetId, 'auto'> | null>(null);
    const requestRenderFnRef = useRef<(() => void) | null>(null);
    const startLoopFnRef = useRef<(() => void) | null>(null);
    const startExportFnRef = useRef<(() => void) | null>(null);
    const cancelExportFnRef = useRef<(() => void) | null>(null);

    useImperativeHandle(ref, () => ({
      seekTo: (nextProgress: number) => {
        progressRef.current = clamp01(nextProgress);
        propsRef.current.onTimecodeDomSync?.(progressRef.current);
        requestRenderFnRef.current?.();
      },
      startVideoExport: () => {
        startExportFnRef.current?.();
      },
      cancelVideoExport: () => {
        cancelExportFnRef.current?.();
      },
    }));

    // Sync finish preset without recreating WebGL context
    useEffect(() => {
      assemblyRef.current?.applyFinish(props.finishId);
      requestRenderFnRef.current?.();
    }, [props.finishId]);

    // Sync mute state
    useEffect(() => {
      audioRef.current?.setMuted(props.isMuted);
    }, [props.isMuted]);

    // Trigger smooth camera transition when preset changes
    useEffect(() => {
      if (props.cameraPreset !== 'auto') {
        presetTransitionRef.current = props.cameraPreset;
      } else {
        presetTransitionRef.current = null;
      }
      startLoopFnRef.current?.();
      requestRenderFnRef.current?.();
    }, [props.cameraPreset]);

    // Wake render loop when playback / explode slider changes
    useEffect(() => {
      if (props.isPlaying) {
        audioRef.current?.unlock();
        startLoopFnRef.current?.();
      } else {
        requestRenderFnRef.current?.();
      }
    }, [props.isPlaying, props.explodeAmount, props.playbackSpeed]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.setAttribute('data-testid', 'rifle-webgl-canvas');
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const bgColor = new THREE.Color(0x0d0f12);
      scene.background = bgColor;
      scene.fog = new THREE.FogExp2(0x0d0f12, 0.045);

      // Studio PBR reflections on every device
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      // Camera & OrbitControls
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 80);
      const startPose = getCameraPoseAtProgress(progressRef.current);
      camera.position.set(startPose.position.x, startPose.position.y, startPose.position.z);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(startPose.target.x, startPose.target.y, startPose.target.z);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.065;
      controls.minDistance = 2.1;
      controls.maxDistance = 16.5;
      controls.maxPolarAngle = Math.PI * 0.49; // Never dip beneath the workbench tabletop
      controls.minPolarAngle = 0.18;
      controls.update();

      // Studio 3-point + front bevel lighting rig (same intensities across GPU & Software WebGL)
      const hemiLight = new THREE.HemisphereLight(0x96beef, 0x1e1916, 1.05);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.75);
      keyLight.position.set(4.5, 7.2, 5.2);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      const d = 6.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const frontFillLight = new THREE.DirectionalLight(0xdce8f8, 1.05);
      frontFillLight.position.set(-1.5, 2.2, 7.5);
      scene.add(frontFillLight);

      const rimLight = new THREE.DirectionalLight(0xa3cbff, 1.55);
      rimLight.position.set(-3.5, 4.5, -5.8);
      scene.add(rimLight);

      const rectLights: THREE.RectAreaLight[] = [];
      if (!isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        const topSoftbox = new THREE.RectAreaLight(0xffffff, 2.4, 8, 2.2);
        topSoftbox.position.set(0.8, 5.2, 1.4);
        topSoftbox.lookAt(0.8, 1.45, 0);
        scene.add(topSoftbox);
        rectLights.push(topSoftbox);

        const rearSoftbox = new THREE.RectAreaLight(0xd9e8ff, 1.5, 7, 1.6);
        rearSoftbox.position.set(0.5, 3.6, -3.6);
        rearSoftbox.lookAt(0.5, 1.45, 0);
        scene.add(rearSoftbox);
        rectLights.push(rearSoftbox);
      }

      // Procedural Textures & Rifle Assembly
      const textures = createRifleTextures(renderer.capabilities.getMaxAnisotropy());
      const assembly = createRifleAssembly(textures, isSoftwareGl);
      assembly.applyFinish(propsRef.current.finishId);
      scene.add(assembly.root);
      assemblyRef.current = assembly;

      const audio = new ArmoryAudioEngine();
      audio.setMuted(propsRef.current.isMuted);
      audioRef.current = audio;

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Audio state trackers
      const partIds = Object.keys(PART_SPECS) as RiflePartId[];
      const prevSeated: Record<RiflePartId, boolean> = {
        lower: false,
        grip: false,
        stock: false,
        upper: false,
        bcg: false,
        chargingHandle: false,
        barrel: false,
        handguard: false,
        optic: false,
        muzzle: false,
        foregrip: false,
        magazine: false,
      };
      let boltRackPlayed = false;

      // Smooth damped explode factor
      let smoothedExplode = propsRef.current.explodeAmount;
      let lastReactSyncMs = 0;
      let lastTickTime = performance.now();
      let frameId = 0;
      let loopActive = false;
      let renderBusy = false;
      let renderDirty = false;
      let disposed = false;

      // Video Export state
      let mediaRecorder: MediaRecorder | null = null;
      let recordedChunks: Blob[] = [];
      let isExporting = false;

      const applyTransforms = (progress: number, explode: number, triggerAudio: boolean) => {
        for (let i = 0; i < partIds.length; i++) {
          const id = partIds[i];
          const state = getPartTransformState(id, progress, explode);
          const group = assembly.parts[id];
          group.position.set(state.offset.x, state.offset.y, state.offset.z);
          group.rotation.set(state.rotation.x, state.rotation.y, state.rotation.z);

          if (triggerAudio) {
            if (state.justSeated && !prevSeated[id]) {
              const pitch = 0.88 + (i % 4) * 0.08;
              audio.playSeatClick(pitch);
            }
          }
          prevSeated[id] = state.justSeated;
        }

        if (triggerAudio && progress >= 0.948 && !boltRackPlayed && explode < 0.05) {
          boltRackPlayed = true;
          audio.playBoltRack();
        } else if (progress < 0.94) {
          boltRackPlayed = false;
        }
      };

      // Initial pose sync & immediate first-paint render
      applyTransforms(progressRef.current, smoothedExplode, false);
      controls.update();
      renderer.render(scene, camera);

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

      const stepFrame = (now: number): boolean => {
        const dt = Math.min(0.08, Math.max(0.001, (now - lastTickTime) / 1000));
        lastTickTime = now;

        const {
          isPlaying,
          playbackSpeed,
          cameraPreset,
          explodeAmount,
          onProgressChange,
          onPlaybackEnd,
          onExportStateChange,
          onTimecodeDomSync,
        } = propsRef.current;

        let needsMoreFrames = false;

        // 1. Advance film progress if playing or exporting
        if (isPlaying || isExporting) {
          const speed = isExporting ? Math.max(1, playbackSpeed) : playbackSpeed;
          const next = progressRef.current + (dt * speed) / TOTAL_FILM_DURATION_SEC;
          if (next >= 1) {
            progressRef.current = 1;
            applyTransforms(1, smoothedExplode, true);
            onTimecodeDomSync?.(1);
            onProgressChange(1);
            if (isExporting && mediaRecorder && mediaRecorder.state === 'recording') {
              isExporting = false;
              mediaRecorder.stop();
              onExportStateChange({ active: false, progress: 1, error: null });
            }
            onPlaybackEnd();
          } else {
            progressRef.current = next;
            onTimecodeDomSync?.(next);
            if (now - lastReactSyncMs >= 80) {
              lastReactSyncMs = now;
              onProgressChange(next);
            }
            if (isExporting) {
              onExportStateChange({ active: true, progress: next, error: null });
            }
            needsMoreFrames = true;
          }
        }

        // 2. Smoothly damp explode slider
        if (Math.abs(smoothedExplode - explodeAmount) > 0.001) {
          smoothedExplode = THREE.MathUtils.damp(smoothedExplode, explodeAmount, 10, dt);
          needsMoreFrames = true;
        } else {
          smoothedExplode = explodeAmount;
        }

        applyTransforms(progressRef.current, smoothedExplode, isPlaying && !isExporting);

        // 3. Camera choreography (auto director or preset glide)
        if (cameraPreset === 'auto' && (isPlaying || isExporting)) {
          const pose = getCameraPoseAtProgress(progressRef.current);
          _camTargetPos.set(pose.position.x, pose.position.y, pose.position.z);
          _camTargetLook.set(pose.target.x, pose.target.y, pose.target.z);

          const alpha = 1 - Math.exp(-4.5 * dt);
          camera.position.lerp(_camTargetPos, alpha);
          controls.target.lerp(_camTargetLook, alpha);
        } else if (presetTransitionRef.current) {
          const preset = CAMERA_PRESETS[presetTransitionRef.current];
          _camTargetPos.set(preset.position.x, preset.position.y, preset.position.z);
          _camTargetLook.set(preset.target.x, preset.target.y, preset.target.z);

          const alpha = 1 - Math.exp(-6.5 * dt);
          camera.position.lerp(_camTargetPos, alpha);
          controls.target.lerp(_camTargetLook, alpha);

          if (
            camera.position.distanceTo(_camTargetPos) < 0.015 &&
            controls.target.distanceTo(_camTargetLook) < 0.015
          ) {
            camera.position.copy(_camTargetPos);
            controls.target.copy(_camTargetLook);
            presetTransitionRef.current = null;
          } else {
            needsMoreFrames = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        return needsMoreFrames;
      };

      const requestRender = () => {
        if (disposed || loopActive) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          if (disposed) return;
          renderDirty = false;
          const now = performance.now();
          const more = stepFrame(now);
          const done = () => {
            renderBusy = false;
            if (disposed) return;
            if (more) {
              startLoop();
            } else if (renderDirty) {
              requestRender();
            }
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      };

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const more = stepFrame(now);
        if (!more) {
          loopActive = false;
          return;
        }
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      const startLoop = () => {
        if (disposed || loopActive) return;
        loopActive = true;
        lastTickTime = performance.now();
        if (isSoftwareGl) {
          frameId = window.setTimeout(tick, 0);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      requestRenderFnRef.current = requestRender;
      startLoopFnRef.current = startLoop;

      // Cancel scripted transitions when user grabs OrbitControls
      const onControlsStart = () => {
        presetTransitionRef.current = null;
        if (propsRef.current.cameraPreset === 'auto') {
          propsRef.current.onUserOrbitStart();
        }
      };
      const onControlsChange = () => {
        requestRender();
      };
      controls.addEventListener('start', onControlsStart);
      controls.addEventListener('change', onControlsChange);

      // Throttled pointermove raycast for hovering individual rifle components
      let lastHoverMs = 0;
      let lastHoveredId: RiflePartId | null = null;
      const onPointerMove = (ev: PointerEvent) => {
        const now = performance.now();
        if (now - lastHoverMs < 75) return;
        lastHoverMs = now;

        const rect = renderer.domElement.getBoundingClientRect();
        _rayPointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        _rayPointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_rayPointer, camera);

        const hits = _raycaster.intersectObjects(assembly.rifleRoot.children, true);
        let found: RiflePartId | null = null;
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && obj !== assembly.rifleRoot) {
            if (obj.userData?.partId) {
              found = obj.userData.partId as RiflePartId;
              break;
            }
            obj = obj.parent;
          }
        }
        if (found !== lastHoveredId) {
          lastHoveredId = found;
          propsRef.current.onHoverPartChange(found);
        }
      };
      const onPointerLeave = () => {
        if (lastHoveredId !== null) {
          lastHoveredId = null;
          propsRef.current.onHoverPartChange(null);
        }
      };
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerleave', onPointerLeave);

      // Video Export handler using canvas.captureStream + MediaRecorder
      startExportFnRef.current = () => {
        if (isExporting) return;
        const canvas = renderer.domElement;
        if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
          propsRef.current.onExportStateChange({
            active: false,
            progress: 0,
            error: 'Video recording is not supported in this browser.',
          });
          return;
        }

        const mimeCandidates = [
          'video/webm;codecs=vp9',
          'video/webm;codecs=vp8',
          'video/webm',
        ];
        const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

        try {
          const stream = canvas.captureStream(30);
          recordedChunks = [];
          mediaRecorder = mimeType
            ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 })
            : new MediaRecorder(stream);

          mediaRecorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
              recordedChunks.push(e.data);
            }
          };

          mediaRecorder.onstop = () => {
            if (recordedChunks.length > 0 && !disposed) {
              const blob = new Blob(recordedChunks, { type: mimeType || 'video/webm' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `mk18-rifle-build-3d.webm`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              window.setTimeout(() => URL.revokeObjectURL(url), 4000);
            }
            recordedChunks = [];
            mediaRecorder = null;
          };

          progressRef.current = 0;
          boltRackPlayed = false;
          for (const id of partIds) prevSeated[id] = false;
          const resetPose = getCameraPoseAtProgress(0);
          camera.position.set(resetPose.position.x, resetPose.position.y, resetPose.position.z);
          controls.target.set(resetPose.target.x, resetPose.target.y, resetPose.target.z);

          isExporting = true;
          propsRef.current.onProgressChange(0);
          propsRef.current.onExportStateChange({ active: true, progress: 0, error: null });
          mediaRecorder.start(250);
          startLoop();
        } catch (err) {
          isExporting = false;
          propsRef.current.onExportStateChange({
            active: false,
            progress: 0,
            error: err instanceof Error ? err.message : 'Unable to start recording.',
          });
        }
      };

      cancelExportFnRef.current = () => {
        if (!isExporting) return;
        isExporting = false;
        recordedChunks = [];
        if (mediaRecorder && mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
        propsRef.current.onExportStateChange({ active: false, progress: 0, error: null });
      };

      // Resize handling
      const onResize = () => {
        if (!container || disposed) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      };
      window.addEventListener('resize', onResize);

      // WebGL context loss safety
      const onContextLost = (e: Event) => {
        e.preventDefault();
        loopActive = false;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      };
      const onContextRestored = () => {
        requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      // Initial render (and kick off playback if requested)
      if (propsRef.current.isPlaying) {
        startLoop();
      } else {
        requestRender();
      }

      return () => {
        disposed = true;
        loopActive = false;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);

        if (mediaRecorder && mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }

        window.removeEventListener('resize', onResize);
        controls.removeEventListener('start', onControlsStart);
        controls.removeEventListener('change', onControlsChange);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

        controls.dispose();
        assembly.dispose();
        textures.dispose();
        envTex.dispose();
        audio.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div
        ref={mountRef}
        className="fixed inset-0 w-screen h-screen bg-[#0d0f12]"
        aria-label="Interactive 3D Rifle Build Viewport"
      />
    );
  },
);
