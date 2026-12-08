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
      { term: 'lamp1__N', hint: 'وصّل المحايد الأزرق N للمصباح الأول من موزع Wago الأزرق.' },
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
      { term: 'mcb1__L_IN', hint: 'وصّل تغذية القاطع 10A من التفاضلي.' },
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
      { term: 'min1__L', hint: 'غذِّ مربط الطور (L) في المؤقتة من مخرج القاطع 10A.' },
      { term: 'min1__N', hint: 'غذِّ مربط المحايد (N) في المؤقتة من مخرج القاطع 10A.' },
      { term: 'pb1__P3', hint: 'وصّل الطور L إلى مدخل الضاغط (13).' },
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
      { term: 'mcb_light__L_IN', hint: 'غذِّ قاطع الإنارة 10A من مخرج التفاضلي.' },
      { term: 'mcb_sock__L_IN', hint: 'غذِّ قاطع المآخذ 16A من التفاضلي (مشط التوزيع 2.5mm²).' },
      { term: 'tl1__1', hint: 'وصّل الطور L من قاطع 10A إلى قطب التيليريبتور (1).' },
      { term: 'tl1__A1', hint: 'وصّل راجع الضاغطين (14) إلى وشيعة التيليريبتور (A1).' },
      { term: 'tl1__A2', hint: 'وصّل المحايد الأزرق N إلى وشيعة التيليريبتور (A2).' },
      { term: 'tl1__2', hint: 'وصّل مخرج التيليريبتور (2) عبر علبة التفرع إلى المصباح (L).' },
      { term: 'pb2__P4', hint: 'وصّل الضاغط الثاني على التفرع مع الضاغط الأول (13 مع 13 و 14 مع 14).' },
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
  }
};

export function getAllTpPresets() {
  return Object.values(TP_PRESETS).sort((a, b) => Number(a.id) - Number(b.id));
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
