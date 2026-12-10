import * as THREE from 'three';
import { FreeWorkshopEngine } from './workshopEngine.js';
import { buildLiveWirePreviewPoints, getComponentWorldPos, getFrontPopOutWorldPos, slideWireSegmentOrtho } from './workshopRouter.js';
import { buildWorkshopScene } from './workshopSceneBuilder.js';
import { getTpPreset, verifyGuidedTp } from './tpPresets.js';
import {
  getCatalogItem,
  MAX_DIN_CIRCUIT_DEVICES,
  WIRE_COLOR_OPTIONS,
  WIRE_DIAMETER_OPTIONS,
  WORKSHOP_CATALOG
} from './workshopTypes.js';
import { getDeviceCapabilities, getDeviceSpec } from './deviceRegistry.js';
import { BOARD_LAYOUT, computeZoneFocusBox, computeSafeViewportCamera, measureHudSafeInsets } from './boardLayout.js';
import { createMultifilarExportModal } from './multifilarExportModal.js';
import { getActiveStandard } from '../standards/electricalStandards.js';
import { t as i18n } from '../i18n/translations.js';
import {
  playBlocked,
  playBreakerFlip,
  playDoorbellChime,
  playFaultTrip,
  playRatchetTick,
  playSnapClip,
  setMainsHum
} from '../ui/haptics.js';

const CATEGORY_TABS = [
  { id: 'din', label: 'قواطع DIN' },
  { id: 'contactor', label: 'كونتاكتور 3~', industrial: true },
  { id: 'junction', label: 'علب التفرع' },
  { id: 'control', label: 'أزرار ومفاتيح' },
  { id: 'load', label: 'أحمال وإنارة' }
];

export function createWorkshopController({
  parentGroup,
  renderer,
  camera,
  controls,
  rigPivot,
  matSys,
  boardFinishPresets,
  getBoardFinish,
  onSelectBoardFinish,
  onResetRig,
  markRenderDirty,
  markShadowDirty
}) {
  const engine = new FreeWorkshopEngine('single_230v');
  let sceneHandle = null;
  let initPromise = null;
  let isActive = false;

  let toolMode = 'interact'; // 'interact' | 'place' | 'wire' | 'screwdriver'
  let catalogCat = 'din';
  let placingKind = 'mcb_1pn';
  let catalogOpen = false;
  let wireColor = 'RED';
  let wireDiameter = 1.5;
  let wireRole = 'L';
  let selectedTerminalId = null;
  let manualRouteMode = false;
  let wireDraftVias = [];
  let wireHoverTarget = null;
  let selectedWireId = null;
  let selectedCompId = null;
  let movingCompId = null;
  let wirePickCompId = null;
  let safeBranchState = null;
  let selectedJBoxGrommets = {};
  let wireXray = false;
  let boardLocked = false;
  let showIndustrial = false;
  let activeTpId = null;
  let tpShowingSolution = false;
  let enclosureMode = 'domestic';
  let prevBellRinging = {};
  let coverOpen = true;
  let prevTripped = false;
  let toastText = '';
  let toastUntil = 0;
  let toastActions = null;
  let dismissedViolationKey = '';
  let resetConfirmUntil = 0;
  let resetConfirmTimer = null;
  let obStep = 0;
  let lastAlertKey = '';
  let userLockOverride = null;
  let wsMeterMode = false;
  let wsMeterTermIdA = null;
  let wsMeterTermIdB = null;
  let wsDockCollapsed = false;
  let wsFocusOpen = false;
  let currentWsFocusView = 'all';
  let wsUserOrbited = false;
  let wsCamAnimActive = false;
  const wsCamTarget = new THREE.Vector3();
  const wsCamPos = new THREE.Vector3();
  const wsDragStartCamPos = new THREE.Vector3();
  const wsDragStartTarget = new THREE.Vector3();
  const WS_CAM_DIR = new THREE.Vector3(0.95, 0.08, 0.22).normalize();
  controls.addEventListener('start', () => {
    wsCamAnimActive = false;
    wsDragStartCamPos.copy(camera.position);
    wsDragStartTarget.copy(controls.target);
  });
  controls.addEventListener('end', () => {
    if (!isActive || wsCamAnimActive) return;
    if (camera.position.distanceTo(wsDragStartCamPos) > 10 || controls.target.distanceTo(wsDragStartTarget) > 6) {
      wsUserOrbited = true;
    }
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const _rigCenter = new THREE.Vector3();
  const _rigNormal = new THREE.Vector3();
  const _handlePos = new THREE.Vector3();
  const _tmpVecA = new THREE.Vector3();
  const _tmpVecB = new THREE.Vector3();
  const _segDragPlane = new THREE.Plane();
  const activePointers = new Map();
  let downPos = null;
  let activeDrag = null; // rotate | scroll | screw | wire_seg
  let accumSpin = 0;
  let accumAngleHaptic = 0;

  // DOM refs
  const wsDockEl = document.getElementById('workshopDock');
  const wsSupplyBtn = document.getElementById('wsSupplyBtn');
  const wsLockBtn = document.getElementById('wsLockBtn');
  const wsSelectedBar = document.getElementById('wsSelectedBar');
  const wsSelectedTitle = document.getElementById('wsSelectedTitle');
  const wsRatingBtn = document.getElementById('wsRatingBtn');
  const wsMoveBtn = document.getElementById('wsMoveBtn');
  const wsDeleteCompBtn = document.getElementById('wsDeleteCompBtn');
  const wsWireBox = document.getElementById('wsWireBox');
  const wsWireHint = document.getElementById('wsWireHint');
  const wsWireTermsRow = document.getElementById('wsWireTermsRow');
  const wsWireRouteRow = document.getElementById('wsWireRouteRow');
  const wsWireColorsRow = document.getElementById('wsWireColorsRow');
  const wsWireDiaRow = document.getElementById('wsWireDiaRow');
  const wsCatalogBox = document.getElementById('wsCatalogBox');
  const wsCatTabsRow = document.getElementById('wsCatTabsRow');
  const wsCatalogCardsRow = document.getElementById('wsCatalogCardsRow');
  const wsToolsRow = document.getElementById('wsToolsRow');
  const wsBoardBtn = document.getElementById('wsBoardBtn');
  const wsCoverBtn = document.getElementById('wsCoverBtn');
  const wsExportBtn = document.getElementById('wsExportBtn');
  const wsTpExportBtn = document.getElementById('wsTpExportBtn');
  const wsFinishBtn = document.getElementById('wsFinishBtn');
  const wsResetBtn = document.getElementById('wsResetBtn');
  const wsFlipBtn = document.getElementById('wsFlipBtn');
  const wsHelpBtn = document.getElementById('wsHelpBtn');
  const wsLiveGuideEl = document.getElementById('wsLiveGuide');
  const wsQuickFocusRow = document.getElementById('wsQuickFocusRow');
  const wsObModal = document.getElementById('wsOnboardingModal');
  const wsObBody = document.getElementById('wsObBody');
  const wsObDots = document.getElementById('wsObDots');
  const wsObNextBtn = document.getElementById('wsObNextBtn');
  const wsObSkipBtn = document.getElementById('wsObSkipBtn');
  const wsTpBanner = document.getElementById('wsTpBanner');
  const wsTpTitle = document.getElementById('wsTpTitle');
  const wsTpGoal = document.getElementById('wsTpGoal');
  const wsTpVerifyBtn = document.getElementById('wsTpVerifyBtn');
  const wsTpSolutionBtn = document.getElementById('wsTpSolutionBtn');
  const wsTpParallelLink = document.getElementById('wsTpParallelLink');
  const wsTpCollapseBtn = document.getElementById('wsTpCollapseBtn');
  const wsTpExitBtn = document.getElementById('wsTpExitBtn');
  const wsIndBar = document.getElementById('wsIndBar');
  const wsUndoBtn = document.getElementById('wsUndoBtn');
  const wsRedoBtn = document.getElementById('wsRedoBtn');
  const wsMeterBtn = document.getElementById('wsMeterBtn');
  const wsDockCollapseBtn = document.getElementById('wsDockCollapseBtn');
  const wsFocusToggleBtn = document.getElementById('wsFocusToggleBtn');
  const meterCardEl = document.getElementById('meterCard');
  const meterLcdEl = document.getElementById('meterLcd');
  const meterPairLabelEl = document.getElementById('meterPairLabel');
  const meterHintEl = document.getElementById('meterHint');
  let tpBannerCollapsed = typeof window !== 'undefined' && (window.innerWidth < 1120 || window.innerHeight <= 760);

  const lampStatusEl = document.getElementById('lampStatus');
  const mnaReadoutEl = document.getElementById('mnaReadout');
  const safetyAlertPillEl = document.getElementById('safetyAlertPill');

  const ONBOARDING_STEPS = [
    '1️⃣ <strong>ركّب القطع:</strong> اضغط على زر <b>➕ القطع</b> في الأسفل، اختر القاطع أو المصباح ثم اضغط على أي مربع أخضر على اللوحة.',
    '2️⃣ <strong>صِل الأسلاك بأمان:</strong> اضغط <b>🔌 تسليك</b> ثم المس النقطة الصفراء الأولى فالثانية، ويمكنك شد البراغي عبر <b>🪛 مفك</b>.',
    '3️⃣ <strong>جرّب واكتشف الأعطال:</strong> اضغط <b>👆 تشغيل</b> وارفَع القواطع لتجربة دارتك؛ عند أي خطأ سيشرح لك التطبيق السبب والحل فوراً!'
  ];

  function renderOnboardingModal() {
    if (!wsObModal || !wsObBody || !wsObDots || !wsObNextBtn) return;
    wsObBody.innerHTML = ONBOARDING_STEPS[obStep];
    wsObDots.innerHTML = ONBOARDING_STEPS.map((_, idx) => `<span class="ws-ob-dot${idx === obStep ? ' active' : ''}"></span>`).join('');
    wsObNextBtn.textContent = obStep >= ONBOARDING_STEPS.length - 1 ? 'ابدأ العمل ✓' : 'التالي ←';
  }

  function openOnboarding(force = false) {
    if (!wsObModal) return;
    let seen = false;
    try { seen = localStorage.getItem('eleclab_ws_onboarded_v1') === '1'; } catch (_) {}
    if (!force && seen) return;
    obStep = 0;
    renderOnboardingModal();
    wsObModal.style.display = 'flex';
  }

  function closeOnboarding() {
    if (!wsObModal) return;
    wsObModal.style.display = 'none';
    try { localStorage.setItem('eleclab_ws_onboarded_v1', '1'); } catch (_) {}
  }

  if (wsObNextBtn) {
    wsObNextBtn.addEventListener('click', () => {
      if (obStep < ONBOARDING_STEPS.length - 1) {
        obStep++;
        renderOnboardingModal();
      } else {
        closeOnboarding();
      }
      playSnapClip();
    });
  }
  if (wsObSkipBtn) {
    wsObSkipBtn.addEventListener('click', () => {
      closeOnboarding();
      playSnapClip();
    });
  }

  function showToast(msg, actions = null, durationMs = 3200) {
    toastText = msg || '';
    toastActions = actions;
    toastUntil = performance.now() + durationMs;
    syncTelemetryUI(engine.getTelemetry());
  }

  function getSuggestedFixAr(v) {
    return v?.fixAr || i18n('compliance.default_fix');
  }

  function updateLockUI() {
    if (!wsLockBtn) return;
    wsLockBtn.classList.toggle('active', boardLocked);
    wsLockBtn.textContent = boardLocked ? '🔒 مثبتة' : '🔓 حر';
    controls.enabled = true;
    controls.enableRotate = !boardLocked;
  }

  function syncTpBannerCollapseUI() {
    if (!wsTpBanner) return;
    wsTpBanner.dataset.collapsed = tpBannerCollapsed ? '1' : '0';
    if (wsTpCollapseBtn) {
      wsTpCollapseBtn.setAttribute('aria-expanded', tpBannerCollapsed ? 'false' : 'true');
      wsTpCollapseBtn.textContent = tpBannerCollapsed ? '▸' : '▾';
    }
  }

  function syncFocusToggleUI() {
    if (wsDockEl) wsDockEl.dataset.focusOpen = wsFocusOpen ? '1' : '0';
    if (wsFocusToggleBtn) {
      wsFocusToggleBtn.classList.toggle('active', wsFocusOpen);
      wsFocusToggleBtn.setAttribute('aria-expanded', wsFocusOpen ? 'true' : 'false');
    }
  }

  function syncDockCollapseUI() {
    if (wsDockEl) wsDockEl.dataset.collapsed = wsDockCollapsed ? '1' : '0';
    if (wsDockCollapseBtn) {
      wsDockCollapseBtn.setAttribute('aria-expanded', wsDockCollapsed ? 'false' : 'true');
      wsDockCollapseBtn.textContent = i18n(wsDockCollapsed ? 'ws.expand' : 'ws.collapse');
    }
    syncFocusToggleUI();
    if (typeof document !== 'undefined') {
      const hasTray = isActive && !wsDockCollapsed && (toolMode === 'wire' || (toolMode === 'place' && catalogOpen));
      document.body.classList.toggle('ws-panel-open', hasTray);
    }
  }

  function setDockCollapsed(collapsed, { syncBanner = true } = {}) {
    wsDockCollapsed = Boolean(collapsed);
    if (wsDockCollapsed) wsFocusOpen = false;
    syncDockCollapseUI();
    if (syncBanner && !wsDockCollapsed && typeof window !== 'undefined' && (window.innerWidth <= 560 || window.innerHeight <= 740)) {
      tpBannerCollapsed = true;
      syncTpBannerCollapseUI();
    }
  }

  wsTpCollapseBtn?.addEventListener('click', () => {
    tpBannerCollapsed = !tpBannerCollapsed;
    syncTpBannerCollapseUI();
    if (!tpBannerCollapsed && typeof window !== 'undefined' && (window.innerWidth <= 560 || window.innerHeight <= 740)) {
      setDockCollapsed(true, { syncBanner: false });
    }
    renderLiveGuide();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => { if (isActive && !wsUserOrbited) setWorkshopFocus(currentWsFocusView, false, { preserveOrbit: true }); });
    }
  });

  function renderTpBanner() {
    if (!wsTpBanner) return;
    const preset = activeTpId ? getTpPreset(activeTpId) : null;
    if (!isActive || !preset) {
      wsTpBanner.style.display = 'none';
      return;
    }
    wsTpBanner.style.display = 'flex';
    syncTpBannerCollapseUI();
    if (wsTpTitle) wsTpTitle.textContent = `🎯 ${preset.code} — ${preset.titleAr}`;
    if (wsTpGoal) wsTpGoal.textContent = tpShowingSolution ? `👁️ الحل النموذجي معروض: ${preset.testHintAr}` : preset.goalAr;
    if (wsTpSolutionBtn) {
      wsTpSolutionBtn.textContent = tpShowingSolution ? '🔄 أعد بنفسك' : '👁️ الحل النموذجي';
      wsTpSolutionBtn.classList.toggle('active', tpShowingSolution);
    }
    if (wsTpParallelLink) {
      wsTpParallelLink.style.display = preset.parallelId ? 'inline-flex' : 'none';
      if (preset.parallelId) wsTpParallelLink.href = `./parallel.html?tp=${preset.id}`;
    }
  }

  function updateFlipUI() {
    if (!wsFlipBtn) return;
    const isRear = isViewingRear();
    wsFlipBtn.classList.toggle('active', isRear);
    wsFlipBtn.textContent = isRear ? '🔄 أمام اللوحة' : '🔄 خلف اللوحة';
  }

  function syncHistoryButtons() {
    if (wsUndoBtn) wsUndoBtn.disabled = !engine.canUndo();
    if (wsRedoBtn) wsRedoBtn.disabled = !engine.canRedo();
  }

  function renderWorkshopMeterCard() {
    if (!isActive || !wsMeterMode || !meterCardEl) return;
    const tA = wsMeterTermIdA ? engine.getTerminalById(wsMeterTermIdA) : null;
    const tB = wsMeterTermIdB ? engine.getTerminalById(wsMeterTermIdB) : null;
    if (!tA) {
      wsMeterTermIdA = null;
      wsMeterTermIdB = null;
      if (meterPairLabelEl) meterPairLabelEl.textContent = 'الملتيمتر الرقمي — المس أي مربط على اللوحة';
      if (meterLcdEl) meterLcdEl.textContent = '--- V AC';
      if (meterHintEl) meterHintEl.textContent = 'اختر نقطة أولى ثم ثانية لقياس فرق الجهد (230V / 400V)';
      return;
    }
    const vRms = engine.getTerminalVoltageDiffRms(tA.id, tB?.id || null);
    if (tB) {
      if (meterPairLabelEl) meterPairLabelEl.textContent = `${tA.label} ↔ ${tB.label}`;
      if (meterLcdEl) meterLcdEl.textContent = `${vRms.toFixed(1)} V AC`;
      if (meterHintEl) {
        meterHintEl.textContent = vRms >= 350
          ? '⚡ جهد خط ثلاثي الطور (400V~)'
          : vRms >= 50
            ? '⚠ جهد فعّال حاضر (تحت التوتر)'
            : '✓ لا يوجد فرق جهد خطر';
      }
    } else {
      if (meterPairLabelEl) meterPairLabelEl.textContent = `${tA.label} نسبة إلى الأرضي N`;
      if (meterLcdEl) meterLcdEl.textContent = `${vRms.toFixed(1)} V AC`;
      if (meterHintEl) meterHintEl.textContent = 'المس مربطاً ثانياً لقياس الفرق بينهما أو أعد النقر للتصفير';
    }
  }

  function setMeterMode(next) {
    wsMeterMode = Boolean(next);
    if (!wsMeterMode) {
      wsMeterTermIdA = null;
      wsMeterTermIdB = null;
    }
    if (wsMeterBtn) {
      wsMeterBtn.classList.toggle('active', wsMeterMode);
      wsMeterBtn.setAttribute('aria-pressed', wsMeterMode ? 'true' : 'false');
    }
    const drawerMeter = document.getElementById('meterBtn');
    if (drawerMeter && isActive) drawerMeter.classList.toggle('active', wsMeterMode);
    if (meterCardEl && isActive) {
      meterCardEl.classList.toggle('visible', wsMeterMode);
      if (wsMeterMode) renderWorkshopMeterCard();
    }
    if (isActive) {
      rebuildVisuals();
      renderLiveGuide();
    }
    return wsMeterMode;
  }

  function performUndo() {
    if (!engine.undo()) return false;
    selectedCompId = null;
    movingCompId = null;
    selectedTerminalId = null;
    wireDraftVias = [];
    wireHoverTarget = null;
    selectedWireId = null;
    rebuildVisuals();
    renderSelectedCompBar();
    renderWireBar();
    renderCatalogBar();
    syncHistoryButtons();
    playSnapClip();
    showToast('↩ تم التراجع عن آخر خطوة');
    return true;
  }

  function performRedo() {
    if (!engine.redo()) return false;
    selectedCompId = null;
    movingCompId = null;
    selectedTerminalId = null;
    wireDraftVias = [];
    wireHoverTarget = null;
    selectedWireId = null;
    rebuildVisuals();
    renderSelectedCompBar();
    renderWireBar();
    renderCatalogBar();
    syncHistoryButtons();
    playSnapClip();
    showToast('↪ تم استرجاع الخطوة');
    return true;
  }

  wsUndoBtn?.addEventListener('click', performUndo);
  wsRedoBtn?.addEventListener('click', performRedo);
  wsMeterBtn?.addEventListener('click', () => {
    setMeterMode(!wsMeterMode);
    playSnapClip();
  });
  wsDockCollapseBtn?.addEventListener('click', () => {
    setDockCollapsed(!wsDockCollapsed);
    renderLiveGuide();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => { if (isActive && !wsUserOrbited) setWorkshopFocus(currentWsFocusView, false, { preserveOrbit: true }); });
    }
    playSnapClip();
  });
  wsFocusToggleBtn?.addEventListener('click', () => {
    wsFocusOpen = !wsFocusOpen;
    if (wsFocusOpen && wsDockCollapsed) setDockCollapsed(false, { syncBanner: false });
    syncFocusToggleUI();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => { if (isActive && !wsUserOrbited) setWorkshopFocus(currentWsFocusView, false, { preserveOrbit: true }); });
    }
    playSnapClip();
  });

  function renderLiveGuide() {
    if (!wsLiveGuideEl) return;
    const hideForMobileTp = Boolean(activeTpId && !tpBannerCollapsed && typeof window !== 'undefined' && window.innerWidth <= 760);
    const selTerm = selectedTerminalId ? engine.getTerminalById(selectedTerminalId) : null;
    const selWire = selectedWireId ? engine.getWires().find((w) => w.id === selectedWireId) : null;
    const showActiveGuide = Boolean(
      isActive &&
        !hideForMobileTp &&
        (movingCompId ||
          (toolMode === 'wire' && selTerm) ||
          toolMode === 'screwdriver')
    );
    wsLiveGuideEl.style.display = showActiveGuide ? 'block' : 'none';
    if (!showActiveGuide) return;
    if (movingCompId) {
      wsLiveGuideEl.textContent = '📍 اضغط على أي مربع أخضر على اللوحة لنقل القطعة إليه.';
    } else if (toolMode === 'wire' && selTerm) {
      wsLiveGuideEl.textContent = manualRouteMode
        ? `📍 الرسم اليدوي: المس اللوحة لوضع نقطة [${wireDraftVias.length}] ثم المربط الثاني.`
        : `🔌 اختر المربط الثاني (أو القطعة الهدف) لإكمال السلك من (${selTerm.label}).`;
    } else if (toolMode === 'screwdriver') {
      wsLiveGuideEl.textContent = '🪛 اضغط على أي مربط برغي واسحب يميناً للشد أو يساراً للفك.';
    }
  }

  function toggleBoardFlip(forceRear = null) {
    const currentlyRear = Math.abs(rigPivot.rotation.y) > Math.PI / 2;
    const wantRear = forceRear === null ? !currentlyRear : Boolean(forceRear);
    if (wantRear !== currentlyRear) {
      const rearBtn = document.getElementById('rearViewBtn');
      if (rearBtn) {
        rearBtn.click();
      } else {
        rigPivot.rotation.y = wantRear ? Math.PI : 0;
      }
    }
    if (wsFlipBtn) {
      wsFlipBtn.classList.toggle('active', wantRear);
      wsFlipBtn.textContent = wantRear ? '🔄 أمام اللوحة' : '🔄 خلف اللوحة';
    }
    markShadowDirty(0);
    markRenderDirty(900);
  }

  function setWorkshopFocus(view, immediate = false, { preserveOrbit = false } = {}) {
    const resolvedView = view === 'rear' ? currentWsFocusView : view;
    if (view !== 'rear') currentWsFocusView = view;
    if (!preserveOrbit) wsUserOrbited = false;
    if (wsQuickFocusRow) {
      wsQuickFocusRow.querySelectorAll('[data-ws-view]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.wsView === view);
      });
    }
    if (view === 'rear') {
      toggleBoardFlip(true);
      return;
    }
    if (Math.abs(rigPivot.rotation.y) > Math.PI / 2) {
      toggleBoardFlip(false);
    }
    const vw = renderer.domElement.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280);
    const vh = renderer.domElement.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 800);
    const isMobileLand = vw > vh && vh < 560;
    const isPortrait = camera.aspect < 0.78;
    const pad = isMobileLand ? 1.32 : isPortrait ? 1.08 : 1.04;
    const focusBox = computeZoneFocusBox(
      resolvedView,
      engine?.getComponents?.() ?? [],
      (c, all) => getComponentWorldPos(c, all, engine?.getEnclosureMode?.() ?? null),
      getDeviceSpec,
      isMobileLand,
      BOARD_LAYOUT
    );
    const insets = measureHudSafeInsets({ workshopActive: true, viewportW: vw, viewportH: vh });
    const framed = computeSafeViewportCamera(focusBox, {
      vFovDeg: camera.fov,
      aspect: camera.aspect,
      viewportW: vw,
      viewportH: vh,
      ...insets,
      pad,
      camDir: [WS_CAM_DIR.x, WS_CAM_DIR.y, WS_CAM_DIR.z]
    });
    wsCamTarget.set(...framed.target);
    wsCamPos.set(...framed.position);
    if (immediate) {
      wsCamAnimActive = false;
      controls.target.copy(wsCamTarget);
      camera.position.copy(wsCamPos);
      controls.update();
      markRenderDirty(400);
    } else {
      wsCamAnimActive = true;
      markRenderDirty(800);
    }
  }

  function updateWirePreviewVisual() {
    if (!sceneHandle) return;
    if (activeDrag?.kind === 'wire_seg') {
      sceneHandle.setWirePreview(activeDrag.previewPts, [], 0x22d3ee, null, null, activeDrag.wireId);
      return;
    }
    if (toolMode !== 'wire' || !selectedTerminalId) {
      sceneHandle.setWirePreview([]);
      return;
    }
    const tFrom = engine.getTerminalById(selectedTerminalId);
    if (!tFrom) {
      sceneHandle.setWirePreview([]);
      return;
    }
    const pFrom = engine.getTerminalWorldPos(tFrom);
    const colHex = WIRE_COLOR_OPTIONS.find((o) => o.color === wireColor)?.hex ?? 0x00e676;
    let targetPos = null;
    let targetDir = null;
    let snapPos = null;
    let snapDir = null;
    let endTerm = null;
    if (wireHoverTarget?.kind === 'terminal' && wireHoverTarget.term && wireHoverTarget.term.id !== tFrom.id) {
      endTerm = wireHoverTarget.term;
      targetPos = engine.getTerminalWorldPos(endTerm);
      targetDir = endTerm.exitDir;
      snapPos = targetPos;
      snapDir = targetDir;
    } else if (wireHoverTarget?.kind === 'point') {
      targetPos = wireHoverTarget.point;
    }
    const allComps = engine.getComponents();
    const fromComp = allComps.find((c) => c.id === tFrom.componentId) ?? null;
    const toComp = endTerm ? allComps.find((c) => c.id === endTerm.componentId) ?? null : null;
    if (endTerm && endTerm.isRear && sceneHandle.isBoardVisible() && !isViewingRear() && !sceneHandle.isWireXray()) {
      snapPos = getFrontPopOutWorldPos(endTerm, toComp, allComps);
      snapDir = [1, 0, 0];
    }
    const pts = buildLiveWirePreviewPoints(pFrom, tFrom.exitDir, wireDraftVias, targetPos, targetDir, 0, {
      fromTerm: tFrom,
      toTerm: endTerm,
      fromComp,
      toComp,
      allComponents: allComps,
      role: wireRole,
      fromGrommetKey: fromComp ? selectedJBoxGrommets[fromComp.id] ?? null : null,
      toGrommetKey: toComp ? selectedJBoxGrommets[toComp.id] ?? null : null
    });
    sceneHandle.setWirePreview(pts, wireDraftVias, colHex, snapPos, snapDir);
    markRenderDirty(120);
  }

  function rebuildVisuals() {
    if (!sceneHandle) return;
    const tel = engine.getTelemetry();
    sceneHandle.rebuildSceneContent(
      engine,
      toolMode === 'place' ? placingKind : null,
      selectedTerminalId,
      selectedWireId,
      toolMode === 'wire' || toolMode === 'screwdriver' || wsMeterMode,
      movingCompId,
      tel?.complianceFindings ?? tel?.violations ?? [],
      selectedJBoxGrommets
    );
    updateWirePreviewVisual();
    markShadowDirty(0);
    markRenderDirty(500);
    renderLiveGuide();
    syncTelemetryUI(tel);
    syncHistoryButtons();
  }

  function isViewingRear() {
    if (!sceneHandle) return false;
    _rigNormal.set(1, 0, 0).applyQuaternion(rigPivot.getWorldQuaternion(new THREE.Quaternion())).normalize();
    _rigCenter.set(...BOARD_LAYOUT.board.rigCenter).applyMatrix4(rigPivot.matrixWorld);
    return camera.position.clone().sub(_rigCenter).dot(_rigNormal) < 0;
  }

  function renderAlertContent({ cssClass, text, fixText = '', actions = null, onDismiss = null }) {
    if (!safetyAlertPillEl) return;
    safetyAlertPillEl.className = cssClass;
    safetyAlertPillEl.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'alert-head-row';
    const span = document.createElement('span');
    span.textContent = text;
    head.appendChild(span);
    if (onDismiss) {
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'alert-close-btn';
      closeBtn.setAttribute('aria-label', i18n('alert.close_aria'));
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onDismiss();
      });
      head.appendChild(closeBtn);
    }
    safetyAlertPillEl.appendChild(head);
    if (fixText) {
      const fixEl = document.createElement('div');
      fixEl.style.fontSize = '10.5px';
      fixEl.style.color = '#cbd5e1';
      fixEl.textContent = fixText;
      safetyAlertPillEl.appendChild(fixEl);
    }
    if (Array.isArray(actions) && actions.length > 0) {
      const row = document.createElement('div');
      row.className = 'alert-actions-row';
      actions.forEach((act) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'alert-cta-btn' + (act.variant === 'primary' ? ' primary' : '');
        b.textContent = act.label;
        b.addEventListener('click', (ev) => {
          ev.stopPropagation();
          act.onClick?.();
        });
        row.appendChild(b);
      });
      safetyAlertPillEl.appendChild(row);
    }
  }

  function syncTelemetryUI(t) {
    if (!isActive || !t) return;
    if (lampStatusEl) {
      lampStatusEl.className = t.isTripped ? 'unlit' : t.isPowered ? 'lit' : 'unlit';
      const anyMotor = Object.values(t.motorRunning).some(Boolean);
      const anyLamp = Object.values(t.lampLitRatio).some((r) => r > 0.1);
      const activePreset = activeTpId ? getTpPreset(activeTpId) : null;
      const readyFallback = activePreset
        ? `${activePreset.code} • \u2066${t.supplyMode === 'three_400v' ? '400V 3~' : '230V 1~'}\u2069`
        : i18n(t.supplyMode === 'three_400v' ? 'status.ready_3p' : 'status.ready_1p');
      lampStatusEl.textContent = t.isTripped
        ? i18n('status.trip')
        : anyMotor
          ? i18n('status.motor_running')
          : anyLamp
            ? i18n('status.lit')
            : readyFallback;
    }
    if (mnaReadoutEl) {
      const isInd = enclosureMode === 'industrial';
      if (wsIndBar) {
        wsIndBar.style.display = isActive && isInd ? 'flex' : 'none';
        if (isInd) {
          wsIndBar.querySelectorAll('[data-ind-tp]').forEach((btn) => {
            const val = btn.dataset.indTp;
            const active = val === 'free' ? !activeTpId : Number(val) === Number(activeTpId);
            btn.classList.toggle('active', active);
          });
        }
      }
      syncCoverBtnUI();
      if (wsMeterMode) renderWorkshopMeterCard();
      const hasMajorViolation = t.violations.some((item) => item.severity !== 'suggestion');
      mnaReadoutEl.className = t.isTripped ? 'danger' : hasMajorViolation ? 'warn' : '';
      mnaReadoutEl.textContent = `\u2066${t.totalVoltageV.toFixed(0)}V • ${t.totalCurrentA.toFixed(2)}A\u2069 • القواطع: ${t.dinDeviceCount}/${MAX_DIN_CIRCUIT_DEVICES} • أسلاك: ${t.wireCount}`;
    }
    if (safetyAlertPillEl) {
      const now = performance.now();
      if (t.violations.length === 0) dismissedViolationKey = '';
      if (now < toastUntil && toastText) {
        const actLabels = Array.isArray(toastActions) ? toastActions.map((a) => a.label).join('|') : '';
        const key = `toast:${toastText}:${Math.round(toastUntil)}:${actLabels}`;
        if (key !== lastAlertKey) {
          lastAlertKey = key;
          renderAlertContent({
            cssClass: 'visible warn',
            text: toastText,
            actions: toastActions,
            onDismiss: () => {
              toastUntil = 0;
              toastActions = null;
              lastAlertKey = '';
              syncTelemetryUI(engine.getTelemetry());
            }
          });
        }
      } else {
        if (toastActions) toastActions = null;
        const v = t.violations[0];
        const vKey = v ? `${v.id}|${v.messageAr}` : '';
        if (v && vKey !== dismissedViolationKey) {
          const key = `viol:${v.severity}:${vKey}:${t.violations.length}`;
          if (key !== lastAlertKey) {
            lastAlertKey = key;
            const cssClass =
              v.severity === 'error'
                ? 'visible'
                : v.severity === 'suggestion'
                  ? 'visible info'
                  : 'visible warn';
            const extraCount = t.violations.length > 1 ? ` (+${t.violations.length - 1})` : '';
            renderAlertContent({
              cssClass,
              text: `${v.messageAr}${extraCount}`,
              fixText: getSuggestedFixAr(v),
              onDismiss: () => {
                dismissedViolationKey = vKey;
                lastAlertKey = '';
                syncTelemetryUI(engine.getTelemetry());
              }
            });
          }
        } else if (lastAlertKey !== 'none') {
          lastAlertKey = 'none';
          safetyAlertPillEl.className = '';
          safetyAlertPillEl.innerHTML = '';
        }
      }
    }
    if (wsSupplyBtn) {
      wsSupplyBtn.textContent = t.supplyMode === 'three_400v' ? '400V 3~' : '230V 1~';
      wsSupplyBtn.classList.toggle('active', t.supplyMode === 'three_400v');
    }
  }

  function renderSelectedCompBar() {
    if (!wsSelectedBar) return;
    const comp = engine.getComponents().find((c) => c.id === selectedCompId);
    if (!comp || toolMode === 'wire') {
      wsSelectedBar.style.display = 'none';
      return;
    }
    wsSelectedBar.style.display = 'flex';
    if (wsSelectedTitle) wsSelectedTitle.textContent = comp.label;
    const caps = getDeviceCapabilities(comp.kind);
    const hasRating = Boolean(caps.supportsRating || caps.supportsDelay);
    if (wsRatingBtn) {
      wsRatingBtn.style.display = hasRating ? 'inline-flex' : 'none';
      wsRatingBtn.textContent = caps.supportsDelay ? `⏱ الزمن (${comp.delaySec}s)` : `العيار (${comp.ratingA}A)`;
    }
    if (wsMoveBtn) {
      const isMoving = movingCompId === comp.id;
      wsMoveBtn.classList.toggle('active', isMoving);
      wsMoveBtn.textContent = isMoving ? '✕ إلغاء النقل' : '↔ نقل';
    }
    renderLiveGuide();
  }

  function handleWireTerminalPick(term) {
    if (!term) return;
    safeBranchState = null;
    const clickedId = term.id;
    if (!selectedTerminalId) {
      selectedTerminalId = clickedId;
      wireDraftVias = [];
      wireHoverTarget = null;
      selectedWireId = null;
      const pk = term.portKey || '';
      const rh = term.roleHint || 'L';
      if (rh === 'PE' || pk.startsWith('PE')) {
        wireColor = 'GREEN_YELLOW';
        wireRole = 'PE';
      } else if (rh === 'N' || pk.startsWith('N_') || pk === 'N' || pk === 'A2' || pk === 'X2' || pk.startsWith('WN')) {
        wireColor = 'BLUE';
        wireRole = 'N';
      } else if (rh === 'COIL' || rh === 'CONTACT' || pk.startsWith('WR2') || pk.startsWith('N1') || pk.startsWith('N2')) {
        wireColor = 'VIOLET';
        wireRole = rh === 'COIL' ? 'COIL' : 'CONTACT';
      } else if (rh === 'SWITCHED_RETURN') {
        wireColor = 'ORANGE';
        wireRole = 'SWITCHED_RETURN';
      } else if (pk.startsWith('L2') || pk === 'V1') {
        wireColor = 'BROWN';
        wireRole = 'L';
      } else if (pk.startsWith('L3') || pk === 'W1') {
        wireColor = 'BLACK';
        wireRole = 'L';
      } else {
        wireColor = 'RED';
        wireRole = 'L';
      }
      const pickedComp = engine.getComponents().find((c) => c.id === term.componentId);
      const pickedCaps = getDeviceCapabilities(pickedComp?.kind);
      if (pickedCaps.defaultWireMm2) {
        wireDiameter = pickedCaps.defaultWireMm2;
      } else if ((pickedCaps.isBreaker && !pickedCaps.isRcd && (pickedComp?.ratingA ?? 16) >= 16) || rh === 'PE') {
        wireDiameter = 2.5;
      } else if (pickedComp && !pickedCaps.isRcd && !pickedCaps.isJBox) {
        wireDiameter = 1.5;
      }
      wirePickCompId = null;
      playSnapClip();
      rebuildVisuals();
      renderWireBar();
    } else if (selectedTerminalId === clickedId) {
      selectedTerminalId = null;
      manualRouteMode = false;
      wireDraftVias = [];
      wireHoverTarget = null;
      selectedJBoxGrommets = {};
      rebuildVisuals();
      renderWireBar();
    } else {
      const tFrom = engine.getTerminalById(selectedTerminalId);
      const fromGrommetKey = tFrom ? selectedJBoxGrommets[tFrom.componentId] ?? null : null;
      const toGrommetKey = selectedJBoxGrommets[term.componentId] ?? null;
      engine.recordCheckpoint();
      const created = engine.addWire(selectedTerminalId, clickedId, wireColor, wireDiameter, wireRole, {
        customVias: wireDraftVias,
        fromGrommetKey,
        toGrommetKey
      });
      selectedTerminalId = null;
      manualRouteMode = false;
      wireDraftVias = [];
      wireHoverTarget = null;
      wirePickCompId = null;
      selectedJBoxGrommets = {};
      if (created) {
        selectedWireId = created.id;
        playSnapClip();
        showToast(`تم توصيل سلك (\u2066${wireDiameter}mm²\u2069) — اسحب نقاطه الزرقاء لتعديله بحرية`);
      } else {
        playBlocked();
        showToast('هذا السلك موصول بالفعل');
      }
      rebuildVisuals();
      renderWireBar();
    }
  }

  function renderWireBar() {
    if (!wsWireBox) return;
    wsWireBox.style.display = toolMode === 'wire' ? 'flex' : 'none';
    if (toolMode !== 'wire') return;

    const selWire = engine.getWires().find((w) => w.id === selectedWireId) || null;
    const selTerm = selectedTerminalId ? engine.getTerminalById(selectedTerminalId) : null;
    const pickComp = wirePickCompId
      ? wirePickCompId === 'mains_supply'
        ? { id: 'mains_supply', label: engine.getSupplyMode() === 'three_400v' ? 'مصدر التغذية 400V 3~' : 'مصدر التغذية 230V~' }
        : engine.getComponents().find((c) => c.id === wirePickCompId) ?? null
      : null;

    if (wsWireHint) {
      wsWireHint.textContent = pickComp
        ? `مرابط (${pickComp.label}) — اختر المربط:`
        : selWire
          ? `تعديل السلك (\u2066${selWire.diameterMm2}mm²\u2069)`
          : selTerm
            ? manualRouteMode
              ? wireHoverTarget?.kind === 'terminal'
                ? `إلى: ${wireHoverTarget.term.label}`
                : `رسم يدوي من (${selTerm.label}) [${wireDraftVias.length}]`
              : wireHoverTarget?.kind === 'terminal'
                ? `إلى: ${wireHoverTarget.term.label}`
                : `من (${selTerm.label}) ← اختر المربط الثاني`
            : '';
    }

    if (wsWireTermsRow) {
      wsWireTermsRow.innerHTML = '';
      const compTerms = pickComp ? engine.getTerminals().filter((t) => t.componentId === pickComp.id) : [];
      if (compTerms.length > 0) {
        wsWireTermsRow.style.display = 'flex';
        const lbl = document.createElement('span');
        lbl.className = 'ws-term-badge';
        lbl.textContent = `${pickComp.label}:`;
        wsWireTermsRow.appendChild(lbl);
        compTerms.forEach((t) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          const rhClass = t.roleHint === 'PE' ? ' pe' : t.roleHint === 'N' ? ' n' : t.roleHint === 'L' ? ' l' : '';
          btn.className = 'ws-term-chip' + rhClass + (t.id === selectedTerminalId ? ' active' : '');
          btn.textContent = t.label;
          btn.addEventListener('click', () => handleWireTerminalPick(t));
          wsWireTermsRow.appendChild(btn);
        });
        const closePicker = document.createElement('button');
        closePicker.type = 'button';
        closePicker.className = 'ws-mini-chip';
        closePicker.textContent = '✕';
        closePicker.addEventListener('click', () => {
          wirePickCompId = null;
          renderWireBar();
        });
        wsWireTermsRow.appendChild(closePicker);
      } else if (selTerm && safeBranchState && Array.isArray(safeBranchState.candidates) && safeBranchState.candidates.length > 0) {
        wsWireTermsRow.style.display = 'flex';
        const lbl = document.createElement('span');
        lbl.className = 'ws-term-badge';
        lbl.textContent = 'تفريع آمن على الخط:';
        wsWireTermsRow.appendChild(lbl);
        safeBranchState.candidates.forEach((cand) => {
          const tObj = engine.getTerminalById(cand.terminalId);
          if (!tObj) return;
          const btn = document.createElement('button');
          btn.type = 'button';
          const rhClass = cand.roleHint === 'PE' ? ' pe' : cand.roleHint === 'N' ? ' n' : cand.roleHint === 'L' ? ' l' : '';
          btn.className = 'ws-term-chip' + rhClass + (cand.isSafeJBox ? ' jbox-safe' : '');
          btn.textContent = `${cand.isSafeJBox ? '📦 ' : ''}${cand.componentLabel}: ${cand.label}`;
          btn.addEventListener('click', () => {
            safeBranchState = null;
            handleWireTerminalPick(tObj);
          });
          wsWireTermsRow.appendChild(btn);
        });
        const closeBranch = document.createElement('button');
        closeBranch.type = 'button';
        closeBranch.className = 'ws-mini-chip';
        closeBranch.textContent = '✕';
        closeBranch.addEventListener('click', () => {
          safeBranchState = null;
          renderWireBar();
        });
        wsWireTermsRow.appendChild(closeBranch);
      } else {
        wsWireTermsRow.style.display = 'none';
      }
    }

    if (wsWireRouteRow) {
      wsWireRouteRow.innerHTML = '';
      const mkRouteBtn = (txt, cls, cb) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = cls;
        b.textContent = txt;
        b.addEventListener('click', cb);
        wsWireRouteRow.appendChild(b);
      };
      if (selTerm) {
        mkRouteBtn(manualRouteMode ? '📍 رسم مسار: مفعّل ✓' : '📍 رسم مسار يدوي', 'ws-mini-chip' + (manualRouteMode ? ' active' : ''), () => {
          manualRouteMode = !manualRouteMode;
          if (!manualRouteMode) {
            wireDraftVias = [];
            wireHoverTarget = null;
          }
          updateWirePreviewVisual();
          renderWireBar();
          renderLiveGuide();
          playSnapClip();
        });
        if (manualRouteMode && wireDraftVias.length > 0) {
          mkRouteBtn('↩ تراجع نقطة', 'ws-mini-chip', () => {
            wireDraftVias.pop();
            updateWirePreviewVisual();
            renderWireBar();
            renderLiveGuide();
            playSnapClip();
          });
        }
        mkRouteBtn('✕ إلغاء السلك', 'ws-mini-chip danger', () => {
          selectedTerminalId = null;
          manualRouteMode = false;
          wireDraftVias = [];
          wireHoverTarget = null;
          rebuildVisuals();
          renderWireBar();
          playSnapClip();
        });
      } else if (selWire) {
        mkRouteBtn('◄ ممر', 'ws-mini-chip', () => {
          engine.recordCheckpoint();
          engine.updateWire(selWire.id, { laneOffsetMm: selWire.laneOffsetMm - 4 });
          rebuildVisuals();
          playRatchetTick(0.5);
        });
        mkRouteBtn('ممر ►', 'ws-mini-chip', () => {
          engine.recordCheckpoint();
          engine.updateWire(selWire.id, { laneOffsetMm: selWire.laneOffsetMm + 4 });
          rebuildVisuals();
          playRatchetTick(0.5);
        });
        mkRouteBtn('عكس الانحناء', 'ws-mini-chip' + (selWire.bendFlip ? ' active' : ''), () => {
          engine.recordCheckpoint();
          engine.updateWire(selWire.id, { bendFlip: !selWire.bendFlip });
          rebuildVisuals();
          playSnapClip();
        });
        mkRouteBtn('غينة ICTA', 'ws-mini-chip' + (selWire.useConduit ? ' active' : ''), () => {
          engine.recordCheckpoint();
          engine.updateWire(selWire.id, { useConduit: !selWire.useConduit });
          rebuildVisuals();
          playSnapClip();
        });
        if (selWire.manualWaypoints || (selWire.customVias && selWire.customVias.length > 0)) {
          mkRouteBtn('↺ تلقائي', 'ws-mini-chip', () => {
            engine.recordCheckpoint();
            engine.updateWire(selWire.id, { resetAutoRoute: true });
            rebuildVisuals();
            playSnapClip();
          });
        }
        mkRouteBtn('🗑 حذف السلك', 'ws-mini-chip danger', () => {
          engine.recordCheckpoint();
          engine.removeWire(selWire.id);
          selectedWireId = null;
          rebuildVisuals();
          renderWireBar();
          playSnapClip();
        });
      } else {
        mkRouteBtn('↩ تراجع سلك', 'ws-mini-chip danger', () => {
          engine.recordCheckpoint();
          if (engine.removeLastWire()) {
            rebuildVisuals();
            renderWireBar();
            playSnapClip();
          }
        });
      }
      mkRouteBtn(wireXray ? '👻 القطع: شفافة ✓' : '👻 شفافية القطع', 'ws-mini-chip' + (wireXray ? ' active' : ''), () => {
        wireXray = !wireXray;
        if (sceneHandle) sceneHandle.setWireXray(wireXray);
        const topXray = document.getElementById('xrayBtn');
        topXray?.classList.toggle('active', wireXray);
        topXray?.setAttribute('aria-pressed', String(wireXray));
        rebuildVisuals();
        renderWireBar();
        markRenderDirty(300);
        playSnapClip();
      });
      const boardVis = sceneHandle ? sceneHandle.isBoardVisible() : true;
      mkRouteBtn(boardVis ? '👁️ إخفاء اللوحة' : '👁️ إظهار اللوحة', 'ws-mini-chip' + (!boardVis ? ' active' : ''), () => {
        if (!sceneHandle) return;
        const nextVis = !sceneHandle.isBoardVisible();
        sceneHandle.setBoardVisible(nextVis);
        if (wsBoardBtn) {
          wsBoardBtn.textContent = nextVis ? '👁️ إخفاء اللوحة' : '👁️ إظهار اللوحة';
          wsBoardBtn.classList.toggle('active', !nextVis);
        }
        renderWireBar();
        markShadowDirty(0);
        playSnapClip();
      });
    }

    if (wsWireColorsRow) {
      wsWireColorsRow.innerHTML = '';
      WIRE_COLOR_OPTIONS.filter((opt) => !opt.industrial || showIndustrial || (selWire && selWire.color === opt.color)).forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const active = (selWire ? selWire.color : wireColor) === opt.color;
        btn.className = 'ws-wire-chip' + (active ? ' active' : '');
        btn.style.borderColor = opt.cssHex;
        if (active) btn.style.background = opt.cssHex;
        btn.innerHTML = `<span class="ws-color-dot" style="background:${opt.cssHex};"></span><span>${opt.labelAr}</span>`;
        btn.addEventListener('click', () => {
          wireColor = opt.color;
          wireRole = opt.role;
          if (selWire) {
            engine.recordCheckpoint();
            engine.updateWire(selWire.id, { color: opt.color, role: opt.role });
            rebuildVisuals();
            playSnapClip();
          }
          renderWireBar();
        });
        wsWireColorsRow.appendChild(btn);
      });
    }

    if (wsWireDiaRow) {
      wsWireDiaRow.innerHTML = '';
      WIRE_DIAMETER_OPTIONS.filter((d) => !d.industrial || showIndustrial || (selWire && selWire.diameterMm2 === d.mm2)).forEach((d) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const active = (selWire ? selWire.diameterMm2 : wireDiameter) === d.mm2;
        btn.className = 'ws-mini-chip' + (active ? ' active' : '');
        btn.textContent = `${d.mm2}mm²`;
        btn.addEventListener('click', () => {
          wireDiameter = d.mm2;
          if (selWire) {
            engine.recordCheckpoint();
            engine.updateWire(selWire.id, { diameterMm2: d.mm2 });
            rebuildVisuals();
            playSnapClip();
          }
          renderWireBar();
        });
        wsWireDiaRow.appendChild(btn);
      });
    }
  }

  function renderCatalogBar() {
    if (!wsCatalogBox) return;
    wsCatalogBox.style.display = toolMode === 'place' && catalogOpen ? 'flex' : 'none';
    if (toolMode !== 'place' || !catalogOpen) return;

    const visibleTabs = CATEGORY_TABS.filter((t) => !t.industrial || showIndustrial);
    if (!visibleTabs.some((t) => t.id === catalogCat)) {
      catalogCat = 'din';
    }

    if (wsCatTabsRow) {
      wsCatTabsRow.innerHTML = '';
      visibleTabs.forEach((tab) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ws-cat-tab' + (catalogCat === tab.id ? ' active' : '');
        b.textContent = tab.label;
        b.addEventListener('click', () => {
          catalogCat = tab.id;
          const first = WORKSHOP_CATALOG.find((c) => c.category === tab.id && (!c.industrial || showIndustrial));
          if (first) placingKind = first.kind;
          renderCatalogBar();
          rebuildVisuals();
        });
        wsCatTabsRow.appendChild(b);
      });

      if (enclosureMode !== 'industrial') {
        const indBtn = document.createElement('button');
        indBtn.type = 'button';
        indBtn.className = 'ws-cat-tab' + (showIndustrial ? ' active' : '');
        indBtn.textContent = showIndustrial ? '⚙️ صناعي 3~: مفعّل' : '⚙️ ملحق صناعي 3~';
        indBtn.addEventListener('click', () => {
          showIndustrial = !showIndustrial;
          if (!showIndustrial) {
            const curDef = getCatalogItem(placingKind);
            if (curDef?.industrial) placingKind = 'mcb_1pn';
            if (catalogCat === 'contactor') catalogCat = 'din';
          }
          renderCatalogBar();
          rebuildVisuals();
          playSnapClip();
        });
        wsCatTabsRow.appendChild(indBtn);
      }
    }

    if (wsCatalogCardsRow) {
      wsCatalogCardsRow.innerHTML = '';
      const filteredCards = WORKSHOP_CATALOG.filter((item) => item.category === catalogCat && (!item.industrial || showIndustrial));
      if (enclosureMode === 'industrial') {
        filteredCards.sort((a, b) => (b.industrial ? 1 : 0) - (a.industrial ? 1 : 0));
      }
      filteredCards.forEach((item) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'ws-lib-card' + (placingKind === item.kind ? ' active' : '');
        card.innerHTML = `<span class="sanaa-chip">صنعة 2</span><span class="ws-lib-title">${item.shortAr}</span><span class="ws-lib-desc">${item.descAr}</span>`;
        card.addEventListener('click', () => {
          placingKind = item.kind;
          renderCatalogBar();
          rebuildVisuals();
          playSnapClip();
        });
        wsCatalogCardsRow.appendChild(card);
      });
    }
  }

  function setToolMode(next) {
    const prevMode = toolMode;
    movingCompId = null;
    wirePickCompId = null;
    safeBranchState = null;
    if (next !== 'wire') selectedJBoxGrommets = {};
    if (toolMode === 'place' && next === 'place') {
      catalogOpen = !catalogOpen;
    } else {
      toolMode = next;
      catalogOpen = next === 'place';
      if (next !== 'wire') {
        selectedTerminalId = null;
        manualRouteMode = false;
        wireDraftVias = [];
        wireHoverTarget = null;
        selectedWireId = null;
      }
      if (next !== 'screwdriver' && sceneHandle) sceneHandle.positionScrewdriverAt(null);
      if (sceneHandle) sceneHandle.setWireXray(wireXray);

      // Auto Front-Lock Camera in Wire / Place modes unless user explicitly locked/unlocked camera
      if (next === 'wire' || next === 'place') {
        if (userLockOverride === null) boardLocked = true;
        if (prevMode !== 'wire' && prevMode !== 'place' && sceneHandle && !userLockOverride) {
          if (isViewingRear()) toggleBoardFlip(false);
        }
      } else if (next === 'interact') {
        if (userLockOverride === null) boardLocked = false;
      }
      if (wsDockCollapsed) {
        setDockCollapsed(false);
      } else if (typeof window !== 'undefined' && (window.innerWidth < 1120 || window.innerHeight <= 760)) {
        tpBannerCollapsed = true;
        syncTpBannerCollapseUI();
      }
      if (next === 'wire' || next === 'place') wsFocusOpen = false;
    }
    if (wsToolsRow) {
      wsToolsRow.querySelectorAll('[data-ws-tool]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.wsTool === toolMode);
      });
    }
    updateLockUI();
    syncDockCollapseUI();
    renderSelectedCompBar();
    renderCatalogBar();
    renderWireBar();
    renderLiveGuide();
    rebuildVisuals();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        if (isActive && !wsUserOrbited) setWorkshopFocus(currentWsFocusView, false, { preserveOrbit: true });
      });
    }
  }

  // Bind UI buttons once
  if (wsToolsRow) {
    wsToolsRow.querySelectorAll('[data-ws-tool]').forEach((btn) => {
      btn.addEventListener('click', () => setToolMode(btn.dataset.wsTool));
    });
  }
  if (wsSupplyBtn) {
    wsSupplyBtn.addEventListener('click', () => {
      const next = engine.getSupplyMode() === 'single_230v' ? 'three_400v' : 'single_230v';
      engine.recordCheckpoint();
      engine.setSupplyMode(next);
      if (next === 'three_400v') showIndustrial = true;
      selectedCompId = null;
      movingCompId = null;
      selectedTerminalId = null;
      wireDraftVias = [];
      wireHoverTarget = null;
      selectedWireId = null;
      rebuildVisuals();
      renderSelectedCompBar();
      renderWireBar();
      playSnapClip();
      showToast(next === 'three_400v' ? 'تم التحويل إلى ثلاثي الطور \u2066400V 3~\u2069' : 'تم التحويل إلى أحادي الطور \u2066230V 1~\u2069');
    });
  }
  if (wsLockBtn) {
    wsLockBtn.addEventListener('click', () => {
      boardLocked = !boardLocked;
      userLockOverride = boardLocked;
      updateLockUI();
      showToast(boardLocked ? 'تم تثبيت اللوحة والكاميرا مؤقتاً' : 'تم فك تثبيت اللوحة للتدوير والتحريك', null, 2400);
      playSnapClip();
    });
  }
  if (wsFlipBtn) {
    wsFlipBtn.addEventListener('click', () => {
      toggleBoardFlip();
      playSnapClip();
    });
  }
  if (wsHelpBtn) {
    wsHelpBtn.addEventListener('click', () => {
      openOnboarding(true);
      playSnapClip();
    });
  }
  if (wsQuickFocusRow) {
    wsQuickFocusRow.querySelectorAll('[data-ws-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setWorkshopFocus(btn.dataset.wsView, false);
        playSnapClip();
      });
    });
  }
  const resetCamBtnEl = document.getElementById('resetCamBtn');
  if (resetCamBtnEl) {
    resetCamBtnEl.addEventListener('click', () => {
      if (!isActive) return;
      wsCamAnimActive = false;
      updateFlipUI();
      setWorkshopFocus('all');
    });
  }
  if (wsBoardBtn) {
    wsBoardBtn.addEventListener('click', () => {
      if (!sceneHandle) return;
      const next = !sceneHandle.isBoardVisible();
      sceneHandle.setBoardVisible(next);
      wsBoardBtn.textContent = next ? '👁️ إخفاء اللوحة' : '👁️ إظهار اللوحة';
      wsBoardBtn.classList.toggle('active', !next);
      renderWireBar();
      markShadowDirty(0);
    });
  }
  function syncCoverBtnUI() {
    if (!wsCoverBtn) return;
    const isInd = enclosureMode === 'industrial';
    wsCoverBtn.textContent = isInd
      ? (coverOpen ? '🚪 إغلاق الباب' : '🚪 فتح الباب')
      : (coverOpen ? '📦 إغلاق العلبة' : '📦 فتح العلبة');
    wsCoverBtn.classList.toggle('active', isInd ? coverOpen : !coverOpen);
  }

  function setCoverOpen(nextOpen = null, immediate = false) {
    if (!sceneHandle) return;
    coverOpen = nextOpen === null ? !coverOpen : Boolean(nextOpen);
    const targetAngle = sceneHandle.setEnclosureCoverOpen(coverOpen, immediate);
    if (immediate) {
      engine.setDoorOpenAngle(enclosureMode === 'industrial' ? targetAngle : 0);
      rebuildVisuals();
    } else if (enclosureMode === 'industrial') {
      markRenderDirty(750);
    }
    syncCoverBtnUI();
    markShadowDirty(0);
  }

  if (wsCoverBtn) {
    wsCoverBtn.addEventListener('click', () => {
      setCoverOpen();
      playSnapClip();
      if (enclosureMode === 'industrial') {
        showToast(coverOpen ? '🚪 جارٍ فتح باب الخزانة الصناعية...' : '🚪 جارٍ إغلاق باب الخزانة', null, 1800);
      }
    });
  }
  const mfExportModal = createMultifilarExportModal({
    getExportContext: () => ({
      components: engine.getComponents(),
      wires: engine.getWires(),
      supplyMode: engine.getSupplyMode(),
      enclosureMode,
      telemetry: engine.getTelemetry(),
      activeTpPreset: activeTpId ? getTpPreset(activeTpId) : null,
      standardName: getActiveStandard()?.displayName || 'NF C 15-100 / IEC 60617'
    }),
    onNotify: (msg) => showToast(msg, null, 2800)
  });

  if (wsExportBtn) {
    wsExportBtn.addEventListener('click', () => {
      mfExportModal.open();
      playSnapClip();
    });
  }
  if (wsTpExportBtn) {
    wsTpExportBtn.addEventListener('click', () => {
      mfExportModal.open();
      playSnapClip();
    });
  }

  if (wsFinishBtn) {
    wsFinishBtn.addEventListener('click', () => {
      const cur = getBoardFinish();
      const idx = boardFinishPresets.findIndex((p) => p.id === cur);
      const nextPreset = boardFinishPresets[(idx + 1) % boardFinishPresets.length];
      onSelectBoardFinish(nextPreset.id);
      showToast(`لون اللوحة: ${nextPreset.label}`);
      playSnapClip();
    });
  }
  if (wsResetBtn) {
    wsResetBtn.addEventListener('click', () => {
      const now = performance.now();
      if (now > resetConfirmUntil) {
        resetConfirmUntil = now + 4000;
        wsResetBtn.classList.add('active');
        wsResetBtn.textContent = '⚠️ تأكيد التصفير؟';
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = setTimeout(() => {
          resetConfirmUntil = 0;
          if (wsResetBtn) {
            wsResetBtn.classList.remove('active');
            wsResetBtn.textContent = '🗑️ تصفير الورشة';
          }
        }, 4000);
        showToast('اضغط على زر التصفير مرة أخرى خلال ٤ ثوانٍ لمسح كل القطع والأسلاك', null, 3800);
        playBlocked();
        return;
      }
      resetConfirmUntil = 0;
      clearTimeout(resetConfirmTimer);
      wsResetBtn.classList.remove('active');
      wsResetBtn.textContent = '🗑️ تصفير الورشة';
      if (activeTpId && getTpPreset(activeTpId)) {
        tpShowingSolution = false;
        engine.loadPreset(getTpPreset(activeTpId), false);
      } else {
        engine.resetWorkshop();
      }
      renderTpBanner();
      selectedCompId = null;
      movingCompId = null;
      selectedTerminalId = null;
      wireDraftVias = [];
      wireHoverTarget = null;
      selectedWireId = null;
      wireXray = false;
      if (sceneHandle) sceneHandle.setWireXray(false);
      rebuildVisuals();
      renderSelectedCompBar();
      renderWireBar();
      playBreakerFlip();
      showToast('تم تصفير الورشة الحرة');
    });
  }
  if (wsRatingBtn) {
    wsRatingBtn.addEventListener('click', () => {
      const comp = engine.getComponents().find((c) => c.id === selectedCompId);
      if (!comp) return;
      if (comp && getDeviceCapabilities(comp.kind).supportsDelay) {
        engine.recordCheckpoint();
        const opts = getCatalogItem(comp.kind)?.delayOptions ?? [3, 5, 10, 15];
        const nextDelay = opts[(opts.indexOf(comp.delaySec) + 1) % opts.length];
        engine.setComponentDelay(comp.id, nextDelay);
        showToast(`${comp.label}: ضبط الزمن ${nextDelay}s`);
      } else {
        engine.recordCheckpoint();
        const opts = getCatalogItem(comp.kind)?.ratingOptions ?? [10, 16, 20, 25, 32];
        const nextA = opts[(opts.indexOf(comp.ratingA) + 1) % opts.length];
        engine.setComponentRating(comp.id, nextA);
        showToast(`${comp.label}: العيار ${nextA}A`);
      }
      renderSelectedCompBar();
      rebuildVisuals();
      playSnapClip();
    });
  }
  if (wsMoveBtn) {
    wsMoveBtn.addEventListener('click', () => {
      const comp = engine.getComponents().find((c) => c.id === selectedCompId);
      if (!comp) return;
      if (movingCompId === comp.id) {
        movingCompId = null;
      } else {
        movingCompId = comp.id;
        toolMode = 'interact';
        catalogOpen = false;
        if (wsToolsRow) {
          wsToolsRow.querySelectorAll('[data-ws-tool]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.wsTool === toolMode);
          });
        }
        renderCatalogBar();
        renderWireBar();
        showToast(`اختر الموضع الأخضر الجديد لنقل: ${comp.label}`);
      }
      renderSelectedCompBar();
      rebuildVisuals();
      playSnapClip();
    });
  }
  if (wsDeleteCompBtn) {
    wsDeleteCompBtn.addEventListener('click', () => {
      if (!selectedCompId) return;
      const compObj = engine.getComponents().find((c) => c.id === selectedCompId);
      engine.recordCheckpoint();
      if (engine.removeComponent(selectedCompId)) {
        selectedCompId = null;
        movingCompId = null;
        selectedTerminalId = null;
        selectedWireId = null;
        renderSelectedCompBar();
        renderWireBar();
        rebuildVisuals();
        playSnapClip();
        showToast(
          `تم حذف (${compObj?.label || 'القطعة'})`,
          [{ label: '↩ تراجع عن الحذف', variant: 'primary', onClick: () => { toastUntil = 0; performUndo(); } }],
          5500
        );
      }
    });
  }

  function applyEnclosureMode(mode) {
    enclosureMode = mode === 'industrial' ? 'industrial' : 'domestic';
    engine.setEnclosureMode(enclosureMode);
    if (enclosureMode === 'industrial') {
      showIndustrial = true;
      if (engine.getSupplyMode() !== 'three_400v') engine.setSupplyMode('three_400v');
    } else {
      engine.setDoorOpenAngle(0);
    }
    if (sceneHandle) sceneHandle.setEnclosureMode(enclosureMode);
    syncTelemetryUI(engine.getTelemetry());
    renderCatalogBar();
  }

  function enterFreeIndustrialCabinet() {
    activeTpId = null;
    tpShowingSolution = false;
    applyEnclosureMode('industrial');
    engine.setSupplyMode('three_400v');
    engine.resetWorkshop();
    selectedCompId = null;
    movingCompId = null;
    selectedTerminalId = null;
    wireDraftVias = [];
    wireHoverTarget = null;
    selectedWireId = null;
    renderTpBanner();
    setToolMode('place');
    setCoverOpen(true, true);
    rebuildVisuals();
    setWorkshopFocus('all', true);
    showToast('🏭 العلبة الصناعية الحرة IP65 جاهزة (400V 3~) — ركّب الكونتاكتور والمرحل والمحرك!', null, 4200);
  }

  if (wsIndBar) {
    wsIndBar.querySelectorAll('[data-ind-tp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.indTp;
        if (val === 'free') {
          enterFreeIndustrialCabinet();
        } else {
          loadGuidedTp(Number(val), true);
        }
        playSnapClip();
      });
    });
  }

  function loadGuidedTp(tpId, withSolution = false) {
    const preset = getTpPreset(tpId);
    if (!preset) return false;
    activeTpId = preset.id;
    tpShowingSolution = Boolean(withSolution);
    applyEnclosureMode(preset.section === 'industrial' ? 'industrial' : 'domestic');
    selectedCompId = null;
    movingCompId = null;
    selectedTerminalId = null;
    wireDraftVias = [];
    wireHoverTarget = null;
    selectedWireId = null;
    toastText = '';
    toastActions = null;
    toastUntil = 0;
    if (sceneHandle) sceneHandle.setWireXray(wireXray);
    engine.loadPreset(preset, tpShowingSolution);
    renderTpBanner();
    setToolMode(tpShowingSolution ? 'interact' : 'wire');
    setCoverOpen(preset.section === 'industrial' ? !tpShowingSolution : true, true);
    rebuildVisuals();
    setWorkshopFocus('all', true);
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => { if (isActive && !wsUserOrbited) setWorkshopFocus('all', true); });
    }
    return true;
  }

  if (wsTpVerifyBtn) {
    wsTpVerifyBtn.addEventListener('click', () => {
      if (!activeTpId) return;
      const tel = engine.step(0.02);
      const res = verifyGuidedTp(activeTpId, engine, tel.complianceFindings);
      if (res.passed) {
        playSnapClip();
        setToolMode('interact');
        showToast(`${res.titleAr} — ${res.detailAr}`, null, 6500);
      } else {
        playBlocked();
        if (res.missingTermId) {
          selectedTerminalId = null;
          setToolMode('wire');
        }
        showToast(`${res.titleAr}: ${res.detailAr}`, null, 7000);
      }
      rebuildVisuals();
    });
  }
  if (wsTpSolutionBtn) {
    wsTpSolutionBtn.addEventListener('click', () => {
      if (!activeTpId) return;
      loadGuidedTp(activeTpId, !tpShowingSolution);
      playBreakerFlip();
    });
  }
  if (wsTpExitBtn) {
    wsTpExitBtn.addEventListener('click', () => {
      activeTpId = null;
      tpShowingSolution = false;
      renderTpBanner();
      playSnapClip();
    });
  }

  function updatePointer(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  }

  function findBestScreenTerminal(clientX, clientY, excludeTermId = null) {
    if (!sceneHandle) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    _rigCenter.set(...BOARD_LAYOUT.board.rigCenter).applyMatrix4(rigPivot.matrixWorld);
    const camDist = Math.max(40, camera.position.distanceTo(_rigCenter));
    const viewH = 2 * camDist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const pxPerMm = rect.height / Math.max(1, viewH);
    const maxPx = Math.max(isCoarse ? 24 : 16, Math.min(isCoarse ? 34 : 26, pxPerMm * 6.5));
    const boardHidden = !sceneHandle.isBoardVisible();
    const rearView = isViewingRear();
    const xray = sceneHandle.isWireXray();
    const terms = engine.getTerminals();
    const comps = engine.getComponents();
    const compMap = new Map(comps.map((c) => [c.id, c]));

    let bestTerm = null;
    let bestScore = Infinity;
    for (const t of terms) {
      if (excludeTermId && t.id === excludeTermId) continue;
      const useFrontPop = t.isRear && !boardHidden && !rearView && !xray;

      const wp = useFrontPop
        ? getFrontPopOutWorldPos(t, compMap.get(t.componentId), comps)
        : engine.getTerminalWorldPos(t);
      _tmpVecA.set(wp[0], wp[1], wp[2]);
      sceneHandle.rigRoot.localToWorld(_tmpVecA);
      _tmpVecA.project(camera);
      if (_tmpVecA.z < -1 || _tmpVecA.z > 1) continue;

      const sx = rect.left + (_tmpVecA.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (-_tmpVecA.y * 0.5 + 0.5) * rect.height;
      const dPx = Math.hypot(sx - clientX, sy - clientY);
      if (dPx > maxPx) continue;

      // Combine pixel precision with mild depth preference so overlapping pins always pick exact nearest pin center
      const score = dPx + _tmpVecA.z * 2.5;
      if (score < bestScore) {
        bestScore = score;
        bestTerm = t;
      }
    }
    return bestTerm;
  }

  function projectOnDynamicSegmentPlane(clientX, clientY, planeLocalX, snapAnchor = null) {
    if (!sceneHandle) return null;
    updatePointer(clientX, clientY);
    _tmpVecA.set(planeLocalX, 0, 0);
    _tmpVecB.set(1, 0, 0);
    _segDragPlane.setFromNormalAndCoplanarPoint(_tmpVecB, _tmpVecA);
    sceneHandle.rigRoot.updateMatrixWorld();
    _segDragPlane.applyMatrix4(sceneHandle.rigRoot.matrixWorld);
    if (!raycaster.ray.intersectPlane(_segDragPlane, _tmpVecA)) return null;
    sceneHandle.rigRoot.worldToLocal(_tmpVecA);

    const { minY, maxY, minZ, maxZ } = BOARD_LAYOUT.dragBounds;
    const effMaxZ = enclosureMode === 'industrial' && coverOpen ? Math.max(maxZ, 340) : maxZ;
    const clampY = Math.max(minY, Math.min(maxY, _tmpVecA.y));
    const clampZ = Math.max(minZ, Math.min(effMaxZ, _tmpVecA.z));
    let y = Math.round(clampY / 4) * 4;
    let z = Math.round(clampZ / 4) * 4;
    if (snapAnchor) {
      if (Math.abs(clampY - snapAnchor[1]) < 6) y = snapAnchor[1];
      if (Math.abs(clampZ - snapAnchor[2]) < 6) z = snapAnchor[2];
    }
    return [planeLocalX, y, z];
  }

  function raycastWiringPlane(clientX, clientY, anchorLocalPt = null) {
    if (!sceneHandle) return null;
    updatePointer(clientX, clientY);
    const hits = raycaster.intersectObjects([sceneHandle.wirePlaneFrontMesh, sceneHandle.wirePlaneRearMesh], false);
    if (hits.length === 0) return null;

    _tmpVecA.copy(hits[0].point);
    sceneHandle.rigRoot.worldToLocal(_tmpVecA);

    const rearView = isViewingRear();
    const { minY, maxY, minZ, maxZ } = BOARD_LAYOUT.dragBounds;
    const effMaxZ = enclosureMode === 'industrial' && coverOpen ? Math.max(maxZ, 340) : maxZ;
    const clampY = Math.max(minY, Math.min(maxY, _tmpVecA.y));
    const clampZ = Math.max(minZ, Math.min(effMaxZ, _tmpVecA.z));

    let y = Math.round(clampY / 4) * 4;
    let z = Math.round(clampZ / 4) * 4;
    if (anchorLocalPt) {
      if (Math.abs(clampY - anchorLocalPt[1]) < 8) y = anchorLocalPt[1];
      if (Math.abs(clampZ - anchorLocalPt[2]) < 8) z = anchorLocalPt[2];
    }

    const wireLayerX = anchorLocalPt
      ? anchorLocalPt[0]
      : rearView
        ? rearPlaneX
        : y > frontPlaneYThreshold
          ? frontPlaneDinX
          : frontPlaneWallX;
    return [wireLayerX, y, z];
  }

  function hitTestWorkshop(clientX, clientY) {
    if (!sceneHandle) return { hitType: 'none' };
    updatePointer(clientX, clientY);

    if (!boardLocked && sceneHandle.controlHandleHits.length > 0) {
      const ch = raycaster.intersectObjects(sceneHandle.controlHandleHits, false);
      if (ch.length > 0) {
        const h = ch[0].object.userData.controlHandle;
        return { hitType: h.kind, handle: h };
      }
    }

    if ((toolMode === 'place' || movingCompId) && sceneHandle.slotHits.length > 0) {
      const sh = raycaster.intersectObjects(sceneHandle.slotHits, false);
      if (sh.length > 0) {
        const s = sh[0].object.userData.workshopSlot;
        return { hitType: 'slot', zone: s.zone, index: s.index, attachedToId: s.attachedToId };
      }
    }

    if (wsMeterMode) {
      const nearMeterTerm = findBestScreenTerminal(clientX, clientY);
      if (nearMeterTerm) {
        return { hitType: 'meter_terminal', term: nearMeterTerm };
      }
    }

    if (toolMode === 'wire') {
      // Screen-space terminal picking takes priority near pins so handles never block terminal clicks
      const nearTerm = findBestScreenTerminal(clientX, clientY);
      if (nearTerm) {
        return { hitType: 'terminal', term: nearTerm };
      }

      if (sceneHandle.wireHandleHits.length > 0) {
        const hh = raycaster.intersectObjects(sceneHandle.wireHandleHits, false);
        if (hh.length > 0) {
          return { hitType: 'wire_handle', wireHandle: hh[0].object.userData.wireHandle };
        }
      }

      if (sceneHandle.grommetHits?.length > 0) {
        const gh = raycaster.intersectObjects(sceneHandle.grommetHits, false);
        if (gh.length > 0 && gh[0].object.userData.jboxGrommet) {
          return { hitType: 'jbox_grommet', grommet: gh[0].object.userData.jboxGrommet };
        }
      }

      if (sceneHandle.wireHits.length > 0) {
        const wh = raycaster.intersectObjects(sceneHandle.wireHits, false);
        if (wh.length > 0) {
          if (selectedTerminalId) {
            const compHits = raycaster.intersectObjects(sceneHandle.componentHits, false);
            if (compHits.length === 0) {
              const anchorPt = wireDraftVias.length > 0
                ? wireDraftVias[wireDraftVias.length - 1]
                : engine.getTerminalWorldPos(engine.getTerminalById(selectedTerminalId));
              const viaPt = raycastWiringPlane(clientX, clientY, anchorPt);
              return { hitType: 'wire_during_draw', wireId: wh[0].object.userData.workshopWireId, viaPoint: viaPt };
            }
          } else {
            return { hitType: 'wire', wireId: wh[0].object.userData.workshopWireId };
          }
        }
      }
    }

    if (toolMode === 'screwdriver') {
      const nearScrew = findBestScreenTerminal(clientX, clientY);
      if (nearScrew) {
        return { hitType: 'screw', term: nearScrew };
      }
      const th = raycaster.intersectObjects(sceneHandle.screwHits, false);
      if (th.length > 0) {
        return { hitType: 'screw', term: th[0].object.userData.workshopTerm };
      }
    }

    if (toolMode === 'wire' && selectedTerminalId && manualRouteMode) {
      const tFrom = engine.getTerminalById(selectedTerminalId);
      const anchorPt = wireDraftVias.length > 0
        ? wireDraftVias[wireDraftVias.length - 1]
        : tFrom ? engine.getTerminalWorldPos(tFrom) : null;
      const viaPt = raycastWiringPlane(clientX, clientY, anchorPt);
      if (viaPt) {
        return { hitType: 'board_via', point: viaPt };
      }
    }

    if (sceneHandle.componentHits.length > 0) {
      const ch = raycaster.intersectObjects(sceneHandle.componentHits, false);
      if (ch.length > 0) {
        const d = ch[0].object.userData.workshopComp;
        return { hitType: 'component', id: d.id, kind: d.kind, secondary: Boolean(d.secondary) };
      }
    }

    if (sceneHandle.doorToggleHits?.length > 0 && enclosureMode === 'industrial') {
      const dh = raycaster.intersectObjects(sceneHandle.doorToggleHits, false);
      if (dh.length > 0) {
        return { hitType: 'door_toggle' };
      }
    }

    if (toolMode === 'interact') {
      const th = raycaster.intersectObjects(sceneHandle.terminalHits, false);
      if (th.length > 0) {
        return { hitType: 'interact_wire_hint', term: th[0].object.userData.workshopTerm };
      }
      if (sceneHandle.wireHits.length > 0) {
        const wh = raycaster.intersectObjects(sceneHandle.wireHits, false);
        if (wh.length > 0) {
          return { hitType: 'interact_wire_hint', wireId: wh[0].object.userData.workshopWireId };
        }
      }
    }
    return { hitType: 'none' };
  }

  function onPointerDown(e) {
    if (!isActive || !sceneHandle) return false;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size > 1) {
      downPos = null;
      if (activeDrag?.kind === 'wire_seg') {
        activeDrag = null;
        controls.enabled = true;
        controls.enableRotate = !boardLocked;
        updateWirePreviewVisual();
      }
      return false;
    }

    const hit = hitTestWorkshop(e.clientX, e.clientY);

    if (hit.hitType === 'wire_handle' && toolMode === 'wire' && hit.wireHandle) {
      const selW = engine.getWires().find((w) => w.id === hit.wireHandle.wireId);
      if (selW && Array.isArray(selW.waypoints)) {
        const segA = hit.wireHandle.segA || hit.wireHandle.midpoint;
        const segB = hit.wireHandle.segB || hit.wireHandle.midpoint;
        const dragPlaneX = (segA[0] + segB[0]) * 0.5;
        const startPlanePt =
          projectOnDynamicSegmentPlane(e.clientX, e.clientY, dragPlaneX, hit.wireHandle.midpoint) ??
          raycastWiringPlane(e.clientX, e.clientY, hit.wireHandle.midpoint);
        if (startPlanePt) {
          controls.enabled = false;
          downPos = null;
          activeDrag = {
            kind: 'wire_seg',
            wireId: selW.id,
            segIdx: hit.wireHandle.segIdx,
            dragPlaneX,
            baseWaypoints: selW.waypoints.map((p) => [...p]),
            previewPts: selW.waypoints.map((p) => [...p]),
            startPlanePt,
            lastStepY: 0,
            lastStepZ: 0
          };
          updateWirePreviewVisual();
          playSnapClip();
          return true;
        }
      }
    }

    if (hit.hitType === 'rotate' || hit.hitType === 'scroll') {
      controls.enabled = false;
      downPos = null;
      _rigCenter.set(...BOARD_LAYOUT.board.rigCenter).applyMatrix4(rigPivot.matrixWorld).project(camera);
      const cx = (_rigCenter.x * 0.5 + 0.5) * renderer.domElement.clientWidth;
      const cy = (-_rigCenter.y * 0.5 + 0.5) * renderer.domElement.clientHeight;
      if (hit.hitType === 'rotate') {
        _rigNormal.set(1, 0, 0).applyQuaternion(rigPivot.getWorldQuaternion(new THREE.Quaternion())).normalize();
        const camSide = camera.position.clone().sub(new THREE.Vector3(...BOARD_LAYOUT.board.rigCenter).applyMatrix4(rigPivot.matrixWorld)).dot(_rigNormal);
        sceneHandle.rotationGuideCircle.visible = true;
        hit.handle.accentMat.emissiveIntensity = 1.0;
        activeDrag = {
          kind: 'rotate',
          handle: hit.handle,
          cx,
          cy,
          viewSign: camSide >= 0 ? -1 : 1,
          lastAngle: Math.atan2(e.clientY - cy, e.clientX - cx)
        };
        accumAngleHaptic = 0;
      } else {
        hit.handle.group.getWorldPosition(_handlePos);
        const dist = Math.max(40, camera.position.distanceTo(_handlePos));
        const viewH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
        const unitsPerPx = viewH / Math.max(1, renderer.domElement.clientHeight);
        hit.handle.accentMat.emissiveIntensity = 1.0;
        activeDrag = {
          kind: 'scroll',
          handle: hit.handle,
          startY: e.clientY,
          startRigY: rigPivot.position.y,
          unitsPerPx
        };
      }
      return true;
    }

    if (hit.hitType === 'screw' && toolMode === 'screwdriver' && hit.term) {
      const term = hit.term;
      const useFrontPop = term.isRear && sceneHandle.isBoardVisible() && !isViewingRear() && !sceneHandle.isWireXray();
      const comp = useFrontPop ? engine.getComponents().find((c) => c.id === term.componentId) : null;
      const screwPos = useFrontPop
        ? getFrontPopOutWorldPos(term, comp, engine.getComponents())
        : engine.getTerminalWorldPos(term);
      controls.enabled = false;
      downPos = null;
      accumSpin = 0;
      sceneHandle.positionScrewdriverAt(screwPos, useFrontPop ? false : term.isRear, 0);
      activeDrag = {
        kind: 'screw',
        term,
        useFrontPop,
        screwPos,
        lastX: e.clientX,
        startTight: engine.getTerminalTightness(term.id)
      };
      markRenderDirty(500);
      return true;
    }

    downPos = { x: e.clientX, y: e.clientY };
    return false;
  }

  function onPointerMove(e) {
    if (!isActive || !sceneHandle) return false;
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (!activeDrag) {
      if (toolMode === 'wire' && selectedTerminalId && activePointers.size <= 1) {
        const nearTerm = findBestScreenTerminal(e.clientX, e.clientY, selectedTerminalId);
        if (nearTerm) {
          if (wireHoverTarget?.kind !== 'terminal' || wireHoverTarget.term?.id !== nearTerm.id) {
            wireHoverTarget = { kind: 'terminal', term: nearTerm };
            updateWirePreviewVisual();
            renderWireBar();
          }
        } else if (manualRouteMode) {
          const tFrom = engine.getTerminalById(selectedTerminalId);
          const anchor = wireDraftVias.length > 0
            ? wireDraftVias[wireDraftVias.length - 1]
            : tFrom ? engine.getTerminalWorldPos(tFrom) : null;
          const pt = raycastWiringPlane(e.clientX, e.clientY, anchor);
          if (pt) {
            wireHoverTarget = { kind: 'point', point: pt };
            updateWirePreviewVisual();
          }
        } else if (wireHoverTarget) {
          wireHoverTarget = null;
          updateWirePreviewVisual();
          renderWireBar();
        }
      }
      return false;
    }
    if (activeDrag.kind === 'wire_seg') {
      const curPt =
        projectOnDynamicSegmentPlane(e.clientX, e.clientY, activeDrag.dragPlaneX, activeDrag.startPlanePt) ??
        raycastWiringPlane(e.clientX, e.clientY, activeDrag.startPlanePt);
      if (curPt) {
        const dy = curPt[1] - activeDrag.startPlanePt[1];
        const dz = curPt[2] - activeDrag.startPlanePt[2];
        activeDrag.previewPts = slideWireSegmentOrtho(activeDrag.baseWaypoints, activeDrag.segIdx, [0, dy, dz]);
        sceneHandle.setWirePreview(activeDrag.previewPts, [], 0x22d3ee, null, null, activeDrag.wireId);
        if (Math.hypot(dy - activeDrag.lastStepY, dz - activeDrag.lastStepZ) >= 6) {
          activeDrag.lastStepY = dy;
          activeDrag.lastStepZ = dz;
          playRatchetTick(0.45);
        }
        markRenderDirty(150);
      }
      return true;
    }
    if (activeDrag.kind === 'rotate') {
      const curAngle = Math.atan2(e.clientY - activeDrag.cy, e.clientX - activeDrag.cx);
      let d = curAngle - activeDrag.lastAngle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      activeDrag.lastAngle = curAngle;
      rigPivot.rotation.x += activeDrag.viewSign * d;
      accumAngleHaptic += Math.abs(d);
      if (accumAngleHaptic >= 0.26) {
        accumAngleHaptic = 0;
        playRatchetTick(0.45);
      }
      markShadowDirty(110);
      return true;
    }
    if (activeDrag.kind === 'scroll') {
      const dyPx = e.clientY - activeDrag.startY;
      rigPivot.position.y = THREE.MathUtils.clamp(
        activeDrag.startRigY - dyPx * activeDrag.unitsPerPx,
        BOARD_LAYOUT.board.scrollClampY[0],
        BOARD_LAYOUT.board.scrollClampY[1]
      );
      markShadowDirty(110);
      return true;
    }
    if (activeDrag.kind === 'screw') {
      const dx = e.clientX - activeDrag.lastX;
      activeDrag.lastX = e.clientX;
      const nextTight = Math.max(0, Math.min(1, engine.getTerminalTightness(activeDrag.term.id) + dx * 0.008));
      engine.setTerminalTightness(activeDrag.term.id, nextTight);
      accumSpin += dx * 0.14;
      sceneHandle.positionScrewdriverAt(
        activeDrag.screwPos ?? engine.getTerminalWorldPos(activeDrag.term),
        activeDrag.useFrontPop ? false : activeDrag.term.isRear,
        accumSpin
      );
      if (Math.abs(dx) > 3) playRatchetTick(nextTight);
      markRenderDirty(400);
      syncTelemetryUI(engine.step(0.01));
      return true;
    }
    return false;
  }

  function onPointerUp(e) {
    if (!isActive || !sceneHandle) return;
    if (!e || e.type === 'blur' || !Number.isFinite(e.clientX)) {
      activePointers.clear();
      downPos = null;
      if (activeDrag) {
        if (activeDrag.handle?.accentMat) activeDrag.handle.accentMat.emissiveIntensity = 0.45;
        sceneHandle.rotationGuideCircle.visible = false;
        activeDrag = null;
        controls.enabled = true;
        controls.enableRotate = !boardLocked;
        updateWirePreviewVisual();
        markShadowDirty(0);
      }
      return;
    }
    if (e.pointerId != null) activePointers.delete(e.pointerId);
    if (activeDrag) {
      if (activeDrag.handle?.accentMat) activeDrag.handle.accentMat.emissiveIntensity = 0.45;
      sceneHandle.rotationGuideCircle.visible = false;
      if (activeDrag.kind === 'screw') {
        setTimeout(() => sceneHandle?.positionScrewdriverAt(null), 500);
      } else if (activeDrag.kind === 'wire_seg') {
        const wId = activeDrag.wireId;
        const finalPts = activeDrag.previewPts;
        activeDrag = null;
        controls.enabled = true;
        controls.enableRotate = !boardLocked;
        if (e.type !== 'pointercancel') {
          engine.recordCheckpoint();
          engine.updateWire(wId, { manualWaypoints: finalPts });
          playSnapClip();
        }
        rebuildVisuals();
        renderWireBar();
        return;
      }
      activeDrag = null;
      controls.enabled = true;
      controls.enableRotate = !boardLocked;
      markShadowDirty(0);
      return;
    }

    if (e.type === 'pointercancel' || activePointers.size > 0 || !downPos) {
      downPos = null;
      return;
    }
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 14) return;

    const hit = hitTestWorkshop(e.clientX, e.clientY);
    if (hit.hitType === 'meter_terminal' && wsMeterMode && hit.term) {
      const tid = hit.term.id;
      if (!wsMeterTermIdA) wsMeterTermIdA = tid;
      else if (wsMeterTermIdA === tid && !wsMeterTermIdB) wsMeterTermIdA = null;
      else if (wsMeterTermIdB === tid) wsMeterTermIdB = null;
      else wsMeterTermIdB = tid;
      renderWorkshopMeterCard();
      playSnapClip();
      return;
    }

    if (hit.hitType === 'slot' && movingCompId) {
      const comp = engine.getComponents().find((c) => c.id === movingCompId);
      engine.recordCheckpoint();
      const ok = engine.moveComponent(movingCompId, hit.index ?? 0, hit.attachedToId);
      if (ok) {
        movingCompId = null;
        rebuildVisuals();
        renderSelectedCompBar();
        playSnapClip();
        showToast(`تم نقل: ${comp?.label ?? 'القطعة'}`);
      } else {
        playBlocked();
        showToast('الموضع مشغول أو غير متوافق');
      }
      return;
    }

    if (hit.hitType === 'slot' && toolMode === 'place') {
      engine.recordCheckpoint();
      const placed = engine.addComponent(placingKind, hit.index ?? 0, hit.attachedToId);
      if (placed) {
        selectedCompId = placed.id;
        catalogOpen = false;
        rebuildVisuals();
        renderCatalogBar();
        renderSelectedCompBar();
        playSnapClip();
        showToast(`تم تركيب: ${placed.label}`);
      } else {
        playBlocked();
        showToast(engine.getLastRejectReason() || 'الموضع مشغول أو غير متوافق');
      }
      return;
    }

    if (hit.hitType === 'terminal' && toolMode === 'wire' && hit.term) {
      handleWireTerminalPick(hit.term);
      return;
    }

    if (hit.hitType === 'jbox_grommet' && toolMode === 'wire' && hit.grommet) {
      const gp = hit.grommet;
      const comp = engine.getComponents().find((c) => c.id === gp.compId);
      const alreadyOpen = Array.isArray(comp?.activatedGrommets) && comp.activatedGrommets.includes(gp.grommetKey);
      const selW = !selectedTerminalId && selectedWireId ? engine.getWires().find((w) => w.id === selectedWireId) : null;
      const selWTFrom = selW ? engine.getTerminalById(selW.fromTerminalId) : null;
      const selWTTo = selW ? engine.getTerminalById(selW.toTerminalId) : null;

      if (selW && (selWTFrom?.componentId === gp.compId || selWTTo?.componentId === gp.compId)) {
        engine.toggleJBoxGrommet(gp.compId, gp.grommetKey, true);
        const patch = selWTFrom?.componentId === gp.compId ? { fromGrommetKey: gp.grommetKey } : { toGrommetKey: gp.grommetKey };
        engine.updateWire(selW.id, patch);
        selectedJBoxGrommets[gp.compId] = gp.grommetKey;
        rebuildVisuals();
        renderWireBar();
        playSnapClip();
        showToast(`تم توجيه السلك عبر الغمد الممدد (${gp.labelAr})`);
        return;
      }

      const isUsedByAnyWire = engine.getWires().some(
        (w) =>
          (w.fromGrommetKey === gp.grommetKey || w.resolvedFromGrommetKey === gp.grommetKey || w.toGrommetKey === gp.grommetKey || w.resolvedToGrommetKey === gp.grommetKey) &&
          (engine.getTerminalById(w.fromTerminalId)?.componentId === gp.compId || engine.getTerminalById(w.toTerminalId)?.componentId === gp.compId)
      );

      if (!alreadyOpen) {
        engine.toggleJBoxGrommet(gp.compId, gp.grommetKey, true);
        selectedJBoxGrommets[gp.compId] = gp.grommetKey;
        showToast(
          selectedTerminalId
            ? `تم إنشاء غمد وممر (${gp.labelAr}) — اختر الآن الواغو أو المربط الهدف`
            : `تم إنشاء غمد وممر ممتد في حافة العلبة (${gp.labelAr})`,
          null,
          2800
        );
      } else if (selectedTerminalId || selectedJBoxGrommets[gp.compId] !== gp.grommetKey) {
        selectedJBoxGrommets[gp.compId] = gp.grommetKey;
        showToast(`تم اختيار الغمد والممر (${gp.labelAr}) للسلك القادم`, null, 2400);
      } else if (!isUsedByAnyWire) {
        engine.toggleJBoxGrommet(gp.compId, gp.grommetKey, false);
        delete selectedJBoxGrommets[gp.compId];
        showToast(`تم إغلاق الغمد غير المستخدم (${gp.labelAr})`, null, 2000);
      } else {
        showToast(`الغمد (${gp.labelAr}) ممدد ومستخدم حالياً بالأسلاك`, null, 2200);
      }
      rebuildVisuals();
      renderWireBar();
      playSnapClip();
      return;
    }

    if (hit.hitType === 'wire' && toolMode === 'wire') {
      wirePickCompId = null;
      selectedWireId = hit.wireId === selectedWireId ? null : hit.wireId;
      selectedTerminalId = null;
      wireDraftVias = [];
      wireHoverTarget = null;
      rebuildVisuals();
      renderWireBar();
      playSnapClip();
      return;
    }

    if ((hit.hitType === 'board_via' || hit.hitType === 'wire_during_draw') && toolMode === 'wire' && selectedTerminalId) {
      wirePickCompId = null;
      if (hit.hitType === 'board_via' || manualRouteMode) {
        const pt = hit.point || hit.viaPoint;
        if (pt && wireDraftVias.length < 16) {
          wireDraftVias.push(pt);
          wireHoverTarget = null;
          updateWirePreviewVisual();
          renderWireBar();
          renderLiveGuide();
          playRatchetTick(0.6);
        }
      }
      if (hit.hitType === 'wire_during_draw') {
        const candidates = engine.getSafeBranchTargetsForWire(hit.wireId, selectedTerminalId);
        safeBranchState = candidates.length > 0 ? { wireId: hit.wireId, candidates } : null;
        renderWireBar();
        if (candidates.length > 0) {
          playSnapClip();
          showToast(`تم العثور على ${candidates.length} مربط متاح للتفريع الآمن على نفس الخط — اختر من الأسفل`, null, 2600);
        }
      }
      return;
    }

    if (hit.hitType === 'door_toggle') {
      setCoverOpen();
      playSnapClip();
      showToast(coverOpen ? '🚪 جارٍ فتح باب الخزانة...' : '🚪 جارٍ إغلاق باب الخزانة', null, 1800);
      return;
    }

    if (hit.hitType === 'interact_wire_hint' && toolMode === 'interact') {
      playSnapClip();
      showToast(
        'أنت في وضع التشغيل الآن — هل تريد توصيل أو تعديل الأسلاك؟',
        [
          {
            label: '🔌 تفعيل التسليك',
            variant: 'primary',
            onClick: () => {
              toastUntil = 0;
              setToolMode('wire');
            }
          }
        ],
        5500
      );
      return;
    }

    if (hit.hitType === 'component') {
      movingCompId = null;
      if (wsMeterMode) {
      const nearMeterTerm = findBestScreenTerminal(clientX, clientY);
      if (nearMeterTerm) {
        return { hitType: 'meter_terminal', term: nearMeterTerm };
      }
    }

    if (toolMode === 'wire') {
        wirePickCompId = hit.id;
        selectedWireId = null;
        playSnapClip();
        renderWireBar();
        const comp = engine.getComponents().find((c) => c.id === hit.id);
        const compLabel = hit.id === 'mains_supply'
          ? (engine.getSupplyMode() === 'three_400v' ? 'مصدر التغذية 400V 3~' : 'مصدر التغذية 230V~')
          : (comp?.label ?? 'القطعة');
        if (getDeviceCapabilities(hit.kind).isJBox && comp && !comp.lidOpen) {
          engine.toggleComponentControl(hit.id, false);
          rebuildVisuals();
        }
        showToast(`اختر المربط المطلوب لـ (${compLabel}) من الأسفل`, null, 2400);
        return;
      }
      if (hit.id === 'mains_supply') {
        playSnapClip();
        showToast(
          'مصدر التغذية الرئيسي: للتوصيل منه إلى أي قاطع أو قطعة اختر وضع [🔌 تسليك].',
          [
            {
              label: '🔌 تفعيل التسليك',
              variant: 'primary',
              onClick: () => {
                toastUntil = 0;
                setToolMode('wire');
                wirePickCompId = 'mains_supply';
                renderWireBar();
              }
            }
          ],
          4500
        );
        return;
      }
      selectedCompId = hit.id;
      renderSelectedCompBar();
      if (toolMode === 'interact') {
        const hitCaps = getDeviceCapabilities(hit.kind);
        const msg = hit.secondary && hitCaps.isRcd
          ? engine.toggleRcdTest(hit.id)
          : engine.toggleComponentControl(hit.id, hit.secondary);
        if (msg) {
          if (hitCaps.isBreakerSound) playBreakerFlip();
          else playSnapClip();
          if (hitCaps.supportsPlugLoad || hitCaps.isJBox) rebuildVisuals();

          const compsNow = engine.getComponents();
          const trippedAu = compsNow.find((c) => c.kind === 'emergency_stop' && !c.isClosed);
          const trippedLrd = compsNow.find((c) => c.kind === 'thermal_relay_lrd' && c.tripped);
          const tryingStart = hit.kind === 'pushbutton_no' || hit.kind === 'selector_2pos' || hit.kind === 'selector_3pos';

          if (hit.kind === 'emergency_stop' && !compsNow.find((c) => c.id === hit.id)?.isClosed) {
            showToast(
              '🛑 تم تفعيل التوقف الطارئ (AU مفتوح) — اضغط زر AU مجدداً أو اختر تحرير لإعادة التشغيل',
              [
                {
                  label: '🔓 تحرير التوقف الطارئ (AU)',
                  variant: 'primary',
                  onClick: () => {
                    toastUntil = 0;
                    engine.toggleComponentControl(hit.id);
                    playSnapClip();
                    markRenderDirty(650);
                    showToast('✅ تم تحرير AU — اضغط الآن على ▶ S1 بدء لتشغيل المحرك');
                  }
                }
              ],
              6500
            );
          } else if (tryingStart && trippedAu) {
            playBlocked();
            showToast(
              '🛑 لا يمكن تشغيل المحرك لأن التوقف الطارئ (AU) ما زال مفعّلاً! حرر AU أولاً:',
              [
                {
                  label: '🔓 تحرير AU الآن',
                  variant: 'primary',
                  onClick: () => {
                    toastUntil = 0;
                    engine.toggleComponentControl(trippedAu.id);
                    playSnapClip();
                    markRenderDirty(650);
                    showToast('✅ تم تحرير التوقف الطارئ — اضغط الآن ▶ S1 بدء');
                  }
                }
              ],
              6500
            );
          } else if (tryingStart && trippedLrd) {
            playBlocked();
            showToast(
              '⚠️ المرحل الحراري LRD فاصل (95-96 مفتوح)! أعد ضبط LRD أولاً لتشغيل المحرك:',
              [
                {
                  label: '🔄 إعادة ضبط LRD',
                  variant: 'primary',
                  onClick: () => {
                    toastUntil = 0;
                    engine.toggleComponentControl(trippedLrd.id);
                    playSnapClip();
                    markRenderDirty(650);
                    showToast('✅ تم إعادة ضبط LRD — اضغط الآن ▶ S1 بدء');
                  }
                }
              ],
              6500
            );
          } else {
            showToast(msg);
          }
          markRenderDirty(650);
        } else {
          const comp = engine.getComponents().find((c) => c.id === hit.id);
          playSnapClip();
          showToast(
            `${comp?.label ?? 'هذه القطعة'}: للتوصيل بالسلك اختر [🔌 تسليك]، وللحذف أو النقل استخدم الشريط أدناه.`,
            [
              {
                label: '🔌 تفعيل التسليك',
                variant: 'primary',
                onClick: () => {
                  toastUntil = 0;
                  setToolMode('wire');
                }
              }
            ],
            5000
          );
          rebuildVisuals();
        }
      } else {
        playSnapClip();
        rebuildVisuals();
        showToast(
          'لتجربة هذه القطعة وتشغيلها انتقل إلى وضع التشغيل',
          [
            {
              label: '👆 الانتقال للتشغيل',
              variant: 'primary',
              onClick: () => {
                toastUntil = 0;
                setToolMode('interact');
              }
            }
          ],
          5500
        );
      }
    } else if (toolMode === 'wire') {
      if (wirePickCompId) {
        wirePickCompId = null;
        renderWireBar();
      }
    } else if (toolMode === 'interact') {
      if (movingCompId) {
        movingCompId = null;
        rebuildVisuals();
      }
      selectedCompId = null;
      renderSelectedCompBar();
    }
  }

  return {
    async activate(options = {}) {
      isActive = true;
      onResetRig?.();
      if (!sceneHandle) {
        if (!initPromise) {
          initPromise = buildWorkshopScene({ parentGroup, matSys }).then((h) => {
            sceneHandle = h;
            rebuildVisuals();
            return h;
          });
        }
        await initPromise;
      }
      parentGroup.visible = true;
      if (options.enclosureMode) {
        applyEnclosureMode(options.enclosureMode);
      } else {
        applyEnclosureMode(enclosureMode);
      }
      if (wsDockEl) wsDockEl.style.display = 'flex';
      [wsFlipBtn, wsHelpBtn, wsBoardBtn, wsCoverBtn, wsExportBtn, wsFinishBtn, wsResetBtn].forEach((el) => {
        if (el) el.style.display = 'inline-flex';
      });
      if (wsBoardBtn && sceneHandle) {
        const vis = sceneHandle.isBoardVisible();
        wsBoardBtn.textContent = vis ? '👁️ إخفاء اللوحة' : '👁️ إظهار اللوحة';
        wsBoardBtn.classList.toggle('active', !vis);
      }
      syncCoverBtnUI();
      if (typeof document !== 'undefined') document.body.classList.add('workshop-active');
      wsFocusOpen = false;
      wsUserOrbited = false;
      currentWsFocusView = 'all';
      tpBannerCollapsed = typeof window !== 'undefined' && (window.innerWidth < 1120 || window.innerHeight <= 760);
      lastAlertKey = '';
      updateLockUI();
      updateFlipUI();
      if (wsQuickFocusRow) {
        wsQuickFocusRow.querySelectorAll('[data-ws-view]').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.wsView === 'all');
        });
      }
      userLockOverride = null;
      setToolMode(toolMode);
      renderTpBanner();
      renderSelectedCompBar();
      renderLiveGuide();
      syncTelemetryUI(engine.getTelemetry());
      syncHistoryButtons();
      openOnboarding(false);
      setWorkshopFocus('all', true);
      markShadowDirty(0);
      markRenderDirty(700);
    },
    deactivate() {
      setMeterMode(false);
      isActive = false;
      wsFocusOpen = false;
      if (typeof document !== 'undefined') {
        document.body.classList.remove('ws-panel-open');
        document.body.classList.remove('workshop-active');
      }
      userLockOverride = null;
      wsCamAnimActive = false;
      activePointers.clear();
      activeDrag = null;
      wireHoverTarget = null;
      wireDraftVias = [];
      wireXray = false;
      parentGroup.visible = false;
      if (sceneHandle) {
        sceneHandle.setWirePreview([]);
        sceneHandle.setWireXray(false);
      }
      if (wsDockEl) wsDockEl.style.display = 'none';
      if (wsSelectedBar) wsSelectedBar.style.display = 'none';
      [wsFlipBtn, wsHelpBtn, wsBoardBtn, wsCoverBtn, wsExportBtn, wsFinishBtn, wsResetBtn].forEach((el) => {
        if (el) el.style.display = 'none';
      });
      mfExportModal.close();
      if (wsLiveGuideEl) wsLiveGuideEl.style.display = 'none';
      if (wsTpBanner) wsTpBanner.style.display = 'none';
      if (wsIndBar) wsIndBar.style.display = 'none';
      if (wsObModal) wsObModal.style.display = 'none';
      setMainsHum(false);
      controls.enabled = true;
      controls.enableRotate = true;
    },
    isActive: () => isActive,
    getEnclosureMode: () => enclosureMode,
    setEnclosureMode: applyEnclosureMode,
    enterFreeIndustrialCabinet,
    loadGuidedTp,
    clearGuidedTp() {
      activeTpId = null;
      tpShowingSolution = false;
      renderTpBanner();
    },
    getActiveTpId: () => activeTpId,
    setBoardLocked: (locked) => {
      boardLocked = locked;
      userLockOverride = locked;
      updateLockUI();
    },
    setMeterMode,
    toggleMeterMode: () => setMeterMode(!wsMeterMode),
    undo: performUndo,
    redo: performRedo,
    refreshLanguage() {
      if (!isActive) return;
      if (wsDockCollapseBtn) wsDockCollapseBtn.textContent = i18n(wsDockCollapsed ? 'ws.expand' : 'ws.collapse');
      updateLockUI();
      updateFlipUI();
      syncCoverBtnUI();
      renderLiveGuide();
      renderWireBar();
      syncTelemetryUI(engine.getTelemetry());
    },
    setXray: (enabled) => {
      wireXray = Boolean(enabled);
      if (sceneHandle) sceneHandle.setWireXray(wireXray);
      rebuildVisuals();
      renderWireBar();
      markRenderDirty(250);
    },
    isXray: () => wireXray,
    step(dt, flowEnabled) {
      if (!isActive || !sceneHandle) return { animMoving: false, hasFlow: false };
      if (wsCamAnimActive) {
        controls.target.lerp(wsCamTarget, 0.34);
        camera.position.lerp(wsCamPos, 0.34);
        controls.update();
        markRenderDirty(120);
        if (camera.position.distanceTo(wsCamPos) < 1.2 && controls.target.distanceTo(wsCamTarget) < 0.8) {
          controls.target.copy(wsCamTarget);
          camera.position.copy(wsCamPos);
          controls.update();
          wsCamAnimActive = false;
        }
      }
      if (Math.abs(Math.sin(rigPivot.rotation.y)) < 0.05) {
        updateFlipUI();
      }
      const telemetry = engine.step(dt);
      if (telemetry.isTripped && !prevTripped) {
        playFaultTrip();
      }
      prevTripped = telemetry.isTripped;
      if (telemetry.bellRinging) {
        for (const [bId, ringing] of Object.entries(telemetry.bellRinging)) {
          if (ringing && !prevBellRinging[bId]) {
            playDoorbellChime();
          }
          prevBellRinging[bId] = ringing;
        }
      }
      const currents = engine.getBranchCurrents();
      const visState = sceneHandle.applyTelemetry(telemetry, currents, dt, flowEnabled);
      if (visState.doorSettledAngle !== null && visState.doorSettledAngle !== undefined) {
        if (engine.setDoorOpenAngle(visState.doorSettledAngle)) {
          rebuildVisuals();
        }
      }
      setMainsHum(Boolean(telemetry.motorRunning && !telemetry.isTripped));
      syncTelemetryUI(telemetry);
      return { ...visState, animMoving: Boolean(visState?.animMoving || wsCamAnimActive) };
    },
    onViewportResize() {
      if (isActive && !wsUserOrbited) setWorkshopFocus(currentWsFocusView, true, { preserveOrbit: true });
    },
    onPointerDown,
    onPointerMove,
    onPointerUp
  };
}
