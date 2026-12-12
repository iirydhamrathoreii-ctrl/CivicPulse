import { I18N } from '../data/i18n';
import type { CloudinaryConfig, Lang, PhotoStampMeta } from '../types/civic';

export interface GeoReading {
  lat: number;
  lng: number;
  acc: number;
  ts: number;
}

let geoCache: GeoReading | null = null;

export function getCachedGeo(): GeoReading | null {
  if (geoCache && Date.now() - geoCache.ts < 120000) return geoCache;
  return null;
}

export function captureGeo(timeoutMs = 2400): Promise<GeoReading | null> {
  const cached = getCachedGeo();
  if (cached) return Promise.resolve(cached);
  if (!navigator.geolocation) return Promise.resolve(null);

  return new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => {
      if (!done) {
        done = true;
        resolve(geoCache || null);
      }
    }, timeoutMs);

    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          geoCache = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            acc: Math.round(pos.coords.accuracy || 0),
            ts: Date.now(),
          };
          resolve(geoCache);
        },
        () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve(geoCache || null);
        },
        { enableHighAccuracy: true, timeout: Math.max(800, timeoutMs - 200), maximumAge: 60000 }
      );
    } catch {
      if (!done) {
        done = true;
        clearTimeout(timer);
        resolve(geoCache || null);
      }
    }
  });
}

function fitCanvasText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 4 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}

export interface StampedPhotoResult {
  dataUrl: string;
  rawGps: { lat: number; lng: number; acc: number } | null;
  meta: PhotoStampMeta;
}

export function stampPhoto(
  file: File,
  kind: 'before' | 'after',
  pubAreaLabel: string,
  wardLabel: string,
  lang: Lang
): Promise<StampedPhotoResult> {
  const dict = I18N[lang];
  return new Promise((resolve, reject) => {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      reject(new Error(dict.badImg));
      return;
    }

    const url = URL.createObjectURL(file);
    const im = new Image();
    let imgReady = false;
    let geoDone = false;
    let geoRes: GeoReading | null = null;

    function tryFinish() {
      if (!imgReady || !geoDone) return;
      const now = new Date();
      const dt = now.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const auditId = 'CP-' + ((now.getTime() >>> 0).toString(16).slice(-4).toUpperCase());
      const areaTxt = pubAreaLabel.trim() || wardLabel;
      const tag = kind === 'after' ? dict.afterLbl : dict.beforeLbl;

      const buildCanvas = (maxDim: number, qual: number): string => {
        const sc = Math.min(1, maxDim / Math.max(im.width, im.height));
        const w = Math.max(260, Math.round(im.width * sc));
        const h = Math.max(200, Math.round(im.height * (w / im.width)));
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext('2d');
        if (!ctx) return '';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(im, 0, 0, w, h);
        const barH = Math.max(42, Math.round(w * 0.11));
        const f1 = Math.max(10.5, Math.round(barH * 0.27));
        const f2 = Math.max(9.5, Math.round(barH * 0.23));
        ctx.fillStyle = 'rgba(11,23,18,0.88)';
        ctx.fillRect(0, h - barH, w, barH);
        ctx.fillStyle = kind === 'after' ? '#4fc79b' : '#f0a202';
        ctx.fillRect(0, h - barH, w, 2.5);
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${f1}px system-ui,-apple-system,sans-serif`;
        ctx.fillText(
          fitCanvasText(ctx, `📍 ${areaTxt}  •  ${tag}`, w - 20),
          10,
          h - barH + Math.round(barH * 0.33)
        );
        ctx.fillStyle = '#dbe3df';
        ctx.font = `600 ${f2}px system-ui,-apple-system,sans-serif`;
        ctx.fillText(
          fitCanvasText(ctx, `🔒 ${dict.wmGpsEnc}  |  ${dt}  |  ${auditId}`, w - 20),
          10,
          h - barH + Math.round(barH * 0.72)
        );
        return cv.toDataURL('image/jpeg', qual);
      };

      const attempts: Array<[number, number]> = [
        [720, 0.65],
        [640, 0.52],
        [540, 0.46],
        [460, 0.4],
        [380, 0.34],
        [320, 0.3],
      ];
      let dataUrl = '';
      for (const [dim, qual] of attempts) {
        dataUrl = buildCanvas(dim, qual);
        if (dataUrl.length <= 88000) break;
      }
      URL.revokeObjectURL(url);
      const rawGps =
        geoRes && typeof geoRes.lat === 'number'
          ? { lat: geoRes.lat, lng: geoRes.lng, acc: geoRes.acc }
          : null;
      resolve({
        dataUrl,
        rawGps,
        meta: { area: areaTxt, at: dt, id: auditId },
      });
    }

    im.onload = () => {
      imgReady = true;
      tryFinish();
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(dict.badImg));
    };
    im.src = url;

    captureGeo(2400).then((g) => {
      geoRes = g;
      geoDone = true;
      tryFinish();
    });
  });
}

export async function maybeUploadCloudinary(
  dataUrl: string,
  cld: CloudinaryConfig
): Promise<string> {
  if (!dataUrl || dataUrl.indexOf('data:image') !== 0) return dataUrl;
  if (!cld?.cloudName || !cld?.uploadPreset) return dataUrl;
  try {
    const fd = new FormData();
    fd.append('file', dataUrl);
    fd.append('upload_preset', cld.uploadPreset);
    const r = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cld.cloudName)}/image/upload`,
      { method: 'POST', body: fd }
    );
    if (!r.ok) return dataUrl;
    const j = (await r.json()) as { secure_url?: string };
    return j?.secure_url ? j.secure_url : dataUrl;
  } catch {
    return dataUrl;
  }
}
