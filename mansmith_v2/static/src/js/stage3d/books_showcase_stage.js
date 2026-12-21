import { detectSoftwareWebGL } from "./webgl_utils.js";

function createPaperEdgeTexture(THREE) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#f2ecde";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Horizontal/vertical fine paper striations simulating individual signatures
    for (let x = 0; x < canvas.width; x += 2) {
        const shade = ((Math.sin(x * 0.7) + 1) * 0.5) * 14;
        const lum = Math.round(234 - shade);
        ctx.fillStyle = `rgb(${lum}, ${lum - 5}, ${lum - 14})`;
        ctx.fillRect(x, 0, 1, canvas.height);
    }

    // Subtle top/bottom vignette near cover boards
    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, "rgba(15, 23, 42, 0.16)");
    grad.addColorStop(0.12, "rgba(15, 23, 42, 0.0)");
    grad.addColorStop(0.88, "rgba(15, 23, 42, 0.0)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0.16)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
}

function createContactShadowTexture(THREE) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, "rgba(6, 9, 25, 0.52)");
    grad.addColorStop(0.45, "rgba(6, 9, 25, 0.24)");
    grad.addColorStop(1, "rgba(6, 9, 25, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

function createProceduralSpineTexture(THREE, book) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = book.spineBg || "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top accent band (matches physical Mansmith spines)
    ctx.fillStyle = book.spineTipBg || "#f4c424";
    ctx.fillRect(0, 0, canvas.width, 138);

    // Bottom imprint block
    ctx.fillStyle = book.spineTipBg || "#f4c424";
    ctx.fillRect(0, canvas.height - 96, canvas.width, 96);

    // Subtle edge bevel highlights
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(0, 0, 8, canvas.height);
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(canvas.width - 8, 0, 8, canvas.height);

    // Vertical spine typography
    ctx.save();
    ctx.translate(canvas.width * 0.5, canvas.height * 0.5);
    ctx.rotate(-Math.PI / 2);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = book.spineTextColor || "#ffffff";
    ctx.font = "700 32px 'Plus Jakarta Sans', system-ui, sans-serif";
    const titleStr = (book.spineTitle || book.title || "").toUpperCase();
    ctx.fillText(titleStr, 36, -6, 680);

    // Author on top band or side
    ctx.font = "600 18px 'DM Sans', system-ui, sans-serif";
    ctx.globalAlpha = 0.86;
    ctx.fillText((book.spineAuthor || book.author || "").toUpperCase(), -280, 0, 180);
    ctx.restore();

    // Bottom MANSMITH badge with legible contrast on light or dark tip band
    ctx.fillStyle = book.id === "book-the-mavericks" ? "#0f172a" : "#ffffff";
    ctx.font = "800 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MANSMITH", canvas.width * 0.5, canvas.height - 48);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

function createPlaceholderCoverTexture(THREE, book) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 768;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = book.spineBg || "#0d132b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = book.accentColor || "#f4c424";
    ctx.fillRect(0, 0, canvas.width, 18);

    const isLight =
        book.id === "book-the-mavericks" ||
        book.id === "book-8ps-marketing" ||
        book.id === "book-key-account-management";
    ctx.fillStyle = isLight ? "#0f172a" : "#f8fafc";
    ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "left";
    wrapCanvasText(ctx, book.title || "Mansmith Edition", 44, 150, 424, 54, 4);

    ctx.fillStyle = book.accentColor || "#f4c424";
    ctx.font = "700 22px 'DM Sans', system-ui, sans-serif";
    ctx.fillText((book.author || "").toUpperCase(), 44, 690, 424);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 6) {
    const words = String(text || "").split(/\s+/);
    let line = "";
    let lineCount = 0;
    let curY = y;

    for (let i = 0; i < words.length; i++) {
        const testLine = line ? `${line} ${words[i]}` : words[i];
        if (ctx.measureText(testLine).width > maxWidth && line) {
            ctx.fillText(line, x, curY);
            line = words[i];
            curY += lineHeight;
            lineCount += 1;
            if (lineCount >= maxLines - 1) {
                break;
            }
        } else {
            line = testLine;
        }
    }
    if (line && lineCount < maxLines) {
        ctx.fillText(line, x, curY);
        curY += lineHeight;
    }
    return curY;
}

function createBackCoverTexture(THREE, book) {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");

    const isLightSpine =
        book.id === "book-the-mavericks" ||
        book.id === "book-8ps-marketing" ||
        book.id === "book-key-account-management";

    const bgColor = isLightSpine ? "#f8fafc" : book.spineBg || "#0d132b";
    const textColor = isLightSpine ? "#0f172a" : "#f8fafc";
    const mutedColor = isLightSpine ? "#475569" : "#cbd5e1";
    const accentColor = book.accentColor || "#f4c424";

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top accent stripe
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, canvas.width, 16);

    // Category & Edition header
    ctx.fillStyle = accentColor;
    ctx.font = "700 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
        `${(book.category || "MANSMITH EDITION").toUpperCase()}  ·  ${(
            book.edition || "PRINT EDITION"
        ).toUpperCase()}`,
        68,
        104
    );

    // Title
    ctx.fillStyle = textColor;
    ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
    let nextY = wrapCanvasText(ctx, book.title, 68, 174, 632, 54, 3);

    // Subtitle
    ctx.fillStyle = mutedColor;
    ctx.font = "500 24px 'DM Sans', system-ui, sans-serif";
    nextY = wrapCanvasText(ctx, book.subtitle, 68, nextY + 14, 632, 34, 3);

    // Divider rule
    ctx.fillStyle = isLightSpine ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.16)";
    ctx.fillRect(68, nextY + 24, 632, 2);

    // Summary blurb
    ctx.fillStyle = textColor;
    ctx.font = "400 25px 'DM Sans', system-ui, sans-serif";
    let bulletY = wrapCanvasText(ctx, book.summary, 68, nextY + 76, 632, 38, 5);

    // Highlights
    bulletY += 28;
    ctx.fillStyle = accentColor;
    ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("KEY TAKEAWAYS", 68, bulletY);
    bulletY += 36;

    ctx.fillStyle = mutedColor;
    ctx.font = "500 22px 'DM Sans', system-ui, sans-serif";
    for (const h of (book.highlights || []).slice(0, 3)) {
        ctx.fillStyle = accentColor;
        ctx.fillText("◆", 68, bulletY);
        ctx.fillStyle = mutedColor;
        bulletY = wrapCanvasText(ctx, h, 98, bulletY, 590, 31, 2);
        bulletY += 8;
    }

    // Bottom footer + barcode block
    ctx.fillStyle = isLightSpine ? "rgba(15,23,42,0.1)" : "rgba(255,255,255,0.1)";
    ctx.fillRect(68, 838, 632, 2);

    ctx.fillStyle = textColor;
    ctx.font = "700 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("MANSMITH AND FIELDERS, INC.", 68, 892);
    ctx.fillStyle = mutedColor;
    ctx.font = "500 18px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(`${book.sku}  ·  ${book.pages} Pages  ·  ${book.dimensions}`, 68, 926);
    ctx.fillText("mansmith.net", 68, 956);

    // Clean retail barcode card on bottom right
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(528, 868, 172, 92);
    ctx.fillStyle = "#0f172a";
    let bx = 542;
    for (let i = 0; i < 28; i++) {
        const w = (i * 7 + 3) % 4 === 0 ? 4 : 2;
        ctx.fillRect(bx, 878, w, 54);
        bx += w + ((i % 3) + 2);
        if (bx > 684) break;
    }
    ctx.font = "600 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(book.sku || "MS-BK-00", 614, 948);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

const VIEW_PRESETS = {
    hero: { yaw: 0.36, pitch: 0.08, zoom: 1.0 },
    front: { yaw: 0.0, pitch: 0.02, zoom: 1.05 },
    spine: { yaw: 1.38, pitch: 0.04, zoom: 1.06 },
    back: { yaw: Math.PI - 0.16, pitch: 0.06, zoom: 1.02 },
    edge: { yaw: -1.14, pitch: 0.15, zoom: 1.04 },
};

export function mountBooksShowcaseStage(container, options = {}) {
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

    const initialBook = options.initialBook;
    if (!initialBook) {
        options.onUnavailable?.();
        return null;
    }

    const state = {
        reducedMotion: Boolean(options.reducedMotion),
        theme: options.theme === "dark" ? "dark" : "light",
        autoRotate: Boolean(options.autoRotate) && !options.reducedMotion,
        activePreset: "hero",
        gentleSway: !options.reducedMotion && !options.autoRotate,
        targetYaw: VIEW_PRESETS.hero.yaw,
        targetPitch: VIEW_PRESETS.hero.pitch,
        targetZoom: VIEW_PRESETS.hero.zoom,
        isDragging: false,
        dragStartX: 0,
        dragStartY: 0,
        dragBaseYaw: VIEW_PRESETS.hero.yaw,
        dragBasePitch: VIEW_PRESETS.hero.pitch,
        dragSamples: [],
        yawVelocity: 0,
        pitchVelocity: 0,
        spinImpulse: 0,
        switchScale: 1.0,
    };

    const initialW = Math.max(container.clientWidth, 1);
    const initialH = Math.max(container.clientHeight, 1);
    const maxAnisotropy = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 4);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initialW, initialH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = state.theme === "light" ? 1.0 : 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, initialW / initialH, 0.1, 40);
    camera.position.set(0, 0.38, 6.2);
    camera.lookAt(0, -0.12, 0);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Lighting rig (theme-reactive, calibrated so white covers keep crisp contrast)
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff8eb, 1.65);
    keyLight.position.set(4.5, 6.2, 5.8);
    if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 20;
        keyLight.shadow.camera.left = -3;
        keyLight.shadow.camera.right = 3;
        keyLight.shadow.camera.top = 3;
        keyLight.shadow.camera.bottom = -3;
        keyLight.shadow.bias = -0.0004;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcbd5e1, 0.72);
    fillLight.position.set(-5.0, 2.2, 3.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe6a3, 1.1);
    rimLight.position.set(-3.2, 3.8, -5.2);
    scene.add(rimLight);

    if (!isSoftwareGl && RectAreaLightUniformsLib) {
        RectAreaLightUniformsLib.init();
        const softbox = new THREE.RectAreaLight(0xfff1c9, 1.15, 4.5, 3.0);
        softbox.position.set(2.4, 2.6, 4.2);
        softbox.lookAt(0, 0, 0);
        scene.add(softbox);
    }

    // Shared static textures & disposal registries
    const disposableTextures = [];
    const disposableGeometries = [];
    const disposableMaterials = [];

    const paperEdgeTex = createPaperEdgeTexture(THREE);
    const contactShadowTex = createContactShadowTexture(THREE);
    disposableTextures.push(paperEdgeTex, contactShadowTex);

    // Architectural Display Plinth
    const stageRoot = new THREE.Group();
    scene.add(stageRoot);

    const plinthGroup = new THREE.Group();
    plinthGroup.position.set(0, -1.28, 0);
    stageRoot.add(plinthGroup);

    const plinthBodyGeo = new THREE.CylinderGeometry(1.06, 1.18, 0.11, 64);
    const plinthTrimGeo = new THREE.TorusGeometry(1.065, 0.013, 12, 80);
    const shadowPlaneGeo = new THREE.PlaneGeometry(1.9, 1.9);
    disposableGeometries.push(plinthBodyGeo, plinthTrimGeo, shadowPlaneGeo);

    const plinthMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(state.theme === "light" ? 0xf3f1ec : 0x0f1633),
        metalness: state.theme === "light" ? 0.05 : 0.22,
        roughness: state.theme === "light" ? 0.55 : 0.42,
        clearcoat: 0.35,
        clearcoatRoughness: 0.35,
        envMapIntensity: 0.9,
    });
    const goldTrimMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0xe8c74e),
        metalness: 0.9,
        roughness: 0.22,
        clearcoat: 0.6,
        envMapIntensity: 1.4,
    });
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
    });
    disposableMaterials.push(plinthMat, goldTrimMat, shadowPlaneMat);

    const plinthMesh = new THREE.Mesh(plinthBodyGeo, plinthMat);
    if (!isSoftwareGl) plinthMesh.receiveShadow = true;
    plinthGroup.add(plinthMesh);

    const trimMesh = new THREE.Mesh(plinthTrimGeo, goldTrimMat);
    trimMesh.rotation.x = Math.PI / 2;
    trimMesh.position.y = 0.054;
    plinthGroup.add(trimMesh);

    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.06;
    plinthGroup.add(shadowPlane);

    // Book Pivot Group
    const bookPivot = new THREE.Group();
    bookPivot.position.set(0, 0.08, 0);
    stageRoot.add(bookPivot);

    const paperMat = new THREE.MeshStandardMaterial({
        map: paperEdgeTex,
        roughness: 0.86,
        metalness: 0.0,
        envMapIntensity: 0.45,
    });
    const innerBoardMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0xf8fafc),
        roughness: 0.65,
        metalness: 0.02,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0xd99f12),
        roughness: 0.45,
        metalness: 0.25,
    });
    disposableMaterials.push(paperMat, innerBoardMat, ribbonMat);

    let activeBookMeshGroup = null;
    let currentBuildToken = 0;
    let activeDynamicGeos = [];
    let activeDynamicMats = [];
    let activeDynamicTexs = [];

    const clearCurrentBookMesh = () => {
        currentBuildToken += 1;
        if (activeBookMeshGroup) {
            bookPivot.remove(activeBookMeshGroup);
            activeBookMeshGroup = null;
        }
        activeDynamicGeos.forEach((g) => g.dispose());
        activeDynamicMats.forEach((m) => m.dispose());
        activeDynamicTexs.forEach((t) => t.dispose());
        activeDynamicGeos = [];
        activeDynamicMats = [];
        activeDynamicTexs = [];
    };

    const imageCache = new Map();

    const getOrLoadCoverImage = (url, onLoaded) => {
        if (imageCache.has(url)) {
            const entry = imageCache.get(url);
            if (entry.loaded && entry.img) {
                onLoaded(entry.img);
            } else if (!entry.failed) {
                entry.listeners.push(onLoaded);
            }
            return;
        }
        const entry = { img: null, loaded: false, failed: false, listeners: [onLoaded] };
        imageCache.set(url, entry);

        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
            entry.img = img;
            entry.loaded = true;
            for (const fn of entry.listeners) {
                fn(img);
            }
            entry.listeners.length = 0;
        };
        img.onerror = () => {
            entry.failed = true;
            entry.listeners.length = 0;
        };
        img.src = url;
    };

    const createCroppedCoverCanvasTexture = (img, sxRatio, swRatio, targetW, targetH, addHingeShade) => {
        const iw = img.naturalWidth || img.width || 1024;
        const ih = img.naturalHeight || img.height || 1400;
        const sx = Math.max(0, Math.round(iw * sxRatio));
        const sw = Math.max(1, Math.round(iw * swRatio));

        const c = document.createElement("canvas");
        c.width = targetW;
        c.height = targetH;
        const ctx = c.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, sx, 0, sw, ih, 0, 0, targetW, targetH);

        if (addHingeShade) {
            const grad = ctx.createLinearGradient(0, 0, targetW * 0.045, 0);
            grad.addColorStop(0, "rgba(6, 9, 25, 0.22)");
            grad.addColorStop(0.45, "rgba(6, 9, 25, 0.06)");
            grad.addColorStop(1, "rgba(6, 9, 25, 0)");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, targetW * 0.045, targetH);
        }

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAnisotropy;
        tex.needsUpdate = true;
        return tex;
    };

    const buildBookMeshGroup = (book) => {
        clearCurrentBookMesh();

        const buildToken = currentBuildToken;
        const group = new THREE.Group();
        activeBookMeshGroup = group;
        bookPivot.add(group);

        const bookH = 2.02;
        const aspect = Math.max(0.58, Math.min(1.02, book.aspectRatio || 0.67));
        const bookW = bookH * aspect;
        const depth = book.thickness || 0.22;
        const boardThick = 0.02;
        const overhang = 0.024;
        const boardW = bookW - boardThick;
        const pageBlockW = boardW - overhang;
        const pageBlockH = bookH - overhang * 2;
        const pageBlockD = Math.max(0.08, depth - boardThick * 2);

        // Create crisp procedural back cover & immediate fallback front cover while image streams
        const backTex = createBackCoverTexture(THREE, book);
        const placeholderFrontTex = createPlaceholderCoverTexture(THREE, book);
        activeDynamicTexs.push(backTex, placeholderFrontTex);

        const frontMat = new THREE.MeshStandardMaterial({
            map: placeholderFrontTex,
            roughness: 0.56,
            metalness: 0.02,
            envMapIntensity: 0.45,
        });
        const backMat = new THREE.MeshStandardMaterial({
            map: backTex,
            roughness: 0.54,
            metalness: 0.02,
            envMapIntensity: 0.45,
        });
        const spineMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(0xffffff),
            roughness: 0.5,
            metalness: 0.03,
            envMapIntensity: 0.5,
        });
        const spineEdgeMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(book.spineBg || "#0f172a"),
            roughness: 0.55,
            metalness: 0.03,
            envMapIntensity: 0.45,
        });
        activeDynamicMats.push(frontMat, backMat, spineMat, spineEdgeMat);

        const procSpineTex = createProceduralSpineTexture(THREE, book);
        activeDynamicTexs.push(procSpineTex);
        spineMat.map = procSpineTex;
        spineMat.needsUpdate = true;

        getOrLoadCoverImage(book.coverUrl, (img) => {
            if (isDisposed || buildToken !== currentBuildToken) return;
            const split = book.spineSplitRatio || 0;
            const frontW = 1024;
            const frontH = Math.round(frontW / aspect);
            const frontTex = createCroppedCoverCanvasTexture(
                img,
                split,
                1 - split,
                frontW,
                frontH,
                true
            );
            activeDynamicTexs.push(frontTex);
            frontMat.map = frontTex;
            frontMat.needsUpdate = true;

            if (split > 0) {
                const spineTex = createCroppedCoverCanvasTexture(
                    img,
                    0.003,
                    Math.max(0.02, split - 0.006),
                    256,
                    1024,
                    false
                );
                activeDynamicTexs.push(spineTex);
                spineMat.map = spineTex;
                spineMat.needsUpdate = true;
            }
            renderFrame();
        });

        // 1. Recessed Paper Page Block
        const pageGeo = new THREE.BoxGeometry(pageBlockW, pageBlockH, pageBlockD);
        activeDynamicGeos.push(pageGeo);
        const pageMesh = new THREE.Mesh(pageGeo, paperMat);
        pageMesh.position.set(boardThick * 0.5 - overhang * 0.5, 0, 0);
        if (!isSoftwareGl) {
            pageMesh.castShadow = true;
            pageMesh.receiveShadow = true;
        }
        group.add(pageMesh);

        // 2. Front Cover Board (butt-joined cleanly at spine edge — zero Z-fighting)
        const boardGeo = new THREE.BoxGeometry(boardW, bookH, boardThick);
        activeDynamicGeos.push(boardGeo);
        const frontBoard = new THREE.Mesh(boardGeo, [
            innerBoardMat,
            innerBoardMat,
            innerBoardMat,
            innerBoardMat,
            frontMat,
            innerBoardMat,
        ]);
        frontBoard.position.set(boardThick * 0.5, 0, depth * 0.5 - boardThick * 0.5);
        if (!isSoftwareGl) {
            frontBoard.castShadow = true;
            frontBoard.receiveShadow = true;
        }
        group.add(frontBoard);

        // 3. Back Cover Board
        const backBoard = new THREE.Mesh(boardGeo, [
            innerBoardMat,
            innerBoardMat,
            innerBoardMat,
            innerBoardMat,
            innerBoardMat,
            backMat,
        ]);
        backBoard.position.set(boardThick * 0.5, 0, -(depth * 0.5 - boardThick * 0.5));
        if (!isSoftwareGl) {
            backBoard.castShadow = true;
            backBoard.receiveShadow = true;
        }
        group.add(backBoard);

        // 4. Spine Board (sits flush on -X side without overlapping front/back cover faces)
        const spineGeo = new THREE.BoxGeometry(boardThick, bookH, depth - boardThick * 0.9);
        activeDynamicGeos.push(spineGeo);
        const spineMesh = new THREE.Mesh(spineGeo, [
            innerBoardMat,
            spineMat,
            spineEdgeMat,
            spineEdgeMat,
            spineEdgeMat,
            spineEdgeMat,
        ]);
        spineMesh.position.set(-bookW * 0.5 + boardThick * 0.5, 0, 0);
        if (!isSoftwareGl) {
            spineMesh.castShadow = true;
            spineMesh.receiveShadow = true;
        }
        group.add(spineMesh);

        // Rounded binding fillets at spine corners for physical silhouette highlight
        const filletGeo = new THREE.CylinderGeometry(boardThick * 0.5, boardThick * 0.5, bookH, 10);
        activeDynamicGeos.push(filletGeo);
        const frontFillet = new THREE.Mesh(filletGeo, spineEdgeMat);
        frontFillet.position.set(-bookW * 0.5 + boardThick * 0.5, 0, depth * 0.5 - boardThick * 0.5);
        const backFillet = new THREE.Mesh(filletGeo, spineEdgeMat);
        backFillet.position.set(-bookW * 0.5 + boardThick * 0.5, 0, -(depth * 0.5 - boardThick * 0.5));
        group.add(frontFillet, backFillet);

        // 5. Subtle Hinge Crease Accent along front binding fold
        const creaseGeo = new THREE.BoxGeometry(0.007, bookH - 0.02, 0.003);
        activeDynamicGeos.push(creaseGeo);
        const creaseMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(book.accentColor || 0xe8c74e),
            metalness: 0.35,
            roughness: 0.5,
            transparent: true,
            opacity: 0.24,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
        });
        activeDynamicMats.push(creaseMat);
        const frontCrease = new THREE.Mesh(creaseGeo, creaseMat);
        frontCrease.position.set(-bookW * 0.5 + boardThick + 0.036, 0, depth * 0.5 + 0.0015);
        group.add(frontCrease);

        // 6. Gold Headbands (top & bottom spine endcaps)
        const headbandGeo = new THREE.BoxGeometry(0.032, 0.016, pageBlockD * 0.92);
        activeDynamicGeos.push(headbandGeo);
        const topHeadband = new THREE.Mesh(headbandGeo, goldTrimMat);
        topHeadband.position.set(-bookW * 0.5 + boardThick + 0.018, pageBlockH * 0.5 + 0.004, 0);
        const bottomHeadband = new THREE.Mesh(headbandGeo, goldTrimMat);
        bottomHeadband.position.set(-bookW * 0.5 + boardThick + 0.018, -pageBlockH * 0.5 - 0.004, 0);
        group.add(topHeadband, bottomHeadband);

        // 7. Gold Satin Bookmark Ribbon extending softly from bottom edge
        const ribbonShape = new THREE.Shape();
        ribbonShape.moveTo(-0.022, 0);
        ribbonShape.lineTo(0.022, 0);
        ribbonShape.lineTo(0.022, -0.14);
        ribbonShape.lineTo(0, -0.105);
        ribbonShape.lineTo(-0.022, -0.14);
        ribbonShape.closePath();

        const ribbonGeo = new THREE.ExtrudeGeometry(ribbonShape, {
            depth: 0.005,
            bevelEnabled: false,
        });
        activeDynamicGeos.push(ribbonGeo);
        const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
        ribbonMesh.position.set(bookW * 0.14, -pageBlockH * 0.5 + 0.02, 0);
        ribbonMesh.rotation.x = 0.08;
        group.add(ribbonMesh);
    };

    if (Array.isArray(options.preloadUrls)) {
        for (const u of options.preloadUrls) {
            if (u) getOrLoadCoverImage(u, () => {});
        }
    }

    const applyThemeMaterials = () => {
        const isLight = state.theme === "light";
        renderer.toneMappingExposure = isLight ? 1.0 : 1.08;
        hemiLight.color.setHex(isLight ? 0xffffff : 0xbdd0ff);
        hemiLight.groundColor.setHex(isLight ? 0xdbe3ee : 0x090e24);
        hemiLight.intensity = isLight ? 0.78 : 0.65;
        keyLight.intensity = isLight ? 1.6 : 1.95;
        fillLight.intensity = isLight ? 0.78 : 0.65;
        rimLight.intensity = isLight ? 0.85 : 1.35;

        plinthMat.color.setHex(isLight ? 0xebe8df : 0x0e1530);
        plinthMat.metalness = isLight ? 0.04 : 0.22;
        plinthMat.roughness = isLight ? 0.62 : 0.44;
        shadowPlaneMat.opacity = isLight ? 0.28 : 0.46;
    };

    const updateResponsivePlacement = (w, h) => {
        const aspect = Math.max(w / Math.max(h, 1), 0.42);
        camera.aspect = aspect;
        camera.updateProjectionMatrix();

        const halfTan = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
        const targetHalfH = 1.56;
        const targetHalfW = 1.62;
        const distV = targetHalfH / halfTan;
        const distH = targetHalfW / (halfTan * aspect);
        const camDist = Math.max(distV, distH, 5.9);

        stageRoot.scale.setScalar(1.0);
        camera.position.set(0, 0.34, camDist);
        camera.lookAt(0, -0.1, 0);
    };

    let isDisposed = false;
    let isVisible = true;
    let rafId = 0;
    let syncTimerId = 0;
    let postMountSyncId = 0;
    let activeSync = null;
    let lastTime = performance.now();
    let elapsed = 0;

    let smoothYaw = state.targetYaw;
    let smoothPitch = state.targetPitch;
    let smoothZoom = state.targetZoom;

    const renderFrame = () => {
        if (isDisposed) return;
        renderer.render(scene, camera);
    };

    buildBookMeshGroup(initialBook);
    applyThemeMaterials();
    updateResponsivePlacement(initialW, initialH);
    if (!isSoftwareGl) renderer.compile(scene, camera);

    const syncContainerSize = () => {
        if (isDisposed) return;
        const rect = container.getBoundingClientRect();
        const w = Math.max(Math.round(rect.width), 1);
        const h = Math.max(Math.round(rect.height), 1);
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
        renderer.setSize(w, h, false);
        updateResponsivePlacement(w, h);
        renderFrame();
    };
    postMountSyncId = requestAnimationFrame(syncContainerSize);

    const applyScenePose = (timeSec, deltaSec) => {
        const dt = Math.min(deltaSec, 0.05);

        if (state.autoRotate && !state.isDragging && !state.reducedMotion) {
            state.targetYaw += dt * 0.34;
        } else if (!state.isDragging && !state.reducedMotion) {
            if (Math.abs(state.yawVelocity) > 0.005) {
                state.targetYaw += state.yawVelocity * dt;
                state.yawVelocity *= Math.exp(-4.4 * dt);
            } else {
                state.yawVelocity = 0;
            }
            if (Math.abs(state.pitchVelocity) > 0.004) {
                state.targetPitch = Math.max(
                    -0.62,
                    Math.min(0.62, state.targetPitch + state.pitchVelocity * dt)
                );
                state.pitchVelocity *= Math.exp(-5.4 * dt);
            } else {
                state.pitchVelocity = 0;
            }
        }

        if (state.spinImpulse > 0.001) {
            state.spinImpulse = THREE.MathUtils.damp(state.spinImpulse, 0, 7.0, dt);
        } else {
            state.spinImpulse = 0;
        }

        if (Math.abs(1.0 - state.switchScale) > 0.001) {
            state.switchScale = THREE.MathUtils.damp(state.switchScale, 1.0, 9.0, dt);
        } else {
            state.switchScale = 1.0;
        }

        const swayYaw =
            !state.autoRotate &&
            state.gentleSway &&
            state.activePreset === "hero" &&
            !state.isDragging &&
            !state.reducedMotion &&
            Math.abs(state.yawVelocity) < 0.05
                ? Math.sin(timeSec * 0.7) * 0.14
                : 0;

        if (state.reducedMotion) {
            smoothYaw = state.targetYaw;
            smoothPitch = state.targetPitch;
            smoothZoom = state.targetZoom;
            state.switchScale = 1.0;
        } else {
            smoothYaw = THREE.MathUtils.damp(smoothYaw, state.targetYaw + swayYaw, 8.5, dt);
            smoothPitch = THREE.MathUtils.damp(smoothPitch, state.targetPitch, 8.5, dt);
            smoothZoom = THREE.MathUtils.damp(smoothZoom, state.targetZoom, 8.5, dt);
        }

        const floatY = state.reducedMotion ? 0 : Math.sin(timeSec * 1.4) * 0.036;
        bookPivot.position.y = 0.08 + floatY + state.spinImpulse * 0.12;
        bookPivot.rotation.y = smoothYaw + state.spinImpulse * 1.1;
        bookPivot.rotation.x = smoothPitch;
        bookPivot.scale.setScalar(smoothZoom * state.switchScale);

        // Ground shadow subtly tracks floating elevation
        const shadowScale = 1.0 - floatY * 0.85;
        shadowPlane.scale.set(shadowScale, shadowScale, 1);
        shadowPlaneMat.opacity = (state.theme === "light" ? 0.32 : 0.45) - floatY * 0.4;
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

    // Direct 360-degree pointer interaction on the canvas
    const onPointerDown = (ev) => {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        state.isDragging = true;
        state.autoRotate = false;
        state.gentleSway = false;
        state.yawVelocity = 0;
        state.pitchVelocity = 0;
        state.dragStartX = ev.clientX;
        state.dragStartY = ev.clientY;
        state.dragBaseYaw = state.targetYaw;
        state.dragBasePitch = state.targetPitch;
        state.dragSamples = [{ x: ev.clientX, y: ev.clientY, t: performance.now() }];
        canvas.style.cursor = "grabbing";
        canvas.setPointerCapture?.(ev.pointerId);
        options.onInteractionStart?.();
    };

    const onPointerMove = (ev) => {
        if (!state.isDragging) return;
        const dx = ev.clientX - state.dragStartX;
        const dy = ev.clientY - state.dragStartY;
        state.targetYaw = state.dragBaseYaw + dx * 0.011;
        state.targetPitch = Math.max(-0.62, Math.min(0.62, state.dragBasePitch + dy * 0.0075));
        const now = performance.now();
        state.dragSamples.push({ x: ev.clientX, y: ev.clientY, t: now });
        while (state.dragSamples.length > 2 && now - state.dragSamples[0].t > 95) {
            state.dragSamples.shift();
        }
        if (state.reducedMotion) {
            applyScenePose(elapsed, 0.016);
            renderFrame();
        }
    };

    const onPointerUp = (ev) => {
        if (!state.isDragging) return;
        state.isDragging = false;
        canvas.style.cursor = "grab";
        if (!state.reducedMotion && state.dragSamples.length >= 2) {
            const first = state.dragSamples[0];
            const last = state.dragSamples[state.dragSamples.length - 1];
            const dt = (last.t - first.t) / 1000;
            if (dt > 0.008 && dt < 0.16) {
                state.yawVelocity = Math.max(
                    -7.5,
                    Math.min(7.5, ((last.x - first.x) * 0.011) / dt)
                );
                state.pitchVelocity = Math.max(
                    -3.5,
                    Math.min(3.5, ((last.y - first.y) * 0.0075) / dt)
                );
            }
        }
        state.dragSamples = [];
        canvas.releasePointerCapture?.(ev.pointerId);
    };

    const onDoubleClick = () => {
        state.activePreset = "hero";
        state.targetYaw = VIEW_PRESETS.hero.yaw;
        state.targetPitch = VIEW_PRESETS.hero.pitch;
        state.targetZoom = VIEW_PRESETS.hero.zoom;
        state.autoRotate = false;
        state.gentleSway = !state.reducedMotion;
        options.onPresetReset?.();
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("dblclick", onDoubleClick);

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
                if (!state.reducedMotion && !isDisposed && !rafId) {
                    rafId = requestAnimationFrame(tick);
                }
            } else if (!nowVisible) {
                isVisible = false;
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = 0;
                }
                if (syncTimerId) {
                    window.clearTimeout(syncTimerId);
                    syncTimerId = 0;
                }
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
        setBook(book) {
            if (isDisposed || !book) return;
            buildBookMeshGroup(book);
            state.yawVelocity = 0;
            state.pitchVelocity = 0;
            state.spinImpulse = state.reducedMotion ? 0 : 0.48;
            state.switchScale = state.reducedMotion ? 1.0 : 0.94;
            applyScenePose(elapsed, 0.016);
            renderFrame();
        },
        setViewPreset(presetKey) {
            const preset = VIEW_PRESETS[presetKey] || VIEW_PRESETS.hero;
            state.activePreset = presetKey in VIEW_PRESETS ? presetKey : "hero";
            state.autoRotate = false;
            state.gentleSway = state.activePreset === "hero" && !state.reducedMotion;
            // Normalize yaw around closest revolution so transition is direct
            const twoPi = Math.PI * 2;
            const currentTurns = Math.round(state.targetYaw / twoPi) * twoPi;
            state.targetYaw = currentTurns + preset.yaw;
            state.targetPitch = preset.pitch;
            state.targetZoom = preset.zoom;
            if (state.reducedMotion) {
                applyScenePose(elapsed, 0.016);
                renderFrame();
            }
        },
        setAutoRotate(enabled) {
            state.autoRotate = Boolean(enabled) && !state.reducedMotion;
            state.gentleSway = !state.autoRotate && state.activePreset === "hero" && !state.reducedMotion;
        },
        setZoomDelta(delta) {
            state.targetZoom = Math.max(0.84, Math.min(1.26, state.targetZoom + delta));
            if (state.reducedMotion) {
                applyScenePose(elapsed, 0.016);
                renderFrame();
            }
        },
        setTheme(themeMode) {
            state.theme = themeMode === "dark" ? "dark" : "light";
            applyThemeMaterials();
            renderFrame();
        },
        destroy() {
            isDisposed = true;
            cancelAnimationFrame(rafId);
            cancelAnimationFrame(postMountSyncId);
            window.clearTimeout(syncTimerId);
            if (activeSync && rawGl) {
                rawGl.deleteSync(activeSync);
                activeSync = null;
            }
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            canvas.removeEventListener("pointerdown", onPointerDown);
            canvas.removeEventListener("pointermove", onPointerMove);
            canvas.removeEventListener("pointerup", onPointerUp);
            canvas.removeEventListener("pointercancel", onPointerUp);
            canvas.removeEventListener("dblclick", onDoubleClick);
            canvas.removeEventListener("webglcontextlost", handleContextLost);
            canvas.removeEventListener("webglcontextrestored", handleContextRestored);

            clearCurrentBookMesh();
            disposableGeometries.forEach((g) => g.dispose());
            disposableMaterials.forEach((m) => m.dispose());
            disposableTextures.forEach((t) => t.dispose());
            envTarget.dispose();
            renderer.dispose();

            if (canvas.parentNode === container) {
                container.removeChild(canvas);
            }
        },
    };
}
