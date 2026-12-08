import { EDU_SECTIONS } from './eduContentData.js';

export function initEduPortal({ onSelectTab, onAction } = {}) {
  const navBar = document.getElementById('appNavBar');
  const portalView = document.getElementById('eduPortalView');
  const topBar = document.getElementById('topBar');
  const bottomDock = document.getElementById('bottomDock');
  if (!navBar || !portalView) return { setActiveTab: () => {} };

  const navBtns = Array.from(navBar.querySelectorAll('.app-nav-btn'));
  let activeTab = 'lab';
  const activeCatByTab = { safety: 'all', tools: 'all', career: 'all' };

  function ensureLightbox() {
    let lb = document.getElementById('eduLightbox');
    if (lb) return lb;
    lb = document.createElement('div');
    lb.id = 'eduLightbox';
    lb.className = 'edu-lightbox';
    lb.innerHTML = `
      <div class="edu-lb-card">
        <button type="button" class="edu-lb-close" aria-label="إغلاق الصورة">✕ إغلاق</button>
        <img class="edu-lb-img" alt="" />
        <div class="edu-lb-cap"></div>
      </div>
    `;
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.closest('.edu-lb-close')) {
        lb.classList.remove('open');
      }
    });
    document.body.appendChild(lb);
    return lb;
  }

  function openLightbox(src, caption) {
    const lb = ensureLightbox();
    const img = lb.querySelector('.edu-lb-img');
    const cap = lb.querySelector('.edu-lb-cap');
    if (img) {
      img.src = src;
      img.alt = caption || '';
    }
    if (cap) cap.textContent = caption || '';
    lb.classList.add('open');
  }

  function renderSection(tabId) {
    const sec = EDU_SECTIONS[tabId];
    if (!sec) return;
    const cat = activeCatByTab[tabId] || 'all';
    const visibleCards = sec.cards.filter((c) => cat === 'all' || c.category === cat);

    portalView.innerHTML = `
      <div class="edu-container">
        <header class="edu-hero">
          <div class="edu-sanaa-pill">
            <span class="edu-sanaa-dot">2</span>
            <span>سلسلة صنعة 2 للتكوين الكهربائي • تبسة</span>
          </div>
          <h1 class="edu-title">${sec.title}</h1>
          <p class="edu-subtitle">${sec.subtitle}</p>
        </header>

        <div class="edu-cats" role="tablist">
          ${sec.categories
            .map(
              (c) => `
              <button type="button" class="edu-cat-chip${c.id === cat ? ' active' : ''}" data-edu-cat="${c.id}">
                ${c.label}
              </button>
            `
            )
            .join('')}
        </div>

        <div class="edu-cards-list">
          ${visibleCards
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
                              <img src="${im.src}" alt="${im.caption}" loading="lazy" data-lb-src="${im.src}" data-lb-cap="${im.caption}" />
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
                    .map(
                      (b) => `
                      <section class="edu-block">
                        ${b.heading ? `<h3>${b.heading}</h3>` : ''}
                        ${b.formula ? `<div class="edu-formula" dir="ltr">${b.formula}</div>` : ''}
                        ${b.text ? `<p>${b.text}</p>` : ''}
                        ${
                          b.bullets?.length
                            ? `<ul>${b.bullets.map((li) => `<li>${li}</li>`).join('')}</ul>`
                            : ''
                        }
                      </section>
                    `
                    )
                    .join('')}
                </div>
                ${
                  card.cta
                    ? `<button type="button" class="edu-cta-btn" data-edu-action="${card.cta.action}">${card.cta.label}</button>`
                    : ''
                }
              </article>
            `
            )
            .join('')}
        </div>
      </div>
    `;

    portalView.scrollTop = 0;

    portalView.querySelectorAll('[data-edu-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCatByTab[tabId] = btn.dataset.eduCat || 'all';
        renderSection(tabId);
      });
    });

    portalView.querySelectorAll('img[data-lb-src]').forEach((img) => {
      img.addEventListener('click', () => {
        openLightbox(img.dataset.lbSrc, img.dataset.lbCap);
      });
    });

    portalView.querySelectorAll('[data-edu-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.eduAction;
        setActiveTab('lab');
        if (typeof onAction === 'function') onAction(act);
      });
    });
  }

  function setActiveTab(nextTab) {
    activeTab = nextTab;
    navBtns.forEach((b) => {
      const isAct = b.dataset.appTab === activeTab;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });

    const isLab = activeTab === 'lab';
    if (topBar) topBar.style.display = isLab ? 'flex' : 'none';
    if (bottomDock) bottomDock.style.display = isLab ? 'flex' : 'none';
    portalView.style.display = isLab ? 'none' : 'block';
    document.body.classList.toggle('edu-portal-active', !isLab);

    if (!isLab) {
      renderSection(activeTab);
    }
    if (typeof onSelectTab === 'function') onSelectTab(activeTab);
  }

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.appTab;
      if (target) setActiveTab(target);
    });
  });

  setActiveTab('lab');
  return { setActiveTab };
}
