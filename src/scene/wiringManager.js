import * as THREE from 'three';
import { detectWirePointCollisions } from '../core-js/engine/pointTracer.js';
import { injectSemicircularHopOvers } from '../core-js/engine/wireHopOvers.js';
import { buildChamferedOrthoCurve } from './prefabs/geometryUtils.js';
import { createSlerpWireMorph } from './wireSlerpAnimator.js';

export const WIRE_COLORS = {
  BLUE_WIRE: 0x2563eb,
  RED_WIRE: 0xdc2626,
  ORANGE_WIRE: 0xf97316,
  VIOLET_WIRE: 0x9333ea
};

/**
 * يدير إنشاء الأغماد المضلعة Gaine ICTA، وبناء الأسلاك 90°،
 * وتوجيه الأسلاك الديناميكي نحو مداخل الواغو الأحادية، ونبضات سريان التيار الحية.
 */
export function createWiringManager({ scene, sec13CommonGroup, circuit1Group, circuit2Group, circuit3Group, matSys }) {
  const { ictaMat, ictaInnerMat, jBoxRubberMat } = matSys;
  const { BLUE_WIRE, RED_WIRE, ORANGE_WIRE, VIOLET_WIRE } = WIRE_COLORS;

  const wireTracks = [];
  const wagoDynamicWires = [];
  const shortSparkGroup = new THREE.Group();
  scene.add(shortSparkGroup);
  const ribGeoCache = new Map();
  const wireMatCache = new Map();
  const beadGeo = new THREE.SphereGeometry(1.7, 6, 5);
  const beadMatBlue = new THREE.MeshBasicMaterial({ color: 0x60a5fa });
  const beadMatAmber = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const MAX_BEAD_INSTANCES = 32;
  const blueBeadInst = new THREE.InstancedMesh(beadGeo, beadMatBlue, MAX_BEAD_INSTANCES);
  const amberBeadInst = new THREE.InstancedMesh(beadGeo, beadMatAmber, MAX_BEAD_INSTANCES);
  blueBeadInst.count = 0;
  amberBeadInst.count = 0;
  blueBeadInst.frustumCulled = false;
  amberBeadInst.frustumCulled = false;
  blueBeadInst.userData.noBatch = true;
  amberBeadInst.userData.noBatch = true;
  scene.add(blueBeadInst, amberBeadInst);
  const dummyBeadObj = new THREE.Object3D();
  const dummyRibObj = new THREE.Object3D();
  const zAxisVec = new THREE.Vector3(0, 0, 1);
  let trackSeq = 0;
  let geometryDirty = true;
  let cachedCollisionState = { collisions: [], penetrations: [], spatialShorts: [] };
  let cachedShortTags = new Set();
  let lastPointTrace = { collisions: [], penetrations: [], spatialShorts: [], tracedFlows: {} };
  let flowPhaseTime = 0;

  function getWireMat(colorHex) {
    let mat = wireMatCache.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color: colorHex, roughness: 0.36, metalness: 0.02, envMapIntensity: 0.85
      });
      wireMatCache.set(colorHex, mat);
    }
    return mat;
  }

  function getRibGeo(ribRadius, ribTube) {
    const key = `${ribRadius.toFixed(2)}_${ribTube.toFixed(2)}`;
    let geo = ribGeoCache.get(key);
    if (!geo) {
      geo = new THREE.TorusGeometry(ribRadius, ribTube, 8, 18);
      ribGeoCache.set(key, geo);
    }
    return geo;
  }

  const stadiumRibGeoCache = new Map();

  function getStadiumRibGeo(wideMm, thickMm = 12.0, ribWall = 1.65) {
    const key = `${wideMm.toFixed(1)}_${thickMm.toFixed(1)}`;
    let geo = stadiumRibGeoCache.get(key);
    if (!geo) {
      const rOut = Math.max(2.2, (thickMm + ribWall * 2) * 0.5);
      const halfFlat = Math.max(0.4, (wideMm + ribWall * 2) * 0.5 - rOut);
      const shape = new THREE.Shape();
      shape.absarc(halfFlat, 0, rOut, -Math.PI * 0.5, Math.PI * 0.5, false);
      shape.absarc(-halfFlat, 0, rOut, Math.PI * 0.5, Math.PI * 1.5, false);
      shape.closePath();

      const rIn = Math.max(1.2, thickMm * 0.5 - 0.4);
      const hole = new THREE.Path();
      hole.absarc(halfFlat, 0, rIn, -Math.PI * 0.5, Math.PI * 0.5, false);
      hole.absarc(-halfFlat, 0, rIn, Math.PI * 0.5, Math.PI * 1.5, false);
      hole.closePath();
      shape.holes.push(hole);

      geo = new THREE.ExtrudeGeometry(shape, { depth: 1.55, bevelEnabled: false, curveSegments: 10 });
      geo.translate(0, 0, -0.775);
      // Orient local X=thickness(world X), local Y=wide(perpendicular), local Z=conduit axis
      geo.rotateZ(Math.PI * 0.5);
      stadiumRibGeoCache.set(key, geo);
    }
    return geo;
  }

  function buildStadiumInnerSleeveGeo(wideMm, thickMm, lenMm) {
    const r = Math.max(1.6, thickMm * 0.5);
    const halfFlat = Math.max(0.4, wideMm * 0.5 - r);
    const shape = new THREE.Shape();
    shape.absarc(halfFlat, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    shape.absarc(-halfFlat, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: lenMm, bevelEnabled: false, curveSegments: 10 });
    geo.translate(0, 0, -lenMm * 0.5);
    geo.rotateZ(Math.PI * 0.5);
    return geo;
  }

  function addGaineICTA(pts, ribCount = 13, innerRadius = 5.0, parentGroup = scene, bendRadius = 10, wideWidthMm = 0) {
    const rawVectors = pts.map((p) => new THREE.Vector3(...p));
    const vectors = [];
    for (const v of rawVectors) {
      if (vectors.length === 0 || vectors[vectors.length - 1].distanceTo(v) > 0.05) {
        vectors.push(v);
      }
    }
    if (vectors.length < 2) return;

    const first = vectors[0];
    const last = vectors[vectors.length - 1];
    const chord = new THREE.Vector3().subVectors(last, first);
    const chordLen = chord.length();
    const isStraight = vectors.every((v) => {
      const diff = new THREE.Vector3().subVectors(v, first);
      return diff.cross(chord.clone().normalize()).length() < 0.25;
    });

    // Wide multi-wire stadium conduit (2 to 4 parallel wires with clear schematic spacing)
    if (wideWidthMm > innerRadius * 2.05 && isStraight && chordLen > 1.0) {
      const thickX = 11.4;
      const mid = new THREE.Vector3().addVectors(first, last).multiplyScalar(0.5);
      const axisDir = chord.clone().normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(zAxisVec, axisDir);
      // Keep stadium's local X aligned with world X so width always opens along the board (Y or Z)
      const testX = new THREE.Vector3(1, 0, 0).applyQuaternion(quat);
      if (Math.abs(testX.x) < 0.5) {
        const alignRoll = new THREE.Quaternion().setFromAxisAngle(axisDir, Math.PI * 0.5);
        quat.premultiply(alignRoll);
      }

      const innerMesh = new THREE.Mesh(buildStadiumInnerSleeveGeo(wideWidthMm, thickX, chordLen), ictaInnerMat);
      innerMesh.position.copy(mid);
      innerMesh.quaternion.copy(quat);
      parentGroup.add(innerMesh);

      const sRibGeo = getStadiumRibGeo(wideWidthMm, thickX);
      const ribInst = new THREE.InstancedMesh(sRibGeo, ictaMat, ribCount + 1);
      ribInst.castShadow = true;
      ribInst.receiveShadow = true;
      for (let i = 0; i <= ribCount; i++) {
        const t = i / ribCount;
        dummyRibObj.position.lerpVectors(first, last, t);
        dummyRibObj.quaternion.copy(quat);
        dummyRibObj.updateMatrix();
        ribInst.setMatrixAt(i, dummyRibObj.matrix);
      }
      ribInst.instanceMatrix.needsUpdate = true;
      parentGroup.add(ribInst);
      return;
    }

    const curvePath = new THREE.CurvePath();
    if (vectors.length === 2) {
      curvePath.add(new THREE.LineCurve3(vectors[0], vectors[1]));
    } else {
      let currentStart = vectors[0];
      for (let i = 1; i < vectors.length - 1; i++) {
        const pPrev = vectors[i - 1];
        const pCurr = vectors[i];
        const pNext = vectors[i + 1];
        const vPrevDir = new THREE.Vector3().subVectors(pCurr, pPrev);
        const lenPrev = vPrevDir.length();
        vPrevDir.normalize();
        const vNextDir = new THREE.Vector3().subVectors(pNext, pCurr);
        const lenNext = vNextDir.length();
        vNextDir.normalize();
        const actualR = Math.min(bendRadius, lenPrev * 0.42, lenNext * 0.42);
        const pEnter = pCurr.clone().addScaledVector(vPrevDir, -actualR);
        const pExit = pCurr.clone().addScaledVector(vNextDir, actualR);
        if (currentStart.distanceTo(pEnter) > 0.05) {
          curvePath.add(new THREE.LineCurve3(currentStart, pEnter));
        }
        if (pEnter.distanceTo(pExit) > 0.05) {
          curvePath.add(new THREE.QuadraticBezierCurve3(pEnter, pCurr, pExit));
        }
        currentStart = pExit;
      }
      const lastPt = vectors[vectors.length - 1];
      if (currentStart.distanceTo(lastPt) > 0.05) {
        curvePath.add(new THREE.LineCurve3(currentStart, lastPt));
      }
    }

    const totalLen = Math.max(1, curvePath.getLength());
    const tubSegs = Math.max(14, Math.round(totalLen / 2.6));
    const innerTube = new THREE.Mesh(
      new THREE.TubeGeometry(curvePath, tubSegs, innerRadius, 12, false),
      ictaInnerMat
    );
    parentGroup.add(innerTube);

    const ribRadius = innerRadius + 0.65;
    const ribTube = innerRadius >= 6.5 ? 1.05 : 0.85;
    const ribGeo = getRibGeo(ribRadius, ribTube);
    const ribInst = new THREE.InstancedMesh(ribGeo, ictaMat, ribCount + 1);
    ribInst.castShadow = true;
    ribInst.receiveShadow = true;
    for (let i = 0; i <= ribCount; i++) {
      const t = i / ribCount;
      const pos = curvePath.getPointAt(t);
      const tan = curvePath.getTangentAt(t).normalize();
      dummyRibObj.position.copy(pos);
      dummyRibObj.quaternion.setFromUnitVectors(zAxisVec, tan);
      dummyRibObj.updateMatrix();
      ribInst.setMatrixAt(i, dummyRibObj.matrix);
    }
    ribInst.instanceMatrix.needsUpdate = true;
    parentGroup.add(ribInst);
  }

  function addOrthoWire(pts, colorHex, radius = 1.25, cornerRadius = 3.2, parentGroup = scene, wireTag = '') {
    const mat = getWireMat(colorHex);
    const wireGroup = new THREE.Group();
    const { curvePath, cornerCount, hopCount } = buildChamferedOrthoCurve(pts, { cornerRadius });
    if (!curvePath) {
      parentGroup.add(wireGroup);
      wireGroup.userData.track = null;
      return wireGroup;
    }

    let wireMesh = null;
    if (curvePath.curves.length > 0) {
      const totalLen = Math.max(1, curvePath.getLength());
      const segCount = matSys.isMobile
        ? Math.max(12, Math.min(140, Math.round(totalLen / 2.6) + cornerCount * 3 + hopCount * 16))
        : Math.max(16, Math.min(200, Math.round(totalLen / 2.0) + cornerCount * 5 + hopCount * 18));
      const radialSegs = matSys.isMobile ? 6 : 8;
      wireMesh = new THREE.Mesh(new THREE.TubeGeometry(curvePath, segCount, radius, radialSegs, false), mat);
      wireMesh.castShadow = true;
      wireMesh.receiveShadow = true;
      wireMesh.userData.isWire = true;
      wireGroup.add(wireMesh);
    }

    parentGroup.add(wireGroup);
    let track = null;
    if (wireTag && curvePath.curves.length > 0) {
      wireGroup.userData.noBatch = true;
      const len = Math.max(1, curvePath.getLength());
      const sampleCount = Math.max(12, Math.min(68, Math.round(len / 4.0)));
      const samples = curvePath
        .getSpacedPoints(sampleCount)
        .filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
      if (samples.length >= 2) {
        track = {
          id: `tr_${++trackSeq}`,
          wireTag,
          colorHex,
          radiusMm: radius,
          len,
          samples,
          isBlue: colorHex === BLUE_WIRE,
          phases: [0, 0.5],
          parentGroup,
          wireGroup,
          wireMesh,
          origGeo: wireMesh?.geometry ?? null,
          slerpMorph: null
        };
        wireTracks.push(track);
      }
    }
    wireGroup.userData.track = track;
    return wireGroup;
  }

  function routeToOpenWagoPort(fixedPts, wago, portIdx, startAtWago) {
    const port = wago.getPortWorld(portIdx);
    const app = wago.getApproachWorld(portIdx, 6.2);
    const dir = wago.getOutwardDir();
    const pts = fixedPts.map((p) => [...p]);
    const anchor = startAtWago ? pts[0] : pts[pts.length - 1];

    const dot = (anchor[1] - app[1]) * dir.dy + (anchor[2] - app[2]) * dir.dz;
    const bridge = [];

    if (dot >= -1.0) {
      if (Math.abs(dir.dy) > 0) {
        bridge.push([app[0], anchor[1], app[2]]);
      } else {
        bridge.push([app[0], app[1], anchor[2]]);
      }
    } else {
      const boxZ = Math.max(-34, Math.min(34, -wago.lx + (anchor[2] >= -wago.lx ? 11.5 : -11.5)));
      const boxY = Math.max(22, Math.min(84, (55 + wago.ly) + (anchor[1] >= (55 + wago.ly) ? 11.5 : -11.5)));
      if (Math.abs(dir.dy) > 0) {
        bridge.push([anchor[0], anchor[1], boxZ]);
        bridge.push([app[0], app[1], boxZ]);
      } else {
        bridge.push([anchor[0], boxY, anchor[2]]);
        bridge.push([app[0], boxY, app[2]]);
      }
    }

    if (startAtWago) {
      return [port, app, ...bridge.reverse(), ...pts];
    }
    return [...pts, ...bridge, app, port];
  }

  function computeRawWagoWirePts(spec) {
    const isDef =
      spec.wago.lx === spec.wago.initLx &&
      spec.wago.ly === spec.wago.initLy &&
      spec.wago.rotDeg === spec.wago.initRotDeg;
    return isDef
      ? spec.defaultBuilder(spec.wago.getPortWorld(spec.portIdx), spec.wago.getApproachWorld(spec.portIdx))
      : routeToOpenWagoPort(spec.fixedPts, spec.wago, spec.portIdx, spec.startAtWago);
  }

  function renderDynamicWagoWire(spec, ptsOverride = null) {
    if (spec.wireGroup) {
      spec.parentGroup.remove(spec.wireGroup);
      const tr = spec.wireGroup.userData.track;
      if (tr) {
        const idx = wireTracks.indexOf(tr);
        if (idx >= 0) wireTracks.splice(idx, 1);
      }
      spec.wireGroup.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
    }
    const pts = ptsOverride ?? computeRawWagoWirePts(spec);
    spec.wireGroup = addOrthoWire(pts, spec.colorHex, 1.25, 3.2, spec.parentGroup, spec.wireTag);
    if (spec.wireGroup) spec.wireGroup.userData.noBatch = true;
  }

  function rebuildSectionWagoHops(filterGroup = null) {
    // Group dynamic wires by active circuit section so crossings inside or outside JBoxes get semicircular bridges
    const groups = [
      wagoDynamicWires.filter((s) => s.parentGroup === sec13CommonGroup || s.parentGroup === circuit1Group || s.parentGroup === scene),
      wagoDynamicWires.filter((s) => s.parentGroup === circuit2Group),
      wagoDynamicWires.filter((s) => s.parentGroup === circuit3Group)
    ];
    for (const grpSpecs of groups) {
      if (grpSpecs.length === 0) continue;
      if (filterGroup && !grpSpecs.some((s) => s.parentGroup === filterGroup)) continue;
      const entries = grpSpecs.map((s, idx) => ({ id: `dw_${idx}`, spec: s, waypoints: computeRawWagoWirePts(s) }));
      injectSemicircularHopOvers(entries);
      for (const e of entries) {
        renderDynamicWagoWire(e.spec, e.waypoints);
      }
    }
  }

  function registerWagoWire(spec) {
    wagoDynamicWires.push(spec);
  }

  function invalidateGeometryCache() {
    geometryDirty = true;
  }

  function analyzePointTrace(circuit = null, forceRecompute = false) {
    if (geometryDirty || forceRecompute) {
      geometryDirty = false;
      const inputs = wireTracks.map((tr) => ({
        id: tr.id,
        wireTag: tr.wireTag,
        radiusMm: tr.radiusMm ?? 1.25,
        visible: tr.parentGroup === scene || tr.parentGroup.visible,
        samples: tr.samples
      }));
      cachedCollisionState = detectWirePointCollisions(inputs);
      cachedShortTags = new Set();
      while (shortSparkGroup.children.length > 0) {
        shortSparkGroup.remove(shortSparkGroup.children[0]);
      }
    }

    const tracedFlows = {};
    const branches = circuit?.branches;
    for (let i = 0; i < wireTracks.length; i++) {
      const tr = wireTracks[i];
      const vis = tr.parentGroup === scene || tr.parentGroup.visible;
      const br = branches?.[tr.wireTag];
      const currentA = br ? Math.abs(br.current ?? 0) : 0;
      tracedFlows[tr.id] = {
        active: vis && currentA > 0.005,
        currentA,
        pointCount: tr.samples.length,
        hasShortCircuitOnTrack: false
      };
    }

    lastPointTrace = {
      collisions: [],
      penetrations: [],
      spatialShorts: [],
      tracedFlows
    };
    return lastPointTrace;
  }

  function rebuildWiresForWago(wago) {
    const spec = wagoDynamicWires.find((s) => s.wago === wago);
    rebuildSectionWagoHops(spec?.parentGroup ?? null);
    analyzePointTrace(null, true);
  }

  function clearBeads() {
    blueBeadInst.count = 0;
    amberBeadInst.count = 0;
  }

  function stepFlowPulses(dt, flowEnabled, lastMnaSnapshot) {
    if (!flowEnabled || !lastMnaSnapshot || !lastMnaSnapshot.isConverged) {
      clearBeads();
      return;
    }
    flowPhaseTime += dt;
    const branches = lastMnaSnapshot.circuit.branches;
    let blueCount = 0;
    let amberCount = 0;
    for (let k = 0; k < wireTracks.length; k++) {
      const tr = wireTracks[k];
      if (!tr.samples || tr.samples.length < 2) continue;
      const visGroup = tr.parentGroup === scene || tr.parentGroup.visible;
      if (!visGroup) continue;
      const currentA = Math.abs(branches[tr.wireTag]?.current ?? 0);
      if (currentA <= 0.005) continue;
      const speed = Math.min(1.8, 0.25 + currentA * 0.22);
      const n = tr.samples.length - 1;
      for (let bi = 0; bi < tr.phases.length; bi++) {
        const u = ((flowPhaseTime * speed + tr.phases[bi]) % 1 + 1) % 1;
        const idxFloat = Math.min(n - 1e-4, Math.max(0, u * n));
        const i0 = Math.max(0, Math.min(n - 1, Math.floor(idxFloat)));
        const p0 = tr.samples[i0];
        const p1 = tr.samples[i0 + 1];
        if (!p0 || !p1) continue;
        dummyBeadObj.position.lerpVectors(p0, p1, idxFloat - i0);
        dummyBeadObj.updateMatrix();
        if (tr.isBlue && blueCount < MAX_BEAD_INSTANCES) {
          blueBeadInst.setMatrixAt(blueCount++, dummyBeadObj.matrix);
        } else if (!tr.isBlue && amberCount < MAX_BEAD_INSTANCES) {
          amberBeadInst.setMatrixAt(amberCount++, dummyBeadObj.matrix);
        }
      }
    }
    blueBeadInst.count = blueCount;
    amberBeadInst.count = amberCount;
    if (blueCount > 0) blueBeadInst.instanceMatrix.needsUpdate = true;
    if (amberCount > 0) amberBeadInst.instanceMatrix.needsUpdate = true;
  }

  function setupAllConduitsAndWires({ wagoL, wagoN, wagoR_s1, wagoL_s2, wagoN_s2, wagoR1_s2, wagoR2_s2, wagoL_s3, wagoN_s3, wagoRet_s3, wagoNav1_s3, wagoNav2_s3, lampSingle, lampDbl1, lampDbl2, lampVv }) {
    const commonJbHost = sec13CommonGroup || scene;
    // الغمد المركزي العريض (للقسم 1) بين لوحة التوزيع وعلبة التفرع الوسطى — يتسع لسلكين متوازيين بمسافة 9mm
    addGaineICTA([[-4, 136, -24], [-4, 115, -24], [-4, 94, -24]], 16, 7.2, commonJbHost, 10, 24);

    // الغمدان العريضان 2 و 3 للقسم 1 (مسافة متوازية واضحة 9mm بين كل سلكين)
    addGaineICTA([[-4, 16, 0], [-4, 4, 0], [-4, -8, 0]], 13, 6.4, circuit1Group, 10, 24);
    addGaineICTA([[-4, 55, 39], [-4, 55, 52], [-4, 55, 65]], 13, 6.8, circuit1Group, 10, 24);

    // أغماد القسم 2 — عريضة ومنتظمة لإبراز 2 إلى 3 أسلاك متوازية كمخطط متعدد الأسلاك:
    // 1) غمد عريض أسفل لوحة Drivia
    addGaineICTA([[-4, 136, -24], [-4, 108, -24]], 12, 7.4, circuit2Group, 10, 24);
    // 2) غمد عريض أعلى علبة التفرع الكبيرة
    addGaineICTA([[-4, 78, 80], [-4, 56, 80]], 10, 7.6, circuit2Group, 10, 24);
    // 3) غمد بيضوي عريض (34mm) يمين علبة التفرع الذاهب للقاطعة المزدوجة (3 أسلاك متوازية بمسافة 10mm)
    addGaineICTA([[-4, 0, 40], [-4, 0, 6]], 13, 14.5, circuit2Group, 10, 34);
    // 4) غمد عريض مستقل للمصباح 1 (المحايد + الراجع البرتقالي بمسافة 9mm)
    addGaineICTA([[-4, -56, 128], [-4, -78, 128]], 11, 7.6, circuit2Group, 10, 24);
    // 5) غمد عريض مستقل للمصباح 2 (المحايد + الراجع البنفسجي بمسافة 9mm)
    addGaineICTA([[-4, -56, 62], [-4, -78, 62]], 11, 7.6, circuit2Group, 10, 24);

    // 0) تغذية التفاضلي من الأعلى عبر غمد عريض يتسع لأسلاك التغذية المتوازية
    addGaineICTA([[12, 368, 22], [12, 347, 22], [12, 326, 22]], 10, 10.5, scene, 10, 24);
    addOrthoWire([[12, 368, 26.5], [12, 308, 26.5], [12, 294, 31], [51.5, 294, 31], [51.5, 251.25, 31]], BLUE_WIRE, 1.25, 3.2, scene, 'br_rcd_N');
    addOrthoWire([[12, 368, 17.5], [12, 306, 17.5], [12, 290, 13], [44.5, 290, 13], [44.5, 251.25, 13]], RED_WIRE, 1.25, 3.2, scene, 'br_rcd_L');

    // 0ب) وصلات التفاضلي <-> القاطع في مستويين متدرجين (N عند 51.5، L عند 44.5)
    addOrthoWire([
      [51.5, 168.25, 31], [51.5, 144, 31], [24, 144, 31], [24, 144, 2],
      [24, 274, 2], [24, 274, -19.5], [51.5, 274, -19.5], [51.5, 251.25, -19.5]
    ], BLUE_WIRE, 1.25, 3.2, scene, 'br_mcb_N');
    addOrthoWire([
      [44.5, 168.25, 13], [44.5, 154, 13], [30, 154, 13], [30, 154, -6],
      [30, 266, -6], [30, 266, -28.5], [44.5, 266, -28.5], [44.5, 251.25, -28.5]
    ], RED_WIRE, 1.25, 3.2, scene, 'br_rcd_to_mcb_L');

    // 1 و 2) مخارج القاطع إلى علبة التفرع الوسطى بمسافة متوازية 9mm (-28.5 و -19.5)
    registerWagoWire({
      wago: wagoL, portIdx: 0, startAtWago: false,
      fixedPts: [[44.5, 168.25, -28.5], [44.5, 152, -28.5], [-4, 152, -28.5], [-4, 94, -28.5]],
      defaultBuilder: (port) => [[44.5, 168.25, -28.5], [44.5, 152, -28.5], [-4, 152, -28.5], [-4, 86, -28.5], [-4, 86, port[2]], port],
      colorHex: RED_WIRE, parentGroup: commonJbHost, wireTag: 'br_phase_to_switch'
    });
    registerWagoWire({
      wago: wagoN, portIdx: 0, startAtWago: false,
      fixedPts: [[51.5, 168.25, -19.5], [51.5, 143, -19.5], [-4, 143, -19.5], [-4, 80, -19.5]],
      defaultBuilder: (port) => [[51.5, 168.25, -19.5], [51.5, 143, -19.5], [-4, 143, -19.5], [-4, 80, -19.5], [-4, 80, port[2]], port],
      colorHex: BLUE_WIRE, parentGroup: commonJbHost, wireTag: 'br_mcb_N'
    });

    // --- أسلاك القسم 1 (Simple Allumage — تباعد متوازٍ 9mm وتدرج 10mm عند الانعطاف) ---
    const lampTermLWorld = lampSingle.termL;
    const lampTermNWorld = lampSingle.termN;

    registerWagoWire({
      wago: wagoL, portIdx: 1, startAtWago: true,
      fixedPts: [[-4, 38, -11.4], [-4, 38, -4.5], [-4, -26, -4.5], [-4, -26, -56], [-4.7, -26, -56], [-4.7, -82, -56]],
      defaultBuilder: (port) => [port, [-4, 77, port[2]], [-4, 77, -11.4], [-4, 38, -11.4], [-4, 38, -4.5], [-4, -26, -4.5], [-4, -26, -56], [-4.7, -26, -56], [-4.7, -82, -56]],
      colorHex: RED_WIRE, parentGroup: circuit1Group, wireTag: 'br_phase_to_switch'
    });
    registerWagoWire({
      wago: wagoR_s1, portIdx: 1, startAtWago: false,
      fixedPts: [[-4.7, -108, -32], [-4.7, -36, -32], [-4, -36, -32], [-4, -36, 4.5], [-4, 38, 4.5]],
      defaultBuilder: (port) => [[-4.7, -108, -32], [-4.7, -36, -32], [-4, -36, -32], [-4, -36, 4.5], [-4, 38, 4.5], [-4, 38, port[2]], port],
      colorHex: ORANGE_WIRE, parentGroup: circuit1Group, wireTag: 'br_switched_return'
    });
    registerWagoWire({
      wago: wagoR_s1, portIdx: 0, startAtWago: true,
      fixedPts: [[-4, 50.5, 39], [-4, 50.5, 67], [-4, lampTermLWorld.y, 67], [-4, lampTermLWorld.y, lampTermLWorld.z], [lampTermLWorld.x, lampTermLWorld.y, lampTermLWorld.z]],
      defaultBuilder: (port) => [port, [-4, 50.5, port[2]], [-4, 50.5, 67], [-4, lampTermLWorld.y, 67], [-4, lampTermLWorld.y, lampTermLWorld.z], [lampTermLWorld.x, lampTermLWorld.y, lampTermLWorld.z]],
      colorHex: ORANGE_WIRE, parentGroup: circuit1Group, wireTag: 'br_lamp'
    });
    registerWagoWire({
      wago: wagoN, portIdx: 1, startAtWago: true,
      fixedPts: [[-4, 59.5, 39], [-4, 59.5, 77], [-4, lampTermNWorld.y, 77], [-4, lampTermNWorld.y, lampTermNWorld.z], [lampTermNWorld.x, lampTermNWorld.y, lampTermNWorld.z]],
      defaultBuilder: (port) => [port, [-4, 78, port[2]], [-4, 78, 34], [-4, 59.5, 34], [-4, 59.5, 77], [-4, lampTermNWorld.y, 77], [-4, lampTermNWorld.y, lampTermNWorld.z], [lampTermNWorld.x, lampTermNWorld.y, lampTermNWorld.z]],
      colorHex: BLUE_WIRE, parentGroup: circuit1Group, wireTag: 'br_lamp_neutral'
    });

    // --- أسلاك القسم 2 (Double Allumage — تباعد 9–10mm وتدرج الزوايا) ---
    const dblSwWorldL = [-2.45, 11.7, -172.0];
    const dblSwWorld1 = [-2.45, -11.7, -182.8];
    const dblSwWorld2 = [-2.45, -11.7, -161.2];

    registerWagoWire({
      wago: wagoL_s2, portIdx: 1, startAtWago: false,
      fixedPts: [[44.5, 168.25, -28.5], [44.5, 152, -28.5], [-4, 152, -28.5], [-4, 94, -28.5], [-4, 94, 75.5], [-4, 56, 75.5]],
      defaultBuilder: (port) => [[44.5, 168.25, -28.5], [44.5, 152, -28.5], [-4, 152, -28.5], [-4, 94, -28.5], [-4, 94, 75.5], [-4, 56, 75.5], [-4, 34, port[2]], port],
      colorHex: RED_WIRE, parentGroup: circuit2Group, wireTag: 'br_phase_to_switch'
    });
    registerWagoWire({
      wago: wagoN_s2, portIdx: 0, startAtWago: false,
      fixedPts: [[51.5, 168.25, -19.5], [51.5, 143, -19.5], [-4, 143, -19.5], [-4, 103, -19.5], [-4, 103, 84.5], [-4, 44, 84.5], [-4, 44, 184.0], [-4, -4, 184.0]],
      defaultBuilder: (port) => [[51.5, 168.25, -19.5], [51.5, 143, -19.5], [-4, 143, -19.5], [-4, 103, -19.5], [-4, 103, 84.5], [-4, 44, 84.5], [-4, 44, 184.0], [-4, -4, 184.0], [-4, -4, port[2]], port],
      colorHex: BLUE_WIRE, parentGroup: circuit2Group, wireTag: 'br_mcb_N'
    });
    registerWagoWire({
      wago: wagoL_s2, portIdx: 0, startAtWago: true,
      fixedPts: [[-4, 34, 54], [-4, 10.0, 54], [-4, 10.0, 40], [-4, 10.0, 6], [-4, 10.0, -150], [-2.45, 11.7, -150], dblSwWorldL],
      defaultBuilder: (port) => [port, [-4, 34, port[2]], [-4, 34, 54], [-4, 10.0, 54], [-4, 10.0, 40], [-4, 10.0, 6], [-4, 10.0, -150], [-2.45, 11.7, -150], dblSwWorldL],
      colorHex: RED_WIRE, parentGroup: circuit2Group, wireTag: 'br_phase_to_switch'
    });
    registerWagoWire({
      wago: wagoR1_s2, portIdx: 1, startAtWago: false,
      fixedPts: [dblSwWorld1, [-4, 0.0, -182.8], [-4, 0.0, 6], [-4, 0.0, 40]],
      defaultBuilder: (port) => [dblSwWorld1, [-4, 0.0, -182.8], [-4, 0.0, 6], [-4, 0.0, 40], [-4, 0.0, port[2]], port],
      colorHex: ORANGE_WIRE, parentGroup: circuit2Group, wireTag: 'br_return_1'
    });
    registerWagoWire({
      wago: wagoR2_s2, portIdx: 1, startAtWago: false,
      fixedPts: [dblSwWorld2, [-4, -10.0, -161.2], [-4, -10.0, 6], [-4, -10.0, 40], [-4, -10.0, 78]],
      defaultBuilder: (port) => [dblSwWorld2, [-4, -10.0, -161.2], [-4, -10.0, 6], [-4, -10.0, 40], [-4, -10.0, 78], [2.5, -10.0, 98.8], port],
      colorHex: VIOLET_WIRE, parentGroup: circuit2Group, wireTag: 'br_return_2'
    });
    // المصباح 1 (اليسار) عبر غمده السفلي العريض (128) — مسافة 9mm (123.5 و 132.5) وتدرج 9mm (-79 و -88)
    registerWagoWire({
      wago: wagoN_s2, portIdx: 1, startAtWago: true,
      fixedPts: [[-4, -56, 132.5], [-4, -88, 132.5], [-4, -88, lampDbl1.termN.z], [-4, lampDbl1.termN.y, lampDbl1.termN.z], [lampDbl1.termN.x, lampDbl1.termN.y, lampDbl1.termN.z]],
      defaultBuilder: (port) => [port, [-4, -44, port[2]], [-4, -44, 132.5], [-4, -56, 132.5], [-4, -88, 132.5], [-4, -88, lampDbl1.termN.z], [-4, lampDbl1.termN.y, lampDbl1.termN.z], [lampDbl1.termN.x, lampDbl1.termN.y, lampDbl1.termN.z]],
      colorHex: BLUE_WIRE, parentGroup: circuit2Group, wireTag: 'br_lamp1_neutral'
    });
    registerWagoWire({
      wago: wagoR1_s2, portIdx: 0, startAtWago: true,
      fixedPts: [[-4, -56, 123.5], [-4, -79, 123.5], [-4, -79, lampDbl1.termL.z], [-4, lampDbl1.termL.y, lampDbl1.termL.z], [lampDbl1.termL.x, lampDbl1.termL.y, lampDbl1.termL.z]],
      defaultBuilder: (port) => [port, [-4, -14, port[2]], [-4, -14, 123.5], [-4, -56, 123.5], [-4, -79, 123.5], [-4, -79, lampDbl1.termL.z], [-4, lampDbl1.termL.y, lampDbl1.termL.z], [lampDbl1.termL.x, lampDbl1.termL.y, lampDbl1.termL.z]],
      colorHex: ORANGE_WIRE, parentGroup: circuit2Group, wireTag: 'br_lamp_1'
    });
    // المصباح 2 (اليمين) عبر غمده السفلي العريض (62) — مسافة 9mm (57.5 و 66.5) وتدرج 9mm (-79 و -88)
    registerWagoWire({
      wago: wagoN_s2, portIdx: 2, startAtWago: true,
      fixedPts: [[-4, -56, 66.5], [-4, -88, 66.5], [-4, -88, lampDbl2.termN.z], [-4, lampDbl2.termN.y, lampDbl2.termN.z], [lampDbl2.termN.x, lampDbl2.termN.y, lampDbl2.termN.z]],
      defaultBuilder: (port) => [port, [-4, -18, port[2]], [-10.5, -30, port[2]], [-10.5, -30, 66.5], [-4, -30, 66.5], [-4, -56, 66.5], [-4, -88, 66.5], [-4, -88, lampDbl2.termN.z], [-4, lampDbl2.termN.y, lampDbl2.termN.z], [lampDbl2.termN.x, lampDbl2.termN.y, lampDbl2.termN.z]],
      colorHex: BLUE_WIRE, parentGroup: circuit2Group, wireTag: 'br_lamp2_neutral'
    });
    registerWagoWire({
      wago: wagoR2_s2, portIdx: 0, startAtWago: true,
      fixedPts: [[-4, -56, 57.5], [-4, -79, 57.5], [-4, -79, lampDbl2.termL.z], [-4, lampDbl2.termL.y, lampDbl2.termL.z], [lampDbl2.termL.x, lampDbl2.termL.y, lampDbl2.termL.z]],
      defaultBuilder: (port) => [port, [2.5, -22, port[2]], [-4, -22, 82], [-4, -22, 57.5], [-4, -56, 57.5], [-4, -79, 57.5], [-4, -79, lampDbl2.termL.z], [-4, lampDbl2.termL.y, lampDbl2.termL.z], [lampDbl2.termL.x, lampDbl2.termL.y, lampDbl2.termL.z]],
      colorHex: VIOLET_WIRE, parentGroup: circuit2Group, wireTag: 'br_lamp_2'
    });

    // --- أسلاك وأغماد القسم 3 (Va-et-Vient — 5 قطع Wago داخل علبة التفرع و 3 أغماد سفلية عريضة دون التفاف سفلي) ---
    if (circuit3Group && lampVv && wagoL_s3 && wagoN_s3 && wagoRet_s3 && wagoNav1_s3 && wagoNav2_s3) {
      addGaineICTA([[-4, 136, -24], [-4, 108, -24]], 12, 7.4, circuit3Group, 10, 24);
      addGaineICTA([[-4, 68, -24], [-4, 44, -24]], 10, 7.4, circuit3Group, 10, 24);
      // 3 أغماد سفلية عريضة (اليسار: 3 أسلاك ق1، الوسط: سلكان للمصباح، اليمين: 3 أسلاك ق2)
      addGaineICTA([[-4, -52, 42], [-4, -76, 42]], 11, 13.5, circuit3Group, 10, 32);
      addGaineICTA([[-4, -52, -10], [-4, -76, -10]], 11, 7.6, circuit3Group, 10, 24);
      addGaineICTA([[-4, -52, -62], [-4, -76, -62]], 11, 13.5, circuit3Group, 10, 32);

      const vv1L = [-6.52, -155.65, 130.0];
      const vv1N1 = [-6.52, -180.35, 118.6];
      const vv1N2 = [-6.52, -180.35, 141.4];
      const vv2Ret = [-6.52, -155.65, -150.0];
      const vv2N1 = [-6.52, -180.35, -161.4];
      const vv2N2 = [-6.52, -180.35, -138.6];

      // تغذية علبة التفرع من القاطع (L + N متوازيان بمسافة 9mm)
      registerWagoWire({
        wago: wagoL_s3, portIdx: 0, startAtWago: false,
        fixedPts: [[44.5, 168.25, -28.5], [44.5, 152, -28.5], [-4, 152, -28.5], [-4, 44, -28.5], [-10.5, 34, -28.5], [-10.5, 34, 42.8], [-4, 28, 42.8]],
        defaultBuilder: (port) => [[44.5, 168.25, -28.5], [44.5, 152, -28.5], [-4, 152, -28.5], [-4, 44, -28.5], [-10.5, 34, -28.5], [-10.5, 34, port[2]], [-4, 28, port[2]], port],
        colorHex: RED_WIRE, parentGroup: circuit3Group, wireTag: 'br_phase_to_vv1'
      });
      registerWagoWire({
        wago: wagoN_s3, portIdx: 1, startAtWago: false,
        fixedPts: [[51.5, 168.25, -19.5], [51.5, 143, -19.5], [-4, 143, -19.5], [-4, 26, -19.5], [-4, 26, -6.8]],
        defaultBuilder: (port) => [[51.5, 168.25, -19.5], [51.5, 143, -19.5], [-4, 143, -19.5], [-4, 26, -19.5], [-4, 26, port[2]], port],
        colorHex: BLUE_WIRE, parentGroup: circuit3Group, wireTag: 'br_mcb_N'
      });

      // الحزمة 1 (الغمد السفلي الأيسر Z=+42 -> القاطعة 1: 3 أسلاك متوازية بمسافة 9mm وتدرج انعطاف 10mm)
      registerWagoWire({
        wago: wagoNav2_s3, portIdx: 1, startAtWago: true,
        fixedPts: [[-4, -36, 51], [-4, -98, 51], [-4, -98, 141.4], [-4, vv1N2[1], 141.4], vv1N2],
        defaultBuilder: (port) => [port, [-1, -15, port[2]], [-1, -15, 51], [-4, -15, 51], [-4, -98, 51], [-4, -98, 141.4], [-4, vv1N2[1], 141.4], vv1N2],
        colorHex: VIOLET_WIRE, parentGroup: circuit3Group, wireTag: 'br_navette_2'
      });
      registerWagoWire({
        wago: wagoL_s3, portIdx: 1, startAtWago: true,
        fixedPts: [[-4, -40, 42], [-4, -108, 42], [-4, -108, 130.0], [-4, vv1L[1], 130.0], vv1L],
        defaultBuilder: (port) => [port, [-4, 28, port[2]], [-10.5, 28, 42], [-10.5, -24, 42], [-4, -24, 42], [-4, -108, 42], [-4, -108, 130.0], [-4, vv1L[1], 130.0], vv1L],
        colorHex: RED_WIRE, parentGroup: circuit3Group, wireTag: 'br_phase_to_vv1'
      });
      registerWagoWire({
        wago: wagoNav1_s3, portIdx: 1, startAtWago: true,
        fixedPts: [[-4, -44, 33], [-4, -118, 33], [-4, -118, 118.6], [-4, vv1N1[1], 118.6], vv1N1],
        defaultBuilder: (port) => [port, [1, -33, port[2]], [1, -33, 33], [-4, -33, 33], [-4, -118, 33], [-4, -118, 118.6], [-4, vv1N1[1], 118.6], vv1N1],
        colorHex: VIOLET_WIRE, parentGroup: circuit3Group, wireTag: 'br_navette_1'
      });

      // الحزمة 2 (الغمد السفلي الأوسط Z=-10 -> المصباح: سلكان متوازيان أزرق وبرتقالي بمسافة 9mm)
      registerWagoWire({
        wago: wagoN_s3, portIdx: 0, startAtWago: true,
        fixedPts: [[-4, -52, -5.5], [-4, -114, -5.5], [-4, -114, lampVv.termN.z], [-4, lampVv.termN.y, lampVv.termN.z], [lampVv.termN.x, lampVv.termN.y, lampVv.termN.z]],
        defaultBuilder: (port) => [port, [-4, -24, port[2]], [-4, -24, -5.5], [-4, -114, -5.5], [-4, -114, lampVv.termN.z], [-4, lampVv.termN.y, lampVv.termN.z], [lampVv.termN.x, lampVv.termN.y, lampVv.termN.z]],
        colorHex: BLUE_WIRE, parentGroup: circuit3Group, wireTag: 'br_lamp_neutral'
      });
      registerWagoWire({
        wago: wagoRet_s3, portIdx: 0, startAtWago: true,
        fixedPts: [[-4, -52, -14.5], [-4, -123, -14.5], [-4, -123, lampVv.termL.z], [-4, lampVv.termL.y, lampVv.termL.z], [lampVv.termL.x, lampVv.termL.y, lampVv.termL.z]],
        defaultBuilder: (port) => [port, [-4, -42, port[2]], [-4, -42, -14.5], [-4, -123, -14.5], [-4, -123, lampVv.termL.z], [-4, lampVv.termL.y, lampVv.termL.z], [lampVv.termL.x, lampVv.termL.y, lampVv.termL.z]],
        colorHex: ORANGE_WIRE, parentGroup: circuit3Group, wireTag: 'br_lamp'
      });

      // الحزمة 3 (الغمد السفلي الأيمن Z=-62 -> القاطعة 2: 3 أسلاك متوازية بمسافة 9mm وتدرج انعطاف 10mm)
      registerWagoWire({
        wago: wagoNav2_s3, portIdx: 0, startAtWago: false,
        fixedPts: [vv2N2, [-4, vv2N2[1], -138.6], [-4, -118, -138.6], [-4, -118, -53], [-4, -44, -53]],
        defaultBuilder: (port) => [vv2N2, [-4, vv2N2[1], -138.6], [-4, -118, -138.6], [-4, -118, -53], [-1, -15, -53], [-1, -15, port[2]], port],
        colorHex: VIOLET_WIRE, parentGroup: circuit3Group, wireTag: 'br_navette_2'
      });
      registerWagoWire({
        wago: wagoRet_s3, portIdx: 1, startAtWago: false,
        fixedPts: [vv2Ret, [-4, vv2Ret[1], -150.0], [-4, -108, -150.0], [-4, -108, -62], [-4, -40, -62]],
        defaultBuilder: (port) => [vv2Ret, [-4, vv2Ret[1], -150.0], [-4, -108, -150.0], [-4, -108, -62], [-4, -24, -62], [-4, -24, port[2]], port],
        colorHex: ORANGE_WIRE, parentGroup: circuit3Group, wireTag: 'br_switched_return'
      });
      registerWagoWire({
        wago: wagoNav1_s3, portIdx: 0, startAtWago: false,
        fixedPts: [vv2N1, [-4, vv2N1[1], -161.4], [-4, -98, -161.4], [-4, -98, -71], [-4, -36, -71]],
        defaultBuilder: (port) => [vv2N1, [-4, vv2N1[1], -161.4], [-4, -98, -161.4], [-4, -98, -71], [1, -33, -71], [1, -33, port[2]], port],
        colorHex: VIOLET_WIRE, parentGroup: circuit3Group, wireTag: 'br_navette_1'
      });
    }

    // Build all dynamic Wago wires with automatic semicircular hop-over bridges on crossings
    rebuildSectionWagoHops();
  }

  const WIRE_TAG_NAMES = {
    br_rcd_L: 'تغذية رئيسية الطور L (230V) → القاطع التفاضلي 30mA',
    br_rcd_N: 'تغذية رئيسية المحايد N (أزرق) → القاطع التفاضلي 30mA',
    br_rcd_to_mcb_L: 'جسر الخروج (الطور L): التفاضلي 30mA → القاطع الفرعي C10',
    br_mains: 'تغذية رئيسية 230V → القاطع التفاضلي 30mA',
    br_rcd_out: 'جسر الخروج: التفاضلي 30mA → القاطع الفرعي C10',
    br_mcb_N: 'سلك المحايد N (أزرق) ← علبة التفرع WAGO',
    br_phase_to_switch: 'سلك الطور L (أحمر) ← القاطعة',
    br_return_1: 'راجع المصباح 1 (برتقالي)',
    br_return_2: 'راجع المصباح 2 (بنفسجي)',
    br_switched_return: 'راجع القاطعة 2 → المصباح',
    br_navette_1: 'سلك الملاحة الأول (Navette 1)',
    br_navette_2: 'سلك الملاحة الثاني (Navette 2)',
    br_lamp: 'تغذية الراجع نحو المصباح',
    br_lamp_1: 'تغذية الراجع نحو المصباح 1',
    br_lamp_2: 'تغذية الراجع نحو المصباح 2',
    br_lamp_neutral: 'عودة المحايد N من المصباح',
    br_lamp1_neutral: 'عودة المحايد N من المصباح 1',
    br_lamp2_neutral: 'عودة المحايد N من المصباح 2',
    br_phase_to_vv1: 'الطور L ← مدخل L للقاطعة ذهاب وإياب 1'
  };

  let activeHighlightedTag = '';
  const highlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.08
  });

  function getAssemblyWiresForSection(sectionId) {
    const targetGrp = sectionId === 2 ? circuit2Group : sectionId === 3 ? circuit3Group : circuit1Group;
    return wireTracks.filter(
      (tr) => tr.wireGroup && (tr.parentGroup === scene || tr.parentGroup === sec13CommonGroup || tr.parentGroup === targetGrp)
    );
  }

  function setWireHighlightByTag(wireTag = '') {
    activeHighlightedTag = wireTag || '';
    for (let i = 0; i < wireTracks.length; i++) {
      const tr = wireTracks[i];
      if (!tr.wireMesh) continue;
      const hit = Boolean(activeHighlightedTag && tr.wireTag === activeHighlightedTag);
      tr.wireMesh.material = hit ? highlightMat : getWireMat(tr.colorHex ?? RED_WIRE);
    }
  }

  function applyAssemblyPlayback(sectionId, activeIdx, localProgress01) {
    const list = getAssemblyWiresForSection(sectionId);
    if (activeIdx < 0) {
      // Restore all wires cleanly to native crisp TubeGeometry
      for (let i = 0; i < wireTracks.length; i++) {
        const tr = wireTracks[i];
        if (!tr.wireGroup || !tr.wireMesh) continue;
        tr.wireGroup.visible = true;
        if (tr.origGeo && tr.wireMesh.geometry !== tr.origGeo) {
          tr.wireMesh.geometry = tr.origGeo;
        }
      }
      setWireHighlightByTag('');
      return { total: list.length, activeTrack: null };
    }

    const clampedIdx = Math.max(0, Math.min(list.length - 1, activeIdx));
    let activeTrack = null;
    for (let i = 0; i < list.length; i++) {
      const tr = list[i];
      if (!tr.wireGroup || !tr.wireMesh) continue;
      if (i < clampedIdx) {
        tr.wireGroup.visible = true;
        if (tr.origGeo && tr.wireMesh.geometry !== tr.origGeo) tr.wireMesh.geometry = tr.origGeo;
        tr.wireMesh.material = getWireMat(tr.colorHex ?? RED_WIRE);
      } else if (i === clampedIdx) {
        tr.wireGroup.visible = true;
        if (!tr.slerpMorph) {
          tr.slerpMorph = createSlerpWireMorph(tr.samples, tr.radiusMm ?? 1.25, matSys.isMobile ? 6 : 8);
        }
        if (tr.slerpMorph) {
          tr.slerpMorph.update(localProgress01);
          tr.wireMesh.geometry = tr.slerpMorph.geo;
        }
        tr.wireMesh.material = highlightMat;
        activeTrack = tr;
      } else {
        tr.wireGroup.visible = false;
      }
    }
    return {
      total: list.length,
      activeTrack,
      label: activeTrack ? (WIRE_TAG_NAMES[activeTrack.wireTag] || activeTrack.wireTag) : ''
    };
  }

  return {
    addGaineICTA,
    addOrthoWire,
    registerWagoWire,
    rebuildWiresForWago,
    invalidateGeometryCache,
    analyzePointTrace,
    getLastPointTrace: () => lastPointTrace,
    stepFlowPulses,
    clearBeads,
    getAssemblyWiresForSection,
    applyAssemblyPlayback,
    setWireHighlightByTag,
    setupAllConduitsAndWires
  };
}
