import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ElectricalSimulationEngine } from '../core-js/engine/simulationEngine.js';
import {
  BOARD_LAYOUT,
  computeSafeViewportCamera,
  measureHudSafeInsets
} from '../workshop/boardLayout.js';
import {
  LAB_CIRCUIT_REGISTRY,
  LAB_COMMON_PROBES,
  getLabCircuitConfig
} from '../scene/labCircuitRegistry.js';
import { FINISH_PRESETS, BOARD_FINISH_PRESETS, createMaterialSystem } from '../scene/materials.js';
import {
  createScrewSystem,
  buildWallAndPanel,
  buildBreakerAndRcd,
  buildSwitches,
  buildJunctionBox,
  buildLamps
} from '../scene/hardwareBuilders.js';
import { createWiringManager } from '../scene/wiringManager.js';
import { batchStaticGroup } from '../scene/prefabs/geometryUtils.js';
import {
  createPrecisionGridFloor,
  applySmallPartShadowCulling,
  createOcclusionFader,
  createLabXrayController
} from '../scene/stageEffects.js';
import {
  createExplodedViewController,
  createPinLabelsController
} from '../scene/labStageFeatures.js';
import { createProtectionFlowchart } from './protectionFlowchart.js';
import {
  animatePanelTransition,
  applyDomTranslations,
  cycleLanguage,
  t as i18n
} from '../i18n/translations.js';
import { CURRICULUM_SECTIONS } from './curriculumData.js';
import { initBrandIntro } from './brandIntro.js';
import { initEduPortal } from '../edu/eduPortalController.js';
import { createWorkshopController } from '../workshop/workshopController.js';
import { getAllTpPresets } from '../workshop/tpPresets.js';
import {
  isSoundEnabled,
  playBlocked,
  playBreakerFlip,
  playFaultTrip,
  playRatchetTick,
  playSnapClip,
  setContinuityBeep,
  setSoundEnabled
} from './haptics.js';

function showError(msg) {
  const el = document.getElementById('error');
  if (el) {
    el.textContent = msg;
    el.style.display = 'flex';
  }
}

export async function startApp() {
  try {
    initBrandIntro();
    const isMobileTouch =
      Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) ||
      (navigator.maxTouchPoints ?? 0) > 0 ||
      Boolean(window.Capacitor?.isNativePlatform?.());
    const maxDpr = isMobileTouch ? 1.15 : 1.5;

    // Await critical technical fonts before synthesizing Canvas2D silkscreen/brand decals
    if (document.fonts?.load) {
      await Promise.race([
        Promise.all([
          document.fonts.load('700 40px Oswald'),
          document.fonts.load('700 40px "JetBrains Mono"')
        ]),
        new Promise((resolve) => setTimeout(resolve, 600))
      ]).catch(() => {});
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x181c20);

    const camera = new THREE.PerspectiveCamera(44, innerWidth / innerHeight, 10, 6000);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    let dprScale = 1.0;
    const applyRendererPixelRatio = () => {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr) * dprScale);
    };
    applyRendererPixelRatio();
    renderer.setSize(innerWidth, innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = isMobileTouch ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    document.body.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environmentIntensity = 0.85;
    roomEnv.dispose();
    pmrem.dispose();

    let lastShadowDirtyTs = 0;
    let renderDirtyUntil = performance.now() + 1000;
    const markRenderDirty = (holdMs = 450) => {
      const targetTs = performance.now() + holdMs;
      if (targetTs > renderDirtyUntil) renderDirtyUntil = targetTs;
    };
    document.addEventListener('click', () => markRenderDirty(400), { passive: true });
    document.addEventListener('input', () => markRenderDirty(400), { passive: true });
    const markShadowDirty = (throttleMs = 0) => {
      markRenderDirty(500);
      if (throttleMs > 0) {
        const now = performance.now();
        if (now - lastShadowDirtyTs < throttleMs) return;
        lastShadowDirtyTs = now;
      }
      renderer.shadowMap.needsUpdate = true;
    };

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 140;
    controls.maxDistance = 2600;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    controls.addEventListener('change', () => markRenderDirty(400));

    scene.add(new THREE.AmbientLight(0xffffff, 0.34));
    scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.44));
    const dirLight1 = new THREE.DirectionalLight(0xfffbf2, 0.92);
    dirLight1.position.set(165, 190, 115);
    dirLight1.castShadow = true;
    const shadowRes = isMobileTouch ? 512 : 1024;
    dirLight1.shadow.mapSize.set(shadowRes, shadowRes);
    dirLight1.shadow.camera.near = 10;
    dirLight1.shadow.camera.far = 950;
    dirLight1.shadow.camera.left = -420;
    dirLight1.shadow.camera.right = 420;
    dirLight1.shadow.camera.top = 500;
    dirLight1.shadow.camera.bottom = -450;
    dirLight1.shadow.bias = -0.0005;
    dirLight1.shadow.normalBias = 0.04;
    dirLight1.target.position.set(0, 68, -10);
    scene.add(dirLight1, dirLight1.target);
    const dirLight2 = new THREE.DirectionalLight(0xdbeafe, 0.36);
    dirLight2.position.set(-110, -70, -105);
    scene.add(dirLight2);

    const matSys = createMaterialSystem(renderer, { isMobile: isMobileTouch });
    const screwSys = createScrewSystem({ matSys });
    const { screws, screwHitTargets, addTerminalScrew, updateScrewTransform } = screwSys;

    // مجموعة المحور واللوحة لتدوير اللوحة حول منتصفها (BOARD_LAYOUT.board.rigCenter) وتمريرها عمودياً ككتلة واحدة
    const rigPivot = new THREE.Group();
    rigPivot.position.set(...BOARD_LAYOUT.board.rigCenter);
    rigPivot.rotation.order = 'YXZ';
    const rigScene = new THREE.Group();
    rigScene.position.set(...BOARD_LAYOUT.board.rigRootOffset);
    const workshopRigGroup = new THREE.Group();
    workshopRigGroup.visible = false;
    rigPivot.add(rigScene, workshopRigGroup);
    scene.add(rigPivot);

    const sec13CommonGroup = new THREE.Group();
    const circuit1Group = new THREE.Group();
    const circuit2Group = new THREE.Group();
    const circuit3Group = new THREE.Group();
    circuit2Group.visible = false;
    circuit3Group.visible = false;
    rigScene.add(sec13CommonGroup, circuit1Group, circuit2Group, circuit3Group);

    const {
      panelDoorGroup, workboardMeshes, controlHandleHits, rotationGuideCircle, setBoardVisible
    } = await buildWallAndPanel({ scene: rigScene, sec13CommonGroup, circuit2Group, circuit3Group, matSys });

    const labelInputEl = document.getElementById('labelInput');
    const breakerSys = await buildBreakerAndRcd({
      scene: rigScene,
      matSys,
      addTerminalScrew,
      initialLabel: labelInputEl.value
    });
    const {
      breakerGroup, leverGroup, lowerDecal, renderLowerCanvas, mcbInternals,
      rcdGroup, rcdLeverPivot, rcdTestGroup, rcdInternals, screwdriverGroup, PARK_POS, PARK_QUAT
    } = breakerSys;

    labelInputEl.addEventListener('input', (e) => {
      renderLowerCanvas(e.target.value);
      lowerDecal.tex.needsUpdate = true;
    });

    const switchesSys = buildSwitches({ circuit1Group, circuit2Group, circuit3Group, matSys, addTerminalScrew });
    const {
      wallSwitchGroup, rockerGroup, rockerIndicatorMat,
      wallDoubleSwitchGroup, dblRocker1Group, dblRocker2Group, dblInd1Mat, dblInd2Mat,
      vv1Group, vv1RockerGroup, vv1IndMat, vv2Group, vv2RockerGroup, vv2IndMat,
      drawSwitchLogoCanvas, swLogoTex
    } = switchesSys;

    // تشطيبات قاطعة الإنارة بخامات Modelec الحقيقية
    const finishRow = document.getElementById('finishRow');
    const finishChips = new Map();
    const loadedFinishTex = new Map([['Modelec Matt White.jpg', matSys.texWhiteExt]]);

    function applySwitchFinish(preset) {
      let tex = loadedFinishTex.get(preset.file);
      if (!tex) {
        tex = matSys.loadModelecTex(preset.file, 0.015, true);
        loadedFinishTex.set(preset.file, tex);
      }
      [matSys.plateWhiteMat, matSys.rockerWhiteMat].forEach((m) => {
        m.map = tex;
        m.bumpMap = tex;
        m.color.setHex(preset.color);
        m.metalness = preset.metal;
        m.roughness = preset.rough;
        if ('clearcoat' in m) m.clearcoat = preset.metal > 0.5 ? 0.06 : 0.20;
        m.needsUpdate = true;
      });
      matSys.innerShadowMat.color.setHex(preset.shadow);
      drawSwitchLogoCanvas(preset.logo);
      swLogoTex.needsUpdate = true;
      finishChips.forEach((btn, id) => btn.classList.toggle('active', id === preset.id));
    }

    FINISH_PRESETS.forEach((preset, idx) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'finish-chip' + (idx === 0 ? ' active' : '');
      chip.textContent = preset.label;
      chip.addEventListener('click', () => applySwitchFinish(preset));
      finishRow.appendChild(chip);
      finishChips.set(preset.id, chip);
    });

    // تشطيبات وألوان لوحة العمل (مع الحفظ المحلي منقول من expogl)
    const BOARD_FINISH_KEY = 'eleclab_board_finish';
    let currentBoardFinish = (() => {
      try {
        const saved = localStorage.getItem(BOARD_FINISH_KEY);
        if (saved && BOARD_FINISH_PRESETS.some((p) => p.id === saved)) return saved;
      } catch (_) {}
      return 'dark_black';
    })();
    const boardFinishRow = document.getElementById('boardFinishRow');
    const boardFinishChips = new Map();
    function applyBoardFinishPreset(finishId) {
      currentBoardFinish = finishId;
      matSys.setBoardFinish(finishId);
      try { localStorage.setItem(BOARD_FINISH_KEY, finishId); } catch (_) {}
      boardFinishChips.forEach((btn, id) => btn.classList.toggle('active', id === finishId));
      markRenderDirty(300);
    }
    if (boardFinishRow) {
      BOARD_FINISH_PRESETS.forEach((preset) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'finish-chip' + (preset.id === currentBoardFinish ? ' active' : '');
        chip.textContent = preset.label;
        chip.addEventListener('click', () => {
          applyBoardFinishPreset(preset.id);
          playSnapClip();
        });
        boardFinishRow.appendChild(chip);
        boardFinishChips.set(preset.id, chip);
      });
    }
    if (currentBoardFinish !== 'dark_black') {
      matSys.setBoardFinish(currentBoardFinish);
    }

    const jboxSys = buildJunctionBox({ scene: rigScene, coordRoot: rigScene, matSys });
    const {
      junctionBoxGroup, junctionBoxSec2Group, junctionBoxSec3Group,
      jbSec1Group, jBoxLidGroup, jBoxLid2Group, jBoxLid3Group, jbHitMesh, jb2HitMesh, jb3HitMesh,
      wagoL, wagoN, wagoR_s1, wagoL_s2, wagoN_s2, wagoR1_s2, wagoR2_s2,
      wagoL_s3, wagoN_s3, wagoRet_s3, wagoNav1_s3, wagoNav2_s3,
      wagoInstances, wagoHitTargets
    } = jboxSys;

    const { lampSingle, lampDbl1, lampDbl2, lampVv } = buildLamps({ circuit1Group, circuit2Group, circuit3Group, matSys, addTerminalScrew });

    const wiringMgr = createWiringManager({ scene: rigScene, sec13CommonGroup, circuit1Group, circuit2Group, circuit3Group, matSys });
    wiringMgr.setupAllConduitsAndWires({
      wagoL, wagoN, wagoR_s1, wagoL_s2, wagoN_s2, wagoR1_s2, wagoR2_s2,
      wagoL_s3, wagoN_s3, wagoRet_s3, wagoNav1_s3, wagoNav2_s3,
      lampSingle, lampDbl1, lampDbl2, lampVv
    });

    // تفعيل الظلال الواقعية مع قص ظلال القطع الصغيرة (r < 7.5mm) + شبكة fwidth الدقيقة وتلاشي العوائق
    applySmallPartShadowCulling(scene, { minRadiusMm: 7.5, isMobile: isMobileTouch });

    const precisionGridFloor = createPrecisionGridFloor({
      y: -275,
      minorStepMm: 50,
      majorEvery: 4,
      fadeRadiusMm: 1450
    });
    scene.add(precisionGridFloor.mesh);

    const occlusionFader = createOcclusionFader({ camera, fadedOpacity: 0.22 });
    occlusionFader.registerTarget(panelDoorGroup, 'panelDoor');

    const explodeCtrl = createExplodedViewController([
      { obj: panelDoorGroup, dx: 118 },
      { obj: rcdGroup, dx: 56 },
      { obj: breakerGroup, dx: 48 },
      { obj: jBoxLidGroup, dx: 44 },
      { obj: jBoxLid2Group, dx: 44 },
      { obj: jBoxLid3Group, dx: 44 },
      { obj: wallSwitchGroup, dx: 42 },
      { obj: wallDoubleSwitchGroup, dx: 42 },
      { obj: vv1Group, dx: 42 },
      { obj: vv2Group, dx: 42 }
    ]);

    const pinLabels = createPinLabelsController({ parentRoot: rigScene });

    const labXrayCtrl = createLabXrayController({
      enclosureRoots: [
        breakerGroup, rcdGroup,
        wallSwitchGroup, wallDoubleSwitchGroup, vv1Group, vv2Group,
        junctionBoxGroup, junctionBoxSec2Group, junctionBoxSec3Group, jbSec1Group
      ],
      internalGroups: [mcbInternals?.group, rcdInternals?.group],
      ghostOpacity: 0.22
    });

    const staticExcludes = new Set([
      ...(workboardMeshes || []),
      panelDoorGroup, breakerGroup, rcdGroup, leverGroup, rcdLeverPivot, rcdTestGroup,
      wallSwitchGroup, wallDoubleSwitchGroup, vv1Group, vv2Group,
      rockerGroup, dblRocker1Group, dblRocker2Group, vv1RockerGroup, vv2RockerGroup,
      jBoxLidGroup, jBoxLid2Group, jBoxLid3Group,
      jbHitMesh, jb2HitMesh, jb3HitMesh,
      rotationGuideCircle, screwdriverGroup, lowerDecal?.mesh,
      ...controlHandleHits,
      ...screws.map((s) => s.mountGroup),
      ...wagoInstances.map((w) => w.wg),
      ...wagoHitTargets,
      ...screwHitTargets
    ].filter(Boolean));
    const sectionRoots = [
      sec13CommonGroup, circuit1Group, circuit2Group, circuit3Group,
      junctionBoxGroup, junctionBoxSec2Group, junctionBoxSec3Group, jbSec1Group
    ].filter(Boolean);
    sectionRoots.forEach((grp) => batchStaticGroup(grp, staticExcludes, true));
    wagoInstances.forEach((w) => {
      batchStaticGroup(w.wg, new Set([w.hitMesh]), true);
    });
    const rigExcludes = new Set([
      ...staticExcludes,
      ...sectionRoots
    ]);
    batchStaticGroup(rigScene, rigExcludes, false);
    markShadowDirty(0);

    // مناطق التركيز والكاميرا التلقائية المتكيفة مع شاشات الهاتف العمودية والأفقية
    const SCENE_TARGET = new THREE.Vector3(0, 68, -2);
    const CAM_DIR = new THREE.Vector3(0.95, 0.08, 0.22).normalize();
    let activeSectionId = 1;
    let currentFocusZone = 'all';
    let userOrbited = false;
    let camAnimActive = false;
    const camAnimTarget = new THREE.Vector3();
    const camAnimPos = new THREE.Vector3();
    const labDragStartCamPos = new THREE.Vector3();
    const labDragStartTarget = new THREE.Vector3();
    controls.addEventListener('start', () => {
      camAnimActive = false;
      labDragStartCamPos.copy(camera.position);
      labDragStartTarget.copy(controls.target);
    });
    controls.addEventListener('end', () => {
      if (camAnimActive || document.body.classList.contains('workshop-active')) return;
      if (camera.position.distanceTo(labDragStartCamPos) > 10 || controls.target.distanceTo(labDragStartTarget) > 6) {
        userOrbited = true;
      }
    });

    const focusChips = [...document.querySelectorAll('.focus-chip')];
    function setFocusZone(zone, secId = activeSectionId, immediate = false, { preserveOrbit = false } = {}) {
      currentFocusZone = zone;
      if (!preserveOrbit) userOrbited = false;
      const vw = renderer.domElement.clientWidth || innerWidth || 1280;
      const vh = renderer.domElement.clientHeight || innerHeight || 800;
      const isPortrait = camera.aspect < 0.78;
      const isMobileLand = isMobileTouch && camera.aspect > 1.25 && innerHeight < 560;
      const pad = isMobileLand ? 1.32 : isPortrait ? 1.08 : 1.04;
      const cfg = getLabCircuitConfig(secId);
      const framing = cfg.getFocusFraming(zone, isMobileLand);
      const insets = measureHudSafeInsets({ workshopActive: false, viewportW: vw, viewportH: vh });
      const framed = computeSafeViewportCamera(framing, {
        vFovDeg: camera.fov,
        aspect: camera.aspect,
        viewportW: vw,
        viewportH: vh,
        ...insets,
        pad,
        camDir: [CAM_DIR.x, CAM_DIR.y, CAM_DIR.z]
      });
      camAnimTarget.set(...framed.target);
      camAnimPos.set(...framed.position);
      focusChips.forEach((btn) => btn.classList.toggle('active', btn.dataset.zone === zone));
      if (immediate) {
        camAnimActive = false;
        controls.target.copy(camAnimTarget);
        camera.position.copy(camAnimPos);
        controls.update();
        markRenderDirty(350);
      } else {
        camAnimActive = true;
        markRenderDirty(800);
      }
    }

    let boardHidden = false;
    let isRearFlipped = false;
    let targetBoardFlipY = 0;
    let screwNoticeText = '';
    let screwNoticeUntil = 0;

    function resetRigTransform() {
      endBoardDrag();
      isRearFlipped = false;
      targetBoardFlipY = 0;
      rigPivot.rotation.set(0, 0, 0);
      rigPivot.position.set(...BOARD_LAYOUT.board.rigCenter);
      const rBtn = document.getElementById('rearViewBtn');
      if (rBtn) {
        rBtn.textContent = '🔄 تدوير اللوحة للخلف (180°)';
        rBtn.classList.remove('active');
      }
      refreshScrewUI();
      markShadowDirty();
    }

    const fitCameraToScene = (secId = 1) => setFocusZone('all', secId, true);
    fitCameraToScene(1);
    document.getElementById('resetCamBtn').addEventListener('click', () => {
      if (workshopCtrl?.isActive()) return;
      resetRigTransform();
      setFocusZone('all', activeSectionId, false);
    });
    focusChips.forEach((btn) => {
      btn.addEventListener('click', () => {
        resetRigTransform();
        setFocusZone(btn.dataset.zone, activeSectionId, false);
      });
    });

    const drawer = document.getElementById('drawer');
    const drawerToggleBtn = document.getElementById('drawerToggleBtn');
    const bottomDockEl = document.getElementById('bottomDock');
    const syncDockPanelClass = () => {
      if (!bottomDockEl) return;
      const hasDrawer = drawer.classList.contains('open');
      const hasAsm = Boolean(assemblyBarEl && assemblyBarEl.style.display && assemblyBarEl.style.display !== 'none');
      bottomDockEl.classList.toggle('has-open-panel', hasDrawer || hasAsm);
      bottomDockEl.classList.toggle('has-asm-panel', hasAsm);
    };
    const setLabDrawerOpen = (nextOpen) => {
      const open = Boolean(nextOpen);
      if (open && innerWidth < 860 && typeof protectionFlowchart !== 'undefined' && protectionFlowchart.isOpen()) {
        protectionFlowchart.setOpen(false);
        flowChartBtnEl?.classList.remove('active');
        flowChartBtnEl?.setAttribute('aria-pressed', 'false');
        flowChartBtnEl?.setAttribute('aria-checked', 'false');
        syncTopMoreIndicator?.();
      }
      drawer.classList.toggle('open', open);
      drawerToggleBtn.classList.toggle('active', open);
      drawerToggleBtn.textContent = i18n(open ? 'ui.tools_close' : 'ui.tools_open');
      syncDockPanelClass();
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
          if (!userOrbited && !document.body.classList.contains('workshop-active')) {
            setFocusZone(currentFocusZone, activeSectionId, false, { preserveOrbit: true });
          }
        });
      }
    };
    drawerToggleBtn.addEventListener('click', () => {
      setLabDrawerOpen(!drawer.classList.contains('open'));
    });

    // نظام المفك المتحرك وأزرار البراغي (مع التحقق الفيزيائي من إمكانية الوصول الخلفي)
    const screwGrid = document.getElementById('screwGrid');
    const screwButtons = new Map();
    const getActiveScrews = () => screws.filter((s) => s.circuitGroup === 0 || s.circuitGroup === activeSectionId);

    const _accWorldPos = new THREE.Vector3();
    const _accWorldQuat = new THREE.Quaternion();
    const _accFwdWorld = new THREE.Vector3();
    const _accCamDir = new THREE.Vector3();

    function getScrewAccessStatus(s) {
      s.spinGroup.updateWorldMatrix(true, false);
      s.spinGroup.getWorldPosition(_accWorldPos);
      s.spinGroup.getWorldQuaternion(_accWorldQuat);
      _accFwdWorld.set(1, 0, 0).applyQuaternion(_accWorldQuat).normalize();
      _accCamDir.subVectors(camera.position, _accWorldPos).normalize();
      const facingCamera = _accCamDir.dot(_accFwdWorld) > 0.15;
      if (s.kind === 'switch' || s.kind === 'lamp') {
        if (!boardHidden) return { ok: false, reason: 'NEED_HIDE_BOARD' };
        if (!facingCamera) return { ok: false, reason: 'NEED_REAR_ROTATE' };
        return { ok: true, reason: 'OK' };
      }
      if (!facingCamera) return { ok: false, reason: 'NEED_FRONT_VIEW' };
      return { ok: true, reason: 'OK' };
    }

    function showScrewBlockedNotice(reason) {
      if (reason === 'NEED_HIDE_BOARD') {
        screwNoticeText = 'للوصول إلى البراغي الخلفية: أخفِ لوحة العمل ثم أدر اللوحة للخلف 180° 🔧';
      } else if (reason === 'NEED_REAR_ROTATE') {
        screwNoticeText = 'أدر القطعة/اللوحة للخلف (180°) لكي يتدخل المفك في هذا البرغي 🔄';
      } else {
        screwNoticeText = 'أعد تدوير اللوحة للأمام (0°) للوصول إلى براغي القاطع الأمامية 🔄';
      }
      screwNoticeUntil = performance.now() + 3400;
      dismissedLabAlertKey = '';
      renderLabSafetyAlert(screwNoticeText, 'visible warn', `screw:${screwNoticeText}`);
    }

    function refreshScrewUI() {
      getActiveScrews().forEach((s) => {
        const btn = screwButtons.get(s.id);
        if (!btn) return;
        const badge = btn.querySelector('.screw-badge');
        const isTight = s.tightness >= 0.5;
        const acc = getScrewAccessStatus(s);
        badge.className = 'screw-badge ' + (isTight ? 'tight' : 'loose');
        badge.textContent = (acc.ok ? '' : '🔒 ') + (isTight ? 'مشدود ✓' : 'مفكوك ○');
        btn.style.opacity = acc.ok ? '1' : '0.68';
        btn.title = acc.ok ? '' : (acc.reason === 'NEED_HIDE_BOARD'
          ? 'أخفِ لوحة العمل وأدرها للخلف للوصول للبرغي'
          : 'أدر اللوحة للجهة المقابلة للوصول للبرغي');
      });
    }

    const screwQueue = [];
    let activeTask = null;
    const smooth = (t) => t * t * (3 - 2 * t);
    const _tmpPos = new THREE.Vector3();
    const _tmpQuat = new THREE.Quaternion();
    const _tmpFwd = new THREE.Vector3();

    function enqueueScrew(screw, targetTightness, { silent = false } = {}) {
      const acc = getScrewAccessStatus(screw);
      if (!acc.ok) {
        if (!silent) showScrewBlockedNotice(acc.reason);
        return false;
      }
      for (let i = screwQueue.length - 1; i >= 0; i--) {
        if (screwQueue[i].screw === screw) screwQueue.splice(i, 1);
      }
      screwQueue.push({ screw, targetTightness });
      return true;
    }

    const _tmpInvRigQuat = new THREE.Quaternion();
    function getScrewWorldPose(s) {
      s.spinGroup.updateWorldMatrix(true, false);
      rigScene.updateWorldMatrix(true, false);
      s.spinGroup.getWorldPosition(_tmpPos);
      rigScene.worldToLocal(_tmpPos);
      s.spinGroup.getWorldQuaternion(_tmpQuat);
      rigPivot.getWorldQuaternion(_tmpInvRigQuat).invert();
      _tmpQuat.premultiply(_tmpInvRigQuat);
      _tmpFwd.set(1, 0, 0).applyQuaternion(_tmpQuat).normalize();
      return {
        pos: _tmpPos.clone(),
        quat: _tmpQuat.clone(),
        hoverPos: _tmpPos.clone().addScaledVector(_tmpFwd, 9.0),
        engagedPos: _tmpPos.clone().addScaledVector(_tmpFwd, 0.62)
      };
    }

    function startNextTask() {
      if (screwQueue.length === 0) return;
      const { screw, targetTightness } = screwQueue.shift();
      const pose = getScrewWorldPose(screw);
      screwdriverGroup.visible = true;
      activeTask = {
        screw, targetTightness, startTightness: screw.tightness,
        phase: 'approach', elapsed: 0,
        fromPos: screwdriverGroup.position.clone(),
        fromQuat: screwdriverGroup.quaternion.clone(),
        alignQuat: pose.quat
      };
    }

    function rebuildScrewButtons() {
      screwGrid.innerHTML = '';
      screwButtons.clear();
      getActiveScrews().forEach((s) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'screw-btn';
        btn.innerHTML = `<span>${s.label}</span><span class="screw-badge"></span>`;
        btn.addEventListener('click', () => enqueueScrew(s, s.tightness >= 0.5 ? 0 : 1));
        screwGrid.appendChild(btn);
        screwButtons.set(s.id, btn);
      });
      refreshScrewUI();
    }
    rebuildScrewButtons();

    document.getElementById('tightenAllBtn').addEventListener('click', () => {
      let queued = 0;
      let blockedReason = null;
      getActiveScrews().forEach((s) => {
        if (s.tightness < 0.99) {
          const acc = getScrewAccessStatus(s);
          if (acc.ok) { enqueueScrew(s, 1, { silent: true }); queued++; }
          else if (!blockedReason) blockedReason = acc.reason;
        }
      });
      if (queued === 0 && blockedReason) showScrewBlockedNotice(blockedReason);
    });
    document.getElementById('loosenAllBtn').addEventListener('click', () => {
      let queued = 0;
      let blockedReason = null;
      getActiveScrews().forEach((s) => {
        if (s.tightness > 0.01) {
          const acc = getScrewAccessStatus(s);
          if (acc.ok) { enqueueScrew(s, 0, { silent: true }); queued++; }
          else if (!blockedReason) blockedReason = acc.reason;
        }
      });
      if (queued === 0 && blockedReason) showScrewBlockedNotice(blockedReason);
    });

    function stepScrewdriver(dt) {
      if (!activeTask && screwQueue.length > 0) startNextTask();
      if (!activeTask) return;

      const t = activeTask;
      const s = t.screw;
      t.elapsed += dt;

      if (t.phase === 'approach') {
        const p = Math.min(1, t.elapsed / 0.32);
        const k = smooth(p);
        const pose = getScrewWorldPose(s);
        screwdriverGroup.position.lerpVectors(t.fromPos, pose.hoverPos, k);
        screwdriverGroup.quaternion.slerpQuaternions(t.fromQuat, t.alignQuat, k);
        if (p >= 1) { t.phase = 'insert'; t.elapsed = 0; t.fromPos = screwdriverGroup.position.clone(); }
      } else if (t.phase === 'insert') {
        const p = Math.min(1, t.elapsed / 0.18);
        const pose = getScrewWorldPose(s);
        screwdriverGroup.position.lerpVectors(t.fromPos, pose.engagedPos, smooth(p));
        screwdriverGroup.quaternion.copy(pose.quat);
        if (p >= 1) { t.phase = 'turn'; t.elapsed = 0; }
      } else if (t.phase === 'turn') {
        const p = Math.min(1, t.elapsed / 0.68);
        s.tightness = t.startTightness + (t.targetTightness - t.startTightness) * smooth(p);
        updateScrewTransform(s);
        const pose = getScrewWorldPose(s);
        screwdriverGroup.position.copy(pose.engagedPos);
        screwdriverGroup.quaternion.copy(pose.quat);
        if (p >= 1) {
          refreshScrewUI();
          updateElectricalCircuit();
          t.phase = 'retract'; t.elapsed = 0; t.fromPos = screwdriverGroup.position.clone();
        }
      } else if (t.phase === 'retract') {
        const p = Math.min(1, t.elapsed / 0.18);
        const pose = getScrewWorldPose(s);
        screwdriverGroup.position.lerpVectors(t.fromPos, pose.hoverPos, smooth(p));
        if (p >= 1) {
          if (screwQueue.length > 0) {
            activeTask = null;
            startNextTask();
          } else {
            t.phase = 'park'; t.elapsed = 0;
            t.fromPos = screwdriverGroup.position.clone();
            t.fromQuat = screwdriverGroup.quaternion.clone();
          }
        }
      } else if (t.phase === 'park') {
        const p = Math.min(1, t.elapsed / 0.34);
        const k = smooth(p);
        screwdriverGroup.position.lerpVectors(t.fromPos, PARK_POS, k);
        screwdriverGroup.quaternion.slerpQuaternions(t.fromQuat, PARK_QUAT, k);
        if (p >= 1) {
          screwdriverGroup.visible = false;
          activeTask = null;
        }
      }
    }

    // الملتيمتر الرقمي ومحرك المحاكاة MNA
    const lampStatusEl = document.getElementById('lampStatus');
    const mnaReadoutEl = document.getElementById('mnaReadout');
    const safetyAlertPillEl = document.getElementById('safetyAlertPill');
    const boxLidBtn = document.getElementById('boxLidBtn');
    const panelDoorBtn = document.getElementById('panelDoorBtn');

    let boxLidOpen = false;
    let targetLidAngle = 0;
    let panelDoorOpen = true;
    let targetPanelDoorAngle = 0;
    let rcdOn = true;
    let targetRcdAngle = 0;
    let rcdTestPress = 0;
    let isOn = true;
    let targetAngle = 0;
    let wallSwitchOn = true;
    let targetSwitchTilt = 0.11;
    let wallSwitch2On = true;
    let targetSwitch2Tilt = 0.11;
    let looseThermalDemo = false;
    let lastMnaSnapshot = null;
    let flowEnabled = true;

    let mnaEngine = new ElectricalSimulationEngine(getLabCircuitConfig(1).createCircuit());

    const rcdBtn = document.getElementById('rcdBtn');
    const rcdText = document.getElementById('rcdText');
    const toggleBtn = document.getElementById('toggleBtn');
    const statusText = document.getElementById('statusText');
    const bottomBarEl = document.getElementById('bottomBar');
    const wallSwitchBtn = document.getElementById('wallSwitchBtn');
    const wallSwitchText = document.getElementById('wallSwitchText');
    const wallSwitch2Btn = document.getElementById('wallSwitch2Btn');
    const wallSwitch2Text = document.getElementById('wallSwitch2Text');
    const faultLooseBtn = document.getElementById('faultLooseBtn');

    const brightnessRangeEl = document.getElementById('brightnessRange');
    const brightnessValEl = document.getElementById('brightnessVal');
    let lampBrightnessMult = brightnessRangeEl ? Number(brightnessRangeEl.value) / 100 : 1.4;
    if (brightnessRangeEl) {
      brightnessRangeEl.addEventListener('input', () => {
        const pct = Math.max(25, Math.min(200, Number(brightnessRangeEl.value) || 100));
        lampBrightnessMult = pct / 100;
        if (brightnessValEl) brightnessValEl.textContent = `${pct}%`;
        if (lastMnaSnapshot) applyMnaSnapshotToView(lastMnaSnapshot);
      });
    }

    const flowBtn = document.getElementById('flowBtn');
    flowBtn.addEventListener('click', () => {
      flowEnabled = !flowEnabled;
      flowBtn.classList.toggle('flow-on', flowEnabled);
      if (!flowEnabled) wiringMgr.clearBeads();
    });

    const meterBtn = document.getElementById('meterBtn');
    const meterCardEl = document.getElementById('meterCard');
    const meterLcdEl = document.getElementById('meterLcd');
    const meterPairLabelEl = document.getElementById('meterPairLabel');
    const meterHintEl = document.getElementById('meterHint');
    let meterMode = false;
    let probeSelA = null;
    let probeSelB = null;
    const probeMarkers = [];

    const meterGroupCommon = new THREE.Group(); meterGroupCommon.visible = false; rigScene.add(meterGroupCommon);
    const meterGroups = {
      meterGroup1: new THREE.Group(),
      meterGroup2: new THREE.Group(),
      meterGroup3: new THREE.Group()
    };
    const { meterGroup1, meterGroup2, meterGroup3 } = meterGroups;
    meterGroup1.visible = false; circuit1Group.add(meterGroup1);
    meterGroup2.visible = false; circuit2Group.add(meterGroup2);
    meterGroup3.visible = false; circuit3Group.add(meterGroup3);

    function addProbePoint(group, secGroup, nodeId, label, pos) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(3.0, 14, 12), mat);
      mesh.position.set(...pos);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(5.5, 10, 8), matSys.hitMat);
      mesh.add(hit);
      group.add(mesh);
      const p = { secGroup, nodeId, label, mesh, hit, mat };
      hit.userData.probe = p;
      probeMarkers.push(p);
    }

    LAB_COMMON_PROBES.forEach((p) => addProbePoint(meterGroupCommon, 0, p.nodeId, p.label, p.pos));
    Object.values(LAB_CIRCUIT_REGISTRY).forEach((cfg) => {
      const targetGroup = meterGroups[cfg.meterGroupKey];
      if (!targetGroup) return;
      cfg.probes.forEach((p) => addProbePoint(targetGroup, cfg.id, p.nodeId, p.label, p.pos));
    });

    function refreshProbeColors() {
      probeMarkers.forEach((p) => {
        if (p === probeSelA) p.mat.color.setHex(0xef4444);
        else if (p === probeSelB) p.mat.color.setHex(0x1f2937);
        else p.mat.color.setHex(0xfacc15);
      });
    }

    function updateMeterDisplay(circuit) {
      if (!meterMode) return;
      meterGroupCommon.visible = true;
      meterGroup1.visible = activeSectionId === 1;
      meterGroup2.visible = activeSectionId === 2;
      meterGroup3.visible = activeSectionId === 3;
      if (!circuit || !probeSelA) {
        setContinuityBeep(false);
        meterPairLabelEl.textContent = 'فاحص الجهد الرقمي — المس أي نقطة صفراء';
        meterLcdEl.textContent = '--- V AC';
        meterHintEl.textContent = 'النقطة الأولى = المجس الأحمر، الثانية = الأسود';
        return;
      }
      const vA = circuit.nodes[probeSelA.nodeId]?.voltage ?? 0;
      if (probeSelB) {
        const vB = circuit.nodes[probeSelB.nodeId]?.voltage ?? 0;
        const diff = Math.abs(vA - vB);
        setContinuityBeep(diff >= 50, diff >= 200 ? 2300 : 1850);
        meterPairLabelEl.textContent = `${probeSelA.label} ↔ ${probeSelB.label}`;
        meterLcdEl.textContent = `${diff.toFixed(1)} V AC`;
        meterHintEl.textContent = diff >= 50 ? '⚠ جهد فعّال حاضر (تحت التوتر)' : '✓ لا يوجد فرق جهد خطر';
      } else {
        setContinuityBeep(Math.abs(vA) >= 50, 2100);
        meterPairLabelEl.textContent = `${probeSelA.label} نسبة إلى الأرضي N`;
        meterLcdEl.textContent = `${Math.abs(vA).toFixed(1)} V AC`;
        meterHintEl.textContent = 'اختر نقطة ثانية لقياس الفرق أو أعد النقر للتصفير';
      }
    }

    meterBtn.addEventListener('click', () => {
      if (workshopCtrl.isActive()) {
        const wsOn = workshopCtrl.toggleMeterMode();
        meterBtn.classList.toggle('active', wsOn);
        return;
      }
      meterMode = !meterMode;
      meterBtn.classList.toggle('active', meterMode);
      meterCardEl.classList.toggle('visible', meterMode);
      meterGroupCommon.visible = meterMode;
      meterGroup1.visible = meterMode && activeSectionId === 1;
      meterGroup2.visible = meterMode && activeSectionId === 2;
      meterGroup3.visible = meterMode && activeSectionId === 3;
      if (!meterMode) {
        setContinuityBeep(false);
        probeSelA = null;
        probeSelB = null;
        refreshProbeColors();
      } else if (lastMnaSnapshot) {
        updateMeterDisplay(lastMnaSnapshot.circuit);
      }
    });

    function syncEngineInputs() {
      const circuit = mnaEngine.getCircuit();
      const rcd = circuit.rcds.rcd_main;
      const mcb = circuit.mcbs.mcb_main;
      if (rcd && rcd.state !== (rcdOn ? 'CLOSED' : 'OPEN')) {
        if (rcdOn || rcd.state !== 'TRIPPED') mnaEngine.setRcdClosed('rcd_main', rcdOn);
      }
      if (mcb && mcb.state !== (isOn ? 'CLOSED' : 'OPEN')) {
        if (isOn || mcb.state !== 'TRIPPED') mnaEngine.setMcbClosed('mcb_main', isOn);
      }

      const cfg = getLabCircuitConfig(activeSectionId);
      cfg.applySwitchInputs(mnaEngine, { wallSwitchOn, wallSwitch2On });

      let anyBreakerScrewOpen = false;
      const openTerms = new Set();
      const hotId = cfg.hotScrewTermId ?? 'swL';
      getActiveScrews().forEach((s) => {
        const effTightness = looseThermalDemo && s.termId === hotId ? 0.2 : s.tightness;
        mnaEngine.setTerminalTightness(s.termId, effTightness, false);
        if (s.tightness <= 0.02) {
          openTerms.add(s.termId);
          if (s.kind === 'breaker') anyBreakerScrewOpen = true;
        }
      });

      cfg.applyFaultAndScrewMap({
        circuit,
        openTerms,
        anyBreakerScrewOpen,
        openWagos: {
          nav1: Boolean(wagoNav1_s3?.leverStates?.some(Boolean)),
          nav2: Boolean(wagoNav2_s3?.leverStates?.some(Boolean))
        },
        looseThermalDemo
      });
    }

    let lastLabAlertKey = '';
    let dismissedLabAlertKey = '';
    function renderLabSafetyAlert(text, cssClass, alertKey) {
      if (!safetyAlertPillEl) return;
      if (!text || alertKey === dismissedLabAlertKey) {
        if (lastLabAlertKey) {
          lastLabAlertKey = '';
          safetyAlertPillEl.className = '';
          safetyAlertPillEl.textContent = '';
        }
        return;
      }
      if (alertKey === lastLabAlertKey && safetyAlertPillEl.className === cssClass) return;
      lastLabAlertKey = alertKey;
      safetyAlertPillEl.className = cssClass;
      safetyAlertPillEl.innerHTML = '';
      const head = document.createElement('div');
      head.className = 'alert-head-row';
      const span = document.createElement('span');
      span.textContent = text;
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'alert-close-btn';
      closeBtn.setAttribute('aria-label', i18n('alert.close_aria'));
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        dismissedLabAlertKey = alertKey;
        lastLabAlertKey = '';
        safetyAlertPillEl.className = '';
        safetyAlertPillEl.textContent = '';
      });
      head.append(span, closeBtn);
      safetyAlertPillEl.appendChild(head);
    }

    let simSteady = false;

    function applyMnaSnapshotToView(snap) {
      const circuit = snap.circuit;
      const mcb = circuit.mcbs.mcb_main;
      const rcd = circuit.rcds.rcd_main;

      if (rcd && rcd.state === 'TRIPPED' && rcdOn) {
        mnaEngine.setFaultBridgeActive('br_fault_leakage', false);
        rcdOn = false; targetRcdAngle = -Math.PI / 2;
        rcdBtn.className = 'dock-btn off'; rcdText.textContent = i18n('ui.rcd_trip');
        playFaultTrip();
      }
      if (mcb && mcb.state === 'TRIPPED' && isOn) {
        mnaEngine.setFaultBridgeActive('br_fault_short', false);
        isOn = false; targetAngle = -Math.PI / 2;
        toggleBtn.className = 'dock-btn off'; statusText.textContent = i18n('ui.mcb_trip');
        playFaultTrip();
      }

      const activeScrews = getActiveScrews();
      const allBreakerScrewsTight = activeScrews.filter((s) => s.kind === 'breaker').every((s) => s.tightness >= 0.5);
      const allSwitchScrewsTight = activeScrews.filter((s) => s.kind === 'switch').every((s) => s.tightness >= 0.5);
      const allLampScrewsTight = activeScrews.filter((s) => s.kind === 'lamp').every((s) => s.tightness >= 0.5);

      const cfg = getLabCircuitConfig(activeSectionId);
      const { lampLit, lampV, totalI, totalW, statusText: nextStatusText } = cfg.readDisplayState({
        circuit,
        snap,
        wallSwitchOn,
        rcdOn,
        isOn,
        allBreakerScrewsTight,
        allSwitchScrewsTight,
        allLampScrewsTight,
        lampBrightnessMult,
        lamps: { lampSingle, lampDbl1, lampDbl2, lampVv }
      });
      lampStatusEl.className = lampLit ? 'lit' : 'unlit';
      lampStatusEl.textContent = nextStatusText;

      if (!snap.isConverged) {
        mnaReadoutEl.className = 'danger';
        mnaReadoutEl.textContent = 'MNA: غير متقارب (NaN Guard)';
        return;
      }
      const terms = Object.values(circuit.terminals);
      const maxTemp = terms.reduce((m, t) => Math.max(m, t.temperatureC), circuit.ambientTempC);
      const maxR = terms.reduce((m, t) => Math.max(m, t.contactResistance), 0.01);

      mnaReadoutEl.textContent = `${lampV.toFixed(1)}V • ${totalI.toFixed(2)}A • ${totalW.toFixed(0)}W • R ${maxR.toFixed(2)}Ω • ${maxTemp.toFixed(1)}°C`;
      if (maxTemp >= 120 || snap.activeEvents.some((e) => e.severity === 'CRITICAL' || e.severity === 'TRIP')) {
        mnaReadoutEl.className = 'danger';
      } else if (maxTemp >= 70 || snap.activeEvents.length > 0) {
        mnaReadoutEl.className = 'warn';
      } else {
        mnaReadoutEl.className = '';
      }

      const ptTrace = wiringMgr.analyzePointTrace(circuit);
      if (snap.activeEvents.length > 0) {
        const topEvt = snap.activeEvents[0];
        const css = 'visible' + (topEvt.severity === 'WARNING' ? ' warn' : '');
        renderLabSafetyAlert(topEvt.message, css, `evt:${topEvt.code || topEvt.message}`);
      } else if (ptTrace.spatialShorts.length > 0) {
        const sc = ptTrace.spatialShorts[0];
        const msg = `تتبع نقطي: تلامس/قصر (${sc.wireTagA} ↔ ${sc.wireTagB}) عند Y=${sc.point.y} Z=${sc.point.z}`;
        renderLabSafetyAlert(msg, 'visible', `pt:${msg}`);
      } else if (performance.now() < screwNoticeUntil && screwNoticeText) {
        renderLabSafetyAlert(screwNoticeText, 'visible warn', `screw:${screwNoticeText}`);
      } else {
        dismissedLabAlertKey = '';
        renderLabSafetyAlert('', '', '');
      }

      getActiveScrews().forEach((s) => {
        const term = circuit.terminals[s.termId];
        const tC = term ? term.temperatureC : circuit.ambientTempC;
        if (!s.headMat) return;
        if (tC >= 120) {
          const k = Math.min(1, (tC - 120) / 100);
          s.headMat.emissive.setHex(0xef4444);
          s.headMat.emissiveIntensity = 0.8 + k * 1.1;
          s.headMat.color.setHex(0xfca5a5);
        } else if (tC >= 70) {
          const k = (tC - 70) / 50;
          s.headMat.emissive.setHex(0xf97316);
          s.headMat.emissiveIntensity = 0.25 + k * 0.55;
          s.headMat.color.setHex(0xfdba74);
        } else {
          s.headMat.emissive.setHex(0x000000);
          s.headMat.emissiveIntensity = 0;
          s.headMat.color.setHex(0xe2e8f0);
        }
      });

      lastMnaSnapshot = snap;
      const anyActiveFaultOrThermal =
        looseThermalDemo ||
        maxTemp > circuit.ambientTempC + 0.15 ||
        Object.values(circuit.mcbs).some((b) => b.thermalLoadPercent > 0.5) ||
        Object.values(circuit.rcds).some((r) => r.tripDelayTimerSec > 0) ||
        Object.values(circuit.branches).some((b) => b.kind === 'FAULT_BRIDGE' && b.isActive);
      simSteady = !anyActiveFaultOrThermal;
      updateMeterDisplay(circuit);
      protectionFlowchart.updateFromSnapshot(snap, snap.activeEvents);
    }

    function updateElectricalCircuit() {
      simSteady = false;
      syncEngineInputs();
      const snap = mnaEngine.step(0.01);
      applyMnaSnapshotToView(snap);
    }

    function toggleBoxLid() {
      boxLidOpen = !boxLidOpen;
      targetLidAngle = boxLidOpen ? -Math.PI * 0.62 : 0;
      boxLidBtn.textContent = boxLidOpen ? 'إغلاق علبة التفرع' : 'فتح علبة التفرع';
      boxLidBtn.classList.toggle('active', boxLidOpen);
    }
    boxLidBtn.addEventListener('click', toggleBoxLid);

    panelDoorBtn.addEventListener('click', () => {
      panelDoorOpen = !panelDoorOpen;
      panelDoorGroup.visible = !panelDoorOpen;
      targetPanelDoorAngle = 0;
      panelDoorBtn.textContent = panelDoorOpen ? 'إغلاق غطاء التوزيع' : 'فتح غطاء التوزيع';
      markShadowDirty();
    });

    const boardVisBtn = document.getElementById('boardVisBtn');
    const rearViewBtn = document.getElementById('rearViewBtn');
    function setBoardHiddenState(nextHidden) {
      boardHidden = nextHidden;
      setBoardVisible(!boardHidden);
      markShadowDirty();
      if (boardVisBtn) {
        boardVisBtn.textContent = boardHidden ? 'إظهار لوحة العمل' : 'إخفاء لوحة العمل';
        boardVisBtn.classList.toggle('active', boardHidden);
      }
      refreshScrewUI();
    }
    if (boardVisBtn) {
      boardVisBtn.addEventListener('click', () => setBoardHiddenState(!boardHidden));
    }
    if (rearViewBtn) {
      rearViewBtn.addEventListener('click', () => {
        isRearFlipped = !isRearFlipped;
        targetBoardFlipY = isRearFlipped ? Math.PI : 0;
        rearViewBtn.textContent = isRearFlipped ? '🔄 العودة للأمام (0°)' : '🔄 تدوير اللوحة للخلف (180°)';
        rearViewBtn.classList.toggle('active', isRearFlipped);
        markShadowDirty();
        refreshScrewUI();
      });
    }
    controls.addEventListener('end', refreshScrewUI);

    function setRcdState(nextOn) {
      rcdOn = nextOn;
      targetRcdAngle = rcdOn ? 0 : -Math.PI / 2;
      rcdBtn.className = 'dock-btn ' + (rcdOn ? 'on' : 'off');
      rcdText.textContent = i18n(rcdOn ? 'ui.rcd_on' : 'ui.rcd_off');
      updateElectricalCircuit();
    }
    rcdBtn.addEventListener('click', () => setRcdState(!rcdOn));

    function triggerRcdTest() {
      rcdTestPress = 1;
      setTimeout(() => { rcdTestPress = 0; }, 220);
      if (rcdOn) setRcdState(false);
    }
    document.getElementById('rcdTestBtn').addEventListener('click', triggerRcdTest);

    function setBreakerState(nextOn) {
      isOn = nextOn;
      targetAngle = isOn ? 0 : -Math.PI / 2;
      toggleBtn.className = 'dock-btn ' + (isOn ? 'on' : 'off');
      statusText.textContent = i18n(isOn ? 'ui.mcb_on' : 'ui.mcb_off');
      playBreakerFlip();
      updateElectricalCircuit();
    }
    toggleBtn.addEventListener('click', () => setBreakerState(!isOn));

    function refreshSwitchBarLabels() {
      if (activeSectionId === 1) {
        bottomBarEl.style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))';
        wallSwitch2Btn.style.display = 'none';
        wallSwitchText.textContent = i18n(wallSwitchOn ? 'ui.sw_on' : 'ui.sw_off');
      } else if (activeSectionId === 3) {
        bottomBarEl.style.gridTemplateColumns = 'repeat(5, minmax(0, 1fr))';
        wallSwitch2Btn.style.display = 'flex';
        wallSwitchBtn.className = 'dock-btn ' + (wallSwitchOn ? 'on' : 'off');
        wallSwitch2Btn.className = 'dock-btn ' + (wallSwitch2On ? 'on' : 'off');
        wallSwitchText.textContent = i18n(wallSwitchOn ? 'ui.vv1_a' : 'ui.vv1_b');
        wallSwitch2Text.textContent = i18n(wallSwitch2On ? 'ui.vv2_a' : 'ui.vv2_b');
      } else {
        bottomBarEl.style.gridTemplateColumns = 'repeat(5, minmax(0, 1fr))';
        wallSwitch2Btn.style.display = 'flex';
        wallSwitchText.textContent = i18n(wallSwitchOn ? 'ui.sw1_on' : 'ui.sw1_off');
        wallSwitch2Text.textContent = i18n(wallSwitch2On ? 'ui.sw2_on' : 'ui.sw2_off');
      }
    }

    function setWallSwitchState(nextOn) {
      wallSwitchOn = nextOn;
      targetSwitchTilt = wallSwitchOn ? 0.11 : -0.11;
      rockerIndicatorMat.color.setHex(wallSwitchOn ? 0xf59e0b : 0x94a3b8);
      rockerIndicatorMat.emissive.setHex(wallSwitchOn ? 0xf59e0b : 0x000000);
      rockerIndicatorMat.emissiveIntensity = wallSwitchOn ? 0.55 : 0;
      dblInd1Mat.color.setHex(wallSwitchOn ? 0xf59e0b : 0x94a3b8);
      dblInd1Mat.emissive.setHex(wallSwitchOn ? 0xf59e0b : 0x000000);
      dblInd1Mat.emissiveIntensity = wallSwitchOn ? 0.55 : 0;
      if (vv1IndMat) {
        vv1IndMat.color.setHex(wallSwitchOn ? 0xf59e0b : 0xa855f7);
        vv1IndMat.emissive.setHex(wallSwitchOn ? 0xf59e0b : 0xa855f7);
        vv1IndMat.emissiveIntensity = 0.55;
      }
      wallSwitchBtn.className = 'dock-btn ' + (wallSwitchOn ? 'on' : 'off');
      refreshSwitchBarLabels();
      playSnapClip();
      updateElectricalCircuit();
    }
    wallSwitchBtn.addEventListener('click', () => setWallSwitchState(!wallSwitchOn));

    function setWallSwitch2State(nextOn) {
      wallSwitch2On = nextOn;
      targetSwitch2Tilt = wallSwitch2On ? 0.11 : -0.11;
      dblInd2Mat.color.setHex(wallSwitch2On ? 0xa855f7 : 0x94a3b8);
      dblInd2Mat.emissive.setHex(wallSwitch2On ? 0xa855f7 : 0x000000);
      dblInd2Mat.emissiveIntensity = wallSwitch2On ? 0.55 : 0;
      if (vv2IndMat) {
        vv2IndMat.color.setHex(wallSwitch2On ? 0xf59e0b : 0xa855f7);
        vv2IndMat.emissive.setHex(wallSwitch2On ? 0xf59e0b : 0xa855f7);
        vv2IndMat.emissiveIntensity = 0.55;
      }
      wallSwitch2Btn.className = 'dock-btn ' + (wallSwitch2On ? 'on' : 'off');
      refreshSwitchBarLabels();
      playSnapClip();
      updateElectricalCircuit();
    }
    wallSwitch2Btn.addEventListener('click', () => setWallSwitch2State(!wallSwitch2On));

    // درج الأقسام التعليمية والتمارين
    const menuBtnEl = document.getElementById('menuBtn');
    const lessonsBtn = document.getElementById('lessonsBtn');
    const lessonsBackdrop = document.getElementById('lessonsBackdrop');
    const lessonsDrawer = document.getElementById('lessonsDrawer');
    const lessonsCloseBtn = document.getElementById('lessonsCloseBtn');
    const lessonsList = document.getElementById('lessonsList');
    const lessonsToast = document.getElementById('lessonsToast');
    const sectionCards = new Map();

    function setLessonsDrawerOpen(open) {
      if (open && topMoreMenuEl && !topMoreMenuEl.hidden) {
        topMoreMenuEl.hidden = true;
        topMoreBtnEl?.setAttribute('aria-expanded', 'false');
      }
      lessonsDrawer.classList.toggle('open', open);
      lessonsBackdrop.classList.toggle('open', open);
      menuBtnEl?.classList.toggle('active', open);
      menuBtnEl?.setAttribute('aria-expanded', open ? 'true' : 'false');
      lessonsBtn?.classList.toggle('active', open);
      if (!open) {
        try { (menuBtnEl || lessonsBtn)?.focus({ preventScroll: true }); } catch (_) {}
      }
    }
    menuBtnEl?.addEventListener('click', () => setLessonsDrawerOpen(!lessonsDrawer.classList.contains('open')));
    lessonsBtn?.addEventListener('click', () => setLessonsDrawerOpen(!lessonsDrawer.classList.contains('open')));
    lessonsCloseBtn.addEventListener('click', () => setLessonsDrawerOpen(false));
    lessonsBackdrop.addEventListener('click', () => setLessonsDrawerOpen(false));

    // تحكم الواغو الأحادي الجهة
    const wagoSelectRow = document.getElementById('wagoSelectRow');
    const wagoDirLabel = document.getElementById('wagoDirLabel');
    const wagoChips = new Map();
    let selectedWago = wagoL;
    const getActiveWagos = () => wagoInstances.filter((w) => (
      activeSectionId === 2 ? w.secGroup === 2 : activeSectionId === 3 ? w.secGroup === 3 : (w.secGroup === 0 || w.secGroup === 1)
    ));

    function dirNameForDeg(deg) {
      const d = ((deg % 360) + 360) % 360;
      if (d === 0) return 'أسفل ↓';
      if (d === 90) return 'يمين →';
      if (d === 180) return 'أعلى ↑';
      return 'يسار ←';
    }

    function selectWago(w) {
      selectedWago = w;
      wagoInstances.forEach((inst) => {
        inst.bodyMat.color.setHex(inst === selectedWago ? 0x7dd3fc : 0xe2e8f0);
        inst.bodyMat.opacity = inst === selectedWago ? 0.62 : 0.44;
      });
      wagoChips.forEach((chip, id) => chip.classList.toggle('active', id === selectedWago.id));
      wagoDirLabel.textContent = dirNameForDeg(selectedWago.rotDeg);
    }

    function rebuildWagoSelectRow() {
      wagoSelectRow.innerHTML = '';
      wagoChips.clear();
      const active = getActiveWagos();
      active.forEach((w) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'finish-chip';
        chip.textContent = w.label;
        chip.addEventListener('click', () => selectWago(w));
        wagoSelectRow.appendChild(chip);
        wagoChips.set(w.id, chip);
      });
      if (!active.includes(selectedWago)) selectedWago = active[0];
      selectWago(selectedWago);
    }
    rebuildWagoSelectRow();

    function applyWagoTransformAndRewire(w) {
      w.wg.position.set(w.lx, w.ly, w.lz);
      w.wg.rotation.z = THREE.MathUtils.degToRad(w.rotDeg);
      wiringMgr.rebuildWiresForWago(w);
      if (w === selectedWago) wagoDirLabel.textContent = dirNameForDeg(w.rotDeg);
    }

    function nudgeSelectedWago(dlx, dly) {
      if (!selectedWago) return;
      const maxLx = activeSectionId === 2 ? 60 : activeSectionId === 3 ? 50 : 28;
      const maxLy = activeSectionId === 2 ? 40 : activeSectionId === 3 ? 20 : 24;
      selectedWago.lx = Math.max(-maxLx, Math.min(maxLx, selectedWago.lx + dlx));
      selectedWago.ly = Math.max(-maxLy, Math.min(maxLy, selectedWago.ly + dly));
      applyWagoTransformAndRewire(selectedWago);
    }

    document.getElementById('wagoRightBtn').addEventListener('click', () => nudgeSelectedWago(4, 0));
    document.getElementById('wagoLeftBtn').addEventListener('click', () => nudgeSelectedWago(-4, 0));
    document.getElementById('wagoUpBtn').addEventListener('click', () => nudgeSelectedWago(0, 4));
    document.getElementById('wagoDownBtn').addEventListener('click', () => nudgeSelectedWago(0, -4));
    document.getElementById('wagoRotateBtn').addEventListener('click', () => {
      if (!selectedWago) return;
      const seq = [0, 90, 180, -90];
      const idx = seq.indexOf(selectedWago.rotDeg);
      selectedWago.rotDeg = seq[(idx + 1) % seq.length];
      applyWagoTransformAndRewire(selectedWago);
    });
    document.getElementById('wagoResetBtn').addEventListener('click', () => {
      getActiveWagos().forEach((w) => {
        w.lx = w.initLx; w.ly = w.initLy; w.rotDeg = w.initRotDeg;
        applyWagoTransformAndRewire(w);
      });
      wagoDirLabel.textContent = dirNameForDeg(selectedWago.rotDeg);
    });

    function switchActiveSection(secId) {
      activeSectionId = secId;
      const cfg = getLabCircuitConfig(secId);
      const groupRefs = {
        sec13CommonGroup,
        circuit1Group,
        circuit2Group,
        circuit3Group,
        junctionBoxGroup,
        junctionBoxSec2Group,
        junctionBoxSec3Group,
        jbSec1Group
      };
      for (const [k, vis] of Object.entries(cfg.visibleGroups)) {
        if (groupRefs[k]) groupRefs[k].visible = vis;
      }

      mnaEngine = new ElectricalSimulationEngine(cfg.createCircuit());
      if (looseThermalDemo) {
        looseThermalDemo = false;
        faultLooseBtn.textContent = '🔥 برغي مرتخٍ (0.2)';
        faultLooseBtn.classList.remove('danger');
        faultLooseBtn.classList.add('warn');
      }
      screws.forEach((s) => { s.tightness = 1; updateScrewTransform(s); });
      rcdOn = true; targetRcdAngle = 0; rcdBtn.className = 'dock-btn on'; rcdText.textContent = i18n('ui.rcd_on');
      isOn = true; targetAngle = 0; toggleBtn.className = 'dock-btn on'; statusText.textContent = i18n('ui.mcb_on');
      setWallSwitchState(true);
      setWallSwitch2State(true);
      probeSelA = null; probeSelB = null; refreshProbeColors();
      rebuildWagoSelectRow();
      rebuildScrewButtons();
      refreshSwitchBarLabels();

      if (lessonsBtn) lessonsBtn.textContent = `📚 التمارين (${secId}/${CURRICULUM_SECTIONS.length})`;
      sectionCards.forEach((card, id) => card.classList.toggle('active', id === secId));
      lessonsToast.className = '';
      setLessonsDrawerOpen(false);
      pinLabels.setSection(secId, workshopCtrl.isActive());
      if (typeof resetAssemblyPlayback === 'function') resetAssemblyPlayback();
      fitCameraToScene(secId);
      resetRigTransform();
      wiringMgr.invalidateGeometryCache();
      updateElectricalCircuit();
      markShadowDirty();
    }

    const workshopCtrl = createWorkshopController({
      parentGroup: workshopRigGroup,
      renderer,
      camera,
      controls,
      rigPivot,
      matSys,
      boardFinishPresets: BOARD_FINISH_PRESETS,
      getBoardFinish: () => currentBoardFinish,
      onSelectBoardFinish: applyBoardFinishPreset,
      onResetRig: resetRigTransform,
      markRenderDirty,
      markShadowDirty
    });

    const workshopBtn = document.getElementById('workshopBtn');
    const wsExitLabBtnEl = document.getElementById('wsExitLabBtn');
    const wsSupplyBtnEl = document.getElementById('wsSupplyBtn');
    const wsLockBtnEl = document.getElementById('wsLockBtn');
    const focusRowEl = document.getElementById('focusRow');
    const drawerEl = document.getElementById('drawer');

    async function enterWorkshopMode(guidedTpId = null, withSolution = false, targetEnclosureMode = 'domestic') {
      setLessonsDrawerOpen(false);
      drawerEl.classList.remove('open');
      drawerToggleBtn.classList.remove('active');
      drawerToggleBtn.textContent = i18n('ui.tools_open');
      if (meterMode) meterBtn.click();
      wiringMgr.clearBeads();
      meterBtn.style.display = 'inline-flex';
      meterBtn.classList.remove('active');
      focusRowEl.style.display = 'none';
      bottomBarEl.style.display = 'none';
      if (wsExitLabBtnEl) wsExitLabBtnEl.style.display = 'inline-flex';
      if (wsSupplyBtnEl) wsSupplyBtnEl.style.display = 'inline-flex';
      if (wsLockBtnEl) wsLockBtnEl.style.display = 'inline-flex';
      [explodeBtnEl, labelsBtnEl, flowChartBtnEl, assembleBtnEl].forEach((b) => { if (b) b.style.display = 'none'; });
      if (workshopBtn) {
        workshopBtn.classList.add('active');
        workshopBtn.textContent = i18n('drawer.workshop_back');
      }
      rigScene.visible = false;
      labXrayCtrl.setEnabled(false);
      pinLabels.setWorkshopMode(true);
      protectionFlowchart.setOpen(false);
      document.getElementById('flowChartBtn')?.classList.remove('active');
      if (typeof setAssemblyBarOpen === 'function') setAssemblyBarOpen(false);
      setContinuityBeep(false);
      await workshopCtrl.activate({ enclosureMode: targetEnclosureMode });
      if (globalXrayEnabled) workshopCtrl.setXray(true);
      if (guidedTpId) {
        workshopCtrl.loadGuidedTp(guidedTpId, withSolution);
        sectionCards.forEach((card, id) => card.classList.toggle('active', id === Number(guidedTpId)));
      } else {
        workshopCtrl.clearGuidedTp();
        if (targetEnclosureMode === 'industrial') {
          workshopCtrl.enterFreeIndustrialCabinet();
        }
      }
      syncTopMoreIndicator();
      playSnapClip();
    }

    function exitWorkshopMode() {
      if (!workshopCtrl.isActive()) return;
      workshopCtrl.setMeterMode?.(false);
      workshopCtrl.deactivate();
      rigScene.visible = true;
      labXrayCtrl.setEnabled(globalXrayEnabled);
      pinLabels.setWorkshopMode(false);
      meterBtn.style.display = 'inline-flex';
      meterBtn.classList.toggle('active', meterMode);
      focusRowEl.style.display = 'grid';
      bottomBarEl.style.display = 'grid';
      if (wsExitLabBtnEl) wsExitLabBtnEl.style.display = 'none';
      if (wsSupplyBtnEl) wsSupplyBtnEl.style.display = 'none';
      if (wsLockBtnEl) wsLockBtnEl.style.display = 'none';
      [explodeBtnEl, labelsBtnEl, flowChartBtnEl, assembleBtnEl].forEach((b) => { if (b) b.style.display = ''; });
      if (workshopBtn) {
        workshopBtn.classList.remove('active');
        workshopBtn.textContent = i18n('drawer.workshop_btn');
      }
      syncTopMoreIndicator();
      resetRigTransform();
      setFocusZone('all', activeSectionId, false);
      updateElectricalCircuit();
      playSnapClip();
    }

    wsExitLabBtnEl?.addEventListener('click', () => exitWorkshopMode());
    if (workshopBtn) {
      workshopBtn.addEventListener('click', () => {
        if (workshopCtrl.isActive()) exitWorkshopMode();
        else enterWorkshopMode();
      });
    }

    const wsEntryCard = document.createElement('button');
    wsEntryCard.type = 'button';
    wsEntryCard.className = 'lesson-card workshop-card';
    wsEntryCard.innerHTML = `
      <span class="lesson-main">
        <span class="lesson-num" style="background:#059669;">★</span>
        <span class="lesson-text">
          <span class="lesson-title">الورشة الحرة المفتوحة (تركيب وتسليك حر + ملحق صناعي 3~)</span>
          <span class="lesson-sub">بناء حر للوحات 230V و 400V مع فحص فوري لمعيار NF C 15-100</span>
        </span>
      </span>
      <span class="lesson-badge ready">ورشة حرة ✦</span>
    `;
    wsEntryCard.addEventListener('click', () => enterWorkshopMode(null, false));
    lessonsList.appendChild(wsEntryCard);

    CURRICULUM_SECTIONS.forEach((sec) => {
      const card = document.createElement('div');
      card.className = 'tp-card-wrap' + (sec.id === 1 ? ' active' : '');
      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span class="lesson-main">
            <span class="lesson-num">${String(sec.id).padStart(2, '0')}</span>
            <span class="lesson-text">
              <span class="lesson-title">${sec.tpCode || sec.code || ''} — ${sec.title}</span>
              <span class="lesson-sub">${sec.sub}</span>
            </span>
          </span>
          <span class="lesson-badge ready">جاهز ✓</span>
        </div>
        <div class="tp-card-actions">
          <a class="tp-act-chip schema" href="./parallel.html?tp=${sec.id}">📖 الفهم 2.5D</a>
          <button type="button" class="tp-act-chip practice" data-tp-practice="${sec.id}">🛠️ تمرين 3D</button>
          <button type="button" class="tp-act-chip" data-tp-demo="${sec.id}">🔬 معاينة 3D</button>
        </div>
      `;
      card.querySelector('[data-tp-practice]').addEventListener('click', () => {
        if (eduPortalCtrl.getActiveTab() !== 'lab') eduPortalCtrl.setActiveTab('lab', { silent: true });
        enterWorkshopMode(sec.id, false);
      });
      card.querySelector('[data-tp-demo]').addEventListener('click', () => {
        if (eduPortalCtrl.getActiveTab() !== 'lab') eduPortalCtrl.setActiveTab('lab', { silent: true });
        if (sec.labReady) {
          exitWorkshopMode();
          switchActiveSection(sec.id);
        } else {
          enterWorkshopMode(sec.id, true);
        }
      });
      lessonsList.appendChild(card);
      sectionCards.set(sec.id, card);
    });

    // Dedicated Industrial Control Cabinet Exercises (IND 01 .. IND 03)
    const indHeader = document.createElement('div');
    indHeader.className = 'lessons-group-hdr';
    indHeader.style.cssText = 'margin:10px 4px 4px;padding:6px 10px;border-radius:8px;background:rgba(217,119,6,0.18);border:1px solid rgba(245,158,11,0.45);color:#fde68a;font-size:12px;font-weight:800;';
    indHeader.textContent = '🏭 قسم التحكم الصناعي 400V 3~ (العلبة الصناعية IP65)';
    lessonsList.appendChild(indHeader);

    getAllTpPresets('industrial').forEach((indTp) => {
      const card = document.createElement('div');
      card.className = 'tp-card-wrap';
      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span class="lesson-main">
            <span class="lesson-num" style="background:#b45309;">${indTp.code.replace('IND ', 'I')}</span>
            <span class="lesson-text">
              <span class="lesson-title">${indTp.code} — ${indTp.titleAr}</span>
              <span class="lesson-sub">${indTp.subAr}</span>
            </span>
          </span>
          <span class="lesson-badge ready" style="background:#92400e;">صناعي 3~</span>
        </div>
        <div class="tp-card-actions">
          <button type="button" class="tp-act-chip practice" data-ind-practice="${indTp.id}">🛠️ تمرين 3D</button>
          <button type="button" class="tp-act-chip" data-ind-demo="${indTp.id}">🔬 معاينة 3D</button>
        </div>
      `;
      card.querySelector('[data-ind-practice]').addEventListener('click', () => {
        eduPortalCtrl.setActiveTab('industrial', { silent: true });
        enterWorkshopMode(indTp.id, false, 'industrial');
      });
      card.querySelector('[data-ind-demo]').addEventListener('click', () => {
        eduPortalCtrl.setActiveTab('industrial', { silent: true });
        enterWorkshopMode(indTp.id, true, 'industrial');
      });
      lessonsList.appendChild(card);
      sectionCards.set(indTp.id, card);
    });

    // Deep-link launch from 2.5D Schematic mode (?tp=1..N&sol=0|1) or ?tab=industrial
    const startupParams = new URLSearchParams(window.location.search);
    const startupTab = startupParams.get('tab');
    const startupTp = Number(startupParams.get('tp'));
    if (startupTab === 'industrial' || startupTp >= 101) {
      const wantSol = startupParams.get('sol') !== '0';
      const tpToLoad = startupTp >= 101 ? startupTp : 101;
      setTimeout(() => {
        eduPortalCtrl.setActiveTab('industrial', { silent: true });
        enterWorkshopMode(tpToLoad, wantSol, 'industrial');
      }, 60);
    } else if (startupTp >= 1 && startupTp <= CURRICULUM_SECTIONS.length) {
      const wantSol = startupParams.get('sol') === '1';
      setTimeout(() => {
        enterWorkshopMode(startupTp, wantSol, 'domestic');
      }, 60);
    }

    document.getElementById('faultShortBtn').addEventListener('click', () => {
      if (!rcdOn) setRcdState(true);
      if (!isOn) setBreakerState(true);
      if (!wallSwitchOn) setWallSwitchState(true);
      mnaEngine.setFaultBridgeActive('br_fault_short', true, 0.05);
      updateElectricalCircuit();
    });

    document.getElementById('faultLeakBtn').addEventListener('click', () => {
      if (!rcdOn) setRcdState(true);
      if (!isOn) setBreakerState(true);
      if (!wallSwitchOn) setWallSwitchState(true);
      mnaEngine.setFaultBridgeActive('br_fault_leakage', true, 5000);
      syncEngineInputs();
      const snap = mnaEngine.runSteps(3, 0.01);
      applyMnaSnapshotToView(snap);
    });

    const eduPortalCtrl = initEduPortal({
      onSelectTab: (tab) => {
        if (tab === 'industrial') {
          if (!workshopCtrl.isActive() || workshopCtrl.getEnclosureMode() !== 'industrial') {
            enterWorkshopMode(101, true, 'industrial');
          }
        } else if (tab === 'lab') {
          if (workshopCtrl.isActive()) {
            exitWorkshopMode();
          }
        } else if (workshopCtrl.isActive()) {
          setContinuityBeep(false);
        }
        markRenderDirty(200);
      },
      onAction: (action) => {
        if (action === 'goLabLeakTest') {
          if (workshopCtrl.isActive()) exitWorkshopMode();
          resetRigTransform();
          panelDoorOpen = true;
          panelDoorGroup.visible = false;
          setFocusZone('panel', activeSectionId, true);
          setGlobalXrayState(true);
          document.getElementById('faultLeakBtn')?.click();
        }
      }
    });

    faultLooseBtn.addEventListener('click', () => {
      looseThermalDemo = !looseThermalDemo;
      faultLooseBtn.textContent = looseThermalDemo ? '🔥 إيقاف اختبار الارتخاء (0.2)' : '🔥 برغي مرتخٍ (0.2)';
      faultLooseBtn.classList.toggle('danger', looseThermalDemo);
      faultLooseBtn.classList.toggle('warn', !looseThermalDemo);
      if (looseThermalDemo) {
        if (!rcdOn) setRcdState(true);
        if (!isOn) setBreakerState(true);
        if (!wallSwitchOn) setWallSwitchState(true);
      }
      updateElectricalCircuit();
    });

    const protectionFlowchart = createProtectionFlowchart({
      onSelectWireTag(wireTag) {
        wiringMgr.setWireHighlightByTag(wireTag);
        markRenderDirty(350);
      }
    });

    const explodeBtnEl = document.getElementById('explodeBtn');
    const xrayBtnEl = document.getElementById('xrayBtn');
    const labelsBtnEl = document.getElementById('labelsBtn');
    const flowChartBtnEl = document.getElementById('flowChartBtn');
    const assembleBtnEl = document.getElementById('assembleBtn');
    const soundBtnEl = document.getElementById('soundBtn');
    const langCycleBtnEl = document.getElementById('langCycleBtn');
    const topMoreBtnEl = document.getElementById('topMoreBtn');
    const topMoreMenuEl = document.getElementById('topMoreMenu');
    const hudCleanBtnEl = document.getElementById('hudCleanBtn');
    const hudRestoreBtnEl = document.getElementById('hudRestoreBtn');

    function syncTopMoreIndicator() {
      if (!topMoreBtnEl || !topMoreMenuEl) return;
      const hasAct = Array.from(topMoreMenuEl.querySelectorAll('.top-pill')).some(
        (b) => b.style.display !== 'none' && b.classList.contains('active')
      );
      topMoreBtnEl.classList.toggle('has-active', hasAct);
    }
    if (topMoreMenuEl && typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => syncTopMoreIndicator()).observe(topMoreMenuEl, {
        attributes: true,
        subtree: true,
        attributeFilter: ['class', 'style']
      });
      topMoreMenuEl.addEventListener('click', (ev) => {
        const btn = ev.target?.closest?.('button');
        if (
          btn &&
          [
            'wsExportBtn',
            'wsHelpBtn',
            'flowChartBtn',
            'hudCleanBtn',
            'assembleBtn',
            'explodeBtn',
            'labelsBtn',
            'wsLockBtn',
            'wsCoverBtn',
            'wsFlipBtn'
          ].includes(btn.id)
        ) {
          setTopMoreOpen(false);
        }
      });
    }

    function setTopMoreOpen(open) {
      if (!topMoreMenuEl || !topMoreBtnEl) return;
      topMoreMenuEl.hidden = !open;
      topMoreBtnEl.setAttribute('aria-expanded', open ? 'true' : 'false');
      topMoreBtnEl.classList.toggle('active', open);
    }

    topMoreBtnEl?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      setTopMoreOpen(Boolean(topMoreMenuEl?.hidden));
    });
    window.addEventListener('pointerdown', (ev) => {
      if (topMoreMenuEl && !topMoreMenuEl.hidden && !topMoreMenuEl.contains(ev.target) && ev.target !== topMoreBtnEl) {
        setTopMoreOpen(false);
      }
    });

    function setHudCleanMode(clean) {
      const on = Boolean(clean);
      document.body.classList.toggle('hud-clean-mode', on);
      if (hudRestoreBtnEl) hudRestoreBtnEl.style.display = on ? 'inline-flex' : 'none';
      if (hudCleanBtnEl) {
        hudCleanBtnEl.classList.toggle('active', on);
        hudCleanBtnEl.setAttribute('aria-checked', on ? 'true' : 'false');
      }
      if (on) setTopMoreOpen(false);
    }
    hudCleanBtnEl?.addEventListener('click', () => setHudCleanMode(!document.body.classList.contains('hud-clean-mode')));
    hudRestoreBtnEl?.addEventListener('click', () => setHudCleanMode(false));

    function positionFlowCardSafely() {
      const flowCardEl = document.getElementById('flowOverlayCard');
      const topBarEl = document.getElementById('topBar');
      if (!flowCardEl || flowCardEl.style.display === 'none') return;
      const topRect = topBarEl?.getBoundingClientRect();
      const safeTop = Math.max(64, Math.ceil((topRect?.bottom ?? 58) + 8));
      const dockTop = document.getElementById('bottomDock')?.getBoundingClientRect()?.top ?? window.innerHeight - 130;
      const availH = Math.max(180, Math.floor(dockTop - safeTop - 12));
      flowCardEl.style.top = `${safeTop}px`;
      flowCardEl.style.maxHeight = `${availH}px`;
      const isRtl = document.documentElement.dir !== 'ltr';
      flowCardEl.style.left = isRtl ? '12px' : 'auto';
      flowCardEl.style.right = isRtl ? 'auto' : '12px';
    }

    const assemblyBarEl = document.getElementById('assemblyBar');
    const asmPrevBtnEl = document.getElementById('asmPrevBtn');
    const asmPlayBtnEl = document.getElementById('asmPlayBtn');
    const asmNextBtnEl = document.getElementById('asmNextBtn');
    const asmRangeEl = document.getElementById('asmRange');
    const asmStepTitleEl = document.getElementById('asmStepTitle');
    const asmCloseBtnEl = document.getElementById('asmCloseBtn');

    let asmOpen = false;
    let asmPlaying = false;
    let asmCursor = 0; // continuous [0..total] step coordinate

    function refreshAssemblyView() {
      if (!asmOpen) {
        wiringMgr.applyAssemblyPlayback(activeSectionId, -1, 1);
        return;
      }
      const list = wiringMgr.getAssemblyWiresForSection(activeSectionId);
      const total = Math.max(1, list.length);
      asmCursor = Math.max(0.02, Math.min(total, asmCursor));
      const idx = Math.min(total - 1, Math.floor(asmCursor - 1e-4));
      const localP = Math.max(0.02, Math.min(1, asmCursor - idx));
      const info = wiringMgr.applyAssemblyPlayback(activeSectionId, idx, localP);
      if (asmRangeEl) asmRangeEl.value = String(Math.round((asmCursor / total) * 100));
      if (asmStepTitleEl) asmStepTitleEl.textContent = `${idx + 1}/${total} · ${info.label || ''}`;
      if (asmPlayBtnEl) asmPlayBtnEl.textContent = asmPlaying ? '⏸' : '▶';
      markRenderDirty(250);
    }

    function resetAssemblyPlayback() {
      asmPlaying = false;
      if (asmOpen) {
        asmCursor = 0.05;
        refreshAssemblyView();
      } else {
        wiringMgr.applyAssemblyPlayback(activeSectionId, -1, 1);
      }
    }

    function setAssemblyBarOpen(nextOpen) {
      if (nextOpen && workshopCtrl.isActive()) return;
      asmOpen = Boolean(nextOpen);
      if (assembleBtnEl) {
        assembleBtnEl.classList.toggle('active', asmOpen);
        assembleBtnEl.setAttribute('aria-pressed', String(asmOpen));
      }
      if (assemblyBarEl) {
        animatePanelTransition(assemblyBarEl, () => {
          assemblyBarEl.style.display = asmOpen ? 'flex' : 'none';
          syncDockPanelClass();
        }, { dx: 0, dy: 12 });
      }
      if (asmOpen) {
        asmCursor = 0.05;
        asmPlaying = true;
        refreshAssemblyView();
      } else {
        asmPlaying = false;
        wiringMgr.applyAssemblyPlayback(activeSectionId, -1, 1);
      }
      markRenderDirty(300);
    }

    if (assembleBtnEl) {
      assembleBtnEl.addEventListener('click', () => {
        setAssemblyBarOpen(!asmOpen);
        playSnapClip();
      });
    }
    asmPlayBtnEl?.addEventListener('click', () => {
      const total = Math.max(1, wiringMgr.getAssemblyWiresForSection(activeSectionId).length);
      if (!asmPlaying && asmCursor >= total - 0.01) asmCursor = 0.05;
      asmPlaying = !asmPlaying;
      refreshAssemblyView();
    });
    asmPrevBtnEl?.addEventListener('click', () => {
      asmPlaying = false;
      const idx = Math.max(0, Math.floor(asmCursor - 1e-4) - 1);
      asmCursor = idx + 1;
      refreshAssemblyView();
    });
    asmNextBtnEl?.addEventListener('click', () => {
      asmPlaying = false;
      const total = Math.max(1, wiringMgr.getAssemblyWiresForSection(activeSectionId).length);
      const idx = Math.min(total - 1, Math.floor(asmCursor - 1e-4) + 1);
      asmCursor = idx + 1;
      refreshAssemblyView();
    });
    asmRangeEl?.addEventListener('input', () => {
      asmPlaying = false;
      const total = Math.max(1, wiringMgr.getAssemblyWiresForSection(activeSectionId).length);
      asmCursor = Math.max(0.05, (Number(asmRangeEl.value) / 100) * total);
      refreshAssemblyView();
    });
    asmCloseBtnEl?.addEventListener('click', () => setAssemblyBarOpen(false));

    function toggleExplodedView() {
      if (workshopCtrl.isActive()) return;
      const next = explodeCtrl.toggle();
      panelDoorGroup.visible = !panelDoorOpen || next;
      explodeBtnEl?.classList.toggle('active', next);
      explodeBtnEl?.setAttribute('aria-pressed', String(next));
      explodeBtnEl?.setAttribute('aria-checked', String(next));
      syncTopMoreIndicator();
      playSnapClip();
      markShadowDirty(0);
      markRenderDirty(650);
    }
    explodeBtnEl?.addEventListener('click', toggleExplodedView);

    let globalXrayEnabled = false;
    function setGlobalXrayState(next) {
      globalXrayEnabled = Boolean(next);
      if (workshopCtrl.isActive()) {
        workshopCtrl.setXray(globalXrayEnabled);
      } else {
        labXrayCtrl.setEnabled(globalXrayEnabled);
      }
      xrayBtnEl?.classList.toggle('active', globalXrayEnabled);
      xrayBtnEl?.setAttribute('aria-pressed', String(globalXrayEnabled));
      markShadowDirty(0);
      markRenderDirty(450);
    }
    xrayBtnEl?.addEventListener('click', () => {
      setGlobalXrayState(!globalXrayEnabled);
      playSnapClip();
    });

    function togglePinLabelsView() {
      if (workshopCtrl.isActive()) return;
      const next = !pinLabels.isEnabled();
      pinLabels.setEnabled(next, workshopCtrl.isActive());
      labelsBtnEl?.classList.toggle('active', next);
      labelsBtnEl?.setAttribute('aria-pressed', String(next));
      labelsBtnEl?.setAttribute('aria-checked', String(next));
      syncTopMoreIndicator();
      playSnapClip();
      markRenderDirty(250);
    }
    labelsBtnEl?.addEventListener('click', togglePinLabelsView);

    function toggleFlowChartView() {
      if (workshopCtrl.isActive()) return;
      const flowCardEl = document.getElementById('flowOverlayCard');
      const willOpen = !protectionFlowchart.isOpen();
      if (willOpen && innerWidth < 860 && drawer.classList.contains('open')) {
        setLabDrawerOpen(false);
      }
      let next = false;
      animatePanelTransition(flowCardEl, () => {
        next = protectionFlowchart.toggle();
      }, { dx: -16, dy: 0 });
      if (next) {
        setTopMoreOpen(false);
        positionFlowCardSafely();
      }
      flowChartBtnEl?.classList.toggle('active', next);
      flowChartBtnEl?.setAttribute('aria-pressed', String(next));
      flowChartBtnEl?.setAttribute('aria-checked', String(next));
      syncTopMoreIndicator();
      if (next && lastMnaSnapshot) protectionFlowchart.updateFromSnapshot(lastMnaSnapshot, lastMnaSnapshot.activeEvents);
      playSnapClip();
      markRenderDirty(250);
    }
    flowChartBtnEl?.addEventListener('click', toggleFlowChartView);

    const refreshSoundUi = () => {
      const on = isSoundEnabled();
      if (soundBtnEl) {
        soundBtnEl.textContent = i18n(on ? 'ui.sound_on' : 'ui.sound_off');
        soundBtnEl.classList.toggle('active', !on);
        soundBtnEl.setAttribute('aria-checked', String(on));
      }
      syncTopMoreIndicator();
    };
    refreshSoundUi();
    soundBtnEl?.addEventListener('click', () => {
      setSoundEnabled(!isSoundEnabled());
      refreshSoundUi();
      if (isSoundEnabled()) playSnapClip();
    });

    const refreshLanguageUi = () => {
      applyDomTranslations();
      refreshSoundUi();
      protectionFlowchart.refreshLanguage?.();
      rcdText.textContent = i18n(rcdOn ? 'ui.rcd_on' : 'ui.rcd_off');
      statusText.textContent = i18n(isOn ? 'ui.mcb_on' : 'ui.mcb_off');
      refreshSwitchBarLabels();
      drawerToggleBtn.textContent = i18n(drawer.classList.contains('open') ? 'ui.tools_close' : 'ui.tools_open');
      if (workshopBtn) workshopBtn.textContent = i18n(workshopCtrl.isActive() ? 'drawer.workshop_back' : 'drawer.workshop_btn');
      if (langCycleBtnEl) langCycleBtnEl.textContent = i18n('ui.lang_badge');
      workshopCtrl.refreshLanguage?.();
      updateElectricalCircuit();
      positionFlowCardSafely();
    };
    refreshLanguageUi();
    langCycleBtnEl?.addEventListener('click', () => {
      cycleLanguage();
      refreshLanguageUi();
      playSnapClip();
    });

    window.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        const mfModal = document.getElementById('mfExportModal');
        if (mfModal && mfModal.style.display && mfModal.style.display !== 'none') {
          mfModal.style.display = 'none';
          return;
        }
        if (topMoreMenuEl && !topMoreMenuEl.hidden) {
          setTopMoreOpen(false);
          topMoreBtnEl?.focus?.();
          return;
        }
        if (lessonsDrawer.classList.contains('open')) {
          setLessonsDrawerOpen(false);
          return;
        }
        if (drawer.classList.contains('open')) {
          setLabDrawerOpen(false);
          return;
        }
        if (protectionFlowchart.isOpen()) {
          toggleFlowChartView();
          return;
        }
        if (document.body.classList.contains('hud-clean-mode')) {
          setHudCleanMode(false);
          return;
        }
        return;
      }

      if (inInput || e.repeat) return;

      if ((e.ctrlKey || e.metaKey) && !e.altKey && workshopCtrl.isActive() && !document.body.classList.contains('edu-portal-active')) {
        if (e.code === 'KeyZ' && !e.shiftKey) {
          e.preventDefault();
          workshopCtrl.undo?.();
          return;
        }
        if (e.code === 'KeyY' || (e.code === 'KeyZ' && e.shiftKey)) {
          e.preventDefault();
          workshopCtrl.redo?.();
          return;
        }
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.body.classList.contains('edu-portal-active')) return;
      if (lessonsDrawer.classList.contains('open') || (topMoreMenuEl && !topMoreMenuEl.hidden)) return;
      const blockingIds = ['brandIntroOverlay', 'mfExportModal', 'wsOnboardingModal'];
      if (blockingIds.some((id) => {
        const el = document.getElementById(id);
        return el && el.style.display && el.style.display !== 'none';
      })) return;
      if (e.code === 'KeyE') {
        e.preventDefault();
        toggleExplodedView();
      } else if (e.code === 'KeyX') {
        e.preventDefault();
        setGlobalXrayState(!globalXrayEnabled);
        playSnapClip();
      } else if (e.code === 'KeyL') {
        e.preventDefault();
        togglePinLabelsView();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFlowChartView();
      } else if (e.code === 'Space' && !workshopCtrl.isActive()) {
        e.preventDefault();
        if (!asmOpen) setAssemblyBarOpen(true);
        else asmPlayBtnEl?.click();
      }
    });

    updateElectricalCircuit();

    // استشعار اللمس والنقر ثلاثي الأبعاد (Raycasting) ومقابض التدوير والتمرير على اللوحة
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = null;
    let activeBoardDrag = null;
    const _rigCenterWorld = new THREE.Vector3();
    const _rigNormalWorld = new THREE.Vector3();
    const _handleWorldPos = new THREE.Vector3();

    function projectCenterToPixels() {
      const rect = renderer.domElement.getBoundingClientRect();
      rigPivot.updateMatrixWorld(true);
      rigPivot.getWorldPosition(_rigCenterWorld);
      const proj = _rigCenterWorld.clone().project(camera);
      return {
        cx: rect.left + (proj.x * 0.5 + 0.5) * rect.width,
        cy: rect.top + (-proj.y * 0.5 + 0.5) * rect.height
      };
    }

    function hitControlHandle(clientX, clientY) {
      if (!controlHandleHits || controlHandleHits.length === 0) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(controlHandleHits, false);
      return hits.length > 0 ? hits[0].object.userData.controlHandle : null;
    }

    renderer.domElement.addEventListener('pointerdown', (e) => {
      if (workshopCtrl.isActive()) {
        if (workshopCtrl.onPointerDown(e)) {
          try { renderer.domElement.setPointerCapture(e.pointerId); } catch (_) {}
          e.stopImmediatePropagation();
          e.preventDefault();
        }
        return;
      }
      const handle = hitControlHandle(e.clientX, e.clientY);
      if (!handle) {
        if (boxLidOpen) {
          const rect = renderer.domElement.getBoundingClientRect();
          pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, camera);
          const activeWagoSet = new Set(getActiveWagos());
          const wHits = raycaster.intersectObjects(wagoHitTargets, false).filter((h) => activeWagoSet.has(h.object.userData.wago));
          if (wHits.length > 0) {
            const w = wHits[0].object.userData.wago;
            selectWago(w);
            playSnapClip();
            controls.enabled = false;
            downPos = { x: e.clientX, y: e.clientY };
            activeBoardDrag = {
              kind: 'wago',
              wago: w,
              startX: e.clientX,
              startY: e.clientY,
              startLx: w.lx,
              startLy: w.ly,
              moved: false
            };
            try { renderer.domElement.setPointerCapture(e.pointerId); } catch (_) {}
            e.stopImmediatePropagation();
            return;
          }
        }
        downPos = { x: e.clientX, y: e.clientY };
        return;
      }
      controls.enabled = false;
      downPos = null;
      if (handle.kind === 'rotate') {
        const { cx, cy } = projectCenterToPixels();
        _rigNormalWorld.set(1, 0, 0).applyQuaternion(rigPivot.getWorldQuaternion(new THREE.Quaternion())).normalize();
        const camSide = camera.position.clone().sub(_rigCenterWorld).dot(_rigNormalWorld);
        const viewSign = camSide >= 0 ? -1 : 1;
        rotationGuideCircle.visible = true;
        handle.accentMat.emissiveIntensity = 1.0;
        activeBoardDrag = {
          kind: 'rotate',
          handle,
          cx,
          cy,
          viewSign,
          lastAngle: Math.atan2(e.clientY - cy, e.clientX - cx)
        };
        renderer.domElement.style.cursor = 'grabbing';
      } else if (handle.kind === 'scroll') {
        handle.group.getWorldPosition(_handleWorldPos);
        const dist = Math.max(40, camera.position.distanceTo(_handleWorldPos));
        const vFov = THREE.MathUtils.degToRad(camera.fov);
        const viewHWorld = 2 * dist * Math.tan(vFov / 2);
        const unitsPerPx = viewHWorld / Math.max(1, renderer.domElement.clientHeight);
        handle.accentMat.emissiveIntensity = 1.0;
        activeBoardDrag = {
          kind: 'scroll',
          handle,
          startY: e.clientY,
          startRigY: rigPivot.position.y,
          unitsPerPx
        };
        renderer.domElement.style.cursor = 'ns-resize';
      }
      try { renderer.domElement.setPointerCapture(e.pointerId); } catch (_) {}
      e.stopImmediatePropagation();
      e.preventDefault();
    }, { capture: true });

    let accumAngleHaptic = 0;
    window.addEventListener('pointermove', (e) => {
      if (workshopCtrl.isActive()) {
        workshopCtrl.onPointerMove(e);
        return;
      }
      if (!activeBoardDrag) return;
      if (activeBoardDrag.kind === 'wago') {
        const dx = e.clientX - activeBoardDrag.startX;
        const dy = e.clientY - activeBoardDrag.startY;
        if (!activeBoardDrag.moved && Math.hypot(dx, dy) < 6) return;
        activeBoardDrag.moved = true;
        const w = activeBoardDrag.wago;
        const maxLx = activeSectionId === 2 ? 60 : activeSectionId === 3 ? 50 : 28;
        const maxLy = activeSectionId === 2 ? 40 : activeSectionId === 3 ? 20 : 24;
        const scale = 0.25;
        w.lx = Math.max(-maxLx, Math.min(maxLx, Math.round(activeBoardDrag.startLx - dx * scale)));
        w.ly = Math.max(-maxLy, Math.min(maxLy, Math.round(activeBoardDrag.startLy - dy * scale)));
        applyWagoTransformAndRewire(w);
        playRatchetTick(0.45);
        markShadowDirty(110);
        return;
      }
      if (activeBoardDrag.kind === 'rotate') {
        const { cx, cy, lastAngle, viewSign } = activeBoardDrag;
        const curAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
        let d = curAngle - lastAngle;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        activeBoardDrag.lastAngle = curAngle;
        rigPivot.rotation.x += viewSign * d;
        accumAngleHaptic += Math.abs(d);
        if (accumAngleHaptic >= 0.26) {
          accumAngleHaptic = 0;
          playRatchetTick(0.45);
        }
        markShadowDirty(110);
      } else if (activeBoardDrag.kind === 'scroll') {
        const dyPx = e.clientY - activeBoardDrag.startY;
        rigPivot.position.y = THREE.MathUtils.clamp(
          activeBoardDrag.startRigY - dyPx * activeBoardDrag.unitsPerPx,
          BOARD_LAYOUT.board.scrollClampY[0],
          340
        );
        markShadowDirty(110);
      }
    });

    function endBoardDrag(e) {
      if (workshopCtrl.isActive()) {
        workshopCtrl.onPointerUp(e);
        if (e && e.pointerId != null) {
          try { renderer.domElement.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        return;
      }
      if (!activeBoardDrag) return;
      const wasMovedWago = activeBoardDrag.kind === 'wago' && !activeBoardDrag.moved;
      if (activeBoardDrag.handle?.accentMat) activeBoardDrag.handle.accentMat.emissiveIntensity = 0.45;
      rotationGuideCircle.visible = false;
      activeBoardDrag = null;
      controls.enabled = true;
      renderer.domElement.style.cursor = 'grab';
      markShadowDirty(0);
      if (e && e.pointerId != null) {
        try { renderer.domElement.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      if (wasMovedWago && e) {
        downPos = null;
        if (!drawer.classList.contains('open')) {
          setLabDrawerOpen(true);
        }
      }
    }
    window.addEventListener('pointerup', endBoardDrag);
    window.addEventListener('pointercancel', endBoardDrag);
    window.addEventListener('blur', endBoardDrag);

    function hitTest(clientX, clientY) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      if (meterMode) {
        const activeProbes = probeMarkers.filter((p) => p.secGroup === 0 || p.secGroup === activeSectionId).map((p) => p.hit);
        const probeHits = raycaster.intersectObjects(activeProbes, false);
        if (probeHits.length > 0) return { type: 'probe', probe: probeHits[0].object.userData.probe };
      }
      const activeScrewSet = new Set(getActiveScrews());
      const screwHits = raycaster.intersectObjects(screwHitTargets, false).filter((h) => {
        const s = h.object.userData.screw;
        return activeScrewSet.has(s) && getScrewAccessStatus(s).ok;
      });
      if (screwHits.length > 0) return { type: 'screw', screw: screwHits[0].object.userData.screw };
      if (raycaster.intersectObjects(rcdTestGroup.children, false).length > 0) return { type: 'rcdTest' };
      if (raycaster.intersectObjects(rcdLeverPivot.children, false).length > 0) return { type: 'rcdLever' };
      if (raycaster.intersectObjects(leverGroup.children, false).length > 0) return { type: 'lever' };
      if (activeSectionId === 1 && raycaster.intersectObjects(rockerGroup.children, false).length > 0) return { type: 'wallSwitch' };
      if (activeSectionId === 2 && raycaster.intersectObjects(dblRocker1Group.children, false).length > 0) return { type: 'wallSwitch' };
      if (activeSectionId === 2 && raycaster.intersectObjects(dblRocker2Group.children, false).length > 0) return { type: 'wallSwitch2' };
      if (activeSectionId === 3 && vv1RockerGroup && raycaster.intersectObjects(vv1RockerGroup.children, false).length > 0) return { type: 'wallSwitch' };
      if (activeSectionId === 3 && vv2RockerGroup && raycaster.intersectObjects(vv2RockerGroup.children, false).length > 0) return { type: 'wallSwitch2' };
      if (boxLidOpen) {
        const activeWagoSet = new Set(getActiveWagos());
        const wHits = raycaster.intersectObjects(wagoHitTargets, false).filter((h) => activeWagoSet.has(h.object.userData.wago));
        if (wHits.length > 0) return { type: 'wago', wago: wHits[0].object.userData.wago };
      }
      const activeJbHit = activeSectionId === 2 ? jb2HitMesh : activeSectionId === 3 ? jb3HitMesh : jbHitMesh;
      if (raycaster.intersectObjects([activeJbHit], false).length > 0) return { type: 'junctionBox' };
      return null;
    }

    renderer.domElement.addEventListener('pointerup', (e) => {
      if (activeBoardDrag || !downPos) return;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      if (dist < 14) {
        const hit = hitTest(e.clientX, e.clientY);
        if (hit?.type === 'rcdTest') triggerRcdTest();
        else if (hit?.type === 'rcdLever') setRcdState(!rcdOn);
        else if (hit?.type === 'lever') setBreakerState(!isOn);
        else if (hit?.type === 'wallSwitch') setWallSwitchState(!wallSwitchOn);
        else if (hit?.type === 'wallSwitch2') setWallSwitch2State(!wallSwitch2On);
        else if (hit?.type === 'wago') {
          selectWago(hit.wago);
          if (!drawer.classList.contains('open')) {
            setLabDrawerOpen(true);
          }
        } else if (hit?.type === 'junctionBox') toggleBoxLid();
        else if (hit?.type === 'probe') {
          if (!probeSelA || probeSelB) { probeSelA = hit.probe; probeSelB = null; }
          else if (probeSelA === hit.probe) probeSelA = null;
          else probeSelB = hit.probe;
          refreshProbeColors();
          if (lastMnaSnapshot) updateMeterDisplay(lastMnaSnapshot.circuit);
        } else if (hit?.type === 'screw') {
          const s = hit.screw;
          enqueueScrew(s, s.tightness >= 0.5 ? 0 : 1);
        }
      }
    });

    renderer.domElement.addEventListener('pointermove', (e) => {
      if (activeBoardDrag) return;
      if (e.pointerType === 'mouse') {
        const hCtrl = hitControlHandle(e.clientX, e.clientY);
        if (hCtrl) {
          renderer.domElement.style.cursor = hCtrl.kind === 'scroll' ? 'ns-resize' : 'grab';
          return;
        }
        renderer.domElement.style.cursor = hitTest(e.clientX, e.clientY) ? 'pointer' : 'grab';
      }
    });

    addEventListener('resize', () => {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      applyRendererPixelRatio();
      renderer.setSize(innerWidth, innerHeight);
      pinLabels.resize(innerWidth, innerHeight);
      positionFlowCardSafely();
      if (workshopCtrl.isActive()) {
        workshopCtrl.onViewportResize?.();
      } else if (!userOrbited) {
        setFocusZone(currentFocusZone, activeSectionId, true, { preserveOrbit: true });
      }
      markRenderDirty(300);
    });
    addEventListener('orientationchange', () => {
      setTimeout(() => {
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        applyRendererPixelRatio();
        renderer.setSize(innerWidth, innerHeight);
        pinLabels.resize(innerWidth, innerHeight);
        if (workshopCtrl.isActive()) {
          workshopCtrl.onViewportResize?.();
        } else {
          fitCameraToScene(activeSectionId);
        }
        markRenderDirty(400);
      }, 120);
    });

    // RoverKit-inspired async shader warm-up during idle so first touch rotation has zero stutter
    const scheduleShaderWarmup = () => {
      const gl = renderer.getContext();
      const hasParallel = Boolean(gl?.getExtension?.('KHR_parallel_shader_compile'));
      const runWarmup = () => {
        if (typeof renderer.compileAsync === 'function') {
          renderer.compileAsync(scene, camera).catch(() => {});
        } else {
          renderer.compile(scene, camera);
        }
      };
      if (typeof requestIdleCallback === 'function' && !hasParallel) {
        requestIdleCallback(runWarmup, { timeout: 1200 });
      } else {
        setTimeout(runWarmup, 180);
      }
    };
    scheduleShaderWarmup();

    const occlusionGoalVec = new THREE.Vector3();
    let slowFrameStreak = 0;
    let lastSlowFrameTs = 0;
    const renderWithAdaptiveDpr = (tsNow) => {
      const t0 = performance.now();
      renderer.render(scene, camera);
      const frameMs = performance.now() - t0;
      if (frameMs > 45) {
        lastSlowFrameTs = tsNow;
        slowFrameStreak++;
        if (slowFrameStreak >= 8 && dprScale > 0.56) {
          slowFrameStreak = 0;
          dprScale = Math.max(0.55, +(dprScale * 0.75).toFixed(2));
          applyRendererPixelRatio();
        }
      } else {
        slowFrameStreak = Math.max(0, slowFrameStreak - 1);
      }
    };

    let lastTime = performance.now();
    let lastRenderTs = 0;
    let simAccum = 0;
    markRenderDirty(900);
    (function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let shadowsMoved = false;
      let animMoving = false;
      const dFlip = targetBoardFlipY - rigPivot.rotation.y;
      if (Math.abs(dFlip) > 0.002) {
        rigPivot.rotation.y += dFlip * 0.16;
        shadowsMoved = true;
        animMoving = true;
        if (Math.abs(targetBoardFlipY - rigPivot.rotation.y) <= 0.002) {
          rigPivot.rotation.y = targetBoardFlipY;
          refreshScrewUI();
        }
      }
      const dLever = targetAngle - leverGroup.rotation.z;
      if (Math.abs(dLever) > 0.002) { leverGroup.rotation.z += dLever * 0.22; shadowsMoved = true; animMoving = true; }
      const dRcd = targetRcdAngle - rcdLeverPivot.rotation.z;
      if (Math.abs(dRcd) > 0.002) { rcdLeverPivot.rotation.z += dRcd * 0.22; shadowsMoved = true; animMoving = true; }
      const dRcdPress = (31.6 - rcdTestPress * 1.4) - rcdTestGroup.position.x;
      if (Math.abs(dRcdPress) > 0.01) animMoving = true;
      rcdTestGroup.position.x += dRcdPress * 0.35;
      const dDoor = targetPanelDoorAngle - panelDoorGroup.rotation.z;
      if (Math.abs(dDoor) > 0.002) animMoving = true;
      panelDoorGroup.rotation.z += dDoor * 0.18;
      if (Math.abs(targetSwitchTilt - rockerGroup.rotation.x) > 0.002) animMoving = true;
      rockerGroup.rotation.x += (targetSwitchTilt - rockerGroup.rotation.x) * 0.22;
      if (Math.abs(targetSwitchTilt - dblRocker1Group.rotation.x) > 0.002) animMoving = true;
      dblRocker1Group.rotation.x += (targetSwitchTilt - dblRocker1Group.rotation.x) * 0.22;
      if (Math.abs(targetSwitch2Tilt - dblRocker2Group.rotation.x) > 0.002) animMoving = true;
      dblRocker2Group.rotation.x += (targetSwitch2Tilt - dblRocker2Group.rotation.x) * 0.22;
      if (vv1RockerGroup) {
        if (Math.abs(targetSwitchTilt - vv1RockerGroup.rotation.x) > 0.002) animMoving = true;
        vv1RockerGroup.rotation.x += (targetSwitchTilt - vv1RockerGroup.rotation.x) * 0.22;
      }
      if (vv2RockerGroup) {
        if (Math.abs(targetSwitch2Tilt - vv2RockerGroup.rotation.x) > 0.002) animMoving = true;
        vv2RockerGroup.rotation.x += (targetSwitch2Tilt - vv2RockerGroup.rotation.x) * 0.22;
      }
      const dLid = targetLidAngle - jBoxLidGroup.rotation.x;
      if (Math.abs(dLid) > 0.002) { shadowsMoved = true; animMoving = true; }
      jBoxLidGroup.rotation.x += dLid * 0.18;
      jBoxLid2Group.rotation.x += (targetLidAngle - jBoxLid2Group.rotation.x) * 0.18;
      jBoxLid3Group.rotation.x += (targetLidAngle - jBoxLid3Group.rotation.x) * 0.18;

      if (activeTask || screwQueue.length > 0) { shadowsMoved = true; animMoving = true; }
      if (explodeCtrl.step(dt)) { shadowsMoved = true; animMoving = true; }
      if (asmOpen && asmPlaying && !workshopCtrl.isActive()) {
        const list = wiringMgr.getAssemblyWiresForSection(activeSectionId);
        const total = Math.max(1, list.length);
        asmCursor += dt * 0.85;
        if (asmCursor >= total) {
          asmCursor = total;
          asmPlaying = false;
        }
        refreshAssemblyView();
        animMoving = true;
      }
      if (shadowsMoved) renderer.shadowMap.needsUpdate = true;

      const flowCarrying = !workshopCtrl.isActive() && flowEnabled && Boolean(lastMnaSnapshot?.isConverged) && Math.abs(lastMnaSnapshot?.circuit?.branches?.br_mains?.current ?? 0) > 0.005;
      let wsVis = { animMoving: false, hasFlow: false };
      if (workshopCtrl.isActive()) {
        if (document.body.classList.contains('edu-portal-active')) {
          setContinuityBeep(false);
          wsVis = { animMoving: false, hasFlow: false };
        } else {
          wsVis = workshopCtrl.step(dt, flowEnabled);
          animMoving = animMoving || wsVis.animMoving;
        }
      } else {
        stepScrewdriver(dt);
        if (labXrayCtrl.isEnabled() && lastMnaSnapshot?.circuit) {
          const cir = lastMnaSnapshot.circuit;
          const mcbObj = cir.mcbs?.mcb_main;
          const rcdObj = cir.rcds?.rcd_main;
          const mainsCurrentA = Math.abs(cir.branches?.br_mains?.current ?? 0);
          const hotTerm = Object.values(cir.terminals || {}).reduce((m, t) => Math.max(m, t.temperatureC ?? 25), 25);
          const thermRatio = Math.max(
            (mcbObj?.thermalLoadPercent ?? 0) / 100,
            looseThermalDemo ? 0.85 : Math.max(0, (hotTerm - 35) / 110)
          );
          mcbInternals?.update({
            isClosed: isOn,
            tripped: mcbObj?.state === 'TRIPPED',
            currentA: mainsCurrentA,
            thermalRatio: thermRatio,
            shortCircuit: Boolean(cir.shortCircuitFault),
            dt
          });
          rcdInternals?.update({
            isClosed: rcdOn,
            tripped: rcdObj?.state === 'TRIPPED',
            residualMa: cir.residualCurrentMa ?? 0,
            testPressed: rcdTestPress > 0.1,
            dt
          });
          if (rcdTestPress > 0.1 || looseThermalDemo || Boolean(cir.shortCircuitFault)) {
            animMoving = true;
          }
        }
        if (flowCarrying) {
          wiringMgr.stepFlowPulses(dt, flowEnabled, lastMnaSnapshot);
        }
      }

      if (camAnimActive) {
        controls.target.lerp(camAnimTarget, 0.14);
        camera.position.lerp(camAnimPos, 0.14);
        if (camera.position.distanceTo(camAnimPos) < 0.8 && controls.target.distanceTo(camAnimTarget) < 0.5) {
          camAnimActive = false;
        }
      }

      if (!workshopCtrl.isActive()) {
        if (!simSteady) {
          simAccum += dt;
          if (simAccum >= 0.12) {
            const steps = Math.min(12, Math.max(1, Math.round(simAccum / 0.01)));
            simAccum = 0;
            syncEngineInputs();
            const snap = mnaEngine.runSteps(steps, 0.01);
            applyMnaSnapshotToView(snap);
            markRenderDirty(300);
          }
        } else {
          simAccum = 0;
        }
      }

      const activeFlow = workshopCtrl.isActive() ? (flowEnabled && wsVis.hasFlow) : flowCarrying;
      const controlsChanged = controls.update();
      precisionGridFloor.setCenter(controls.target.x, controls.target.z);
      const occGoal = rigPivot.localToWorld(occlusionGoalVec.set(0, 68, 0));
      const occlusionMoving = occlusionFader.step(dt, occGoal);
      const hasImmediateWork =
        controlsChanged || animMoving || camAnimActive || occlusionMoving || Boolean(activeBoardDrag) || now < renderDirtyUntil;
      if (hasImmediateWork) {
        lastRenderTs = now;
        renderWithAdaptiveDpr(now);
        pinLabels.render(scene, camera);
      } else if (activeFlow && now - lastRenderTs >= (isMobileTouch ? 34 : 16)) {
        lastRenderTs = now;
        renderWithAdaptiveDpr(now);
        pinLabels.render(scene, camera);
      } else if (dprScale < 0.99 && now - lastSlowFrameTs > 1200) {
        dprScale = 1.0;
        slowFrameStreak = 0;
        applyRendererPixelRatio();
        lastRenderTs = now;
        renderer.render(scene, camera);
        pinLabels.render(scene, camera);
      }
    })(lastTime);
  } catch (err) {
    showError('تعذر تحميل النموذج: ' + err.message);
    console.error(err);
  }
}

startApp();
