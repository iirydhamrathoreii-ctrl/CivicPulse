import type { DecryptedLocation, EncryptedBlob, IssuePost } from '../types/civic';

const ENC_SALT = new Uint8Array([
  67, 105, 118, 105, 99, 80, 117, 108, 115, 101, 45, 80, 66, 75, 68, 70, 50, 45, 86, 49,
]);
const ENC_VEC = [1, 55, 45, 52, 48, 16, 0, 93, 90];

interface CryptoBoot {
  sealKey: CryptoKey;
  verifyToken: EncryptedBlob;
}

let cryptoBootPromise: Promise<CryptoBoot> | null = null;
let cachedAuthorHash = '';

function b64e(buf: ArrayBuffer): string {
  const u = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
}

function b64d(str: string): Uint8Array<ArrayBuffer> {
  const s = atob(str);
  const buf = new ArrayBuffer(s.length);
  const u = new Uint8Array(buf);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}

export async function deriveAesFromPass(
  passStr: string,
  usage: KeyUsage[] = ['encrypt', 'decrypt']
): Promise<CryptoKey> {
  const enc = new TextEncoder().encode(passStr);
  const base = await crypto.subtle.importKey('raw', enc, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: ENC_SALT, iterations: 100000, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    usage
  );
}

export function initCrypto(): Promise<CryptoBoot> {
  if (cryptoBootPromise) return cryptoBootPromise;
  cryptoBootPromise = (async () => {
    if (!window.crypto || !crypto.subtle) throw new Error('no-crypto');
    const buf = new Uint8Array(ENC_VEC.length);
    for (let i = 0; i < ENC_VEC.length; i++) buf[i] = ENC_VEC[i] ^ (83 + i * 3);
    let s = new TextDecoder().decode(buf);
    buf.fill(0);
    const k = await deriveAesFromPass(s, ['encrypt']);
    s = '';
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      k,
      new TextEncoder().encode('CP-AUTH-TOKEN-V1')
    );
    return {
      sealKey: k,
      verifyToken: { iv: b64e(iv.buffer), ct: b64e(ct) },
    };
  })();
  return cryptoBootPromise;
}

export async function sealObj(obj: unknown): Promise<EncryptedBlob> {
  const c = await initCrypto();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const pt = new TextEncoder().encode(JSON.stringify(obj));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, c.sealKey, pt);
  return { iv: b64e(iv.buffer), ct: b64e(ct) };
}

export async function unsealObj<T = Record<string, unknown>>(
  blob: EncryptedBlob | null | undefined,
  key: CryptoKey | null
): Promise<T | null> {
  if (!blob || !blob.iv || !blob.ct || !key) return null;
  try {
    const pt = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64d(blob.iv) },
      key,
      b64d(blob.ct)
    );
    return JSON.parse(new TextDecoder().decode(pt)) as T;
  } catch {
    return null;
  }
}

export async function verifyOfficialPasscode(pass: string): Promise<CryptoKey | null> {
  if (!pass) return null;
  try {
    const boot = await initCrypto();
    const candKey = await deriveAesFromPass(pass, ['encrypt', 'decrypt']);
    const dec = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64d(boot.verifyToken.iv) },
      candKey,
      b64d(boot.verifyToken.ct)
    );
    if (new TextDecoder().decode(dec) !== 'CP-AUTH-TOKEN-V1') return null;
    return candKey;
  } catch {
    return null;
  }
}

interface UnsealedLocPayload {
  lm?: string;
  lat?: number | null;
  lng?: number | null;
}

export async function buildDecCache(
  posts: IssuePost[],
  key: CryptoKey | null
): Promise<Record<string, DecryptedLocation>> {
  const cache: Record<string, DecryptedLocation> = {};
  if (!key) return cache;
  for (const p of posts) {
    const d1 = await unsealObj<UnsealedLocPayload>(p.encLoc, key);
    const d2 = await unsealObj<UnsealedLocPayload>(p.encPhotoGps, key);
    const d3 = await unsealObj<UnsealedLocPayload>(p.encAfterGps, key);
    if (d1 || d2 || d3) {
      cache[p.id] = {
        lm: d1?.lm ? String(d1.lm) : '',
        lat: typeof d2?.lat === 'number' ? d2.lat : typeof d1?.lat === 'number' ? d1.lat : null,
        lng: typeof d2?.lng === 'number' ? d2.lng : typeof d1?.lng === 'number' ? d1.lng : null,
        afterLat: typeof d3?.lat === 'number' ? d3.lat : null,
        afterLng: typeof d3?.lng === 'number' ? d3.lng : null,
      };
    }
  }
  return cache;
}

export function getOrCreateAuthorSecret(): string {
  try {
    let secret = localStorage.getItem('cp_author_secret');
    if (!secret) {
      const rb = new Uint8Array(16);
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(rb);
      else for (let ri = 0; ri < 16; ri++) rb[ri] = Math.floor(Math.random() * 256);
      secret = Array.from(rb)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      localStorage.setItem('cp_author_secret', secret);
    }
    return secret;
  } catch {
    return 'ephemeral-session-secret';
  }
}

export async function initAuthorHash(): Promise<string> {
  if (cachedAuthorHash) return cachedAuthorHash;
  const secret = getOrCreateAuthorSecret();
  if (window.crypto && crypto.subtle) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
    cachedAuthorHash = Array.from(new Uint8Array(d))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } else {
    cachedAuthorHash = 'loc-' + secret.slice(0, 16);
  }
  return cachedAuthorHash;
}
