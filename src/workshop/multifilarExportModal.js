/**
 * Interactive Preview & Export Modal for Standardized Multi-Wire Schematics (IEC 60617 / NF C 15-100).
 * Supports CAD-White / Blueprint-Dark modes, Zoom/Pan, Legend toggle, SVG/HD-PNG/Print-PDF/Clipboard export.
 */

import { renderMultifilarSchematicSvg } from './multifilarSchematicBuilder.js';

function triggerDownloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1500);
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const s = String(reader.result || '');
      const comma = s.indexOf(',');
      resolve(comma >= 0 ? s.slice(comma + 1) : s);
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

async function exportBlobSmart(blob, filename, title) {
  const cap = typeof window !== 'undefined' ? window.Capacitor : null;
  const fsPlugin = cap?.Plugins?.Filesystem;
  const sharePlugin = cap?.Plugins?.Share;
  const isNative = Boolean(cap?.isNativePlatform?.());
  if (isNative && fsPlugin?.writeFile) {
    try {
      const data = await blobToBase64(blob);
      const written = await fsPlugin.writeFile({
        path: filename,
        data,
        directory: 'CACHE',
        recursive: true
      });
      if (sharePlugin?.share && written?.uri) {
        await sharePlugin.share({
          title: title || filename,
          text: filename,
          url: written.uri,
          dialogTitle: title || filename
        });
        return { method: 'native-share', uri: written.uri };
      }
      return { method: 'native-file', uri: written?.uri };
    } catch (_) {
      // Fall back to standard browser download below
    }
  }
  triggerDownloadBlob(blob, filename);
  return { method: 'browser-download' };
}

export function createMultifilarExportModal({ getExportContext, onNotify } = {}) {
  let modal = document.getElementById('mfExportModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'mfExportModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'mfModalTitle');
    modal.style.display = 'none';
    modal.innerHTML = `
      <div class="mf-modal-card">
        <div class="mf-modal-head">
          <div class="mf-head-title-wrap">
            <span id="mfModalTitle">📐 تصدير المخطط متعدد الأسلاك (<bdi dir="ltr">IEC 60617</bdi>)</span>
            <span id="mfModalStats" class="mf-stats-badge"></span>
          </div>
          <button id="mfCloseBtn" class="mf-close-btn" type="button" aria-label="إغلاق">✕ إغلاق</button>
        </div>

        <div class="mf-toolbar">
          <label class="mf-title-input-wrap">
            <span>اسم المشروع:</span>
            <input id="mfProjectTitleInput" type="text" maxlength="72" placeholder="أدخل عنوان المشروع..." />
          </label>
          <div class="mf-ctrl-group">
            <button id="mfThemeBtn" class="mf-pill-btn" type="button">🎨 ورقة هندسية بيضاء</button>
            <button id="mfLegendBtn" class="mf-pill-btn active" type="button">📖 الرموز IEC 60617</button>
            <button id="mfZoomOutBtn" class="mf-pill-btn" type="button" title="تصغير">➖</button>
            <span id="mfZoomVal" class="mf-zoom-val" dir="ltr">100%</span>
            <button id="mfZoomInBtn" class="mf-pill-btn" type="button" title="تكبير">➕</button>
            <button id="mfZoomResetBtn" class="mf-pill-btn" type="button" title="ملاءمة">⌖ ملاءمة</button>
          </div>
        </div>

        <div id="mfViewport" class="mf-viewport">
          <div id="mfCanvasWrap" class="mf-canvas-wrap"></div>
        </div>

        <div class="mf-actions-bar">
          <button id="mfDownloadSvgBtn" class="mf-act-btn primary" type="button">⬇️ تصدير SVG متجهي</button>
          <button id="mfDownloadPngBtn" class="mf-act-btn emerald" type="button">🖼️ تصدير صورة PNG HD</button>
          <button id="mfPrintPdfBtn" class="mf-act-btn amber" type="button">🖨️ طباعة / حفظ PDF</button>
          <button id="mfCopySvgBtn" class="mf-act-btn neutral" type="button">📋 نسخ كود SVG</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  const statsEl = modal.querySelector('#mfModalStats');
  const closeBtn = modal.querySelector('#mfCloseBtn');
  const titleInput = modal.querySelector('#mfProjectTitleInput');
  const themeBtn = modal.querySelector('#mfThemeBtn');
  const legendBtn = modal.querySelector('#mfLegendBtn');
  const zoomOutBtn = modal.querySelector('#mfZoomOutBtn');
  const zoomInBtn = modal.querySelector('#mfZoomInBtn');
  const zoomResetBtn = modal.querySelector('#mfZoomResetBtn');
  const zoomValEl = modal.querySelector('#mfZoomVal');
  const viewportEl = modal.querySelector('#mfViewport');
  const canvasWrap = modal.querySelector('#mfCanvasWrap');
  const dlSvgBtn = modal.querySelector('#mfDownloadSvgBtn');
  const dlPngBtn = modal.querySelector('#mfDownloadPngBtn');
  const printBtn = modal.querySelector('#mfPrintPdfBtn');
  const copyBtn = modal.querySelector('#mfCopySvgBtn');

  let currentTheme = 'cad'; // 'cad' | 'blueprint'
  let showLegend = true;
  let zoomScale = 1;
  let lastResult = null;
  let customTitleOverride = '';

  const applyZoom = () => {
    const svgEl = canvasWrap.querySelector('svg');
    if (svgEl && lastResult) {
      svgEl.style.width = `${Math.round(lastResult.width * zoomScale)}px`;
      svgEl.style.height = `${Math.round(lastResult.height * zoomScale)}px`;
    }
    if (zoomValEl) zoomValEl.textContent = `${Math.round(zoomScale * 100)}%`;
  };

  const fitZoomToViewport = () => {
    if (!lastResult || !viewportEl) return;
    const vw = Math.max(240, viewportEl.clientWidth - 22);
    const vh = Math.max(180, viewportEl.clientHeight - 22);
    zoomScale = Math.max(0.2, Math.min(1.35, Math.min(vw / lastResult.width, vh / lastResult.height)));
    applyZoom();
  };

  const renderPreview = (resetFit = false) => {
    const ctx = getExportContext?.() || {};
    const defaultTitle = ctx.activeTpPreset
      ? `${ctx.activeTpPreset.code} — ${ctx.activeTpPreset.titleAr}`
      : ctx.enclosureMode === 'industrial'
        ? 'مشروع صناعي ثلاثي الطور — خزانة IP65'
        : 'مشروع تركيب كهربائي منزلي 230V~';
    if (!customTitleOverride && titleInput) {
      titleInput.value = defaultTitle;
    }

    lastResult = renderMultifilarSchematicSvg({
      ...ctx,
      projectTitle: (titleInput?.value || '').trim() || defaultTitle,
      theme: currentTheme,
      showLegend
    });

    canvasWrap.innerHTML = lastResult.svgString;
    if (statsEl) {
      const s = lastResult.stats;
      statsEl.textContent = `${s.componentCount} قطعة • ${s.wireCount} سلك • ${s.compliant ? '✓ مطابق' : 'مسودة/معاينة'}`;
      statsEl.className = `mf-stats-badge ${s.compliant ? 'ok' : 'warn'}`;
    }
    if (resetFit) fitZoomToViewport();
    else applyZoom();
  };

  const open = () => {
    customTitleOverride = '';
    if (titleInput) titleInput.value = '';
    modal.style.display = 'flex';
    renderPreview(true);
  };

  const close = () => {
    modal.style.display = 'none';
  };

  closeBtn?.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  titleInput?.addEventListener('input', () => {
    customTitleOverride = titleInput.value;
    renderPreview(false);
  });

  themeBtn?.addEventListener('click', () => {
    currentTheme = currentTheme === 'cad' ? 'blueprint' : 'cad';
    themeBtn.textContent = currentTheme === 'cad' ? '🎨 ورقة هندسية بيضاء' : '🌌 مخطط أزرق داكن';
    themeBtn.classList.toggle('active', currentTheme === 'blueprint');
    renderPreview(false);
  });

  legendBtn?.addEventListener('click', () => {
    showLegend = !showLegend;
    legendBtn.classList.toggle('active', showLegend);
    renderPreview(false);
  });

  zoomInBtn?.addEventListener('click', () => {
    zoomScale = Math.min(2.4, zoomScale + 0.15);
    applyZoom();
  });
  zoomOutBtn?.addEventListener('click', () => {
    zoomScale = Math.max(0.2, zoomScale - 0.15);
    applyZoom();
  });
  zoomResetBtn?.addEventListener('click', fitZoomToViewport);

  const fileSlug = () => {
    const ctx = getExportContext?.() || {};
    const tag = ctx.activeTpPreset?.code?.toLowerCase().replace(/\s+/g, '-') || (ctx.enclosureMode === 'industrial' ? 'ind-cabinet' : 'workshop');
    return `san2a-multifilaire-${tag}`;
  };

  dlSvgBtn?.addEventListener('click', async () => {
    if (!lastResult?.svgString) return;
    const blob = new Blob([lastResult.svgString], { type: 'image/svg+xml;charset=utf-8' });
    const res = await exportBlobSmart(blob, `${fileSlug()}.svg`, 'مخطط صنعة 2 المتجهي SVG');
    onNotify?.(res.method === 'native-share'
      ? '📤 تم تجهيز ملف SVG للمشاركة والحفظ على الهاتف!'
      : '📐 تم تصدير المخطط متعدد الأسلاك بصيغة SVG المتجهية!');
  });

  dlPngBtn?.addEventListener('click', () => {
    if (!lastResult?.svgString) return;
    const scale = 2;
    const w = Math.round(lastResult.width * scale);
    const h = Math.round(lastResult.height * scale);
    const svgBlob = new Blob([lastResult.svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      try {
        const cvs = document.createElement('canvas');
        cvs.width = w;
        cvs.height = h;
        const c2d = cvs.getContext('2d');
        c2d.drawImage(img, 0, 0, w, h);
        cvs.toBlob(async (pngBlob) => {
          if (pngBlob) {
            const res = await exportBlobSmart(pngBlob, `${fileSlug()}.png`, 'صورة المخطط الهندسي PNG');
            onNotify?.(res.method === 'native-share'
              ? '📤 تم تجهيز صورة PNG للمشاركة والحفظ!'
              : '🖼️ تم تصدير المخطط بصيغة PNG عالية الدقة!');
          } else {
            onNotify?.('⚠️ تعذر إنشاء صورة PNG بسبب حجم المخطط — استخدم تصدير SVG أو الطباعة PDF.');
          }
          URL.revokeObjectURL(svgUrl);
        }, 'image/png');
      } catch (_) {
        URL.revokeObjectURL(svgUrl);
        onNotify?.('تعذر تحويل الصورة PNG — جرّب تصدير SVG أو طباعة PDF');
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      onNotify?.('تعذر تحميل الرسم لإنشاء PNG');
    };
    img.src = svgUrl;
  });

  printBtn?.addEventListener('click', async () => {
    if (!lastResult?.svgString) return;
    const printHtml = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8" /><title>${fileSlug()}</title><style>
      @page { size: landscape; margin: 8mm; }
      html, body { margin: 0; padding: 0; background: #fff; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; }
      svg { max-width: 100%; max-height: 100%; width: auto !important; height: auto !important; }
    </style></head><body>${lastResult.svgString}</body></html>`;
    const isNative = Boolean(window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.Filesystem);
    if (isNative) {
      const htmlBlob = new Blob([printHtml], { type: 'text/html;charset=utf-8' });
      const res = await exportBlobSmart(htmlBlob, `${fileSlug()}-print.html`, 'طباعة / PDF مخطط صنعة 2');
      onNotify?.(res.method === 'native-share'
        ? '🖨️ افتح الملف عبر المتصفح أو تطبيق PDF على هاتفك للطباعة.'
        : '⚠️ استخدم زر تصدير SVG أو PNG على الهاتف.');
      return;
    }
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.srcdoc = printHtml;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          onNotify?.('🖨️ تم تجهيز المخطط الهندسي للطباعة أو الحفظ بصيغة PDF');
        } catch (_) {
          onNotify?.('⚠️ تعذر فتح نافذة الطباعة في هذا المتصفح — جرّب تصدير SVG.');
        }
        setTimeout(() => iframe.remove(), 1200);
      }, 150);
    };
  });

  copyBtn?.addEventListener('click', async () => {
    if (!lastResult?.svgString) return;
    try {
      await navigator.clipboard.writeText(lastResult.svgString);
      onNotify?.('📋 تم نسخ كود المخطط المتجهي SVG إلى الحافظة');
    } catch (_) {
      onNotify?.('⚠️ النسخ المباشر غير متاح — يمكنك استخدام زر تصدير SVG');
    }
  });

  return { open, close, refresh: () => modal.style.display === 'flex' && renderPreview(false) };
}
