import type {
  CloudinaryConfig,
  EncryptedBlob,
  GovtProject,
  IssuePost,
  MunicipalPoll,
  PhotoStampMeta,
  SolutionComment,
  SurveyResponse,
  TrackKey,
} from '../types/civic';

export const FIREBASE_DB_URL =
  'https://civicpulse-26cae-default-rtdb.asia-southeast1.firebasedatabase.app';

export async function fbReq<T = unknown>(
  path: string,
  method = 'GET',
  body?: unknown
): Promise<T> {
  const opts: RequestInit = { method };
  if (body !== undefined) {
    opts.headers = { 'Content-Type': 'application/json' };
    opts.body = JSON.stringify(body);
  }
  const r = await fetch(FIREBASE_DB_URL + path, opts);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()) as T;
}

function parseComments(obj: Record<string, unknown> | undefined | null): SolutionComment[] {
  if (!obj || typeof obj !== 'object') return [];
  return Object.keys(obj)
    .map((k) => {
      const c = obj[k] as Record<string, unknown> | null;
      if (!c || typeof c !== 'object') return null;
      return {
        id: k,
        imp: String(c.imp || 'Health/Smoke'),
        fix: String(c.fix || ''),
        prev: String(c.prev || ''),
        flags: Number(c.flags) || 0,
        archived: Boolean(c.archived),
        at: Number(c.at) || Date.now(),
      };
    })
    .filter((x): x is SolutionComment => Boolean(x));
}

export function parseIssuesMap(obj: Record<string, unknown> | null | undefined): IssuePost[] {
  if (!obj || typeof obj !== 'object') return [];
  const pinCounters: Record<string, number> = {};
  return Object.keys(obj)
    .map((k): IssuePost | null => {
      const x = obj[k] as Record<string, unknown> | null;
      if (!x || typeof x !== 'object') return null;
      const pin = String(x.pin || '825107');
      pinCounters[pin] = (pinCounters[pin] || 0) + 1;
      const defTkt = `#CP-${pin}-${String(pinCounters[pin]).padStart(3, '0')}`;
      return {
        id: k,
        ticketId: String(x.ticketId || defTkt),
        pin,
        c: String(x.c || 'Missed pickup'),
        pubArea: String(x.pubArea || x.loc || ''),
        encLoc: (x.encLoc as EncryptedBlob | null) || null,
        encPhotoGps: (x.encPhotoGps as EncryptedBlob | null) || null,
        encAfterGps: (x.encAfterGps as EncryptedBlob | null) || null,
        authorHash: String(x.authorHash || ''),
        archived: Boolean(x.archived),
        archivedAt: x.archivedAt ? Number(x.archivedAt) : undefined,
        flags: Number(x.flags) || 0,
        volCount: Number(x.volCount) || 0,
        dispatchedAt: x.dispatchedAt ? Number(x.dispatchedAt) : null,
        comments: parseComments(x.comments as Record<string, unknown> | undefined),
        t: String(x.t || ''),
        v: Math.max(0, Number(x.v) || 0),
        at: Number(x.at) || Date.now(),
        st: Number(x.st) || 0,
        resAt: x.resAt ? Number(x.resAt) : null,
        img: (x.img as string | null) || null,
        geo: (x.geo as PhotoStampMeta | null) || null,
        imgAfter: (x.imgAfter as string | null) || null,
        geoAfter: (x.geoAfter as PhotoStampMeta | null) || null,
      };
    })
    .filter((x): x is IssuePost => x !== null);
}

export function parseSurveysMap(obj: Record<string, unknown> | null | undefined): SurveyResponse[] {
  if (!obj || typeof obj !== 'object') return [];
  return Object.keys(obj)
    .map((k) => {
      const x = obj[k] as Record<string, unknown> | null;
      if (!x || typeof x !== 'object') return null;
      return {
        id: k,
        pin: String(x.pin || '825107'),
        t: String(x.t || 'pickup') as TrackKey,
        a: Array.isArray(x.a) ? (x.a as number[]) : [],
        fq: String(x.fq || ''),
        fa: String(x.fa || ''),
        sev: Number(x.sev) || 0,
        at: Number(x.at) || Date.now(),
      };
    })
    .filter((x): x is SurveyResponse => Boolean(x));
}

export function parsePollsMap(obj: Record<string, unknown> | null | undefined): MunicipalPoll[] {
  if (!obj || typeof obj !== 'object') return [];
  return Object.keys(obj)
    .map((k) => {
      const x = obj[k] as Record<string, unknown> | null;
      if (!x || typeof x !== 'object') return null;
      return {
        id: k,
        pin: String(x.pin || '825107'),
        q: String(x.q || ''),
        opts: Array.isArray(x.opts) ? x.opts.map(String) : [],
        votes: Array.isArray(x.votes) ? x.votes.map((n) => Number(n) || 0) : [],
        archived: Boolean(x.archived),
        at: Number(x.at) || Date.now(),
      };
    })
    .filter((x): x is MunicipalPoll => Boolean(x));
}

export function parseProjectsMap(obj: Record<string, unknown> | null | undefined): GovtProject[] {
  if (!obj || typeof obj !== 'object') return [];
  return Object.keys(obj)
    .map((k): GovtProject | null => {
      const x = obj[k] as Record<string, unknown> | null;
      if (!x || typeof x !== 'object') return null;
      return {
        id: k,
        pin: String(x.pin || '825107'),
        ticketId: String(x.ticketId || ''),
        title: String(x.title || ''),
        stage: Number(x.stage) || 0,
        targetDate: String(x.targetDate || ''),
        issueId: (x.issueId as string | null) || null,
        archived: Boolean(x.archived),
        at: Number(x.at) || Date.now(),
      };
    })
    .filter((x): x is GovtProject => x !== null);
}

export function parseCloudinaryConfig(
  obj: Record<string, unknown> | null | undefined
): CloudinaryConfig {
  if (!obj || typeof obj !== 'object') return { cloudName: '', uploadPreset: '' };
  return {
    cloudName: String(obj.cloudName || ''),
    uploadPreset: String(obj.uploadPreset || ''),
  };
}
