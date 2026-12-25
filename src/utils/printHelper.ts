export interface StandalonePrintOptions {
  title: string;
  bodyHtml: string;
  cssText: string;
  origin?: string;
  inkSaver?: boolean;
  pageCount?: number;
}

export type BrowserPrintResult = 'printed' | 'blocked';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Produces a safe, readable download filename for a standalone A4 print HTML document.
 */
export function sanitizePrintFilename(title: string): string {
  const cleaned = title
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${cleaned || '字趣启蒙-打印资料'}.html`;
}

/**
 * Rewrites root-relative asset paths (/assets/...) to absolute URLs so that
 * standalone downloaded print HTML files still display local illustrations cleanly.
 */
export function absolutizeAssetUrls(html: string, origin?: string): string {
  if (!origin) return html;
  const normalizedOrigin = origin.replace(/\/+$/, '');
  return html.replace(
    /(src|href)=("|\')(\/(?!\/)[^"']*)\2/gi,
    (_match, attr: string, quote: string, path: string) =>
      `${attr}=${quote}${normalizedOrigin}${path}${quote}`
  );
}

/**
 * Builds a complete, self-contained A4 printable HTML5 file with embedded styles
 * and a top one-click Print / Save as PDF action bar. Works reliably even when
 * the host preview iframe blocks window.print().
 */
export function buildStandalonePrintDocument(options: StandalonePrintOptions): string {
  const safeTitle = escapeHtmlAttr(options.title);
  const processedBody = absolutizeAssetUrls(options.bodyHtml, options.origin);
  const pageHint =
    options.pageCount && options.pageCount > 0 ? `共 ${options.pageCount} 页 A4` : 'A4 竖版高清排版';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
${options.cssText}

    /* Standalone Print Document Enhancements */
    html, body {
      background: #F1F5F9;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .standalone-toolbar {
      position: sticky;
      top: 0;
      z-index: 50;
      background: #FFFFFF;
      border-bottom: 1px solid #E2E8F0;
      padding: 12px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
      font-family: 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .standalone-toolbar-title {
      font-size: 15px;
      font-weight: 700;
      color: #0F172A;
      margin: 0;
    }

    .standalone-toolbar-sub {
      font-size: 12px;
      color: #64748B;
      margin: 2px 0 0 0;
    }

    .standalone-print-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #157A6E;
      color: #FFFFFF;
      border: none;
      border-radius: 8px;
      padding: 9px 18px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }

    .standalone-print-btn:hover {
      background: #0F5E55;
    }

    .standalone-pages-wrap {
      max-width: 920px;
      margin: 0 auto;
      padding: 20px 16px 40px;
      overflow-x: auto;
    }

    .standalone-pages-wrap .print-page.hidden {
      display: block !important;
    }

    .standalone-pages-wrap .no-print {
      display: none !important;
    }

    @media print {
      @page {
        size: A4 portrait;
        margin: 9mm 10mm;
      }

      html, body {
        background: #FFFFFF !important;
      }

      .standalone-toolbar {
        display: none !important;
      }

      .standalone-pages-wrap {
        max-width: none !important;
        padding: 0 !important;
        margin: 0 !important;
      }
    }
  </style>
</head>
<body>
  <div class="standalone-toolbar no-print">
    <div>
      <p class="standalone-toolbar-title">${safeTitle}</p>
      <p class="standalone-toolbar-sub">${pageHint} · 点击右侧按钮或按 Ctrl+P / ⌘+P 打印（请在打印设置勾选「背景图形」以保留色彩）</p>
    </div>
    <button type="button" class="standalone-print-btn" onclick="window.print()">
      立即打印 / 另存 PDF
    </button>
  </div>
  <main class="standalone-pages-wrap ${options.inkSaver ? 'ink-saver-mode' : ''}">
    ${processedBody}
  </main>
</body>
</html>`;
}

/**
 * Extracts all accessible CSS rules from the current document stylesheets.
 */
export function collectActiveDocumentCss(): string {
  const chunks: string[] = [];
  if (typeof document === 'undefined') return '';

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        chunks.push(rule.cssText);
      }
    } catch {
      // Skip cross-origin stylesheets that disallow cssRules inspection
    }
  }

  return chunks.join('\n');
}

/**
 * Builds a clean, toolbar-free A4 print-only HTML document for direct hidden-iframe printing.
 */
export function buildDirectPrintDocument(options: StandalonePrintOptions): string {
  const safeTitle = escapeHtmlAttr(options.title);
  const processedBody = absolutizeAssetUrls(options.bodyHtml, options.origin);

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle}</title>
  <style>
${options.cssText}

    @page {
      size: A4 portrait;
      margin: 9mm 10mm;
    }

    html, body {
      background: #FFFFFF !important;
      color: #0F172A !important;
      margin: 0 !important;
      padding: 0 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    .no-print {
      display: none !important;
    }

    .print-page.hidden {
      display: block !important;
    }

    .print-page {
      width: 100% !important;
      max-width: none !important;
      margin: 0 !important;
      padding: 0 !important;
      box-shadow: none !important;
      border: none !important;
      page-break-after: always;
      break-after: page;
    }

    .print-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
  </style>
</head>
<body>
  <main class="${options.inkSaver ? 'ink-saver-mode' : ''}">
    ${processedBody}
  </main>
</body>
</html>`;
}

/**
 * Replaces matching image src attributes in HTML using a precomputed map of URL -> data URI.
 * Pure helper so offline print-document embedding can be unit-tested deterministically.
 */
export function replaceImageSrcsWithMap(
  html: string,
  srcToDataUrl: ReadonlyMap<string, string>
): string {
  if (srcToDataUrl.size === 0) return html;
  return html.replace(
    /(<img\b[^>]*?\bsrc=)(["'])([^"']+)\2/gi,
    (match, prefix: string, quote: string, rawSrc: string) => {
      const replacement = srcToDataUrl.get(rawSrc);
      if (!replacement) return match;
      return `${prefix}${quote}${replacement}${quote}`;
    }
  );
}

const PRINT_IMG_FALLBACK_SVG =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="12" fill="#FFFDF5"/><circle cx="60" cy="54" r="28" fill="#FEF3C7"/><path d="M28 84 Q48 64 64 76 T94 68 L94 96 L28 96 Z" fill="#FDE68A"/><circle cx="46" cy="46" r="8" fill="#F59E0B" opacity="0.7"/></svg>'
  );

function convertLoadedImgElementToDataUrl(img: HTMLImageElement, maxDim = 1200): string | null {
  if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return null;
  }
  try {
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    return dataUrl.startsWith('data:image/') ? dataUrl : null;
  } catch {
    return null;
  }
}

async function fetchImageUrlAsDataUrl(url: string): Promise<string | null> {
  if (!url || typeof fetch === 'undefined') return null;
  if (url.startsWith('data:image/')) return url;
  try {
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/') && blob.size < 64) return null;
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : null;
        resolve(result && result.startsWith('data:image/') ? result : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Synchronously clones a printable container and embeds every already-loaded `<img>`
 * as a self-contained `data:image/jpeg;base64,...` URI so direct printing and offline
 * HTML exports never suffer from auth-gated URLs or race conditions.
 */
export function serializeContainerWithEmbeddedImagesSync(container: HTMLElement): {
  html: string;
  unresolvedCount: number;
} {
  const clone = container.cloneNode(true) as HTMLElement;
  const liveImgs = Array.from(container.querySelectorAll('img'));
  const cloneImgs = Array.from(clone.querySelectorAll('img'));
  let unresolvedCount = 0;

  for (let i = 0; i < cloneImgs.length; i++) {
    const cloneImg = cloneImgs[i];
    const liveImg = liveImgs[i];
    cloneImg.removeAttribute('loading');
    cloneImg.removeAttribute('decoding');
    cloneImg.removeAttribute('referrerpolicy');
    cloneImg.removeAttribute('srcset');

    const rawSrc = cloneImg.getAttribute('src') || liveImg?.currentSrc || liveImg?.src || '';
    if (!rawSrc || rawSrc.startsWith('data:image/')) {
      continue;
    }

    const inlined = liveImg ? convertLoadedImgElementToDataUrl(liveImg) : null;
    if (inlined) {
      cloneImg.setAttribute('src', inlined);
    } else {
      unresolvedCount += 1;
    }
  }

  return { html: clone.innerHTML, unresolvedCount };
}

/**
 * Clones a printable container and guarantees every `<img>` inside is converted into
 * an embedded `data:` URI (via fast canvas capture for loaded images, or same-origin
 * fetch for images still loading). Any unrecoverable image falls back to a clean SVG
 * instead of a broken-image icon.
 */
export async function serializeContainerWithEmbeddedImages(
  container: HTMLElement
): Promise<string> {
  const clone = container.cloneNode(true) as HTMLElement;
  const liveImgs = Array.from(container.querySelectorAll('img'));
  const cloneImgs = Array.from(clone.querySelectorAll('img'));
  const fetchCache = new Map<string, Promise<string | null>>();

  const tasks = cloneImgs.map(async (cloneImg, idx) => {
    const liveImg = liveImgs[idx];
    cloneImg.removeAttribute('loading');
    cloneImg.removeAttribute('decoding');
    cloneImg.removeAttribute('referrerpolicy');
    cloneImg.removeAttribute('srcset');

    const rawSrc = liveImg?.currentSrc || cloneImg.getAttribute('src') || liveImg?.src || '';
    if (!rawSrc || rawSrc.startsWith('data:image/')) {
      return;
    }

    const syncDataUrl = liveImg ? convertLoadedImgElementToDataUrl(liveImg) : null;
    if (syncDataUrl) {
      cloneImg.setAttribute('src', syncDataUrl);
      return;
    }

    let pending = fetchCache.get(rawSrc);
    if (!pending) {
      pending = fetchImageUrlAsDataUrl(rawSrc);
      fetchCache.set(rawSrc, pending);
    }
    const fetchedDataUrl = await pending;
    if (fetchedDataUrl) {
      cloneImg.setAttribute('src', fetchedDataUrl);
    } else {
      cloneImg.setAttribute('src', PRINT_IMG_FALLBACK_SVG);
    }
  });

  await Promise.all(tasks);
  return clone.innerHTML;
}

async function waitForDocumentImagesReady(doc: Document, timeoutMs = 1500): Promise<void> {
  const imgs = Array.from(doc.images || []);
  if (imgs.length === 0) return;

  const waitEach = imgs.map(
    (img) =>
      new Promise<void>((resolve) => {
        if (img.complete && img.naturalWidth > 0) {
          if (typeof img.decode === 'function') {
            img.decode().then(() => resolve(), () => resolve());
          } else {
            resolve();
          }
          return;
        }
        const done = () => {
          img.removeEventListener('load', done);
          img.removeEventListener('error', done);
          resolve();
        };
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      })
  );

  await Promise.race([
    Promise.all(waitEach).then(() => undefined),
    new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}

/**
 * Triggers a client-side file download of the standalone printable HTML file.
 */
export function downloadStandalonePrintFile(filename: string, html: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function isRunningInsideIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Attempts native window.print() and detects whether a sandboxed preview iframe blocked it.
 */
export function attemptBrowserPrint(): BrowserPrintResult {
  if (typeof window === 'undefined' || typeof window.print !== 'function') {
    return 'blocked';
  }

  let beforePrintFired = false;
  const onBeforePrint = () => {
    beforePrintFired = true;
  };

  window.addEventListener('beforeprint', onBeforePrint);
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    window.print();
  } catch {
    window.removeEventListener('beforeprint', onBeforePrint);
    return 'blocked';
  }

  const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start;
  window.removeEventListener('beforeprint', onBeforePrint);

  if (beforePrintFired || elapsed >= 120) {
    return 'printed';
  }
  if (isRunningInsideIframe()) {
    return 'blocked';
  }

  return 'printed';
}

/**
 * Prints ONLY the specified printable container directly via a hidden same-origin <iframe>
 * with all images embedded as self-contained data URIs and decoded before invoking print(),
 * so the native browser Print Dialog opens with crisp illustrations and zero broken images —
 * NEVER auto-downloading an HTML file.
 */
export async function triggerDirectPrint(
  container: HTMLElement | null,
  options: {
    title: string;
    inkSaver?: boolean;
  }
): Promise<BrowserPrintResult> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 'blocked';
  }

  if (!container) {
    return attemptBrowserPrint();
  }

  const syncPass = serializeContainerWithEmbeddedImagesSync(container);
  const bodyHtml =
    syncPass.unresolvedCount > 0
      ? await serializeContainerWithEmbeddedImages(container)
      : syncPass.html;

  const cssText = collectActiveDocumentCss();
  const html = buildDirectPrintDocument({
    title: options.title,
    bodyHtml,
    cssText,
    origin: window.location.origin,
    inkSaver: options.inkSaver,
  });

  // Remove any stale hidden print iframe from an earlier print call
  const existingFrame = document.getElementById('ziqu-direct-print-frame');
  if (existingFrame && existingFrame.parentNode) {
    existingFrame.parentNode.removeChild(existingFrame);
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'ziqu-direct-print-frame';
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const frameWin = iframe.contentWindow;
  const frameDoc = iframe.contentDocument || frameWin?.document;
  if (!frameWin || !frameDoc) {
    iframe.remove();
    return attemptBrowserPrint();
  }

  try {
    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();
  } catch {
    iframe.remove();
    return attemptBrowserPrint();
  }

  // Wait for every embedded image inside the hidden iframe to decode before printing
  await waitForDocumentImagesReady(frameDoc, 1500);
  await new Promise<void>((resolve) => {
    if (typeof frameWin.requestAnimationFrame === 'function') {
      frameWin.requestAnimationFrame(() => resolve());
    } else {
      window.setTimeout(resolve, 16);
    }
  });

  let beforePrintFired = false;
  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 300);
  };

  frameWin.addEventListener('beforeprint', () => {
    beforePrintFired = true;
  });
  frameWin.addEventListener('afterprint', cleanup, { once: true });
  // Safety cleanup after 60s in case afterprint doesn't fire (e.g. mobile Safari)
  window.setTimeout(cleanup, 60000);

  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  try {
    frameWin.focus();
    frameWin.print();
  } catch {
    iframe.remove();
    return attemptBrowserPrint();
  }

  const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start;
  if (beforePrintFired || elapsed >= 120) {
    return 'printed';
  }

  // If hidden-iframe print returned immediately without firing beforeprint,
  // try top-level window.print() once (handles browsers that only print top frame).
  const topResult = attemptBrowserPrint();
  if (topResult === 'printed') {
    return 'printed';
  }

  return isRunningInsideIframe() ? 'blocked' : 'printed';
}
