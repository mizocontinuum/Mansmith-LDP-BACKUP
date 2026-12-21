import { detectSoftwareWebGL } from "./webgl_utils.js";

const PRISM_SPECS = [
    { id: "t1-1", vertices: [[160, 260], [203, 195], [246, 260]], kind: "gold", tier: 1, depth: 0.72, baseZ: 0.24, phase: 0.0, speed: 1.05 },
    { id: "t1-2", vertices: [[203, 195], [289, 195], [246, 260]], kind: "obsidian", tier: 1, depth: 0.48, baseZ: -0.05, phase: 0.7, speed: 0.92, edgeHighlight: true },
    { id: "t1-3", vertices: [[246, 260], [289, 195], [332, 260]], kind: "ivory", tier: 1, depth: 0.88, baseZ: 0.36, phase: 1.4, speed: 1.0 },
    { id: "t1-4", vertices: [[289, 195], [375, 195], [332, 260]], kind: "obsidian", tier: 1, depth: 0.42, baseZ: -0.14, phase: 2.1, speed: 0.88, edgeHighlight: true },
    { id: "t1-5", vertices: [[332, 260], [375, 195], [420, 260]], kind: "gold", tier: 1, depth: 0.96, baseZ: 0.42, phase: 2.6, speed: 1.12 },
    { id: "t1-6", vertices: [[375, 195], [420, 195], [420, 260]], kind: "obsidian", tier: 1, depth: 0.56, baseZ: 0.06, phase: 3.1, speed: 0.9, edgeHighlight: true },
    { id: "t2-1", vertices: [[203, 195], [246, 130], [289, 195]], kind: "obsidian", tier: 2, depth: 0.58, baseZ: 0.08, phase: 0.95, speed: 0.96, edgeHighlight: true },
    { id: "t2-2", vertices: [[246, 130], [332, 130], [289, 195]], kind: "gold", tier: 2, depth: 0.82, baseZ: 0.28, phase: 1.75, speed: 1.15 },
    { id: "t2-3", vertices: [[289, 195], [332, 130], [375, 195]], kind: "obsidian", tier: 2, depth: 0.64, baseZ: 0.14, phase: 2.35, speed: 1.02, edgeHighlight: true },
    { id: "t2-4", vertices: [[332, 130], [418, 130], [375, 195]], kind: "ivory", tier: 2, depth: 0.94, baseZ: 0.4, phase: 2.9, speed: 1.08 },
    { id: "t2-5", vertices: [[375, 195], [418, 130], [420, 195]], kind: "obsidian", tier: 2, depth: 0.44, baseZ: -0.06, phase: 3.4, speed: 0.86 },
    { id: "t3-1", vertices: [[332, 130], [375, 65], [418, 130]], kind: "gold", tier: 3, depth: 0.9, baseZ: 0.34, phase: 1.9, speed: 1.18 },
    { id: "t3-2", vertices: [[375, 65], [420, 65], [418, 130]], kind: "obsidian", tier: 3, depth: 0.62, baseZ: 0.12, phase: 2.7, speed: 0.98, edgeHighlight: true },
    { id: "t3-3", vertices: [[375, 65], [420, 0], [420, 65]], kind: "obsidian", tier: 3, depth: 0.74, baseZ: 0.2, phase: 3.3, speed: 1.06, edgeHighlight: true },
];

export function mountCoursesPrismStage(container, options = {}) {
    const vendor = globalThis.MansmithThreeVendor;
    if (!container || !vendor || !vendor.THREE) {
        options.onUnavailable?.();
        return null;
    }

    const { THREE, RoomEnvironment, RectAreaLightUniformsLib } = vendor;
    const isSoftwareGl = detectSoftwareWebGL();
    let renderer;

    try {
        renderer = new THREE.WebGLRenderer({
            antialias: !isSoftwareGl,
            alpha: true,
            powerPreference: "high-performance",
        });
    } catch {
        options.onUnavailable?.();
        return null;
    }

    const state = {
        reducedMotion: Boolean(options.reducedMotion),
        pointerX: 0,
        pointerY: 0,
    };

    const initialW = Math.max(container.clientWidth, 1);
    const initialH = Math.max(container.clientHeight, 1);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initialW, initialH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, initialW / initialH, 0.1, 60);
    camera.position.set(0, 0.25, 11.4);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x96b0ff, 0x090c17, 0.58);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1c7, 2.25);
    keyLight.position.set(6.5, 7.5, 8.0);
    if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 26;
        keyLight.shadow.camera.left = -8;
        keyLight.shadow.camera.right = 8;
        keyLight.shadow.camera.top = 6;
        keyLight.shadow.camera.bottom = -6;
        keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6e8dff, 1.15);
    rimLight.position.set(-7.5, 4.2, -5.0);
    scene.add(rimLight);

    const dynamicGoldLight = new THREE.PointLight(0xe8c74e, 4.2, 16, 1.45);
    dynamicGoldLight.position.set(4.5, 0.5, 4.4);
    scene.add(dynamicGoldLight);

    if (!isSoftwareGl && RectAreaLightUniformsLib) {
        RectAreaLightUniformsLib.init();
        const softbox = new THREE.RectAreaLight(0xffe7a3, 2.4, 7.5, 2.8);
        softbox.position.set(5.2, 3.6, 5.5);
        softbox.lookAt(3.8, -1.2, 0);
        scene.add(softbox);
    }

    const goldMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0xe8c74e),
        metalness: 0.92,
        roughness: 0.2,
        clearcoat: 0.72,
        clearcoatRoughness: 0.16,
        anisotropy: 0.7,
        envMapIntensity: 1.5,
        emissive: new THREE.Color(0x523c07),
        emissiveIntensity: 0.14,
    });
    const obsidianMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0x131932),
        metalness: 0.26,
        roughness: 0.56,
        envMapIntensity: 1.1,
    });
    const ivoryMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0xf8fafc),
        metalness: 0.08,
        roughness: 0.28,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.25,
    });
    const edgeGoldMat = new THREE.LineBasicMaterial({
        color: 0xe8c74e,
        transparent: true,
        opacity: 0.36,
    });
    const shardMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0xf6e3a0),
        metalness: 0.88,
        roughness: 0.22,
        clearcoat: 0.6,
        envMapIntensity: 1.4,
    });

    const materialForKind = (kind) => {
        if (kind === "gold") return goldMat;
        if (kind === "ivory") return ivoryMat;
        return obsidianMat;
    };

    const stageGroup = new THREE.Group();
    const prismCluster = new THREE.Group();
    stageGroup.add(prismCluster);
    scene.add(stageGroup);

    const geometriesToDispose = [];
    const materialsToDispose = [goldMat, obsidianMat, ivoryMat, edgeGoldMat, shardMat];

    const scaleFactor = 0.0175;
    const mapX = (svgX) => (svgX - 295) * scaleFactor;
    const mapY = (svgY) => (145 - svgY) * scaleFactor;

    const animatedPrisms = [];
    for (const spec of PRISM_SPECS) {
        const worldPts = spec.vertices.map(([vx, vy]) => [mapX(vx), mapY(vy)]);
        const cx = (worldPts[0][0] + worldPts[1][0] + worldPts[2][0]) / 3;
        const cy = (worldPts[0][1] + worldPts[1][1] + worldPts[2][1]) / 3;

        const shape = new THREE.Shape();
        shape.moveTo(worldPts[0][0] - cx, worldPts[0][1] - cy);
        shape.lineTo(worldPts[1][0] - cx, worldPts[1][1] - cy);
        shape.lineTo(worldPts[2][0] - cx, worldPts[2][1] - cy);
        shape.closePath();

        const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
            depth: spec.depth,
            bevelEnabled: true,
            bevelThickness: 0.036,
            bevelSize: 0.026,
            bevelSegments: 2,
            curveSegments: 1,
        });
        extrudeGeo.translate(0, 0, -spec.depth * 0.5);
        extrudeGeo.computeVertexNormals();
        geometriesToDispose.push(extrudeGeo);

        const mesh = new THREE.Mesh(extrudeGeo, materialForKind(spec.kind));
        if (!isSoftwareGl) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
        }

        const pivot = new THREE.Group();
        pivot.position.set(cx, cy, spec.baseZ);
        pivot.add(mesh);

        if (spec.edgeHighlight) {
            const edgesGeo = new THREE.EdgesGeometry(extrudeGeo, 24);
            geometriesToDispose.push(edgesGeo);
            const edgeLines = new THREE.LineSegments(edgesGeo, edgeGoldMat);
            edgeLines.scale.setScalar(1.003);
            pivot.add(edgeLines);
        }

        prismCluster.add(pivot);
        animatedPrisms.push({ pivot, spec, basePos: pivot.position.clone() });
    }

    const railGeo = new THREE.BoxGeometry(5.1, 0.075, 0.46);
    geometriesToDispose.push(railGeo);
    const railMesh = new THREE.Mesh(railGeo, goldMat);
    railMesh.position.set(0.05, mapY(260) - 0.04, 0.16);
    if (!isSoftwareGl) railMesh.receiveShadow = true;
    prismCluster.add(railMesh);

    const shardShape = new THREE.Shape();
    shardShape.moveTo(0, 0.085);
    shardShape.lineTo(-0.075, -0.055);
    shardShape.lineTo(0.075, -0.055);
    shardShape.closePath();

    const shardGeo = new THREE.ExtrudeGeometry(shardShape, {
        depth: 0.045,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 1,
    });
    shardGeo.center();
    geometriesToDispose.push(shardGeo);

    const shardCount = 24;
    const shardInstanced = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    shardInstanced.computeBoundingSphere();
    prismCluster.add(shardInstanced);

    const shardOrbits = Array.from({ length: shardCount }, (_, i) => {
        const t = i / shardCount;
        const h1 = Math.sin(i * 12.9898) * 43758.5453;
        const r1 = h1 - Math.floor(h1);
        const h2 = Math.sin(i * 78.233) * 43758.5453;
        const r2 = h2 - Math.floor(h2);
        return {
            baseX: -2.4 + t * 4.5 + (r1 - 0.5) * 0.7,
            baseY: -1.6 + r2 * 4.1,
            baseZ: 0.45 + r1 * 1.45,
            scale: 0.42 + r2 * 0.65,
            phase: i * 0.55,
            speed: 0.65 + r1 * 0.6,
            spinX: (r1 - 0.5) * 0.9,
            spinY: (r2 - 0.5) * 1.1,
        };
    });

    const _dummy = new THREE.Object3D();

    const updateResponsivePlacement = (w, h) => {
        const aspect = w / Math.max(h, 1);
        camera.aspect = aspect;
        camera.updateProjectionMatrix();

        const dist = camera.position.z;
        const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
        const halfW = halfH * aspect;
        const visibleBottom = camera.position.y - halfH;

        if (w < 440) {
            const s = Math.min(0.56, Math.max(0.42, (halfW * 1.45) / 4.55));
            stageGroup.scale.setScalar(s);
            stageGroup.position.set(halfW - 2.3 * s, visibleBottom + 2.08 * s + 0.14, 0);
        } else if (w < 640) {
            const s = 0.62;
            stageGroup.scale.setScalar(s);
            stageGroup.position.set(halfW - 2.32 * s, visibleBottom + 2.08 * s + 0.14, 0);
        } else if (w < 1024) {
            const s = 0.8;
            stageGroup.scale.setScalar(s);
            stageGroup.position.set(halfW - 2.34 * s, visibleBottom + 2.08 * s + 0.16, 0);
        } else {
            stageGroup.scale.setScalar(1.0);
            stageGroup.position.set(halfW - 2.38, visibleBottom + 2.15, 0);
        }
    };

    updateResponsivePlacement(initialW, initialH);
    if (!isSoftwareGl) renderer.compile(scene, camera);

    let isDisposed = false;
    let isVisible = true;
    let rafId = 0;
    let syncTimerId = 0;
    let activeSync = null;
    let lastTime = performance.now();
    let elapsed = 0;

    let smoothYaw = -0.22;
    let smoothPitch = 0.08;
    let smoothLightX = 4.5;
    let smoothLightY = 0.5;

    const applyScenePose = (timeSec, deltaSec) => {
        const clampedDelta = Math.min(deltaSec, 0.05);
        const targetYaw = -0.24 + state.pointerX * 0.22;
        const targetPitch = 0.09 - state.pointerY * 0.14;

        if (state.reducedMotion) {
            smoothYaw = -0.22;
            smoothPitch = 0.08;
        } else {
            smoothYaw = THREE.MathUtils.damp(smoothYaw, targetYaw, 5.5, clampedDelta);
            smoothPitch = THREE.MathUtils.damp(smoothPitch, targetPitch, 5.5, clampedDelta);
        }

        prismCluster.rotation.y = smoothYaw;
        prismCluster.rotation.x = smoothPitch;

        smoothLightX = THREE.MathUtils.damp(
            smoothLightX,
            stageGroup.position.x + state.pointerX * 2.8,
            6.0,
            clampedDelta
        );
        smoothLightY = THREE.MathUtils.damp(
            smoothLightY,
            stageGroup.position.y + 1.2 - state.pointerY * 1.8,
            6.0,
            clampedDelta
        );
        dynamicGoldLight.position.set(smoothLightX, smoothLightY, 4.4);

        goldMat.emissiveIntensity =
            0.14 + (state.reducedMotion ? 0 : Math.sin(timeSec * 1.4) * 0.04);

        for (let i = 0; i < animatedPrisms.length; i++) {
            const { pivot, spec, basePos } = animatedPrisms[i];
            if (state.reducedMotion) {
                pivot.position.copy(basePos);
                pivot.rotation.set(0, 0, 0);
                continue;
            }
            const tierAmp = spec.tier === 3 ? 0.14 : spec.tier === 2 ? 0.1 : 0.07;
            const wave = Math.sin(timeSec * spec.speed + spec.phase);
            const crossWave = Math.cos(timeSec * 0.72 + spec.phase * 1.3);

            pivot.position.x = basePos.x;
            pivot.position.y = basePos.y + wave * 0.032 * spec.tier;
            pivot.position.z = basePos.z + wave * tierAmp;
            pivot.rotation.x = crossWave * 0.045;
            pivot.rotation.y = wave * 0.055;
        }

        for (let i = 0; i < shardOrbits.length; i++) {
            const s = shardOrbits[i];
            const driftY = state.reducedMotion ? 0 : Math.sin(timeSec * s.speed + s.phase) * 0.24;
            const driftX = state.reducedMotion ? 0 : Math.cos(timeSec * s.speed * 0.7 + s.phase) * 0.14;
            _dummy.position.set(s.baseX + driftX, s.baseY + driftY, s.baseZ);
            _dummy.rotation.set(
                state.reducedMotion ? s.phase : timeSec * s.spinX + s.phase,
                state.reducedMotion ? s.phase * 0.7 : timeSec * s.spinY,
                s.phase * 0.4
            );
            const pulseScale =
                s.scale *
                (state.reducedMotion ? 1 : 0.88 + 0.18 * Math.sin(timeSec * 1.6 + s.phase));
            _dummy.scale.setScalar(pulseScale);
            _dummy.updateMatrix();
            shardInstanced.setMatrixAt(i, _dummy.matrix);
        }
        shardInstanced.instanceMatrix.needsUpdate = true;
    };

    const rawGl = isSoftwareGl ? renderer.getContext() : null;

    const afterDraw = (cb) => {
        if (isDisposed) return;
        if (!isSoftwareGl || !rawGl || typeof rawGl.fenceSync !== "function") {
            rafId = requestAnimationFrame(cb);
            return;
        }
        const sync = rawGl.fenceSync(rawGl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (!sync) {
            rafId = requestAnimationFrame(cb);
            return;
        }
        activeSync = sync;
        rawGl.flush();
        const deadline = performance.now() + 80;
        const poll = () => {
            if (isDisposed) {
                rawGl.deleteSync(sync);
                activeSync = null;
                return;
            }
            const status = rawGl.getSyncParameter(sync, rawGl.SYNC_STATUS);
            if (status === rawGl.SIGNALED || performance.now() >= deadline) {
                rawGl.deleteSync(sync);
                activeSync = null;
                rafId = requestAnimationFrame(cb);
            } else {
                syncTimerId = window.setTimeout(poll, 4);
            }
        };
        syncTimerId = window.setTimeout(poll, 0);
    };

    const renderFrame = () => {
        if (isDisposed) return;
        renderer.render(scene, camera);
    };

    const tick = (now) => {
        if (isDisposed || !isVisible || state.reducedMotion) return;
        const deltaSec = (now - lastTime) / 1000;
        lastTime = now;
        elapsed += Math.min(deltaSec, 0.05);
        applyScenePose(elapsed, deltaSec);
        renderFrame();
        afterDraw(tick);
    };

    applyScenePose(0, 0.016);
    renderFrame();
    if (!state.reducedMotion) {
        rafId = requestAnimationFrame(tick);
    }

    const resizeObserver = new ResizeObserver((entries) => {
        if (isDisposed) return;
        const entry = entries[0];
        if (!entry) return;
        const { width, height } = entry.contentRect;
        if (width <= 0 || height <= 0) return;
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
        renderer.setSize(width, height, false);
        updateResponsivePlacement(width, height);
        renderFrame();
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
        (entries) => {
            const entry = entries[0];
            if (!entry) return;
            const nowVisible = entry.isIntersecting;
            if (nowVisible && !isVisible) {
                isVisible = true;
                lastTime = performance.now();
                if (!state.reducedMotion && !isDisposed) {
                    rafId = requestAnimationFrame(tick);
                }
            } else if (!nowVisible) {
                isVisible = false;
                cancelAnimationFrame(rafId);
            }
        },
        { threshold: 0.02 }
    );
    intersectionObserver.observe(container);

    const handleContextLost = (e) => {
        e.preventDefault();
        cancelAnimationFrame(rafId);
        window.clearTimeout(syncTimerId);
        options.onUnavailable?.();
    };

    const handleContextRestored = () => {
        if (isDisposed) return;
        lastTime = performance.now();
        applyScenePose(elapsed, 0.016);
        renderFrame();
        if (!state.reducedMotion && isVisible) {
            rafId = requestAnimationFrame(tick);
        }
    };

    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    return {
        setPointer(x, y) {
            state.pointerX = x;
            state.pointerY = y;
        },
        destroy() {
            isDisposed = true;
            cancelAnimationFrame(rafId);
            window.clearTimeout(syncTimerId);
            if (activeSync && rawGl) {
                rawGl.deleteSync(activeSync);
                activeSync = null;
            }
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            canvas.removeEventListener("webglcontextlost", handleContextLost);
            canvas.removeEventListener("webglcontextrestored", handleContextRestored);

            geometriesToDispose.forEach((g) => g.dispose());
            materialsToDispose.forEach((m) => m.dispose());
            envTarget.dispose();
            renderer.dispose();

            if (canvas.parentNode === container) {
                container.removeChild(canvas);
            }
        },
    };
}
