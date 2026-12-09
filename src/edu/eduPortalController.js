import { EDU_SECTIONS } from './eduContentData.js';
import { bindEduWidgets, getEduChecklistTotal, readChecklistSet, renderInteractiveWidget } from './eduWidgets.js';
import { animatePanelTransition } from '../i18n/translations.js';
import { playSnapClip } from '../ui/haptics.js';

function cardMatchesQuery(card, q) {
  if (!q) return true;
  const hay = [
    card.title,
    card.badge,
    card.summary,
    ...(card.blocks || []).flatMap((b) => [
      b.heading || '',
      b.text || '',
      b.formula || '',
      ...(b.bullets || []),
      ...(b.table ? [...b.table.headers, ...(b.table.rows || []).flat()] : [])
    ])
  ]
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}

export function initEduPortal({ onSelectTab, onAction } = {}) {
  const navBar = document.getElementById('appNavBar');
  const portalView = document.getElementById('eduPortalView');
  const topBar = document.getElementById('topBar');
  const bottomDock = document.getElementById('bottomDock');
  if (!navBar || !portalView) return { setActiveTab: () => {} };

  const navBtns = Array.from(navBar.querySelectorAll('.app-nav-btn'));
  let activeTab = 'lab';
  const activeCatByTab = { safety: 'all', tools: 'all', career: 'all' };
  const queryByTab = { safety: '', tools: '', career: '' };

  let lastLightboxTrigger = null;

  function closeLightbox(lb) {
    if (!lb) return;
    lb.classList.remove('open');
    if (lastLightboxTrigger && typeof lastLightboxTrigger.focus === 'function') {
      lastLightboxTrigger.focus();
    }
    lastLightboxTrigger = null;
  }

  function ensureLightbox() {
    let lb = document.getElementById('eduLightbox');
    if (lb) return lb;
    lb = document.createElement('div');
    lb.id = 'eduLightbox';
    lb.className = 'edu-lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'معاينة الصورة المكبرة');
    lb.innerHTML = `
      <div class="edu-lb-card">
        <button type="button" class="edu-lb-close" aria-label="إغلاق الصورة">✕ إغلاق</button>
        <img class="edu-lb-img" alt="" />
        <div class="edu-lb-cap"></div>
      </div>
    `;
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.closest('.edu-lb-close')) {
        closeLightbox(lb);
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lb.classList.contains('open')) closeLightbox(lb);
    });
    document.body.appendChild(lb);
    return lb;
  }

  function openLightbox(src, caption, triggerEl = null) {
    lastLightboxTrigger = triggerEl || document.activeElement;
    const lb = ensureLightbox();
    const img = lb.querySelector('.edu-lb-img');
    const cap = lb.querySelector('.edu-lb-cap');
    if (img) {
      img.src = src;
      img.alt = caption || '';
    }
    if (cap) cap.textContent = caption || '';
    lb.classList.add('open');
    lb.querySelector('.edu-lb-close')?.focus();
  }

  function renderSection(tabId, { animate = false } = {}) {
    const sec = EDU_SECTIONS[tabId];
    if (!sec) return;
    const cat = activeCatByTab[tabId] || 'all';
    const rawQuery = queryByTab[tabId] || '';
    const q = rawQuery.trim().toLowerCase();
    const checkedSet = readChecklistSet();

    const escapeHtml = (str) =>
      String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const renderCardsListHtml = (cardsArr, queryStr) => {
      if (cardsArr.length === 0) {
        return `<div class="edu-empty-state">لا توجد نتائج مطابقة لبحثك «${escapeHtml(queryStr)}». <button type="button" id="eduClearSearchBtn" class="edu-mini-btn">مسح البحث</button></div>`;
      }
      const curChecked = readChecklistSet();
      return cardsArr
        .map(
          (card) => `
          <article class="edu-card${card.featured ? ' featured' : ''}">
            <div class="edu-card-badge">${card.badge}</div>
            <h2 class="edu-card-title">${card.title}</h2>
            <p class="edu-card-summary">${card.summary}</p>
            ${
              card.images?.length
                ? `<div class="edu-gallery${card.images.length === 1 ? ' single' : ''}">
                    ${card.images
                      .map(
                        (im) => `
                        <figure class="edu-fig">
                          <button type="button" class="edu-fig-btn" data-lb-src="${escapeHtml(im.src)}" data-lb-cap="${escapeHtml(im.caption)}" aria-label="تكبير الصورة: ${escapeHtml(im.caption)}">
                            <img src="${im.src}" alt="${escapeHtml(im.caption)}" loading="lazy" />
                          </button>
                          <figcaption>${im.caption}</figcaption>
                        </figure>
                      `
                      )
                      .join('')}
                  </div>`
                : ''
            }
            <div class="edu-blocks">
              ${card.blocks
                .map((b, bIdx) => {
                  const innerHtml = `
                    ${b.heading ? `<h3>${b.heading}</h3>` : ''}
                    ${b.formula ? `<div class="edu-formula" dir="ltr">${b.formula}</div>` : ''}
                    ${b.text ? `<p>${b.text}</p>` : ''}
                    ${
                      b.table
                        ? `<div class="edu-table-wrap">
                            <table class="edu-table">
                              <thead><tr>${b.table.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
                              <tbody>${b.table.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
                            </table>
                          </div>`
                        : ''
                    }
                    ${
                      b.bullets?.length
                        ? `<ul>${b.bullets.map((li) => `<li>${li}</li>`).join('')}</ul>`
                        : ''
                    }
                  `;
                  if (bIdx >= 2 && card.blocks.length > 2) {
                    return `<details class="edu-accordion"${q ? ' open' : ''}>
                      <summary class="edu-accordion-sum">${b.heading || `تفاصيل إضافية (${bIdx + 1})`}</summary>
                      <section class="edu-block edu-block-inner">${innerHtml}</section>
                    </details>`;
                  }
                  return `<section class="edu-block">${innerHtml}</section>`;
                })
                .join('')}
            </div>
            ${
              card.widgets?.length
                ? `<div class="edu-widgets-stack">${card.widgets
                    .map((wId) => renderInteractiveWidget(wId, curChecked))
                    .join('')}</div>`
                : ''
            }
            ${
              card.cta
                ? `<button type="button" class="edu-cta-btn" data-edu-action="${card.cta.action}">${card.cta.label}</button>`
                : ''
            }
          </article>
        `
        )
        .join('');
    };

    const visibleCards = sec.cards.filter(
      (c) => (cat === 'all' || c.category === cat) && cardMatchesQuery(c, q)
    );

    const drawContent = () => {
      portalView.innerHTML = `
        <div class="edu-container">
          <header class="edu-hero">
            <div class="edu-hero-top">
              <div class="edu-sanaa-pill">
                <span class="edu-sanaa-dot">2</span>
                <span>منصة صنعة 2 الهندسية • CFPA الشهيد براح محمد الحمامات — تبسة</span>
              </div>
              <div class="edu-progress-pill" id="eduGlobalProgress">✓ الإنجاز المحفوظ: ${checkedSet.size} / ${getEduChecklistTotal()}</div>
            </div>
            <h1 class="edu-title">${sec.title}</h1>
            <p class="edu-subtitle">${sec.subtitle}</p>
            <div class="edu-search-wrap">
              <input
                type="search"
                id="eduSearchInput"
                class="edu-search-input"
                placeholder="🔍 ابحث في الدروس، المعايير، الحاسبات، أو أجهزة الدعم..."
                value="${rawQuery.replace(/"/g, '&quot;')}"
                aria-label="بحث داخل القسم التعليمي"
              />
            </div>
          </header>

          <div class="edu-cats" role="tablist" aria-label="${escapeHtml(sec.title)}">
            ${sec.categories
              .map(
                (c) => `
                <button type="button" role="tab" aria-selected="${c.id === cat ? 'true' : 'false'}" class="edu-cat-chip${c.id === cat ? ' active' : ''}" data-edu-cat="${c.id}">
                  ${c.label}
                </button>
              `
              )
              .join('')}
          </div>

          <div class="edu-cards-list">
            ${renderCardsListHtml(visibleCards, rawQuery)}
          </div>
        </div>
      `;

      portalView.scrollTop = 0;

      const bindCardsDynamic = () => {
        portalView.querySelector('#eduClearSearchBtn')?.addEventListener('click', () => {
          queryByTab[tabId] = '';
          renderSection(tabId, { animate: true });
          portalView.querySelector('#eduSearchInput')?.focus();
        });
        portalView.querySelectorAll('.edu-fig-btn[data-lb-src]').forEach((btn) => {
          btn.addEventListener('click', () => openLightbox(btn.dataset.lbSrc, btn.dataset.lbCap, btn));
        });
        portalView.querySelectorAll('[data-edu-action]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const act = btn.dataset.eduAction;
            setActiveTab('lab');
            if (typeof onAction === 'function') onAction(act);
          });
        });
        bindEduWidgets(portalView, {
          onChecklistChange() {
            const prog = portalView.querySelector('#eduGlobalProgress');
            if (prog) prog.textContent = `✓ الإنجاز المحفوظ: ${readChecklistSet().size} / ${getEduChecklistTotal()}`;
          }
        });
      };

      const searchEl = portalView.querySelector('#eduSearchInput');
      searchEl?.addEventListener('input', () => {
        queryByTab[tabId] = searchEl.value;
        const q2 = searchEl.value.trim().toLowerCase();
        const filtered = sec.cards.filter(
          (c) => (cat === 'all' || c.category === cat) && cardMatchesQuery(c, q2)
        );
        const listEl = portalView.querySelector('.edu-cards-list');
        if (!listEl) return;
        listEl.innerHTML = renderCardsListHtml(filtered, searchEl.value);
        bindCardsDynamic();
      });

      portalView.querySelectorAll('[data-edu-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeCatByTab[tabId] = btn.dataset.eduCat || 'all';
          playSnapClip();
          renderSection(tabId, { animate: true });
        });
      });

      bindCardsDynamic();
    };

    if (animate) {
      animatePanelTransition(portalView, drawContent, { dx: 0, dy: 14, duration: 220 });
    } else {
      drawContent();
    }
  }

  function setActiveTab(nextTab, { silent = false } = {}) {
    activeTab = nextTab;
    navBtns.forEach((b) => {
      const isAct = b.dataset.appTab === activeTab;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });

    const is3DViewport = activeTab === 'lab' || activeTab === 'industrial';
    if (topBar) topBar.style.display = is3DViewport ? 'flex' : 'none';
    if (bottomDock) bottomDock.style.display = is3DViewport ? 'flex' : 'none';
    portalView.style.display = is3DViewport ? 'none' : 'block';
    document.body.classList.toggle('edu-portal-active', !is3DViewport);

    if (!is3DViewport) {
      renderSection(activeTab, { animate: true });
    }
    if (!silent && typeof onSelectTab === 'function') onSelectTab(activeTab);
  }

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.appTab;
      if (target) {
        playSnapClip();
        setActiveTab(target);
      }
    });
  });

  setActiveTab('lab');
  return { setActiveTab, getActiveTab: () => activeTab };
}
