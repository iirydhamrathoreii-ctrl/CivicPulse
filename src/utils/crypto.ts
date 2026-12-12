import type { EncryptedBlob } from '../types/civic';
import { FIREBASE_DB_URL } from './firebaseApi';

let cachedAuthorHash = '';
let cachedPublicKey: CryptoKey | null | undefined = undefined;

function b64e(buf: ArrayBuffer): string {
  const u = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
}

async function getOfficialPublicKey(): Promise<CryptoKey | null> {
  if (cachedPublicKey !== undefined) return cachedPublicKey;
  try {
    const r = await fetch(`${FIREBASE_DB_URL}/config/publicKey.json`);
    if (!r.ok) {
      cachedPublicKey = null;
      return null;
    }
    const jwk = (await r.json()) as JsonWebKey | null;
    if (!jwk || jwk.kty !== 'RSA') {
      cachedPublicKey = null;
      return null;
    }
    cachedPublicKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSA-OAEP', hash: 'SHA-256' },
      false,
      ['encrypt']
    );
    return cachedPublicKey;
  } catch {
    cachedPublicKey = null;
    return null;
  }
}

export async function sealObj(obj: unknown): Promise<EncryptedBlob> {
  if (!window.crypto || !crypto.subtle) throw new Error('no-crypto');

  const dek = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const pt = new TextEncoder().encode(JSON.stringify(obj));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, dek, pt);
  const rawDek = await crypto.subtle.exportKey('raw', dek);

  const pubKey = await getOfficialPublicKey();
  if (pubKey) {
    const wrapped = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pubKey, rawDek);
    return {
      v: 2,
      iv: b64e(iv.buffer),
      ct: b64e(ct),
      wk: b64e(wrapped),
    };
  }

  // Fallback before first admin sign-in initializes /config/publicKey.json:
  // Write-only dropbox key stored under /adminVault/issueKeys (readable only when auth != null)
  const dropRes = await fetch(`${FIREBASE_DB_URL}/adminVault/issueKeys.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: b64e(rawDek), at: Date.now() }),
  });
  if (!dropRes.ok) throw new Error('vault-write-failed');
  const dropData = (await dropRes.json()) as { name?: string };
  return {
    v: 1,
    iv: b64e(iv.buffer),
    ct: b64e(ct),
    keyRef: dropData?.name || '',
  };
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