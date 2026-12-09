import {
  renderEarthingSystemSvg,
  renderFundingCompareSvg,
  renderLaserHeightsSvg
} from './eduDiagrams.js';
import { playFaultTrip, playSnapClip } from '../ui/haptics.js';

const EDU_CHECK_STORAGE_KEY = 'eleclab_edu_checklists_v1';
const EDU_QUIZ_STORAGE_KEY = 'eleclab_edu_quiz_v1';
export const EDU_CHECKLIST_TOTAL = 16;

export function getEduChecklistTotal() {
  return EDU_CHECKLIST_TOTAL;
}

function readQuizState() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = JSON.parse(window.localStorage.getItem(EDU_QUIZ_STORAGE_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch (_) {
    return {};
  }
}

function writeQuizState(state) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(EDU_QUIZ_STORAGE_KEY, JSON.stringify(state || {}));
    }
  } catch (_) {}
}

function readChecklistSet() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return new Set();
    const raw = JSON.parse(window.localStorage.getItem(EDU_CHECK_STORAGE_KEY) || '[]');
    return new Set(Array.isArray(raw) ? raw : []);
  } catch (_) {
    return new Set();
  }
}

function writeChecklistSet(set) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(EDU_CHECK_STORAGE_KEY, JSON.stringify([...set]));
    }
  } catch (_) {}
}

/**
 * Pure engineering calculation utilities (unit-tested and used directly inside interactive edu calculators).
 */
function toFiniteNum(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function computeEarthingCoordination({ rEarth = 35, iDeltaMa = 30, uLimit = 50 } = {}) {
  const r = Math.max(0.1, toFiniteNum(rEarth, 35));
  const cleanIdMa = Math.max(1, toFiniteNum(iDeltaMa, 30));
  const idA = cleanIdMa / 1000;
  const cleanLimit = Math.max(1, toFiniteNum(uLimit, 50));
  const uc = +(r * idA).toFixed(2);
  const rMax = +(cleanLimit / idA).toFixed(1);
  return { rEarth: r, iDeltaMa: cleanIdMa, uLimit: cleanLimit, uc, rMax, safe: uc <= cleanLimit };
}

export function computeVoltageDrop({ currentA = 16, lengthM = 20, sectionMm2 = 2.5 } = {}) {
  const I = Math.max(0.1, toFiniteNum(currentA, 16));
  const L = Math.max(1, toFiniteNum(lengthM, 20));
  const rawSec = toFiniteNum(sectionMm2, 1.5);
  const S = Math.max(0.5, rawSec);
  const rho = 0.0225; // Copper Ohm*mm2/m at ~70C
  const dU = +(2 * rho * L * I / S).toFixed(2);
  const pct = +((dU / 230) * 100).toFixed(2);
  const recSection = pct <= 3 ? S : [1.5, 2.5, 4, 6, 10, 16].find((s) => ((2 * rho * L * I / s) / 230) * 100 <= 3) || 16;
  return { dU, pct, okLighting: pct <= 3, okPower: pct <= 5, recSection };
}

export function computeChasingAndMix({ pipeDiaMm = 20, pipeCount = 2, lengthM = 3.5, wetRoom = false } = {}) {
  const n = Math.max(1, Math.min(5, toFiniteNum(pipeCount, 1)));
  const d = Math.max(16, toFiniteNum(pipeDiaMm, 20));
  const L = Math.max(0.5, toFiniteNum(lengthM, 1));
  const widthMm = n * d + (n + 1) * 6;
  const depthMm = d + 10;
  const volumeLiters = +(((widthMm / 1000) * (depthMm / 1000) * L) * 1000).toFixed(1);
  const mixSummary = wetRoom
    ? `ملاط إسمنت/رمل (1:3) ≈ ${(volumeLiters * 1.65).toFixed(1)} kg خلطة جافة`
    : `جبس سريع ≈ ${(volumeLiters * 0.95).toFixed(1)} kg بودرة + ${(volumeLiters * 0.72).toFixed(1)} L ماء`;
  return { widthMm, depthMm, volumeLiters, mixSummary };
}

export function computeDevisEstimate({
  simplePts = 6,
  vvPts = 2,
  socketsPts = 8,
  panelModules = 1,
  unitSimple = 1500,
  unitVv = 2400,
  unitSocket = 1400,
  unitPanel = 14000
} = {}) {
  const s = Math.max(0, toFiniteNum(simplePts, 0));
  const v = Math.max(0, toFiniteNum(vvPts, 0));
  const p = Math.max(0, toFiniteNum(socketsPts, 0));
  const pan = Math.max(0, toFiniteNum(panelModules, 0));
  const uS = Math.max(0, toFiniteNum(unitSimple, 1500));
  const uV = Math.max(0, toFiniteNum(unitVv, 2400));
  const uP = Math.max(0, toFiniteNum(unitSocket, 1400));
  const uPan = Math.max(0, toFiniteNum(unitPanel, 14000));
  const subtotal = s * uS + v * uV + p * uP + pan * uPan;
  const ifuTax = Math.round(subtotal * 0.005);
  const netGain = subtotal - ifuTax;
  return { subtotal, ifuTax, netGain };
}

export function renderInteractiveWidget(widgetId, checkedSet) {
  if (widgetId === 'earthing_calc') {
    const res = computeEarthingCoordination({ rEarth: 35, iDeltaMa: 30, uLimit: 50 });
    return `
      <div class="edu-widget" data-widget="earthing_calc">
        <div class="edu-widget-head">🧮 مختبر الحساب والمخطط التفاعلي لنظام TT</div>
        <div class="edu-widget-controls">
          <label class="ew-range-label">
            <span class="ew-label-row">
              <span>مقاومة التأريض (<bdi dir="ltr">RA</bdi>)</span>
              <span id="ewEarthVal" class="edu-count-pill" dir="ltr">${res.rEarth} Ω</span>
            </span>
            <input type="range" id="ewEarthRange" min="5" max="150" step="5" value="${res.rEarth}" />
          </label>
          <div class="edu-pill-group">
            <span>حساسية التفاضلي I_Δn:</span>
            <button type="button" class="edu-mini-btn active" data-idn="30">30 mA</button>
            <button type="button" class="edu-mini-btn" data-idn="300">300 mA</button>
            <button type="button" class="edu-mini-btn active" data-ulim="50">غرفة جافة 50V</button>
            <button type="button" class="edu-mini-btn" data-ulim="25">حمام 25V</button>
          </div>
        </div>
        <div id="ewEarthingSvgMount">${renderEarthingSystemSvg(res)}</div>
      </div>
    `;
  }

  if (widgetId === 'loto_checklist') {
    const items = [
      ['loto_1', '1. الفصل التام للتيار على الطور والمحايد (Séparation)'],
      ['loto_2', '2. القفل الميكانيكي ووضع لافتة «ممنوع التشغيل» (Condamnation)'],
      ['loto_3', '3. التحقق من غياب التوتر عبر فاحص ثنائي الأقطاب (VAT)'],
      ['loto_4', '4. فحص القفازات العازلة Class 00/0 بالنفخ قبل الارتداء'],
      ['loto_5', '5. خوذة عازلة EN 50365 + واقي وجه ضد القوس الكهربائي'],
      ['loto_6', '6. حذاء أمان عازل بمقدمة Composite بدون معادن (EN ISO 20345)']
    ];
    const done = items.filter(([id]) => checkedSet.has(id)).length;
    return `
      <div class="edu-widget" data-widget="loto_checklist">
        <div class="edu-widget-head">
          <span>✅ قائمة فحص الأمان واللباس المعياري (تُحفظ تلقائياً)</span>
          <span class="edu-count-pill" data-chk-count>${done} / ${items.length}</span>
        </div>
        <div class="edu-checklist">
          ${items
            .map(([id, label]) => {
              const on = checkedSet.has(id);
              return `<button type="button" class="edu-chk-row${on ? ' is-done' : ''}" data-chk-id="${id}" aria-pressed="${on}">
                <span class="edu-chk-box">${on ? '✓' : ''}</span>
                <span>${label}</span>
              </button>`;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  if (widgetId === 'voltage_drop_calc') {
    const res = computeVoltageDrop({ currentA: 16, lengthM: 25, sectionMm2: 2.5 });
    const initState = res.okLighting ? 'ok' : res.okPower ? 'warn' : 'bad';
    const initStatus = res.okLighting
      ? '✓ مطابق للإنارة (≤3%) والمآخذ (≤5%)'
      : res.okPower
        ? '⚠️ مقبول للمآخذ (≤5%)، مرتفع للإنارة (>3%)'
        : `❌ هبوط مفرط (>5%) — ارفع المقطع إلى ${res.recSection} mm²`;
    return `
      <div class="edu-widget" data-widget="voltage_drop_calc">
        <div class="edu-widget-head">⚡ حاسبة هبوط الجهد واختيار مقطع السلك (NF C 15-100)</div>
        <div class="edu-calc-grid">
          <label>التيار (A) <input id="ewVdAmp" type="number" min="1" max="63" value="16" /></label>
          <label>الطول (m) <input id="ewVdLen" type="number" min="1" max="150" value="25" /></label>
          <label>المقطع (mm²)
            <select id="ewVdSec">
              <option value="1.5">1.5 mm²</option>
              <option value="2.5" selected>2.5 mm²</option>
              <option value="4">4 mm²</option>
              <option value="6">6 mm²</option>
              <option value="10">10 mm²</option>
              <option value="16">16 mm²</option>
            </select>
          </label>
        </div>
        <div id="ewVdResult" class="edu-calc-out" data-state="${initState}">هبوط الجهد: ${res.dU} V (${res.pct}%) • ${initStatus}</div>
      </div>
    `;
  }

  if (widgetId === 'safety_quiz') {
    const qs = [
      {
        q: 'ما أعلى مقاومة عملية يوصي بها المعيار لمأخذ التأريض مع تفاضلي 30mA في نظام TT؟',
        opts: ['≤ 100 Ω (والأفضل < 30–50 Ω)', '5000 Ω دائماً', '5 Ω فقط'],
        ans: 0,
        why: 'الحد النظري 1666 Ω في الغرف الجافة، لكن NF C 15-100 يشترط عملياً ≤ 100 Ω لضمان الأمان عند جفاف التربة صيفاً.'
      },
      {
        q: 'لماذا يُمنع قطع المحايد (N) داخل قاطعة الإنارة بدل الطور (L)؟',
        opts: ['لأنه يرفع استهلاك LED', 'لأن المصباح يبقى تحت جهد 230V خطِر حتى وهو مطفأ', 'لأن السلك الأزرق لا يتحمل التيار'],
        ans: 1,
        why: 'عند قطع المحايد تبقى القاعدة النحاسية للمصباح متصلة بالطور 230V، مما يسبب صعقاً عند تغيير المصباح.'
      },
      {
        q: 'أي فئة من القواطع التفاضلية إجبارية لحماية الغسالة وموقد الطبخ وفق المعيار؟',
        opts: ['Type AC', 'Type A', 'تفاضلي 500mA فقط'],
        ans: 1,
        why: 'الغسالة ومواقد الحث تولد مركبات تسرب مستمرة نبضية لا يكشفها Type AC بل يكشفها Type A.'
      },
      {
        q: 'في الحمام، ما المسافة الأفقية التي يمتد إليها Volume 2 خارج حوض الاستحمام؟',
        opts: ['0.60 m', '0.20 m', '2.50 m'],
        ans: 0,
        why: 'يمتد Volume 2 بمحيط 60 سم حول حوض الاستحمام ويُمنع فيه وضع المآخذ العادية 230V.'
      },
      {
        q: 'فصل التفاضلي 30mA فجأة مع بقاء جميع القواطع الفرعية ON — ما نوع العطل؟',
        opts: ['زيادة حمولة حرارية', 'قصر صريح بين الطور والمحايد', 'تسرب تيار نحو الأرضي PE أو رطوبة'],
        ans: 2,
        why: 'القاطع التفاضلي لا يفصل بسبب القصر L-N ولا زيادة الحمولة، بل عند وجود فرق I_L − I_N ≥ 30mA متسرب للأرض.'
      }
    ];
    return `
      <div class="edu-widget" data-widget="safety_quiz">
        <div class="edu-widget-head">
          <span>🎯 اختبار فهم سريع</span>
          <div class="ew-head-actions">
            <span id="ewQuizScore" class="edu-count-pill">النتيجة: 0 / ${qs.length}</span>
            <button type="button" id="ewQuizResetBtn" class="edu-mini-btn">إعادة</button>
          </div>
        </div>
        <div class="edu-quiz-list">
          ${qs
            .map(
              (item, qIdx) => `
              <div class="edu-quiz-item" data-quiz-idx="${qIdx}" data-ans="${item.ans}" data-why="${item.why}">
                <div class="edu-quiz-q">${qIdx + 1}. ${item.q}</div>
                <div class="edu-quiz-opts">
                  ${item.opts.map((opt, oIdx) => `<button type="button" class="edu-quiz-opt" data-opt="${oIdx}">${opt}</button>`).join('')}
                </div>
                <div class="edu-quiz-feedback"></div>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  if (widgetId === 'toolbag_bom') {
    const items = [
      ['bom_1', 'طقم مفكات معزولة VDE 1000V (مسطح + PZ/SL)'],
      ['bom_2', 'بنسة تعرية أسلاك ذاتية الضبط (1.5–6mm²)'],
      ['bom_3', 'كماشة كبس نهايات الأسلاك المرنة (Embouts H07V-K)'],
      ['bom_4', 'فاحص غياب التوتر الثنائي الأقطاب (VAT) + ملتيمتر TRMS'],
      ['bom_5', 'سلك سحب نايلون/فيبر (Aiguille tire-fil) + ميزان ليزر 360°']
    ];
    const done = items.filter(([id]) => checkedSet.has(id)).length;
    return `
      <div class="edu-widget" data-widget="toolbag_bom">
        <div class="edu-widget-head">
          <span>🧰 قائمة تجهيز حقيبة الكهربائي الميداني</span>
          <span class="edu-count-pill" data-chk-count>${done} / ${items.length}</span>
        </div>
        <div class="edu-checklist">
          ${items
            .map(([id, label]) => {
              const on = checkedSet.has(id);
              return `<button type="button" class="edu-chk-row${on ? ' is-done' : ''}" data-chk-id="${id}" aria-pressed="${on}">
                <span class="edu-chk-box">${on ? '✓' : ''}</span>
                <span>${label}</span>
              </button>`;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  if (widgetId === 'laser_heights_explorer') {
    return `
      <div class="edu-widget" data-widget="laser_heights_explorer">
        <div class="edu-widget-head">📐 مستكشف الارتفاعات القياسية بالليزر حسب الغرفة</div>
        <div class="edu-pill-group">
          <button type="button" class="edu-mini-btn active" data-room="living">🛋️ غرفة / صالون</button>
          <button type="button" class="edu-mini-btn" data-room="kitchen">🍳 مطبخ</button>
          <button type="button" class="edu-mini-btn" data-room="bath">🚿 حمام (Volumes)</button>
        </div>
        <div id="ewLaserSvgMount">${renderLaserHeightsSvg('living')}</div>
      </div>
    `;
  }

  if (widgetId === 'chasing_mix_calc') {
    const res = computeChasingAndMix({ pipeDiaMm: 20, pipeCount: 2, lengthM: 3.5, wetRoom: false });
    return `
      <div class="edu-widget" data-widget="chasing_mix_calc">
        <div class="edu-widget-head">🧱 حاسبة أبعاد الأخدود وخلطة الملاط / الجبس</div>
        <div class="edu-calc-grid">
          <label>قطر أنبوب ICTA
            <select id="ewChaseDia">
              <option value="16">Ø 16 mm</option>
              <option value="20" selected>Ø 20 mm</option>
              <option value="25">Ø 25 mm</option>
            </select>
          </label>
          <label>عدد الأنابيب <input id="ewChaseCnt" type="number" min="1" max="5" value="2" /></label>
          <label>طول المسار (m) <input id="ewChaseLen" type="number" min="0.5" max="20" step="0.5" value="3.5" /></label>
        </div>
        <div class="edu-pill-group" style="margin-top:6px;">
          <button type="button" class="edu-mini-btn active" data-wet="0">غرفة جافة (جبس سريع)</button>
          <button type="button" class="edu-mini-btn" data-wet="1">غرفة رطبة / مطبخ (ملاط 1:3)</button>
        </div>
        <div id="ewChaseResult" class="edu-calc-out">الأخدود المطلوب: عرض ${res.widthMm}mm × عمق ${res.depthMm}mm • ${res.mixSummary}</div>
      </div>
    `;
  }

  if (widgetId === 'funding_diagram') {
    return `
      <div class="edu-widget" data-widget="funding_diagram">
        <div class="edu-widget-head">📊 مقارنة أطر النشاط والدعم المتاحة للكهربائي المؤهل</div>
        ${renderFundingCompareSvg()}
      </div>
    `;
  }

  if (widgetId === 'support_docs_checklist') {
    const items = [
      ['doc_1', 'شهادة التكوين المهني / التأهيل (مركز الشهيد براح محمد — الحمامات)'],
      ['doc_2', 'بطاقة التعريف البيومترية + شهادة الإقامة بولاية تبسة'],
      ['doc_3', 'التسجيل في المنصة الرقمية (anae.dz / nesda / angem)'],
      ['doc_4', 'فواتير شكلية للعتاد المهني (أجهزة قياس + حقيبة VDE + ماكينة شق)'],
      ['doc_5', 'شهادة دورة التسيير المقاولاتي (مركز CDE لـ NESDA) + فتح حساب تجاري']
    ];
    const done = items.filter(([id]) => checkedSet.has(id)).length;
    return `
      <div class="edu-widget" data-widget="support_docs_checklist">
        <div class="edu-widget-head">
          <span>📋 ملف وثائق الانطلاق عبر ANAE / ANGEM / NESDA</span>
          <span class="edu-count-pill" data-chk-count>${done} / ${items.length}</span>
        </div>
        <div class="edu-checklist">
          ${items
            .map(([id, label]) => {
              const on = checkedSet.has(id);
              return `<button type="button" class="edu-chk-row${on ? ' is-done' : ''}" data-chk-id="${id}" aria-pressed="${on}">
                <span class="edu-chk-box">${on ? '✓' : ''}</span>
                <span>${label}</span>
              </button>`;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  if (widgetId === 'devis_estimator') {
    const res = computeDevisEstimate();
    return `
      <div class="edu-widget" data-widget="devis_estimator">
        <div class="edu-widget-head">💼 حاسبة عرض السعر والأرباح للزبون (Devis DZD)</div>
        <div class="edu-calc-grid">
          <label>إنارة بسيطة <input id="ewDevSimple" type="number" min="0" max="100" value="6" /></label>
          <label>ذهاب وإياب <input id="ewDevVv" type="number" min="0" max="50" value="2" /></label>
          <label>مآخذ 2P+T <input id="ewDevSock" type="number" min="0" max="100" value="8" /></label>
          <label>لوحة توزيع <input id="ewDevPanel" type="number" min="0" max="10" value="1" /></label>
        </div>
        <div id="ewDevisResult" class="edu-calc-out">الإجمالي التقديري (يد عاملة): ${res.subtotal.toLocaleString('fr-FR')} دج • ضريبة ANAE 0.5%: ${res.ifuTax.toLocaleString('fr-FR')} دج • الصافي: ${res.netGain.toLocaleString('fr-FR')} دج</div>
        <button type="button" id="ewCopyDevisBtn" class="edu-mini-btn" style="margin-top:6px;">📋 نسخ ملخص عرض السعر (Devis)</button>
      </div>
    `;
  }

  return '';
}

export function bindEduWidgets(container, { onChecklistChange } = {}) {
  const checkedSet = readChecklistSet();

  // Persistent interactive checklists
  container.querySelectorAll('[data-chk-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.chkId;
      if (!id) return;
      if (checkedSet.has(id)) checkedSet.delete(id);
      else checkedSet.add(id);
      writeChecklistSet(checkedSet);
      const on = checkedSet.has(id);
      btn.classList.toggle('is-done', on);
      btn.setAttribute('aria-pressed', String(on));
      const box = btn.querySelector('.edu-chk-box');
      if (box) box.textContent = on ? '✓' : '';

      const widgetEl = btn.closest('.edu-widget');
      const countEl = widgetEl?.querySelector('[data-chk-count]');
      if (widgetEl && countEl) {
        const all = widgetEl.querySelectorAll('[data-chk-id]');
        const done = widgetEl.querySelectorAll('[data-chk-id].is-done').length;
        countEl.textContent = `${done} / ${all.length}`;
      }
      playSnapClip();
      onChecklistChange?.();
    });
  });

  // Earthing live SVG coordination widget
  const earthWidget = container.querySelector('[data-widget="earthing_calc"]');
  if (earthWidget) {
    let rEarth = 35;
    let iDeltaMa = 30;
    let uLimit = 50;
    const range = earthWidget.querySelector('#ewEarthRange');
    const valLbl = earthWidget.querySelector('#ewEarthVal');
    const mount = earthWidget.querySelector('#ewEarthingSvgMount');
    const refresh = () => {
      if (valLbl) valLbl.textContent = `${rEarth} Ω`;
      if (mount) mount.innerHTML = renderEarthingSystemSvg({ rEarth, iDeltaMa, uLimit });
    };
    range?.addEventListener('input', () => {
      rEarth = Number(range.value) || 35;
      refresh();
    });
    earthWidget.querySelectorAll('[data-idn]').forEach((b) => {
      b.addEventListener('click', () => {
        iDeltaMa = Number(b.dataset.idn) || 30;
        earthWidget.querySelectorAll('[data-idn]').forEach((x) => x.classList.toggle('active', x === b));
        refresh();
        playSnapClip();
      });
    });
    earthWidget.querySelectorAll('[data-ulim]').forEach((b) => {
      b.addEventListener('click', () => {
        uLimit = Number(b.dataset.ulim) || 50;
        earthWidget.querySelectorAll('[data-ulim]').forEach((x) => x.classList.toggle('active', x === b));
        refresh();
        playSnapClip();
      });
    });
  }

  // Voltage drop calculator
  const vdWidget = container.querySelector('[data-widget="voltage_drop_calc"]');
  if (vdWidget) {
    const ampEl = vdWidget.querySelector('#ewVdAmp');
    const lenEl = vdWidget.querySelector('#ewVdLen');
    const secEl = vdWidget.querySelector('#ewVdSec');
    const outEl = vdWidget.querySelector('#ewVdResult');
    const recalc = () => {
      const r = computeVoltageDrop({
        currentA: ampEl?.value,
        lengthM: lenEl?.value,
        sectionMm2: secEl?.value
      });
      if (outEl) {
        const status = r.okLighting
          ? '✓ مطابق للإنارة (≤3%) والمآخذ (≤5%)'
          : r.okPower
            ? '⚠️ مقبول للمآخذ (≤5%)، مرتفع للإنارة (>3%)'
            : `❌ هبوط مفرط (>5%) — ارفع المقطع إلى ${r.recSection} mm²`;
        outEl.textContent = `هبوط الجهد: ${r.dU} V (${r.pct}%) • ${status}`;
        outEl.dataset.state = r.okLighting ? 'ok' : r.okPower ? 'warn' : 'bad';
      }
    };
    [ampEl, lenEl, secEl].forEach((el) => el?.addEventListener('input', recalc));
  }

  // Safety quick quiz (persists answered state across tabs/searches)
  const quizWidget = container.querySelector('[data-widget="safety_quiz"]');
  const quizItems = container.querySelectorAll('.edu-quiz-item');
  const quizScoreEl = quizWidget?.querySelector('#ewQuizScore');
  const quizResetBtn = quizWidget?.querySelector('#ewQuizResetBtn');
  const quizState = readQuizState();

  const syncQuizScore = () => {
    let correct = 0;
    quizItems.forEach((it) => {
      const idx = it.dataset.quizIdx;
      const ans = Number(it.dataset.ans);
      if (idx in quizState && Number(quizState[idx]) === ans) correct += 1;
    });
    if (quizScoreEl) quizScoreEl.textContent = `النتيجة: ${correct} / ${quizItems.length}`;
  };

  const applyQuizAnswer = (item, picked, silent = false) => {
    const ansIdx = Number(item.dataset.ans);
    const why = item.dataset.why || '';
    const fb = item.querySelector('.edu-quiz-feedback');
    const ok = picked === ansIdx;
    item.dataset.answered = '1';
    item.querySelectorAll('.edu-quiz-opt').forEach((b, i) => {
      b.classList.toggle('is-correct', i === ansIdx);
      b.classList.toggle('is-wrong', i === picked && !ok);
      b.disabled = true;
    });
    if (fb) fb.textContent = `${ok ? '✅ صحيح!' : '❌ راجع الفكرة:'} ${why}`;
    if (!silent) {
      if (ok) playSnapClip();
      else playFaultTrip();
    }
  };

  quizItems.forEach((item) => {
    const qIdx = item.dataset.quizIdx;
    if (qIdx in quizState) {
      applyQuizAnswer(item, Number(quizState[qIdx]), true);
    }
    item.querySelectorAll('.edu-quiz-opt').forEach((optBtn) => {
      optBtn.addEventListener('click', () => {
        if (item.dataset.answered === '1') return;
        const picked = Number(optBtn.dataset.opt);
        quizState[qIdx] = picked;
        writeQuizState(quizState);
        applyQuizAnswer(item, picked, false);
        syncQuizScore();
      });
    });
  });

  syncQuizScore();
  quizResetBtn?.addEventListener('click', () => {
    Object.keys(quizState).forEach((k) => delete quizState[k]);
    writeQuizState(quizState);
    quizItems.forEach((item) => {
      delete item.dataset.answered;
      const fb = item.querySelector('.edu-quiz-feedback');
      if (fb) fb.textContent = '';
      item.querySelectorAll('.edu-quiz-opt').forEach((b) => {
        b.disabled = false;
        b.classList.remove('is-correct', 'is-wrong');
      });
    });
    syncQuizScore();
    playSnapClip();
  });

  // Laser heights room selector
  const laserWidget = container.querySelector('[data-widget="laser_heights_explorer"]');
  if (laserWidget) {
    const mount = laserWidget.querySelector('#ewLaserSvgMount');
    laserWidget.querySelectorAll('[data-room]').forEach((btn) => {
      btn.addEventListener('click', () => {
        laserWidget.querySelectorAll('[data-room]').forEach((x) => x.classList.toggle('active', x === btn));
        if (mount) mount.innerHTML = renderLaserHeightsSvg(btn.dataset.room);
        playSnapClip();
      });
    });
  }

  // Wall chasing & mortar mix calculator
  const chaseWidget = container.querySelector('[data-widget="chasing_mix_calc"]');
  if (chaseWidget) {
    let wetRoom = false;
    const diaEl = chaseWidget.querySelector('#ewChaseDia');
    const cntEl = chaseWidget.querySelector('#ewChaseCnt');
    const lenEl = chaseWidget.querySelector('#ewChaseLen');
    const outEl = chaseWidget.querySelector('#ewChaseResult');
    const recalc = () => {
      const r = computeChasingAndMix({
        pipeDiaMm: diaEl?.value,
        pipeCount: cntEl?.value,
        lengthM: lenEl?.value,
        wetRoom
      });
      if (outEl) outEl.textContent = `الأخدود المطلوب: عرض ${r.widthMm}mm × عمق ${r.depthMm}mm • ${r.mixSummary}`;
    };
    [diaEl, cntEl, lenEl].forEach((el) => el?.addEventListener('input', recalc));
    chaseWidget.querySelectorAll('[data-wet]').forEach((b) => {
      b.addEventListener('click', () => {
        wetRoom = b.dataset.wet === '1';
        chaseWidget.querySelectorAll('[data-wet]').forEach((x) => x.classList.toggle('active', x === b));
        recalc();
        playSnapClip();
      });
    });
  }

  // Devis estimator
  const devisWidget = container.querySelector('[data-widget="devis_estimator"]');
  if (devisWidget) {
    const sEl = devisWidget.querySelector('#ewDevSimple');
    const vvEl = devisWidget.querySelector('#ewDevVv');
    const sockEl = devisWidget.querySelector('#ewDevSock');
    const panEl = devisWidget.querySelector('#ewDevPanel');
    const outEl = devisWidget.querySelector('#ewDevisResult');
    const copyBtn = devisWidget.querySelector('#ewCopyDevisBtn');
    const readVals = () => ({
      simplePts: Math.max(0, Number(sEl?.value) || 0),
      vvPts: Math.max(0, Number(vvEl?.value) || 0),
      socketsPts: Math.max(0, Number(sockEl?.value) || 0),
      panelModules: Math.max(0, Number(panEl?.value) || 0)
    });
    const recalc = () => {
      const r = computeDevisEstimate(readVals());
      if (outEl) {
        outEl.textContent = `الإجمالي التقديري (يد عاملة): ${r.subtotal.toLocaleString('fr-FR')} دج • ضريبة ANAE 0.5%: ${r.ifuTax.toLocaleString('fr-FR')} دج • الصافي: ${r.netGain.toLocaleString('fr-FR')} دج`;
      }
    };
    [sEl, vvEl, sockEl, panEl].forEach((el) => el?.addEventListener('input', recalc));
    copyBtn?.addEventListener('click', async () => {
      const v = readVals();
      const r = computeDevisEstimate(v);
      const quoteText = `عرض سعر تقديري — خدمات التركيب الكهربائي (صنعة 2)\n• إنارة بسيطة: ${v.simplePts}\n• ذهاب وإياب: ${v.vvPts}\n• مآخذ مؤرضة 2P+T: ${v.socketsPts}\n• لوحة توزيع: ${v.panelModules}\nالإجمالي: ${r.subtotal} دج`;
      try {
        if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
        await navigator.clipboard.writeText(quoteText);
        copyBtn.textContent = '✓ تم النسخ!';
        playSnapClip();
      } catch (_) {
        copyBtn.textContent = '⚠️ النسخ غير متاح هنا';
      }
      setTimeout(() => { copyBtn.textContent = '📋 نسخ ملخص عرض السعر (Devis)'; }, 1800);
    });
  }
}

export { readChecklistSet };
