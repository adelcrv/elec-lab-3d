/**
 * وحدات القياس الإلزامية في كامل المحرك:
 * الجهد: Volt (V) | التيار: Ampere (A) | المقاومة: Ohm (Ω)
 * القدرة: Watt (W) | الحرارة: Celsius (°C) | الزمن: Second (s) | المقطع: mm²
 */

// ==========================================
// 1. الثوابت والوسوم المعيارية (NF C 15-100)
// ==========================================

export type ConductorRole =
  | 'L'               // طور (Phase)
  | 'N'               // محايد (Neutral)
  | 'PE'              // أرضي وقائي (Protective Earth)
  | 'SWITCHED_RETURN' // راجع المفتاح (Retour lampe)
  | 'FLOATING';       // عقدة عائمة غير موصولة

export type WireColor =
  | 'RED'
  | 'BROWN'
  | 'BLACK'
  | 'BLUE'
  | 'ORANGE'
  | 'VIOLET'
  | 'GREEN_YELLOW';

export type BreakerCurve = 'B' | 'C' | 'D';
export type BreakerState = 'CLOSED' | 'OPEN' | 'TRIPPED';

export type TripReason =
  | 'NONE'
  | 'MAGNETIC_SHORT_CIRCUIT'
  | 'THERMAL_OVERLOAD'
  | 'RCD_EARTH_LEAKAGE'
  | 'MANUAL_OFF';

export type ThermalStatus =
  | 'NORMAL'          // أقل من 70°C
  | 'OVERHEAT'        // بين 70°C و 120°C
  | 'INSULATION_MELT' // بين 120°C و 200°C
  | 'FIRE_HAZARD';    // أكبر من 200°C أو قوس متسلسل

// ==========================================
// 2. العُقد الكهربائية (Nodes)
// ==========================================

export interface ElectricalNode {
  id: string;
  /** رقم الفهرس داخل مصفوفة MNA (يُحدّث تلقائياً في مرحلة الطوبولوجيا) */
  matrixIndex: number;
  /** وسم الموصل لتدقيق الأخطاء الدلالية (مثل قطع المحايد) */
  expectedRole: ConductorRole;
  /** هل العقدة هي المرجع الصفري للمصفوفة (0V) */
  isGroundReference: boolean;
  /** الجهد المحسوب من MNA نسبة إلى المرجع (V) */
  voltage: number;
  /** الجهد المحسوب نسبة إلى الأرضي PE لكشف خطر الصدمة الكهربائية (V) */
  voltageToEarth: number;
  /** معرّف المكون الفيزيائي الذي تنتمي إليه العقدة */
  componentId: string;
}

// ==========================================
// 3. البراغي والمرابط (Screw Terminals)
// ==========================================

/**
 * يُنمذج البرغي كفرع مقاوم قصير جداً بين عقدة السلك (wireNodeId)
 * وعقدة الجهاز الداخلية (internalNodeId) لالتقاط هبوط الجهد والحرارة بدقة.
 */
export interface ScrewTerminal {
  id: string;
  componentId: string;
  label: string;                // مثال: "L_IN", "N_OUT", "COM", "1"
  wireNodeId: string;           // العقدة الخارجية التي يدخل إليها السلك
  internalNodeId: string;       // العقدة الداخلية داخل الجهاز أو القاطع

  // الخصائص الميكانيكية (تُضبط من المستخدم أو سيناريو العطل)
  /** معامل شد البرغي: 1.0 = مشدود تماماً، 0.0 = مرتخٍ تماماً */
  tightness: number;
  /** تفعيل نمط التلامس المتقطع العشوائي */
  isIntermittent: boolean;
  /** معامل الأكسدة الذي يرفع المقاومة تدريجياً مع السخونة */
  oxidationFactor: number;

  // القيم الكهربائية والحرارية المحسوبة
  /** مقاومة التلامس اللحظية (0.01 Ω عند الشد الكامل، 0.5–5.0 Ω عند الارتخاء) */
  contactResistance: number;
  current: number;              // التيار المار عبر البرغي (A)
  voltageDrop: number;          // هبوط الجهد الموضعي I * R_contact (V)
  powerLossW: number;           // القدرة الحرارية المبددة I² * R_contact (W)
  temperatureC: number;         // درجة حرارة المربط الحالية (°C)
  thermalCapacityJPerC: number; // السعة الحرارية للمربط (افتراضي: 15 J/°C)
  coolingCoeffWPerC: number;    // معامل التبريد المحيطي (افتراضي: 0.4 W/°C)
  thermalStatus: ThermalStatus;
}

// ==========================================
// 4. الأفرع الكهربائية (Circuit Branches)
// ==========================================

export interface BaseBranch {
  id: string;
  nodeA: string;                // معرّف العقدة الأولى
  nodeB: string;                // معرّف العقدة الثانية
  /** المقاومة الفعّالة اللحظية الداخلة في مصفوفة MNA (ممنوع 0 أو Infinity) */
  effectiveResistance: number;
  /** التيار اللحظي المحسوب من MNA (A) */
  current: number;
}

export interface VoltageSourceBranch extends BaseBranch {
  kind: 'VOLTAGE_SOURCE';
  rmsVoltage: number;           // افتراضي: 230 V
  frequencyHz: number;          // افتراضي: 50 Hz
  internalResistance: number;   // افتراضي: 0.05 Ω (لتحديد تيار القصر الواقعي)
}

export interface WireBranch extends BaseBranch {
  kind: 'WIRE';
  color: WireColor;
  role: ConductorRole;
  crossSectionMm2: 1.5 | 2.5 | 4 | 6 | 10;
  lengthMeters: number;
  /** أقصى تيار آمن للسلك قبل السخونة (مثال: 16A لمقطع 1.5mm²) */
  maxAmpacityA: number;
  temperatureC: number;
  isBroken: boolean;            // عند true تصبح المقاومة 1e9 Ω
}

export interface SwitchBranch extends BaseBranch {
  kind: 'SWITCH';
  switchType: 'SINGLE_POLE' | 'TWO_WAY' | 'PUSH_BUTTON';
  isClosed: boolean;
  rClosed: number;              // افتراضي: 0.01 Ω
  rOpen: number;                // افتراضي: 1e9 Ω
}

export interface LoadBranch extends BaseBranch {
  kind: 'LOAD';
  loadCategory: 'LAMP' | 'HEATER' | 'SOCKET_APPLIANCE' | 'MOTOR';
  ratedPowerW: number;          // مثال: 2200 W
  ratedVoltageV: number;        // مثال: 230 V
  nominalResistance: number;    // تُحسب من V² / P
  /** هل الجهاز موصول بهيكل معدني قابل للتأريض */
  hasMetallicChassis: boolean;
  chassisNodeId?: string;       // عقدة الهيكل المعدني لاكتشاف التسرب للأرضي
  actualPowerW: number;         // القدرة الفعلية المشتغلة حسب الجهد الواصل
  operatingRatio: number;       // نسبة الأداء (0.0 إلى 1.0+ لبيان ضعف الإضاءة في التوالي)
}

export interface FaultBridgeBranch extends BaseBranch {
  kind: 'FAULT_BRIDGE';
  faultType: 'DIRECT_SHORT' | 'EARTH_LEAKAGE' | 'INSULATION_DEGRADATION';
  isActive: boolean;
  faultResistance: number;      // 0.05 Ω للقصر، أو ~5000 Ω لتسرب أرضي ~46mA
}

// ==========================================
// 5. القواطع الكهربائية (MCB & RCD)
// ==========================================

/** قاطع فرعي حراري مغناطيسي (Disjoncteur Divisionnaire - MCB) */
export interface McbBreaker {
  id: string;
  kind: 'MCB';
  poles: '1P+N' | '2P' | '3P' | '4P';
  curve: BreakerCurve;          // B (3–5 In), C (5–10 In), D (10–20 In)
  ratedCurrentIn: 2 | 10 | 16 | 20 | 25 | 32;
  state: BreakerState;
  tripReason: TripReason;

  /** فرع الطور الخاضع للحماية الحرارية والمغناطيسية */
  phaseBranchId: string;
  /** أفرع الطور الإضافية للقاطع ثلاثي أو رباعي الأقطاب (3P / 4P MCB) */
  extraPhaseBranchIds?: string[];
  /** فرع المحايد (يُفتح ميكانيكياً بالتزامن مع الطور عند الفصل) */
  neutralBranchId?: string;

  // متغيرات النموذج الحراري (الشريحة ثنائية المعدن)
  thermalEnergyAccumulated: number; // المتراكم الحراري E_thermal (A²·s)
  thermalTripThreshold: number;     // عتبة الفصل الحراري عند 100%
  thermalLoadPercent: number;       // نسبة مئوية للعرض في الواجهة (0 إلى 100)
  coolingRateK: number;             // معامل التبريد عند انخفاض التيار دون In
}

/** قاطع تفاضلي للحماية من التسرب الأرضي (Interrupteur Différentiel - RCD) */
export interface RcdBreaker {
  id: string;
  kind: 'RCD';
  rcdType: 'AC' | 'A';
  ratedCurrentIn: 25 | 40 | 63;
  sensitivityMa: 30 | 100 | 300;    // افتراضي منزلي: 30 mA
  state: BreakerState;
  tripReason: TripReason;

  phaseBranchId: string;
  neutralBranchId: string;
  /** أفرع الطور الإضافية للقاطع التفاضلي رباعي الأقطاب (4P RCD) */
  extraPhaseBranchIds?: string[];

  /** الفرق اللحظي المحسوب |I_L - I_N| بالميلي أمبير */
  measuredResidualCurrentMa: number;
  /** مؤقت التأخير الزمني للفصل (يجب أن يفصل في أقل من 0.04 ثانية عند تجاوز العتبة) */
  tripDelayTimerSec: number;
}

export type CircuitBranch =
  | VoltageSourceBranch
  | WireBranch
  | SwitchBranch
  | LoadBranch
  | FaultBridgeBranch;

// ==========================================
// 6. الأحداث والتنبيهات ومخرجات المحاكي
// ==========================================

export type SafetyEventCode =
  | 'SHORT_CIRCUIT_TRIP'
  | 'THERMAL_OVERLOAD_TRIP'
  | 'RCD_EARTH_LEAKAGE_TRIP'
  | 'TERMINAL_OVERHEAT'
  | 'INSULATION_MELT'
  | 'FIRE_HAZARD'
  | 'HAZARD_LIVE_AT_OFF_LOAD'   // قطع المحايد بدل الطور
  | 'SERIES_LOAD_WARNING'       // ربط حملين على التوالي خطأً
  | 'MISSING_EARTH_CONNECTION'; // جهاز بهيكل معدني دون تأريض

export interface SafetyEvent {
  code: SafetyEventCode;
  severity: 'WARNING' | 'CRITICAL' | 'TRIP';
  componentId: string;
  timestampSec: number;
  measuredValue?: number;
  message: string;
}

export interface CircuitModel {
  id: string;
  ambientTempC: number;         // افتراضي: 25 °C
  timeStepSec: number;          // افتراضي: 0.01 s (10ms)
  nodes: Record<string, ElectricalNode>;
  terminals: Record<string, ScrewTerminal>;
  branches: Record<string, CircuitBranch>;
  mcbs: Record<string, McbBreaker>;
  rcds: Record<string, RcdBreaker>;
}

export interface SimulationSnapshot {
  simTimeSec: number;
  isConverged: boolean;         // false فقط إذا فشل حل المصفوفة
  circuit: CircuitModel;
  activeEvents: SafetyEvent[];
}
