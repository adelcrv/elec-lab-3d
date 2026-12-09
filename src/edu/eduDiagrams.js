/**
 * Pure vector interactive SVG engineering diagrams for Safety (TT Earthing & RCD),
 * Tools (NF C 15-100 Laser Heights & Bathroom Zones), and Career Funding Paths.
 */

export function renderEarthingSystemSvg({ rEarth = 35, iDeltaMa = 30, uLimit = 50 } = {}) {
  const iDeltaA = Math.max(0.001, iDeltaMa / 1000);
  const uc = +(rEarth * iDeltaA).toFixed(1);
  const safe = uc <= uLimit;
  const rMax = Math.floor(uLimit / iDeltaA);
  const accent = safe ? '#22c55e' : '#ef4444';
  const fillSoft = safe ? 'rgba(34, 197, 94, 0.14)' : 'rgba(239, 68, 68, 0.18)';

  return `
    <svg class="edu-svg-diagram" viewBox="0 0 420 215" direction="ltr" role="img" aria-label="مخطط تفاعلي لنظام التأريض TT والقاطع التفاضلي">
      <rect x="6" y="6" width="408" height="203" rx="12" fill="#020617" stroke="rgba(56,189,248,0.35)" />
      <!-- Phase & Neutral lines -->
      <path d="M36 42 H145 M195 42 H315 V96" stroke="#ef4444" stroke-width="3" fill="none" />
      <path d="M36 68 H145 M195 68 H292 V96" stroke="#3b82f6" stroke-width="3" fill="none" />
      <text x="20" y="46" fill="#fca5a5" font-size="11" font-weight="800">L</text>
      <text x="20" y="72" fill="#93c5fd" font-size="11" font-weight="800">N</text>

      <!-- Toroid / RCD Block -->
      <rect x="145" y="25" width="50" height="60" rx="8" fill="#0f172a" stroke="#f59e0b" stroke-width="2" />
      <circle cx="170" cy="55" r="14" fill="none" stroke="#38bdf8" stroke-width="3" />
      <text x="170" y="99" text-anchor="middle" fill="#fde68a" font-size="10" font-weight="800">ID ${iDeltaMa}mA</text>

      <!-- Appliance chassis -->
      <rect x="270" y="96" width="66" height="58" rx="8" fill="#1e293b" stroke="${accent}" stroke-width="2.2" />
      <circle cx="303" cy="125" r="14" fill="none" stroke="#94a3b8" stroke-width="2" />
      <text x="303" y="129" text-anchor="middle" fill="#f8fafc" font-size="9.5" font-weight="800">230V</text>

      <!-- Fault current to PE & Ground rod -->
      <path d="M270 134 H185 V168" stroke="#22c55e" stroke-width="3.2" stroke-dasharray="6 3" fill="none" />
      <path d="M185 168 V192 M173 176 H197 M177 183 H193 M181 190 H189" stroke="#22c55e" stroke-width="2.6" fill="none" />
      <text x="218" y="127" fill="#86efac" font-size="9.5" font-weight="800">PE</text>
      <text x="206" y="183" text-anchor="start" direction="ltr" fill="#cbd5e1" font-size="10" font-weight="700">RA = ${rEarth} Ω</text>

      <!-- Touch voltage badge -->
      <rect x="22" y="114" width="142" height="54" rx="10" fill="${fillSoft}" stroke="${accent}" stroke-width="1.6" />
      <text x="93" y="135" text-anchor="middle" direction="rtl" unicode-bidi="plaintext" fill="#f8fafc" font-size="10.5" font-weight="800">Uc = ${uc} V (حد ${uLimit}V)</text>
      <text x="93" y="155" text-anchor="middle" direction="rtl" unicode-bidi="plaintext" fill="${accent}" font-size="10" font-weight="800">${safe ? `✓ آمن (RA ≤ ${rMax} Ω)` : `⚠ خطر صعق! RA > ${rMax} Ω`}</text>
    </svg>
  `;
}

const ROOM_HEIGHT_SPECS = Object.freeze({
  living: {
    title: 'الغرفة والصالون (NF C 15-100)',
    items: [
      { yLabel: '1.50 m', ySvg: 62, name: 'لوحة التوزيع (ETEL)', color: '#38bdf8' },
      { yLabel: '1.15 m', ySvg: 96, name: 'القاطعة (منسوب اليد)', color: '#f59e0b' },
      { yLabel: '1.00 m', ySvg: 112, name: 'خط مرجع الليزر (+1.00m)', color: '#22c55e', dashed: true },
      { yLabel: '0.30 m', ySvg: 162, name: 'مآخذ 2P+T الأرضية (حدا أدنى 5cm)', color: '#a855f7' }
    ]
  },
  kitchen: {
    title: 'المطبخ ومآخذ القدرة',
    items: [
      { yLabel: '1.80 m', ySvg: 46, name: 'مأخذ الشفاط (Hotte)', color: '#38bdf8' },
      { yLabel: '1.15 m', ySvg: 96, name: 'مآخذ العمل فوق الرخامة (4+)', color: '#f59e0b' },
      { yLabel: '1.00 m', ySvg: 112, name: 'خط مرجع الليزر (+1.00m)', color: '#22c55e', dashed: true },
      { yLabel: '0.30 m', ySvg: 162, name: 'مآخذ متخصصة 32A / 20A (فرن/غسالة)', color: '#ef4444' }
    ]
  },
  bath: {
    title: 'الحمام ومناطق الحماية (Volumes 0–2)',
    items: [
      { yLabel: '2.25 m', ySvg: 36, name: 'سقف منطقة الحماية Vol 1 (ممنوع 230V)', color: '#ef4444' },
      { yLabel: '1.15 m', ySvg: 96, name: 'قاطعة/مأخذ IPX4 خارج Vol 2 (>0.60m)', color: '#f59e0b' },
      { yLabel: '1.00 m', ySvg: 112, name: 'الربط المتساوي الجهد LEP (4mm²)', color: '#22c55e', dashed: true },
      { yLabel: '0.00 m', ySvg: 184, name: 'أرضية حوض الاستحمام Vol 0 (≤12V TBTS)', color: '#38bdf8' }
    ]
  }
});

export function renderLaserHeightsSvg(roomType = 'living') {
  const spec = ROOM_HEIGHT_SPECS[roomType] || ROOM_HEIGHT_SPECS.living;
  return `
    <svg class="edu-svg-diagram" viewBox="0 0 420 210" direction="ltr" role="img" aria-label="${spec.title}">
      <rect x="6" y="6" width="408" height="198" rx="12" fill="#020617" stroke="rgba(34,197,94,0.4)" />
      <!-- Floor & wall datum -->
      <line x1="24" y1="184" x2="396" y2="184" stroke="#64748b" stroke-width="2" />
      <text x="210" y="198" text-anchor="middle" direction="rtl" unicode-bidi="plaintext" fill="#94a3b8" font-size="9.5" font-weight="700">مستوى البلاط النهائي (0.00 m)</text>
      <!-- Laser tripod icon -->
      <rect x="334" y="104" width="16" height="16" rx="3" fill="#065f46" stroke="#22c55e" stroke-width="1.6" />
      <path d="M342 120 L332 184 M342 120 L352 184 M342 120 V184" stroke="#475569" stroke-width="1.8" />
      <text x="342" y="96" text-anchor="middle" fill="#4ade80" font-size="9" font-weight="800">LASER 360°</text>

      ${spec.items
        .map(
          (it) => `
          <line x1="42" y1="${it.ySvg}" x2="330" y2="${it.ySvg}" stroke="${it.color}" stroke-width="${it.dashed ? 2 : 1.6}" ${it.dashed ? 'stroke-dasharray="7 4"' : 'stroke-opacity="0.7"'} />
          <circle cx="96" cy="${it.ySvg}" r="5" fill="${it.color}" />
          <rect x="36" y="${it.ySvg - 10}" width="46" height="18" rx="5" fill="#0f172a" stroke="${it.color}" />
          <text x="59" y="${it.ySvg + 3}" text-anchor="middle" fill="#f8fafc" font-size="9.5" font-weight="800" dir="ltr">${it.yLabel}</text>
          <text x="208" y="${it.ySvg - 4}" text-anchor="middle" fill="#e2e8f0" font-size="10" font-weight="700">${it.name}</text>
        `
        )
        .join('')}
    </svg>
  `;
}

export function renderFundingCompareSvg() {
  return `
    <svg class="edu-svg-diagram" viewBox="0 0 420 170" role="img" aria-label="مقارنة مسارات التمويل والعمل الحر للكهربائي">
      <rect x="6" y="6" width="408" height="158" rx="12" fill="#020617" stroke="rgba(245,158,11,0.4)" />
      <!-- 3 Career Pillars -->
      <g>
        <rect x="20" y="22" width="118" height="126" rx="10" fill="rgba(14,165,233,0.12)" stroke="#38bdf8" stroke-width="1.6" />
        <text x="79" y="45" text-anchor="middle" fill="#7dd3fc" font-size="12" font-weight="900">ANAE</text>
        <text x="79" y="64" text-anchor="middle" fill="#f8fafc" font-size="10.5" font-weight="700">المقاول الذاتي</text>
        <text x="79" y="88" text-anchor="middle" fill="#cbd5e1" font-size="9.5">بدون سجل تجاري</text>
        <text x="79" y="106" text-anchor="middle" fill="#4ade80" font-size="10.5" font-weight="800">ضريبة 0.5% IFU</text>
        <text x="79" y="128" text-anchor="middle" fill="#94a3b8" font-size="9">CASNOS + فوترة</text>
      </g>
      <g>
        <rect x="151" y="22" width="118" height="126" rx="10" fill="rgba(34,197,94,0.12)" stroke="#22c55e" stroke-width="1.6" />
        <text x="210" y="45" text-anchor="middle" fill="#86efac" font-size="12" font-weight="900">ANGEM</text>
        <text x="210" y="64" text-anchor="middle" fill="#f8fafc" font-size="10.5" font-weight="700">القرض المصغر</text>
        <text x="210" y="88" text-anchor="middle" fill="#cbd5e1" font-size="9.5">اقتناء حقيبة العتاد</text>
        <text x="210" y="106" text-anchor="middle" fill="#fde047" font-size="10.5" font-weight="800">حتى 1.000.000 دج</text>
        <text x="210" y="128" text-anchor="middle" fill="#94a3b8" font-size="9">دون فوائد + انطلاق سريع</text>
      </g>
      <g>
        <rect x="282" y="22" width="118" height="126" rx="10" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" stroke-width="1.6" />
        <text x="341" y="45" text-anchor="middle" fill="#fde68a" font-size="12" font-weight="900">NESDA</text>
        <text x="341" y="64" text-anchor="middle" fill="#f8fafc" font-size="10.5" font-weight="700">مؤسسة مصغرة</text>
        <text x="341" y="88" text-anchor="middle" fill="#cbd5e1" font-size="9.5">عتاد + سيارة ورشة</text>
        <text x="341" y="106" text-anchor="middle" fill="#fbbf24" font-size="10.5" font-weight="800">حتى 10 ملايين دج</text>
        <text x="341" y="128" text-anchor="middle" fill="#94a3b8" font-size="9">مرافقة CDE + صفقات</text>
      </g>
    </svg>
  `;
}
