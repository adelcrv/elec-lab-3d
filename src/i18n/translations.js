/**
 * Lightweight Bilingual i18n Dictionary (Arabic Pedagogical Primary + French NF C 15-100 Technical).
 */

export const TRANSLATIONS = Object.freeze({
  ar: Object.freeze({
    'status.trip': 'الورشة: فصل حماية ⚡',
    'status.motor_running': 'الورشة: المحرك يدور ⚙',
    'status.lit': 'الورشة: الدارة مضيئة 💡',
    'status.ready_1p': 'الورشة الحرة • \u2066230V 1~\u2069',
    'status.ready_3p': 'الورشة الحرة • \u2066400V 3~\u2069',
    'alert.close_aria': 'إغلاق التنبيه',
    'compliance.default_fix': 'راجع التوصيلات ثم أعد المحاولة.',
    'compliance.ampacity_msg': 'مقطع {mm2}mm² غير كافٍ للتيار ({current}A > {maxA}A)',
    'compliance.ampacity_fix': 'استبدل السلك بمقطع أكبر يناسب شدة التيار (مثل 2.5mm² للـ 16A/20A أو 6mm² للـ 32A).',
    'compliance.phase_short_msg': 'خطر قصر بين الأطوار (400V)! راجع وصلات علب التفرع والقواطع.',
    'compliance.phase_short_fix': 'تأكد من عزل كل طور (L1/L2/L3) داخل موصلات Wago مستقلة وعدم تلاقي طورين في نفس العقدة.',
    'compliance.blue_phase_msg': 'تنبيه {std}: اللون الأزرق مخصص للمحايد N فقط',
    'compliance.blue_phase_fix': 'اسلك الطور باللون الأحمر أو البني أو الأسود، والراجع للإنارة بالبرتقالي أو البنفسجي.',
    'compliance.missing_pe_msg': 'الجهاز ({label}) غير موصول بالأرضي PE — مخالف لـ {std}',
    'compliance.missing_pe_fix': 'اربط مربط الأرضي للجهاز بموزع الأرضي (الأخضر/الأصفر) عبر علبة التفرع أو مباشرة.',
    'compliance.missing_jbox_msg': 'التغذية وصلت مباشرة دون المرور بعلبة تفرع — مخالف لـ {std} (يُشترط نقطة اتصال معلّمة وقابلة للفحص)',
    'compliance.missing_jbox_fix': 'مرّر تغذية الحمل وراجعه عبر علبة تفرع (موصلات Wago) للالتزام بتوصيلات {std}.',
    'compliance.missing_switch_msg': 'ممارسة مهنية مقترحة: يفضّل التحكم بالحمل عبر قاطعة أو تيليريبتور/كونتاكتور بدل التغذية المباشرة.',
    'compliance.missing_switch_fix': 'أدرج قاطعة أو مرحّل تحكم على خط الطور لتسهيل التشغيل والالتزام بالتحكم المحلي.',
    'compliance.obstacle_penetration_msg': 'اختراق فيزيائي: السلك يمر داخل {obstacle} عند (X={x}, Y={y}, Z={z})',
    'compliance.obstacle_penetration_fix': 'اسحب مقطع السلك بعيداً أو مرّره أمام أذن اللوحة وجدارها باستخدام التوجيه اليدوي.',
    'compliance.unprotected_mains_msg': 'خطر! تغذية مباشرة من المصدر الرئيسي ({term}) دون قاطع حماية ({std})',
    'compliance.unprotected_mains_fix': 'مرّر التغذية الرئيسية أولاً عبر قاطع تفاضلي 30mA أو قاطع فرعي مناسب قبل الأحمال.',
    'tp.incomplete': '⏳ التركيب غير مكتمل ({done}/{total} نقاط موصولة)',
    'tp.non_conforme': '⚠️ ملاحظة مطابقة {std} ({count})',
    'tp.passed': '✅ أحسنت! {code} مكتمل ومطابق لـ {std}'
  }),

  fr: Object.freeze({
    'status.trip': 'Atelier : Déclenchement protection ⚡',
    'status.motor_running': 'Atelier : Moteur en marche ⚙',
    'status.lit': 'Atelier : Circuit allumé 💡',
    'status.ready_1p': 'Atelier libre • 230V 1~',
    'status.ready_3p': 'Atelier libre • 400V 3~',
    'alert.close_aria': 'Fermer l’alerte',
    'compliance.default_fix': 'Vérifiez le câblage puis réessayez.',
    'compliance.ampacity_msg': 'Section {mm2}mm² insuffisante pour {current}A (max {maxA}A)',
    'compliance.ampacity_fix': 'Remplacez le conducteur par une section adaptée (ex. 2,5mm² pour 16A/20A ou 6mm² pour 32A).',
    'compliance.phase_short_msg': 'Court-circuit entre phases (400V) ! Vérifiez les bornes Wago et disjoncteurs.',
    'compliance.phase_short_fix': 'Isolez chaque phase (L1/L2/L3) dans des borniers Wago distincts.',
    'compliance.blue_phase_msg': 'Règle {std} : le bleu est strictement réservé au neutre N',
    'compliance.blue_phase_fix': 'Utilisez rouge/marron/noir pour la phase et orange/violet pour le retour lampe.',
    'compliance.missing_pe_msg': 'L’équipement ({label}) n’est pas relié à la terre PE — non conforme {std}',
    'compliance.missing_pe_fix': 'Reliez la borne PE au bornier de terre (vert/jaune).',
    'compliance.missing_jbox_msg': 'Alimentation directe sans boîte de dérivation — non conforme {std}',
    'compliance.missing_jbox_fix': 'Faites transiter la phase et le retour par une boîte de dérivation (Wago).',
    'compliance.missing_switch_msg': 'Bonne pratique : commandez le récepteur via un interrupteur ou télérupteur/contacteur.',
    'compliance.missing_switch_fix': 'Insérez un organe de commande sur la phase.',
    'compliance.obstacle_penetration_msg': 'Collision physique : un conducteur traverse {obstacle} à (X={x}, Y={y}, Z={z})',
    'compliance.obstacle_penetration_fix': 'Déplacez le segment du fil pour contourner le coffret et ses pattes de fixation.',
    'compliance.unprotected_mains_msg': 'Danger ! Départ direct depuis l’alimentation générale ({term}) sans disjoncteur ({std})',
    'compliance.unprotected_mains_fix': 'Passez impérativement par un différentiel 30mA et un disjoncteur divisionnaire.',
    'tp.incomplete': '⏳ Câblage incomplet ({done}/{total} bornes reliées)',
    'tp.non_conforme': '⚠️ Non-conformité {std} ({count})',
    'tp.passed': '✅ Bravo ! {code} complet et conforme {std}'
  })
});

let currentLang = 'ar';

export function getCurrentLanguage() {
  return currentLang;
}

export function setCurrentLanguage(lang) {
  if (TRANSLATIONS[lang]) {
    currentLang = lang;
  }
  return currentLang;
}

export function toggleLanguage() {
  currentLang = currentLang === 'ar' ? 'fr' : 'ar';
  return currentLang;
}

export function t(key, params = {}, lang = currentLang) {
  const dict = TRANSLATIONS[lang] ?? TRANSLATIONS.ar;
  const fallback = TRANSLATIONS.ar;
  let template = dict[key] ?? fallback[key] ?? key;
  for (const [k, v] of Object.entries(params)) {
    template = template.replaceAll(`{${k}}`, String(v ?? ''));
  }
  return template;
}
