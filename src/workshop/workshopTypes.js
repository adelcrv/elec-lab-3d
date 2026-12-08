/**
 * Workshop types & residential-first NF C 15-100 catalog (+ optional industrial 3-phase add-on)
 */

export const DIN_TOTAL_SLOTS = 13;
export const MAX_DIN_CIRCUIT_DEVICES = 8;
export const FIELD_RAIL_SLOTS = 5;
export const EARTH_RAIL_SLOTS = 3;

export const WIRE_COLOR_OPTIONS = [
  { color: 'RED', labelAr: 'طور L (أحمر)', hex: 0xdc2626, cssHex: '#dc2626', role: 'L' },
  { color: 'BLUE', labelAr: 'محايد N (أزرق)', hex: 0x2563eb, cssHex: '#2563eb', role: 'N' },
  { color: 'ORANGE', labelAr: 'راجع مصباح (برتقالي)', hex: 0xf97316, cssHex: '#f97316', role: 'SWITCHED_RETURN' },
  { color: 'VIOLET', labelAr: 'ممر / نبضة (بنفسجي)', hex: 0x9333ea, cssHex: '#9333ea', role: 'SWITCHED_RETURN' },
  { color: 'GREEN_YELLOW', labelAr: 'تأريض PE (أخضر/أصفر)', hex: 0x16a34a, cssHex: '#22c55e', role: 'PE' },
  { color: 'BROWN', labelAr: 'طور L2 (بني)', hex: 0x78350f, cssHex: '#92400e', role: 'L', industrial: true },
  { color: 'BLACK', labelAr: 'قدرة (أسود)', hex: 0x1e293b, cssHex: '#334155', role: 'L', industrial: true },
  { color: 'GREY', labelAr: 'طور L3 (رمادي)', hex: 0x64748b, cssHex: '#64748b', role: 'L', industrial: true }
];

export const WIRE_DIAMETER_OPTIONS = [
  { mm2: 1.5, maxAmps: 16, radius3D: 1.15 },
  { mm2: 2.5, maxAmps: 20, radius3D: 1.38 },
  { mm2: 4, maxAmps: 25, radius3D: 1.65, industrial: true },
  { mm2: 6, maxAmps: 32, radius3D: 1.95, industrial: true },
  { mm2: 10, maxAmps: 45, radius3D: 2.32, industrial: true }
];

export const WORKSHOP_CATALOG = [
  {
    kind: 'mcb_1pn',
    category: 'din',
    nameAr: 'قاطع فرعي 1P+N',
    shortAr: 'قاطع 1P+N',
    descAr: 'قاطع حماية أحادي الطور مع المحايد (10A للإنارة، 16A للمآخذ).',
    mountZone: 'din_rail',
    slotWidth: 1,
    defaultRatingA: 10,
    ratingOptions: [2, 10, 16, 20, 32]
  },
  {
    kind: 'rcd_main',
    category: 'din',
    nameAr: 'قاطع تفاضلي ثنائي القطب 1P+N',
    shortAr: 'تفاضلي 30mA',
    descAr: 'قاطع تفاضلي 40A / 30mA لحماية الأشخاص في الشبكة المنزلية 230V~.',
    mountZone: 'din_rail',
    slotWidth: 2,
    defaultRatingA: 40
  },
  {
    kind: 'telerupteur',
    category: 'din',
    nameAr: 'تيليريبتور (قاطع بُعدي نبضي)',
    shortAr: 'تيليريبتور CX³',
    descAr: 'مرحل نبضي A1/A2 ومدخل/مخرج 1-2 يقلب الإنارة مع كل ضغطة زر.',
    mountZone: 'din_rail',
    slotWidth: 1,
    defaultRatingA: 16
  },
  {
    kind: 'minuterie',
    category: 'din',
    nameAr: 'مؤقتة سلم (Minuterie 16A)',
    shortAr: 'مؤقتة سلم',
    descAr: 'مؤقتة إنارة سلالم بمرابط (L, N, B, 4) تضبط زمن الإضاءة تلقائياً.',
    mountZone: 'din_rail',
    slotWidth: 1,
    defaultRatingA: 16,
    defaultDelaySec: 6,
    delayOptions: [5, 10, 15]
  },
  {
    kind: 'busbar_pe',
    category: 'din',
    nameAr: 'مجمع التأريض PE',
    shortAr: 'مجمع PE',
    descAr: 'مسطرة نحاسية لتوزيع سلك التأريض الأرضي PE أعلى اللوحة.',
    mountZone: 'earth_rail',
    slotWidth: 1,
    defaultRatingA: 40
  },
  {
    kind: 'jbox_small',
    category: 'junction',
    nameAr: 'علبة تفرع صغيرة (3 واغو)',
    shortAr: 'علبة تفرع صغيرة',
    descAr: 'علبة تفرع 80×80mm تحتوي 3 موصلات Wago 221 (أحمر L، أزرق N، برتقالي R).',
    mountZone: 'field_rail_1',
    slotWidth: 1
  },
  {
    kind: 'jbox_medium',
    category: 'junction',
    nameAr: 'علبة تفرع متوسطة (5 واغو)',
    shortAr: 'علبة تفرع متوسطة',
    descAr: 'علبة تفرع مستطيلة بـ 5 موصلات Wago (L، N، R1، R2/Nav1، R3/Nav2) للإنارة المزدوجة وذهاب وإياب والتيليريبتور.',
    mountZone: 'field_rail_1',
    slotWidth: 2
  },
  {
    kind: 'switch_simple',
    category: 'control',
    nameAr: 'قاطعة إنارة بسيطة',
    shortAr: 'قاطعة بسيطة',
    descAr: 'قاطعة إنارة منزلية 10AX بمدخل طور L ومخرج راجع 1.',
    mountZone: 'field_rail_2',
    slotWidth: 1
  },
  {
    kind: 'switch_double',
    category: 'control',
    nameAr: 'قاطعة إنارة مزدوجة',
    shortAr: 'قاطعة مزدوجة',
    descAr: 'قاطعة بمفتاحين مستقلين: مشترك L ومخرجا مصباحين 1 و 2.',
    mountZone: 'field_rail_2',
    slotWidth: 1
  },
  {
    kind: 'switch_va_et_vient',
    category: 'control',
    nameAr: 'قاطعة ذهاب وإياب',
    shortAr: 'ذهاب وإياب',
    descAr: 'مبدل بمربط مشترك L ومربطي الترحيل (Navettes 1 و 2).',
    mountZone: 'field_rail_2',
    slotWidth: 1
  },
  {
    kind: 'pushbutton_no',
    category: 'control',
    nameAr: 'زر ضاغط لحظي (Bouton Poussoir)',
    shortAr: 'زر ضاغط',
    descAr: 'زر ضاغط لحظي بعناصر عودة زنبركية للجرس والمؤقتة والتيليريبتور.',
    mountZone: 'field_rail_1',
    slotWidth: 1
  },
  {
    kind: 'lamp_e27',
    category: 'load',
    nameAr: 'مصباح إنارة E27 (230V~)',
    shortAr: 'مصباح إنارة',
    descAr: 'مصباح غرفة بفتيل متوهج ومربطي تغذية L و N.',
    mountZone: 'field_rail_2',
    slotWidth: 1
  },
  {
    kind: 'bell_230v',
    category: 'load',
    nameAr: 'جرس كهربائي منزلي (Sonnerie)',
    shortAr: 'جرس منزلي 🔔',
    descAr: 'جرس باب كهرومغناطيسي 230V~ بمربطي L و N يصدر رنين Ding-Dong.',
    mountZone: 'field_rail_2',
    slotWidth: 1
  },
  {
    kind: 'socket_2pt',
    category: 'load',
    nameAr: 'مأخذ تيار مؤرّض 2P+T 16A',
    shortAr: 'مأخذ 2P+T',
    descAr: 'مأخذ منزلي بمرابط L و N وتأريض إلزامي PE مع قابس حمل اختباري.',
    mountZone: 'field_rail_2',
    slotWidth: 1
  },

  // --- ملحق صناعي متقدم (ثلاثي الطور 400V 3~) ---
  {
    kind: 'mcb_3p',
    category: 'din',
    industrial: true,
    nameAr: 'قاطع ثلاثي الأقطاب 3P',
    shortAr: 'قاطع 3P',
    descAr: 'قاطع كهرومغناطيسي ثلاثي الأقطاب L1/L2/L3 لدائرة القوة.',
    mountZone: 'din_rail',
    slotWidth: 3,
    defaultRatingA: 16,
    ratingOptions: [10, 16, 20, 25, 32]
  },
  {
    kind: 'rcd_4p',
    category: 'din',
    industrial: true,
    nameAr: 'قاطع تفاضلي رباعي الأقطاب 3P+N',
    shortAr: 'تفاضلي 4P',
    descAr: 'قاطع تفاضلي 40A / 30mA للدوائر ثلاثية الطور.',
    mountZone: 'din_rail',
    slotWidth: 4,
    defaultRatingA: 40
  },
  {
    kind: 'contactor_3p',
    category: 'contactor',
    industrial: true,
    nameAr: 'كونتاكتور LC1D (3P+1NO)',
    shortAr: 'كونتاكتور LC1D',
    descAr: 'كونتاكتور ثلاثي الأقطاب مع وشيعة A1/A2 وملامس استمرارية 13-14.',
    mountZone: 'din_rail',
    slotWidth: 3,
    defaultRatingA: 25
  },
  {
    kind: 'thermal_relay_lrd',
    category: 'contactor',
    industrial: true,
    nameAr: 'مرحل حراري LRD',
    shortAr: 'مرحل حراري',
    descAr: 'يركب أسفل الكونتاكتور مع ملامسي 95-96 (NC) و97-98 (NO).',
    mountZone: 'contactor_bottom',
    slotWidth: 3,
    defaultRatingA: 16,
    ratingOptions: [4, 10, 16, 25]
  },
  {
    kind: 'aux_1no_1nc',
    category: 'contactor',
    industrial: true,
    nameAr: 'ملامس مساعد 1NO+1NC',
    shortAr: 'مساعد 1NO+1NC',
    descAr: 'يركب فوق الكونتاكتور (53-54 و61-62).',
    mountZone: 'contactor_top',
    slotWidth: 2
  },
  {
    kind: 'aux_2no',
    category: 'contactor',
    industrial: true,
    nameAr: 'ملامس مساعد 2NO',
    shortAr: 'مساعد 2NO',
    descAr: 'وحدة تلامس مزدوجة مفتوحة 53-54 و63-64.',
    mountZone: 'contactor_top',
    slotWidth: 2
  },
  {
    kind: 'aux_delay_on',
    category: 'contactor',
    industrial: true,
    nameAr: 'ملامس زمني مؤخر للتشغيل',
    shortAr: 'مؤقت ON-Delay',
    descAr: 'تأخير زمني قابل للضبط (1s – 10s) لملامسي 55-56 و67-68.',
    mountZone: 'contactor_top',
    slotWidth: 2,
    defaultDelaySec: 3,
    delayOptions: [1, 3, 5, 10]
  },
  {
    kind: 'jbox_large',
    category: 'junction',
    industrial: true,
    nameAr: 'علبة تفرع كبيرة (8 واغو)',
    shortAr: 'تفرع كبيرة',
    descAr: 'علبة صناعية تمتد على ثلثي عرض اللوحة وتضم 8 موصلات Wago.',
    mountZone: 'field_rail_1',
    slotWidth: 3
  },
  {
    kind: 'pushbutton_nc',
    category: 'control',
    industrial: true,
    nameAr: 'زر ضاغط إيقاف (أحمر NC)',
    shortAr: 'زر إيقاف NC',
    descAr: 'زر إيقاف لحظي مغلق 11-12 لقطع دائرة التحكم الصناعية.',
    mountZone: 'field_rail_1',
    slotWidth: 1
  },
  {
    kind: 'emergency_stop',
    category: 'control',
    industrial: true,
    nameAr: 'زر إيقاف طارئ (فطر NC)',
    shortAr: 'إيقاف طارئ',
    descAr: 'زر توقف اضطراري يثبت عند الضغط لفصل التحكم فوراً.',
    mountZone: 'field_rail_1',
    slotWidth: 1
  },
  {
    kind: 'pilot_green',
    category: 'load',
    industrial: true,
    nameAr: 'مصباح إشارة أخضر (تشغيل)',
    shortAr: 'إشارة تشغيل',
    descAr: 'مصباح لوحة 230V أخضر لبيان اشتغال المحرك.',
    mountZone: 'field_rail_2',
    slotWidth: 1
  },
  {
    kind: 'pilot_red',
    category: 'load',
    industrial: true,
    nameAr: 'مصباح إشارة أحمر (عطل)',
    shortAr: 'إشارة عطل',
    descAr: 'مصباح لوحة 230V أحمر لعطل المرحل الحراري.',
    mountZone: 'field_rail_2',
    slotWidth: 1
  },
  {
    kind: 'motor_3p',
    category: 'load',
    industrial: true,
    nameAr: 'محرك ثلاثي الطور M3~',
    shortAr: 'محرك 3~',
    descAr: 'محرك تحريضي بمرابط U1/V1/W1 وتأريض PE.',
    mountZone: 'field_rail_2',
    slotWidth: 2
  }
];

export function getCatalogItem(kind) {
  return WORKSHOP_CATALOG.find((c) => c.kind === kind);
}
