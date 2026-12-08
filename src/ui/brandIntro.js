import { ASSETS_MANIFEST } from '../config/assetsManifest.js';

const INTRO_SESSION_KEY = 'eleclab_brand_intro_seen_v1';

const ICON_SVG = Object.freeze({
  cap: `<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3Zm0 13.73L5 12.9V17c0 2.21 3.13 4 7 4s7-1.79 7-4v-4.1l-7 3.83Z"/></svg>`,
  star: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="m12 2.5 2.9 5.88 6.49.94-4.7 4.58 1.11 6.47L12 17.3l-5.8 3.07 1.11-6.47-4.7-4.58 6.49-.94L12 2.5Z"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M13 2 4.5 13.5h6l-1.5 8.5L19.5 10.5h-6L13 2Z"/></svg>`,
  sealCheck: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="m23 12-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82 1.89 3.2L12 21.03l3.4 1.46 1.89-3.2 3.61-.82-.34-3.69L23 12Zm-12.91 4.72-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48-7.33 7.35Z"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`
});

const SLIDES = Object.freeze([
  {
    id: 'cfpa',
    pillTone: 'green',
    pillIcon: ICON_SVG.cap,
    pillText: 'وزارة التكوين والتعليم المهنيين',
    visual: 'single-cfpa',
    caption: 'تحت رعاية مديرية التكوين والتعليم المهنيين لولاية تبسة',
    cardTone: 'blue',
    cardEyebrow: 'مركز التكوين المهني والتمهين',
    cardTitle: 'الشهيد براح محمد - الحمامات',
    cardMeta: 'بلدية الحمامات • ولاية تبسة',
    description:
      'صرح تكويني نموذجي رائد في تأهيل الكفاءات وتطوير المهارات التقنية والمهنية للشباب وفق أحدث المعايير.',
    nextLabel: 'التالي',
    nextTone: 'blue',
    nextIcon: 'arrowLeft'
  },
  {
    id: 'sanaa',
    pillTone: 'amber',
    pillIcon: ICON_SVG.star,
    pillText: 'المبادرة البيداغوجية والتميز التكويني',
    visual: 'single-sanaa',
    headline: 'برنامج «صنعة 2» التكويني',
    cardTone: 'mint',
    cardBadgeIcon: ICON_SVG.sealCheck,
    cardEyebrow: 'تأطير وإشراف الأستاذ:',
    cardTitle: 'الأستاذ حاجي عباس',
    description:
      'مرافقة تقنية وبيداغوجية متواصلة لترسيخ المفاهيم الهندسية، وربط التكوين النظري بالتطبيق العملي والمحاكاة الرقمية الحديثة.',
    nextLabel: 'التالي',
    nextTone: 'blue',
    nextIcon: 'arrowLeft'
  },
  {
    id: 'eleclab',
    pillTone: 'indigo',
    pillIcon: ICON_SVG.bolt,
    pillText: 'ثمرة إبداع وكفاءة المتكونين',
    visual: 'dual',
    headline: 'طُوِّر لصالح مركز التكوين المهني الشهيد براح محمد',
    subHeadline: 'بلدية الحمامات • ولاية تبسة — إنجاز طلبة قسم صنعة 2',
    specialtyText: 'تخصص: كهرباء معمارية (<span dir="ltr">Électricité Bâtiment</span>)',
    cardTone: 'app',
    cardTitle: 'مختبر ومحاكي الكهرباء ثلاثي الأبعاد (<span dir="ltr">ElecLab 3D</span>)',
    description:
      'مشروع تطبيقي رقمي متكامل وفق المعيار الدولي <span dir="ltr">NF C 15-100</span>، يجمع بين تصميم وتسليك اللوحات الكهربائية ثلاثية الأبعاد، والمخططات التفاعلية <span dir="ltr">2.5D</span>، ومحاكاة الدارات والاختبارات الفيزيائية.',
    nextLabel: 'دخول التطبيق • ابدأ الآن',
    nextTone: 'emerald',
    nextIcon: 'bolt'
  }
]);

function setNativeStatusBarStyle(style) {
  try {
    const sb = window.Capacitor?.Plugins?.StatusBar;
    if (sb?.setStyle) {
      Promise.resolve(sb.setStyle({ style })).catch(() => {});
    }
  } catch (_) {}
}

function buildVisualMarkup(visualType) {
  const cfpaSrc = ASSETS_MANIFEST.branding.cfpaLogo;
  const sanaaSrc = ASSETS_MANIFEST.branding.sanaaCampaign;

  if (visualType === 'single-cfpa') {
    return `
      <div class="bi-emblem-frame bi-frame-gold">
        <img src="${cfpaSrc}" alt="شعار مركز التكوين المهني والتمهين الشهيد براح محمد الحمامات تبسة" draggable="false" />
      </div>
    `;
  }
  if (visualType === 'single-sanaa') {
    return `
      <div class="bi-emblem-frame bi-frame-navy">
        <img src="${sanaaSrc}" alt="برنامج صنعة 2 للتكوين المهني" draggable="false" />
      </div>
    `;
  }
  return `
    <div class="bi-dual-row">
      <div class="bi-emblem-frame bi-emblem-sm bi-frame-gold">
        <img src="${cfpaSrc}" alt="مركز التكوين المهني الشهيد براح محمد" draggable="false" />
      </div>
      <div class="bi-dual-link" aria-hidden="true">${ICON_SVG.bolt}</div>
      <div class="bi-emblem-frame bi-emblem-sm bi-frame-navy">
        <img src="${sanaaSrc}" alt="برنامج صنعة 2" draggable="false" />
      </div>
    </div>
  `;
}

function buildCardMarkup(slide) {
  if (slide.cardTone === 'mint') {
    return `
      <div class="bi-info-card bi-card-mint">
        <div class="bi-seal-badge" aria-hidden="true">${slide.cardBadgeIcon}</div>
        <div class="bi-mint-text">
          <div class="bi-card-eyebrow">${slide.cardEyebrow}</div>
          <div class="bi-card-title bi-title-emerald">${slide.cardTitle}</div>
        </div>
      </div>
    `;
  }
  if (slide.cardTone === 'app') {
    return `
      <div class="bi-info-card bi-card-app">
        <div class="bi-app-title">${slide.cardTitle}</div>
        <p class="bi-app-desc">${slide.description}</p>
      </div>
    `;
  }
  return `
    <div class="bi-info-card bi-card-blue">
      <div class="bi-card-eyebrow">${slide.cardEyebrow}</div>
      <div class="bi-card-title bi-title-blue">${slide.cardTitle}</div>
      ${slide.cardMeta ? `<div class="bi-card-meta">${slide.cardMeta}</div>` : ''}
    </div>
  `;
}

function renderSlideContent(slide) {
  return `
    <div class="bi-pill bi-pill-${slide.pillTone}">
      <span class="bi-pill-icon">${slide.pillIcon}</span>
      <span>${slide.pillText}</span>
    </div>
    ${buildVisualMarkup(slide.visual)}
    ${slide.caption ? `<div class="bi-caption">${slide.caption}</div>` : ''}
    ${slide.headline ? `<h2 class="bi-headline">${slide.headline}</h2>` : ''}
    ${slide.subHeadline ? `<div class="bi-subheadline">${slide.subHeadline}</div>` : ''}
    ${
      slide.specialtyText
        ? `<div class="bi-specialty-pill">${ICON_SVG.bolt}<span>${slide.specialtyText}</span></div>`
        : ''
    }
    ${buildCardMarkup(slide)}
    ${slide.cardTone !== 'app' ? `<p class="bi-desc">${slide.description}</p>` : ''}
  `;
}

let sharedIntroController = null;

export function initBrandIntro({ onDismiss } = {}) {
  if (sharedIntroController) return sharedIntroController;
  const overlay = document.getElementById('brandIntroOverlay');
  if (!overlay) return { open: () => {}, close: () => {} };

  const stageEl = document.getElementById('biStage');
  const skipBtn = document.getElementById('biSkipBtn');
  const prevBtn = document.getElementById('biPrevBtn');
  const nextBtn = document.getElementById('biNextBtn');
  const dotsEl = document.getElementById('biDots');
  const replayBtn = document.getElementById('aboutCenterBtn');

  let currentIdx = 0;
  let touchStartX = null;
  let touchStartY = null;

  const render = () => {
    const slide = SLIDES[currentIdx];
    if (stageEl) {
      stageEl.innerHTML = renderSlideContent(slide);
      stageEl.scrollTop = 0;
    }

    if (dotsEl) {
      dotsEl.innerHTML = '';
      SLIDES.forEach((s, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `bi-dot${idx === currentIdx ? ' active' : ''}`;
        dot.setAttribute('aria-label', `الشاشة ${idx + 1} من ${SLIDES.length}`);
        dot.setAttribute('aria-pressed', idx === currentIdx ? 'true' : 'false');
        dot.addEventListener('click', () => {
          currentIdx = idx;
          render();
        });
        dotsEl.appendChild(dot);
      });
    }

    if (prevBtn) {
      prevBtn.style.display = currentIdx > 0 ? 'inline-flex' : 'none';
      prevBtn.innerHTML = `${ICON_SVG.arrowRight}<span>السابق</span>`;
    }
    if (nextBtn) {
      nextBtn.className = `bi-btn bi-btn-primary bi-btn-${slide.nextTone}`;
      const iconHtml = ICON_SVG[slide.nextIcon] || ICON_SVG.arrowLeft;
      nextBtn.innerHTML = `<span>${slide.nextLabel}</span>${iconHtml}`;
    }
  };

  const open = (startIdx = 0) => {
    currentIdx = Math.max(0, Math.min(SLIDES.length - 1, startIdx));
    render();
    overlay.style.display = 'flex';
    overlay.setAttribute('aria-hidden', 'false');
    setNativeStatusBarStyle('LIGHT');
  };

  const close = () => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch (_) {}
    overlay.style.display = 'none';
    overlay.setAttribute('aria-hidden', 'true');
    setNativeStatusBarStyle('DARK');
    if (typeof onDismiss === 'function') onDismiss();
  };

  skipBtn?.addEventListener('click', close);
  prevBtn?.addEventListener('click', () => {
    if (currentIdx > 0) {
      currentIdx -= 1;
      render();
    }
  });
  nextBtn?.addEventListener('click', () => {
    if (currentIdx < SLIDES.length - 1) {
      currentIdx += 1;
      render();
    } else {
      close();
    }
  });

  replayBtn?.addEventListener('click', () => {
    const closeDrawer = document.getElementById('lessonsCloseBtn');
    closeDrawer?.click();
    open(0);
  });

  // Swipe navigation (RTL: swiping left-to-right goes back or next depending on feel; support both cleanly)
  overlay.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );
  overlay.addEventListener(
    'touchend',
    (e) => {
      if (touchStartX === null || touchStartY === null || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      // In RTL, advancing moves toward the left (dx > 0 swipe advances RTL page or dx < 0; handle intuitive forward on right->left swipe too? Actually standard carousel in RTL advances on swipe left-to-right (+dx) or right-to-left (-dx); let's match natural Android ViewPager RTL: swipe right (dx > 0) = next, swipe left (dx < 0) = prev? Wait: ViewPager2 RTL puts Slide 2 to the LEFT of Slide 1, so finger swipes LEFT-TO-RIGHT (dx > 0) to reveal what's on the left!)
      if (dx > 0 && currentIdx < SLIDES.length - 1) {
        currentIdx += 1;
        render();
      } else if (dx < 0 && currentIdx > 0) {
        currentIdx -= 1;
        render();
      }
    },
    { passive: true }
  );

  overlay.addEventListener('keydown', (e) => {
    if (overlay.style.display === 'none') return;
    if (e.key === 'Escape') {
      close();
    } else if (e.key === 'ArrowLeft') {
      if (currentIdx < SLIDES.length - 1) {
        currentIdx += 1;
        render();
      }
    } else if (e.key === 'ArrowRight') {
      if (currentIdx > 0) {
        currentIdx -= 1;
        render();
      }
    }
  });

  const params = new URLSearchParams(window.location.search);
  const skipParam = params.get('skipIntro') === '1';
  let seenInSession = false;
  try {
    seenInSession = sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch (_) {}

  if (!skipParam && !seenInSession) {
    open(0);
  } else {
    overlay.style.display = 'none';
    overlay.setAttribute('aria-hidden', 'true');
  }

  sharedIntroController = { open, close };
  return sharedIntroController;
}
