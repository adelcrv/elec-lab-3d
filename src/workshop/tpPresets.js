// Guided Vocational Practical Works (TP 01 .. TP N) — Standards & i18n Aware Curriculum
import { getActiveStandard } from '../standards/electricalStandards.js';
import { t } from '../i18n/translations.js';

export const TP_PRESETS = {
  1: {
    id: 1,
    code: 'TP 01',
    parallelId: 'simple',
    labReady: true,
    ready: true,
    titleAr: 'إنارة بسيطة (Simple Allumage)',
    subAr: 'Simple Allumage · قاطعة أحادية + علبة تفرع + مصباح',
    goalAr: 'وصّل القاطع 10A بعلبة التفرع، ومرّر الطور L للقاطعة والراجع البرتقالي للمصباح، والمحايد N للمصباح.',
    testHintAr: 'اضغط 👆 تشغيل ثم شغّل القاطعة لإضاءة المصباح.',
    components: [
      { id: 'busbar_pe', kind: 'busbar_pe', label: 'موزع الأرضي PE', slotIndex: 1 },
      { id: 'rcd_main', kind: 'rcd_main', label: 'تفاضلي 40A/30mA', slotIndex: 0, isClosed: true },
      { id: 'mcb1', kind: 'mcb_1pn', label: 'قاطع إنارة 10A', slotIndex: 3, ratingA: 10, isClosed: true },
      { id: 'jb1', kind: 'jbox_small', label: 'علبة تفرع Wago', slotIndex: 2, lidOpen: true },
      { id: 'sw1', kind: 'switch_simple', label: 'قاطعة بسيطة', slotIndex: 3, isClosed: false },
      { id: 'lamp1', kind: 'lamp_e27', label: 'مصباح E27', slotIndex: 1 }
    ],
    requiredTerminals: [
      { term: 'mcb1__L_IN', hint: 'وصّل مخرج الطور من التفاضلي (L_OUT) إلى مدخل القاطع 10A (L_IN).' },
      { term: 'mcb1__N_IN', hint: 'وصّل مخرج المحايد من التفاضلي (N_OUT) إلى مدخل القاطع 10A (N_IN).' },
      { term: 'sw1__L', hint: 'وصّل الطور الأحمر L من القاطع عبر علبة التفرع إلى مدخل القاطعة (L).' },
      { term: 'sw1__OUT1', hint: 'وصّل مخرج القاطعة (1) بالبرتقالي عبر علبة التفرع إلى مربط المصباح (L).' },
      { term: 'lamp1__L', hint: 'وصّل الراجع البرتقالي من علبة التفرع إلى مربط المصباح (L).' },
      { term: 'lamp1__N', hint: 'وصّل المحايد الأزرق N من القاطع عبر علبة التفرع إلى مربط المصباح (N).' }
    ],
    solutionWires: [
      { from: 'rcd_main__L_OUT', to: 'mcb1__L_IN', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'rcd_main__N_OUT', to: 'mcb1__N_IN', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb1__L_OUT', to: 'jb1__W1A', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'jb1__W1B', to: 'sw1__L', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'mcb1__N_OUT', to: 'jb1__W2A', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'jb1__W2B', to: 'lamp1__N', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'sw1__OUT1', to: 'jb1__W3A', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'jb1__W3B', to: 'lamp1__L', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' }
    ]
  },

  2: {
    id: 2,
    code: 'TP 02',
    parallelId: 'double',
    labReady: true,
    ready: true,
    titleAr: 'إنارة مزدوجة (Double Allumage)',
    subAr: 'Double Allumage · قاطعة مزدوجة + مصباحان مستقلان',
    goalAr: 'غذِّ القاطعة المزدوجة بالطور المشترك L، ووصّل المخرج 1 للمصباح الأول والمخرج 2 للمصباح الثاني عبر علبة التفرع.',
    testHintAr: 'اضغط 👆 تشغيل وجرّب مفتاحَي القاطعة المزدوجة كلٌّ على حدة.',
    components: [
      { id: 'busbar_pe', kind: 'busbar_pe', label: 'موزع الأرضي PE', slotIndex: 1 },
      { id: 'rcd_main', kind: 'rcd_main', label: 'تفاضلي 40A/30mA', slotIndex: 0, isClosed: true },
      { id: 'mcb1', kind: 'mcb_1pn', label: 'قاطع إنارة 10A', slotIndex: 3, ratingA: 10, isClosed: true },
      { id: 'jb1', kind: 'jbox_medium', label: 'علبة تفرع متوسطة (5 واغو)', slotIndex: 1.5, lidOpen: true },
      { id: 'sw1', kind: 'switch_double', label: 'قاطعة مزدوجة', slotIndex: 4, isClosed: false },
      { id: 'lamp1', kind: 'lamp_e27', label: 'مصباح 1', slotIndex: 0 },
      { id: 'lamp2', kind: 'lamp_e27', label: 'مصباح 2', slotIndex: 2 }
    ],
    requiredTerminals: [
      { term: 'mcb1__L_IN', hint: 'غذِّ القاطع 10A بالطور L من التفاضلي.' },
      { term: 'mcb1__N_IN', hint: 'غذِّ القاطع 10A بالمحايد N من التفاضلي.' },
      { term: 'sw1__L', hint: 'وصّل الطور المشترك L للقاطعة المزدوجة عبر علبة التفرع.' },
      { term: 'sw1__OUT1', hint: 'وصّل المخرج 1 للقاطعة المزدوجة بالمصباح الأول عبر علبة التفرع.' },
      { term: 'sw1__OUT2', hint: 'وصّل المخرج 2 للقاطعة المزدوجة بالمصباح الثاني عبر علبة التفرع.' },
      { term: 'lamp1__L', hint: 'وصّل الراجع البرتقالي من علبة التفرع إلى المصباح الأول (L).' },
      { term: 'lamp1__N', hint: 'وصّل المحايد الأزرق N للمصباح الأول من موزع Wago الأزرق.' },
      { term: 'lamp2__L', hint: 'وصّل الراجع البنفسجي من علبة التفرع إلى المصباح الثاني (L).' },
      { term: 'lamp2__N', hint: 'وصّل المحايد الأزرق N للمصباح الثاني من موزع Wago الأزرق.' }
    ],
    solutionWires: [
      { from: 'rcd_main__L_OUT', to: 'mcb1__L_IN', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'rcd_main__N_OUT', to: 'mcb1__N_IN', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb1__L_OUT', to: 'jb1__WL1', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'jb1__WL2', to: 'sw1__L', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'mcb1__N_OUT', to: 'jb1__WN1', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'jb1__WN2', to: 'lamp1__N', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'jb1__WN3', to: 'lamp2__N', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'sw1__OUT1', to: 'jb1__WR1A', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'jb1__WR1B', to: 'lamp1__L', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'sw1__OUT2', to: 'jb1__WR2A', color: 'VIOLET', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'jb1__WR2B', to: 'lamp2__L', color: 'VIOLET', mm2: 1.5, role: 'SWITCHED_RETURN' }
    ]
  },

  3: {
    id: 3,
    code: 'TP 03',
    parallelId: 'two_way',
    labReady: true,
    ready: true,
    titleAr: 'ذهاب وإياب (Va-et-Vient)',
    subAr: 'Va-et-Vient · التحكم بمصباح من مكانين (رواق / درج)',
    goalAr: 'وصّل الطور لمشترك القاطعة الأولى (L)، وسلكَي الممر (Navettes 1 و 2) عبر قطعتَي Wago في علبة التفرع إلى القاطعة الثانية، ومشترك الثانية للمصباح.',
    testHintAr: 'اضغط 👆 تشغيل وتأكد من إمكانية الإضاءة والإطفاء من أيٍّ من القاطعتين.',
    components: [
      { id: 'busbar_pe', kind: 'busbar_pe', label: 'موزع الأرضي PE', slotIndex: 1 },
      { id: 'rcd_main', kind: 'rcd_main', label: 'تفاضلي 40A/30mA', slotIndex: 0, isClosed: true },
      { id: 'mcb1', kind: 'mcb_1pn', label: 'قاطع إنارة 10A', slotIndex: 3, ratingA: 10, isClosed: true },
      { id: 'jb1', kind: 'jbox_medium', label: 'علبة تفرع متوسطة (5 واغو)', slotIndex: 1.5, lidOpen: true },
      { id: 'vv1', kind: 'switch_va_et_vient', label: 'ذهاب وإياب 1', slotIndex: 4, isClosed: true },
      { id: 'vv2', kind: 'switch_va_et_vient', label: 'ذهاب وإياب 2', slotIndex: 0, isClosed: false },
      { id: 'lamp1', kind: 'lamp_e27', label: 'مصباح الرواق', slotIndex: 2 }
    ],
    requiredTerminals: [
      { term: 'mcb1__L_IN', hint: 'وصّل تغذية الطور للقاطع 10A من التفاضلي.' },
      { term: 'mcb1__N_IN', hint: 'وصّل تغذية المحايد للقاطع 10A من التفاضلي.' },
      { term: 'vv1__COM', hint: 'وصّل الطور L عبر علبة التفرع إلى المربط المشترك (L) للقاطعة الأولى.' },
      { term: 'vv1__N1', hint: 'وصّل سلك الممر الأول (Navette 1) عبر موصل Wago البنفسجي في علبة التفرع.' },
      { term: 'vv1__N2', hint: 'وصّل سلك الممر الثاني (Navette 2) عبر موصل Wago الثاني في علبة التفرع.' },
      { term: 'vv2__N1', hint: 'أكمل ربط الممر (Navette) إلى المربط 1 في القاطعة الثانية.' },
      { term: 'vv2__N2', hint: 'أكمل ربط الممر (Navette) إلى المربط 2 في القاطعة الثانية.' },
      { term: 'vv2__COM', hint: 'وصّل المربط المشترك (L) للقاطعة الثانية بعلبة التفرع ثم المصباح.' },
      { term: 'lamp1__L', hint: 'وصّل راجع المصباح البرتقالي (L) عبر علبة التفرع.' },
      { term: 'lamp1__N', hint: 'وصّل المحايد الأزرق N للمصباح عبر علبة التفرع.' }
    ],
    solutionWires: [
      { from: 'rcd_main__L_OUT', to: 'mcb1__L_IN', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'rcd_main__N_OUT', to: 'mcb1__N_IN', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb1__L_OUT', to: 'jb1__WL1', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'mcb1__N_OUT', to: 'jb1__WN1', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'jb1__WL2', to: 'vv1__COM', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'vv1__N2', to: 'jb1__WR2B', color: 'VIOLET', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'jb1__WR2A', to: 'vv2__N2', color: 'VIOLET', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'vv1__N1', to: 'jb1__WR3B', color: 'VIOLET', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'jb1__WR3A', to: 'vv2__N1', color: 'VIOLET', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'vv2__COM', to: 'jb1__WR1A', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'jb1__WR1B', to: 'lamp1__L', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'jb1__WN2', to: 'lamp1__N', color: 'BLUE', mm2: 1.5, role: 'N' }
    ]
  },

  4: {
    id: 4,
    code: 'TP 04',
    parallelId: 'bell',
    labReady: false,
    ready: true,
    titleAr: 'دارة جرس منزلي (Sonnerie 230V)',
    subAr: 'Circuit Sonnerie · زر ضاغط لحظي + جرس رنان 230V~',
    goalAr: 'وصّل الطور L من القاطع 10A إلى زر الجرس الضاغط (13-14)، والراجع البرتقالي إلى الجرس 🔔 مع المحايد الأزرق N.',
    testHintAr: 'اضغط 👆 تشغيل ثم اضغط زر الجرس الضاغط لسماع الرنين اللحظي.',
    components: [
      { id: 'busbar_pe', kind: 'busbar_pe', label: 'موزع الأرضي PE', slotIndex: 1 },
      { id: 'rcd_main', kind: 'rcd_main', label: 'تفاضلي 40A/30mA', slotIndex: 0, isClosed: true },
      { id: 'mcb1', kind: 'mcb_1pn', label: 'قاطع جرس 10A', slotIndex: 3, ratingA: 10, isClosed: true },
      { id: 'jb1', kind: 'jbox_small', label: 'علبة تفرع Wago', slotIndex: 2, lidOpen: true },
      { id: 'pb1', kind: 'pushbutton_no', label: 'زر جرس ضاغط', slotIndex: 3, isClosed: false },
      { id: 'bell1', kind: 'bell_230v', label: 'جرس منزلي 🔔', slotIndex: 1 }
    ],
    requiredTerminals: [
      { term: 'mcb1__L_IN', hint: 'وصّل تغذية الطور L للقاطع 10A من التفاضلي.' },
      { term: 'mcb1__N_IN', hint: 'وصّل تغذية المحايد N للقاطع 10A من التفاضلي.' },
      { term: 'pb1__P3', hint: 'وصّل الطور الأحمر L إلى مدخل الضاغط (13).' },
      { term: 'pb1__P4', hint: 'وصّل مخرج الضاغط (14) بالراجع البرتقالي نحو الجرس.' },
      { term: 'bell1__L', hint: 'وصّل الراجع البرتقالي إلى مربط الجرس (L).' },
      { term: 'bell1__N', hint: 'وصّل المحايد الأزرق N إلى مربط الجرس (N).' }
    ],
    solutionWires: [
      { from: 'rcd_main__L_OUT', to: 'mcb1__L_IN', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'rcd_main__N_OUT', to: 'mcb1__N_IN', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb1__L_OUT', to: 'jb1__W1A', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'jb1__W1B', to: 'pb1__P3', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'pb1__P4', to: 'jb1__W3A', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'jb1__W3B', to: 'bell1__L', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'mcb1__N_OUT', to: 'jb1__W2A', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'jb1__W2B', to: 'bell1__N', color: 'BLUE', mm2: 1.5, role: 'N' }
    ]
  },

  5: {
    id: 5,
    code: 'TP 05',
    parallelId: 'timer',
    labReady: false,
    ready: true,
    titleAr: 'مؤقتة سلم (Minuterie 16A)',
    subAr: 'Minuterie 16A · مؤقتة سلم أوتوماتيكية + ضاغط + مصباح',
    goalAr: 'غذِّ المؤقتة بـ L و N من القاطع 10A، وأرسل نبضة الضاغط إلى المربط B، ووصّل المخرج 4 بالمصباح عبر علبة التفرع.',
    testHintAr: 'اضغط 👆 تشغيل ثم اضغط الضاغط: سيضيء المصباح وينطفئ تلقائياً بعد انتهاء التوقيت!',
    components: [
      { id: 'busbar_pe', kind: 'busbar_pe', label: 'موزع الأرضي PE', slotIndex: 1 },
      { id: 'rcd_main', kind: 'rcd_main', label: 'تفاضلي 40A/30mA', slotIndex: 0, isClosed: true },
      { id: 'mcb1', kind: 'mcb_1pn', label: 'قاطع إنارة 10A', slotIndex: 3, ratingA: 10, isClosed: true },
      { id: 'min1', kind: 'minuterie', label: 'مؤقتة سلم 16A', slotIndex: 5, delaySec: 5 },
      { id: 'jb1', kind: 'jbox_medium', label: 'علبة تفرع السلم', slotIndex: 1, lidOpen: true },
      { id: 'pb1', kind: 'pushbutton_no', label: 'ضاغط السلم', slotIndex: 3, isClosed: false },
      { id: 'lamp1', kind: 'lamp_e27', label: 'مصباح السلم', slotIndex: 2 }
    ],
    requiredTerminals: [
      { term: 'mcb1__L_IN', hint: 'وصّل الطور L من التفاضلي إلى القاطع 10A.' },
      { term: 'mcb1__N_IN', hint: 'وصّل المحايد N من التفاضلي إلى القاطع 10A.' },
      { term: 'min1__L', hint: 'غذِّ مربط الطور (L) في المؤقتة من مخرج القاطع 10A.' },
      { term: 'min1__N', hint: 'غذِّ مربط المحايد (N) في المؤقتة من مخرج القاطع 10A.' },
      { term: 'pb1__P3', hint: 'وصّل الطور L إلى مدخل الضاغط (13).' },
      { term: 'pb1__P4', hint: 'وصّل مخرج الضاغط (14) عبر علبة التفرع إلى مربط قدح المؤقتة (B).' },
      { term: 'min1__B', hint: 'وصّل مخرج الضاغط (14) إلى مربط قدح المؤقتة (B).' },
      { term: 'min1__4', hint: 'وصّل مخرج المؤقتة (4) عبر علبة التفرع إلى مربط المصباح (L).' },
      { term: 'lamp1__L', hint: 'وصّل مخرج علبة التفرع إلى مربط المصباح (L).' },
      { term: 'lamp1__N', hint: 'وصّل المحايد الأزرق N للمصباح عبر علبة التفرع.' }
    ],
    solutionWires: [
      { from: 'rcd_main__L_OUT', to: 'mcb1__L_IN', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'rcd_main__N_OUT', to: 'mcb1__N_IN', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb1__L_OUT', to: 'min1__L', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'mcb1__N_OUT', to: 'min1__N', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'min1__L', to: 'jb1__WL1', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'jb1__WL2', to: 'pb1__P3', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'pb1__P4', to: 'jb1__WR2A', color: 'VIOLET', mm2: 1.5, role: 'COIL' },
      { from: 'jb1__WR2B', to: 'min1__B', color: 'VIOLET', mm2: 1.5, role: 'COIL' },
      { from: 'min1__4', to: 'jb1__WR1A', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'jb1__WR1B', to: 'lamp1__L', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'min1__N', to: 'jb1__WN1', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'jb1__WN2', to: 'lamp1__N', color: 'BLUE', mm2: 1.5, role: 'N' }
    ]
  },

  6: {
    id: 6,
    code: 'TP 06',
    parallelId: 'telerupteur',
    labReady: false,
    ready: true,
    titleAr: 'تيليريبتور صنعة 2 + مأخذ أرضي 2P+T 16A',
    subAr: 'Télérupteur SN2 + ضاغطان بالتوازي + مأخذ 16A بالأرضي PE',
    goalAr: 'أسّس دارتَين مستقلتين تحت التفاضلي: قاطع 10A للتيليريبتور بضاغطين على التفرع (1.5mm²)، وقاطع 16A لمأخذ 2P+T مؤرّض بـ PE (2.5mm²).',
    testHintAr: 'اضغط 👆 تشغيل: اختبر تبديل المصباح من كلا الضاغطين، وتغذية المأخذ 230V~ مع الأرضي.',
    components: [
      { id: 'busbar_pe', kind: 'busbar_pe', label: 'موزع الأرضي PE', slotIndex: 1 },
      { id: 'rcd_main', kind: 'rcd_main', label: 'تفاضلي 40A/30mA', slotIndex: 0, isClosed: true },
      { id: 'mcb_light', kind: 'mcb_1pn', label: 'قاطع إنارة 10A', slotIndex: 3, ratingA: 10, isClosed: true },
      { id: 'tl1', kind: 'telerupteur', label: 'تيليريبتور 16A', slotIndex: 5, isClosed: false },
      { id: 'mcb_sock', kind: 'mcb_1pn', label: 'قاطع مآخذ 16A', slotIndex: 8, ratingA: 16, isClosed: true },
      { id: 'jb1', kind: 'jbox_medium', label: 'علبة تفرع متوسطة', slotIndex: 1, lidOpen: true },
      { id: 'pb1', kind: 'pushbutton_no', label: 'ضاغط 1', slotIndex: 3, isClosed: false },
      { id: 'pb2', kind: 'pushbutton_no', label: 'ضاغط 2', slotIndex: 4, isClosed: false },
      { id: 'lamp1', kind: 'lamp_e27', label: 'مصباح القاعة', slotIndex: 1 },
      { id: 'sock1', kind: 'socket_2pt', label: 'مأخذ 2P+T 16A', slotIndex: 3, plugLoadActive: true }
    ],
    requiredTerminals: [
      { term: 'mcb_light__L_IN', hint: 'غذِّ قاطع الإنارة 10A بالطور من مخرج التفاضلي.' },
      { term: 'mcb_light__N_IN', hint: 'غذِّ قاطع الإنارة 10A بالمحايد من مخرج التفاضلي.' },
      { term: 'mcb_sock__L_IN', hint: 'غذِّ قاطع المآخذ 16A بالطور (مشط التوزيع 2.5mm²).' },
      { term: 'mcb_sock__N_IN', hint: 'غذِّ قاطع المآخذ 16A بالمحايد 2.5mm².' },
      { term: 'tl1__1', hint: 'وصّل الطور L من قاطع 10A إلى قطب التيليريبتور (1).' },
      { term: 'pb1__P3', hint: 'وصّل الطور L إلى مدخل الضاغط الأول (13).' },
      { term: 'pb1__P4', hint: 'وصّل مخرج الضاغط الأول (14) بعلبة التفرع نحو A1.' },
      { term: 'pb2__P3', hint: 'وصّل الطور المشترك لمدخل الضاغط الثاني (13).' },
      { term: 'pb2__P4', hint: 'وصّل الضاغط الثاني على التفرع مع الضاغط الأول (14 نحو A1).' },
      { term: 'tl1__A1', hint: 'وصّل راجع الضاغطين (14) إلى وشيعة التيليريبتور (A1).' },
      { term: 'tl1__A2', hint: 'وصّل المحايد الأزرق N إلى وشيعة التيليريبتور (A2).' },
      { term: 'tl1__2', hint: 'وصّل مخرج التيليريبتور (2) عبر علبة التفرع إلى المصباح (L).' },
      { term: 'lamp1__L', hint: 'وصّل راجع التيليريبتور عبر علبة التفرع إلى المصباح (L).' },
      { term: 'lamp1__N', hint: 'وصّل المحايد الأزرق N إلى المصباح (N).' },
      { term: 'sock1__L', hint: 'وصّل الطور L من قاطع 16A إلى المأخذ بمقطع 2.5mm².' },
      { term: 'sock1__N', hint: 'وصّل المحايد N من قاطع 16A إلى المأخذ بمقطع 2.5mm².' },
      { term: 'sock1__PE', hint: 'وصّل سلك الحماية الأرضي الأخضر/الأصفر (PE) من موزع الأرضي إلى المأخذ.' }
    ],
    solutionWires: [
      { from: 'rcd_main__L_OUT', to: 'mcb_light__L_IN', color: 'RED', mm2: 2.5, role: 'L' },
      { from: 'rcd_main__N_OUT', to: 'mcb_light__N_IN', color: 'BLUE', mm2: 2.5, role: 'N' },
      { from: 'mcb_light__L_IN', to: 'mcb_sock__L_IN', color: 'RED', mm2: 2.5, role: 'L' },
      { from: 'mcb_light__N_IN', to: 'mcb_sock__N_IN', color: 'BLUE', mm2: 2.5, role: 'N' },
      { from: 'mcb_light__L_OUT', to: 'tl1__1', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'mcb_light__N_OUT', to: 'tl1__A2', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'tl1__1', to: 'jb1__WL1', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'jb1__WL2', to: 'pb1__P3', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'pb1__P3', to: 'pb2__P3', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'pb1__P4', to: 'pb2__P4', color: 'VIOLET', mm2: 1.5, role: 'COIL' },
      { from: 'pb1__P4', to: 'jb1__WR2A', color: 'VIOLET', mm2: 1.5, role: 'COIL' },
      { from: 'jb1__WR2B', to: 'tl1__A1', color: 'VIOLET', mm2: 1.5, role: 'COIL' },
      { from: 'tl1__2', to: 'jb1__WR1A', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'jb1__WR1B', to: 'lamp1__L', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'tl1__A2', to: 'jb1__WN1', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'jb1__WN2', to: 'lamp1__N', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb_sock__L_OUT', to: 'sock1__L', color: 'RED', mm2: 2.5, role: 'L' },
      { from: 'mcb_sock__N_OUT', to: 'sock1__N', color: 'BLUE', mm2: 2.5, role: 'N' },
      { from: 'busbar_pe__PE_3', to: 'sock1__PE', color: 'GREEN_YELLOW', mm2: 2.5, role: 'PE' }
    ]
  },

  101: {
    id: 101,
    code: 'IND 01',
    section: 'industrial',
    enclosureMode: 'industrial',
    supplyMode: 'three_400v',
    labReady: false,
    ready: true,
    titleAr: 'إقلاع مباشر لمحرك 3~ (DOL) + إشارات 3 ألوان',
    subAr: 'Démarrage Direct · KM1 + LRD + Aux + S0/S1/AU + أضواء (أخضر/برتقالي/أحمر)',
    goalAr: 'وصّل دارة القوة 400V 3~ عبر RCD 4P و MCB 3P و KM1 و LRD للمحرك مع PE، ودارة التحكم عبر AU و 95-96 و S0 و S1 مع الاستمرارية 13-14 والمصابيح الثلاثة.',
    testHintAr: 'اضغط 👆 تشغيل: شغّل S1 لإقلاع المحرك (ضوء أخضر)، S0 أو AU للإيقاف (أحمر)، واختبر LRD لإشعال العطل البرتقالي.',
    components: [
      { id: 'busbar_pe', kind: 'busbar_pe', label: 'موزع الأرضي PE', slotIndex: 1 },
      { id: 'rcd_main', kind: 'rcd_4p', label: 'تفاضلي 4P 40A/30mA', slotIndex: 0, isClosed: true },
      { id: 'mcb_p', kind: 'mcb_3p', label: 'قاطع قوة 3P 16A', slotIndex: 4, ratingA: 16, isClosed: true },
      { id: 'km1', kind: 'contactor_3p', label: 'كونتاكتور KM1', slotIndex: 7 },
      { id: 'lrd1', kind: 'thermal_relay_lrd', label: 'مرحل حراري LRD', slotIndex: 0, attachedToId: 'km1', ratingA: 16 },
      { id: 'aux1', kind: 'aux_1no_1nc', label: 'مساعد KM1 1NO+1NC', slotIndex: 0, attachedToId: 'km1' },
      { id: 'mcb_c', kind: 'mcb_1pn', label: 'قاطع تحكم 2A', slotIndex: 10, ratingA: 2, isClosed: true },
      { id: 'au1', kind: 'emergency_stop', label: 'توقف طارئ AU', slotIndex: 1, isClosed: true },
      { id: 's0', kind: 'pushbutton_nc', label: 'إيقاف S0 (NC)', slotIndex: 2, isClosed: true },
      { id: 's1', kind: 'pushbutton_no', label: 'تشغيل S1 (NO)', slotIndex: 3, isClosed: false },
      { id: 'pl_g', kind: 'pilot_green', label: 'إشارة تشغيل (أخضر)', slotIndex: 1 },
      { id: 'pl_o', kind: 'pilot_orange', label: 'إشارة حراري (برتقالي)', slotIndex: 2 },
      { id: 'pl_r', kind: 'pilot_red', label: 'إشارة توقف (أحمر)', slotIndex: 3 },
      { id: 'mot1', kind: 'motor_3p', label: 'محرك 3~ M1', slotIndex: 0 }
    ],
    requiredTerminals: [
      { term: 'mcb_p__L1_IN', hint: 'وصّل أطوار القوة L1/L2/L3 من التفاضلي 4P إلى القاطع الثلاثي 3P.' },
      { term: 'km1__L1', hint: 'وصّل مخارج القاطع الثلاثي 3P إلى مداخل الكونتاكتور KM1 (L1/L2/L3).' },
      { term: 'mot1__U1', hint: 'وصّل مخرج المرحل الحراري (T1) إلى المحرك M1 (U1).' },
      { term: 'mot1__V1', hint: 'وصّل مخرج المرحل الحراري (T2) إلى المحرك M1 (V1).' },
      { term: 'mot1__W1', hint: 'وصّل مخرج المرحل الحراري (T3) إلى المحرك M1 (W1).' },
      { term: 'mot1__PE', hint: 'وصّل التأريض الأخضر/الأصفر PE من الموزع إلى هيكل المحرك M1.' },
      { term: 'mcb_c__L_IN', hint: 'غذِّ قاطع التحكم 2A بالطور من التفاضلي.' },
      { term: 'mcb_c__N_IN', hint: 'غذِّ قاطع التحكم 2A بالمحايد N من التفاضلي.' },
      { term: 'au1__P1', hint: 'وصّل مخرج قاطع التحكم 2A إلى زر التوقف الطارئ AU.' },
      { term: 'lrd1__NC95', hint: 'مرّر خط التحكم من زر الطوارئ AU إلى المرحل الحراري (95).' },
      { term: 'lrd1__NC96', hint: 'أخرج سلك التحكم من 96 إلى زر الإيقاف S0.' },
      { term: 's0__P1', hint: 'وصّل التغذية القادمة من 96 إلى مدخل S0 (11).' },
      { term: 's1__P3', hint: 'وصّل مخرج S0 (12) إلى مدخل S1 (13) وبداية التوازي NO13.' },
      { term: 'km1__NO13', hint: 'وصّل الاستمرارية الذاتية (13-14) على التوازي مع زر التشغيل S1.' },
      { term: 'km1__A1', hint: 'وصّل مخرج S1/14 إلى وشيعة الكونتاكتور KM1 (A1).' },
      { term: 'km1__A2', hint: 'أرجع المحايد N من قاطع التحكم 2A إلى A2.' },
      { term: 'aux1__NO53', hint: 'غذِّ ملامس الإشارة المفتوح 53 لمصباح التشغيل الأخضر.' },
      { term: 'pl_g__X1', hint: 'وصّل المصباح الأخضر عبر الملامس المساعد 53-54 (NO).' },
      { term: 'pl_g__X2', hint: 'وصّل المحايد الأزرق لمصباح التشغيل الأخضر.' },
      { term: 'lrd1__NO97', hint: 'غذِّ ملامس العطل 97-98 للمرحل الحراري.' },
      { term: 'pl_o__X1', hint: 'وصّل المصباح البرتقالي عبر ملامس العطل الحراري 97-98 (NO).' },
      { term: 'pl_o__X2', hint: 'وصّل المحايد الأزرق لمصباح العطل البرتقالي.' },
      { term: 'aux1__NC61', hint: 'غذِّ الملامس المغلق 61-62 لمصباح التوقف الأحمر.' },
      { term: 'pl_r__X1', hint: 'وصّل المصباح الأحمر عبر الملامس المساعد 61-62 (NC) لبيان التوقف.' },
      { term: 'pl_r__X2', hint: 'وصّل المحايد الأزرق لمصباح التوقف الأحمر.' }
    ],
    solutionWires: [
      // Power 400V 3~
      { from: 'rcd_main__L1_OUT', to: 'mcb_p__L1_IN', color: 'RED', mm2: 2.5, role: 'L' },
      { from: 'rcd_main__L2_OUT', to: 'mcb_p__L2_IN', color: 'BROWN', mm2: 2.5, role: 'L' },
      { from: 'rcd_main__L3_OUT', to: 'mcb_p__L3_IN', color: 'BLACK', mm2: 2.5, role: 'L' },
      { from: 'mcb_p__L1_OUT', to: 'km1__L1', color: 'RED', mm2: 2.5, role: 'L' },
      { from: 'mcb_p__L2_OUT', to: 'km1__L2', color: 'BROWN', mm2: 2.5, role: 'L' },
      { from: 'mcb_p__L3_OUT', to: 'km1__L3', color: 'BLACK', mm2: 2.5, role: 'L' },
      { from: 'lrd1__T1_OUT', to: 'mot1__U1', color: 'RED', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'lrd1__T2_OUT', to: 'mot1__V1', color: 'BROWN', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'lrd1__T3_OUT', to: 'mot1__W1', color: 'BLACK', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'busbar_pe__PE_3', to: 'mot1__PE', color: 'GREEN_YELLOW', mm2: 2.5, role: 'PE' },
      // Control 230V via mcb_c (L + N)
      { from: 'rcd_main__L1_OUT', to: 'mcb_c__L_IN', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'rcd_main__N_OUT', to: 'mcb_c__N_IN', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb_c__L_OUT', to: 'au1__P1', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'au1__P2', to: 'lrd1__NC95', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'lrd1__NC96', to: 's0__P1', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 's0__P2', to: 's1__P3', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 's0__P2', to: 'km1__NO13', color: 'ORANGE', mm2: 1.5, role: 'CONTACT' },
      { from: 's1__P4', to: 'km1__A1', color: 'VIOLET', mm2: 1.5, role: 'COIL' },
      { from: 'km1__NO14', to: 'km1__A1', color: 'VIOLET', mm2: 1.5, role: 'CONTACT' },
      { from: 'mcb_c__N_OUT', to: 'km1__A2', color: 'BLUE', mm2: 1.5, role: 'N' },
      // 3-Color Signaling Pilots (Green=Run, Orange=LRD Trip, Red=Stop)
      { from: 'lrd1__NC96', to: 'aux1__NO53', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'aux1__NO54', to: 'pl_g__X1', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'lrd1__NC96', to: 'aux1__NC61', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'aux1__NC62', to: 'pl_r__X1', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'au1__P2', to: 'lrd1__NO97', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'lrd1__NO98', to: 'pl_o__X1', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'mcb_c__N_OUT', to: 'pl_g__X2', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb_c__N_OUT', to: 'pl_o__X2', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb_c__N_OUT', to: 'pl_r__X2', color: 'BLUE', mm2: 1.5, role: 'N' }
    ]
  },

  102: {
    id: 102,
    code: 'IND 02',
    section: 'industrial',
    enclosureMode: 'industrial',
    supplyMode: 'three_400v',
    labReady: false,
    ready: true,
    titleAr: 'عكس دوران محرك 3~ بالسيليكتور (1-0-2) والقفل الكهربائي',
    subAr: 'Inversion de sens · KM1/KM2 + Verrouillage 61-62 NC + Sélecteur 1-0-2',
    goalAr: 'ركّب عكس الطورين (L1 ↔ L3) بين KM1 و KM2 نحو LRD/المحرك، وقِد الوشيعتين عبر السيليكتور 1-0-2 مع القفل الكهربائي المتبادل 61-62 (NC) وحماية 95-96.',
    testHintAr: 'اضغط 👆 تشغيل ثم اقلب السيليكتور 1-0-2 بين الموضع 1 (يمين ↻) و0 (إيقاف) و2 (عكس ↺).',
    components: [
      { id: 'busbar_pe', kind: 'busbar_pe', label: 'موزع الأرضي PE', slotIndex: 1 },
      { id: 'rcd_main', kind: 'rcd_4p', label: 'تفاضلي 4P 40A/30mA', slotIndex: 0, isClosed: true },
      { id: 'mcb_p', kind: 'mcb_3p', label: 'قاطع قوة 3P 16A', slotIndex: 4, ratingA: 16, isClosed: true },
      { id: 'km1', kind: 'contactor_3p', label: 'كونتاكتور أمامي KM1', slotIndex: 7 },
      { id: 'lrd1', kind: 'thermal_relay_lrd', label: 'مرحل حراري LRD', slotIndex: 0, attachedToId: 'km1', ratingA: 16 },
      { id: 'aux1', kind: 'aux_1no_1nc', label: 'مساعد KM1 (61-62 NC)', slotIndex: 0, attachedToId: 'km1' },
      { id: 'km2', kind: 'contactor_3p', label: 'كونتاكتور عكسي KM2', slotIndex: 10 },
      { id: 'aux2', kind: 'aux_1no_1nc', label: 'مساعد KM2 (61-62 NC)', slotIndex: 0, attachedToId: 'km2' },
      { id: 'au1', kind: 'emergency_stop', label: 'توقف طارئ AU', slotIndex: 1, isClosed: true },
      { id: 'sel3', kind: 'selector_3pos', label: 'سيليكتور 1-0-2', slotIndex: 3, selectorPos: 0 },
      { id: 'pl_g', kind: 'pilot_green', label: 'أخضر (أمامي KM1)', slotIndex: 1 },
      { id: 'pl_o', kind: 'pilot_orange', label: 'برتقالي (عطل LRD)', slotIndex: 2 },
      { id: 'pl_r', kind: 'pilot_red', label: 'أحمر (عكسي KM2)', slotIndex: 3 },
      { id: 'mot1', kind: 'motor_3p', label: 'محرك 3~ M1', slotIndex: 0 }
    ],
    requiredTerminals: [
      { term: 'km1__L1', hint: 'وصّل أطوار القوة من القاطع الثلاثي 3P إلى مداخل KM1 و KM2.' },
      { term: 'km2__T1', hint: 'اعكس الطورين (L1 و L3) على مخارج KM2 مقارنة بمخارج KM1.' },
      { term: 'mot1__U1', hint: 'وصّل الطور الأول من LRD إلى U1.' },
      { term: 'mot1__V1', hint: 'وصّل الطور الثاني من LRD إلى V1.' },
      { term: 'mot1__W1', hint: 'وصّل الطور الثالث من LRD إلى W1.' },
      { term: 'mot1__PE', hint: 'وصّل سلك التأريض الأرضي PE للمحرك.' },
      { term: 'lrd1__NC95', hint: 'مرّر تغذية التحكم عبر AU وحماية المرحل الحراري 95-96.' },
      { term: 'sel3__COM', hint: 'وصّل التغذية القادمة من 96 إلى المشترك (13) في السيليكتور 1-0-2.' },
      { term: 'sel3__OUT1', hint: 'وصّل مخرج الاتجاه الأول (14) من السيليكتور نحو قفل aux2.' },
      { term: 'sel3__OUT2', hint: 'وصّل مخرج الاتجاه الثاني (24) من السيليكتور نحو قفل aux1.' },
      { term: 'aux2__NC61', hint: 'ادخل مخرج 14 إلى الملامس المغلق aux2__61.' },
      { term: 'aux2__NC62', hint: 'أخرج من aux2__62 إلى وشيعة KM1__A1.' },
      { term: 'km1__A1', hint: 'وصّل تغذية وشيعة KM1 (A1).' },
      { term: 'km1__A2', hint: 'وصّل المحايد إلى KM1 (A2).' },
      { term: 'aux1__NC61', hint: 'ادخل مخرج 24 إلى الملامس المغلق aux1__61.' },
      { term: 'aux1__NC62', hint: 'أخرج من aux1__62 إلى وشيعة KM2__A1.' },
      { term: 'km2__A1', hint: 'وصّل تغذية وشيعة KM2 (A1).' },
      { term: 'km2__A2', hint: 'وصّل المحايد إلى KM2 (A2).' }
    ],
    solutionWires: [
      // Power 400V 3~ to KM1 + parallel swap L1<->L3 on KM2
      { from: 'rcd_main__L1_OUT', to: 'mcb_p__L1_IN', color: 'RED', mm2: 2.5, role: 'L' },
      { from: 'rcd_main__L2_OUT', to: 'mcb_p__L2_IN', color: 'BROWN', mm2: 2.5, role: 'L' },
      { from: 'rcd_main__L3_OUT', to: 'mcb_p__L3_IN', color: 'BLACK', mm2: 2.5, role: 'L' },
      { from: 'mcb_p__L1_OUT', to: 'km1__L1', color: 'RED', mm2: 2.5, role: 'L' },
      { from: 'mcb_p__L2_OUT', to: 'km1__L2', color: 'BROWN', mm2: 2.5, role: 'L' },
      { from: 'mcb_p__L3_OUT', to: 'km1__L3', color: 'BLACK', mm2: 2.5, role: 'L' },
      { from: 'km1__L1', to: 'km2__L1', color: 'RED', mm2: 2.5, role: 'L' },
      { from: 'km1__L2', to: 'km2__L2', color: 'BROWN', mm2: 2.5, role: 'L' },
      { from: 'km1__L3', to: 'km2__L3', color: 'BLACK', mm2: 2.5, role: 'L' },
      // Reverse L1 <-> L3 bridge from KM2 outputs onto LRD inputs (KM1__T1/T3)
      { from: 'km2__T1', to: 'km1__T3', color: 'RED', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'km2__T2', to: 'km1__T2', color: 'BROWN', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'km2__T3', to: 'km1__T1', color: 'BLACK', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'lrd1__T1_OUT', to: 'mot1__U1', color: 'RED', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'lrd1__T2_OUT', to: 'mot1__V1', color: 'BROWN', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'lrd1__T3_OUT', to: 'mot1__W1', color: 'BLACK', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'busbar_pe__PE_3', to: 'mot1__PE', color: 'GREEN_YELLOW', mm2: 2.5, role: 'PE' },
      // Control 230V with AU + LRD 95-96 + Selector 1-0-2 + Electrical Interlock 61-62
      { from: 'mcb_p__L1_OUT', to: 'au1__P1', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'au1__P2', to: 'lrd1__NC95', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'lrd1__NC96', to: 'sel3__COM', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'sel3__OUT1', to: 'aux2__NC61', color: 'ORANGE', mm2: 1.5, role: 'COIL' },
      { from: 'aux2__NC62', to: 'km1__A1', color: 'VIOLET', mm2: 1.5, role: 'COIL' },
      { from: 'sel3__OUT2', to: 'aux1__NC61', color: 'ORANGE', mm2: 1.5, role: 'COIL' },
      { from: 'aux1__NC62', to: 'km2__A1', color: 'VIOLET', mm2: 1.5, role: 'COIL' },
      { from: 'rcd_main__N_OUT', to: 'km1__A2', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'rcd_main__N_OUT', to: 'km2__A2', color: 'BLUE', mm2: 1.5, role: 'N' },
      // Pilots (Green=KM1 Fwd, Red=KM2 Rev, Orange=LRD Trip)
      { from: 'lrd1__NC96', to: 'aux1__NO53', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'aux1__NO54', to: 'pl_g__X1', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'lrd1__NC96', to: 'aux2__NO53', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'aux2__NO54', to: 'pl_r__X1', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'au1__P2', to: 'lrd1__NO97', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'lrd1__NO98', to: 'pl_o__X1', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'rcd_main__N_OUT', to: 'pl_g__X2', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'rcd_main__N_OUT', to: 'pl_o__X2', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'rcd_main__N_OUT', to: 'pl_r__X2', color: 'BLUE', mm2: 1.5, role: 'N' }
    ]
  },

  103: {
    id: 103,
    code: 'IND 03',
    section: 'industrial',
    enclosureMode: 'industrial',
    supplyMode: 'three_400v',
    labReady: false,
    ready: true,
    titleAr: 'تشغيل AUTO/MAN بالسيليكتور (0-1) + مؤقت التأخير الزمني',
    subAr: 'Sélecteur 0-1 + Temporisateur ON-Delay (67-68) + أضواء (أخضر/برتقالي/أحمر)',
    goalAr: 'استعمل السيليكتور 0-1 لتغذية KM1، ومرّر المصباح البرتقالي عبر 55-56 (عدّ تنازلي) والأخضر عبر ملامس التأخير 67-68 (بعد انقضاء 3s).',
    testHintAr: 'اضغط 👆 تشغيل واقلب السيليكتور 0-1: يشتغل KM1 ويضيء البرتقالي أثناء التأخير ثم الأخضر عند الاكتمال!',
    components: [
      { id: 'busbar_pe', kind: 'busbar_pe', label: 'موزع الأرضي PE', slotIndex: 1 },
      { id: 'rcd_main', kind: 'rcd_4p', label: 'تفاضلي 4P 40A/30mA', slotIndex: 0, isClosed: true },
      { id: 'mcb_p', kind: 'mcb_3p', label: 'قاطع قوة 3P 16A', slotIndex: 4, ratingA: 16, isClosed: true },
      { id: 'km1', kind: 'contactor_3p', label: 'كونتاكتور KM1', slotIndex: 7 },
      { id: 'lrd1', kind: 'thermal_relay_lrd', label: 'مرحل حراري LRD', slotIndex: 0, attachedToId: 'km1', ratingA: 16 },
      { id: 'td1', kind: 'aux_delay_on', label: 'مؤقت تأخير ON-Delay', slotIndex: 0, attachedToId: 'km1', delaySec: 3 },
      { id: 'mcb_c', kind: 'mcb_1pn', label: 'قاطع تحكم 2A', slotIndex: 10, ratingA: 2, isClosed: true },
      { id: 'au1', kind: 'emergency_stop', label: 'توقف طارئ AU', slotIndex: 1, isClosed: true },
      { id: 'sel2', kind: 'selector_2pos', label: 'سيليكتور AUTO/MAN', slotIndex: 3, isClosed: false },
      { id: 'pl_g', kind: 'pilot_green', label: 'أخضر (تشغيل مستقر)', slotIndex: 1 },
      { id: 'pl_o', kind: 'pilot_orange', label: 'برتقالي (مؤقت 3s)', slotIndex: 2 },
      { id: 'pl_r', kind: 'pilot_red', label: 'أحمر (عطل LRD)', slotIndex: 3 },
      { id: 'mot1', kind: 'motor_3p', label: 'محرك 3~ M1', slotIndex: 0 }
    ],
    requiredTerminals: [
      { term: 'km1__L1', hint: 'وصّل دارة القوة 400V عبر القاطع 3P والكونتاكتور KM1 و LRD للمحرك.' },
      { term: 'mot1__U1', hint: 'وصّل الطور U1 للمحرك.' },
      { term: 'mot1__V1', hint: 'وصّل الطور V1 للمحرك.' },
      { term: 'mot1__W1', hint: 'وصّل الطور W1 للمحرك.' },
      { term: 'mot1__PE', hint: 'وصّل التأريض PE للمحرك M1.' },
      { term: 'lrd1__NC95', hint: 'مرّر التحكم من AU إلى حماية المرحل الحراري 95-96.' },
      { term: 'sel2__P3', hint: 'مرّر التحكم من قاطع 2A عبر AU و 95-96 إلى السيليكتور 0-1 (13-14).' },
      { term: 'km1__A1', hint: 'وصّل مخرج السيليكتور (14) إلى وشيعة KM1 (A1).' },
      { term: 'km1__A2', hint: 'وصّل المحايد إلى KM1 (A2).' },
      { term: 'td1__NC55', hint: 'غذِّ الملامس المؤقت المغلق 55-56 للمصباح البرتقالي.' },
      { term: 'td1__NO67', hint: 'غذِّ الملامس المؤقت المفتوح 67-68 للمصباح الأخضر.' },
      { term: 'pl_o__X1', hint: 'وصّل المصباح البرتقالي بمخرج 56 للمؤقت.' },
      { term: 'pl_g__X1', hint: 'وصّل المصباح الأخضر بمخرج 68 للمؤقت.' },
      { term: 'pl_r__X1', hint: 'وصّل المصباح الأحمر بمخرج عطل الحرارة 98.' }
    ],
    solutionWires: [
      { from: 'rcd_main__L1_OUT', to: 'mcb_p__L1_IN', color: 'RED', mm2: 2.5, role: 'L' },
      { from: 'rcd_main__L2_OUT', to: 'mcb_p__L2_IN', color: 'BROWN', mm2: 2.5, role: 'L' },
      { from: 'rcd_main__L3_OUT', to: 'mcb_p__L3_IN', color: 'BLACK', mm2: 2.5, role: 'L' },
      { from: 'mcb_p__L1_OUT', to: 'km1__L1', color: 'RED', mm2: 2.5, role: 'L' },
      { from: 'mcb_p__L2_OUT', to: 'km1__L2', color: 'BROWN', mm2: 2.5, role: 'L' },
      { from: 'mcb_p__L3_OUT', to: 'km1__L3', color: 'BLACK', mm2: 2.5, role: 'L' },
      { from: 'lrd1__T1_OUT', to: 'mot1__U1', color: 'RED', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'lrd1__T2_OUT', to: 'mot1__V1', color: 'BROWN', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'lrd1__T3_OUT', to: 'mot1__W1', color: 'BLACK', mm2: 2.5, role: 'SWITCHED_RETURN' },
      { from: 'busbar_pe__PE_3', to: 'mot1__PE', color: 'GREEN_YELLOW', mm2: 2.5, role: 'PE' },
      // Control & Delayed Signaling
      { from: 'rcd_main__L1_OUT', to: 'mcb_c__L_IN', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'rcd_main__N_OUT', to: 'mcb_c__N_IN', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb_c__L_OUT', to: 'au1__P1', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'au1__P2', to: 'lrd1__NC95', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'lrd1__NC96', to: 'sel2__P3', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'sel2__P4', to: 'km1__A1', color: 'VIOLET', mm2: 1.5, role: 'COIL' },
      { from: 'mcb_c__N_OUT', to: 'km1__A2', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'sel2__P4', to: 'td1__NC55', color: 'ORANGE', mm2: 1.5, role: 'CONTACT' },
      { from: 'td1__NC56', to: 'pl_o__X1', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'sel2__P4', to: 'td1__NO67', color: 'ORANGE', mm2: 1.5, role: 'CONTACT' },
      { from: 'td1__NO68', to: 'pl_g__X1', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'au1__P2', to: 'lrd1__NO97', color: 'RED', mm2: 1.5, role: 'L' },
      { from: 'lrd1__NO98', to: 'pl_r__X1', color: 'ORANGE', mm2: 1.5, role: 'SWITCHED_RETURN' },
      { from: 'mcb_c__N_OUT', to: 'pl_g__X2', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb_c__N_OUT', to: 'pl_o__X2', color: 'BLUE', mm2: 1.5, role: 'N' },
      { from: 'mcb_c__N_OUT', to: 'pl_r__X2', color: 'BLUE', mm2: 1.5, role: 'N' }
    ]
  }
};

export function getAllTpPresets(section = 'domestic') {
  const all = Object.values(TP_PRESETS).sort((a, b) => Number(a.id) - Number(b.id));
  if (section === 'all') return all;
  if (section === 'industrial') return all.filter((p) => p.section === 'industrial');
  return all.filter((p) => p.section !== 'industrial');
}

export function getTpPreset(tpId) {
  return TP_PRESETS[Number(tpId)] ?? null;
}

export function verifyGuidedTp(tpId, engine, complianceFindings = []) {
  const preset = getTpPreset(tpId);
  if (!preset) {
    return { passed: false, status: 'unknown', titleAr: 'تمرين غير معروف', detailAr: '' };
  }

  const activeStd = getActiveStandard();
  const stdLabel = activeStd.displayName || activeStd.code;
  const wires = engine.getWires();
  const connectedTerms = new Set();
  for (const w of wires) {
    connectedTerms.add(w.fromTerminalId);
    connectedTerms.add(w.toTerminalId);
  }

  const reqs = preset.requiredTerminals || [];
  const isReqSatisfied = (req) => {
    if (Array.isArray(req.anyOf) && req.anyOf.length > 0) {
      return req.anyOf.some((termId) => connectedTerms.has(termId));
    }
    return connectedTerms.has(req.term);
  };

  const missing = reqs.filter((req) => !isReqSatisfied(req));
  if (missing.length > 0) {
    const doneCount = reqs.length - missing.length;
    const totalCount = Math.max(1, reqs.length);
    return {
      passed: false,
      status: 'incomplete',
      missingTermId: missing[0].term ?? missing[0].anyOf?.[0],
      titleAr: t('tp.incomplete', { done: doneCount, total: totalCount }),
      detailAr: missing[0].hint
    };
  }

  const blocking = (complianceFindings || []).filter((f) => f.severity === 'error' || f.severity === 'non_conforme' || f.severity === 'warning');
  if (blocking.length > 0) {
    return {
      passed: false,
      status: 'non_conforme',
      titleAr: t('tp.non_conforme', { std: stdLabel, count: blocking.length }),
      detailAr: `${blocking[0].messageAr} — ${blocking[0].fixAr || ''}`
    };
  }

  return {
    passed: true,
    status: 'passed',
    titleAr: t('tp.passed', { code: preset.code, std: stdLabel }),
    detailAr: preset.testHintAr
  };
}
