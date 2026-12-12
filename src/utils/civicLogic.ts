import {
  CAT_HI,
  CATS,
  CT,
  I18N,
  IMP_HI,
  T,
  type SurveyTrackConfig,
} from '../data/i18n';
import type {
  AllocationBucket,
  CivicAnalysis,
  DecryptedLocation,
  GovtProject,
  IssuePost,
  Lang,
  MunicipalPoll,
  SlaResult,
  SurveyResponse,
  TrackKey,
} from '../types/civic';

const BAD_RE =
  /(\b(fuck|shit|bitch|asshole|bastard|dick|porn|sex|nude|slut|whore|cunt|madarchod|behenchod|bhosdike|chutiya|gandu|harami|kamina|kutta|saala|randi|launde)\b|मादरचोद|बहनचोद|भोसड़ी|चूतिया|गांडू|हरामी|रंडी|साला)/i;

const TOPIC_GUARD_RE =
  /(waste|garbage|trash|litter|compost|recycl|segregat|drain|sewer|waterlog|flood|plastic|clean|sanit|hygiene|swachh|burn|smoke|pollut|conserv|environ|tree|plant|water|rain|ewaste|e-waste|khad|kachra|naali|safaai|safai|कचरा|सफ़ाई|सफाई|स्वच्छ|खाद|कम्पोस्ट|नाली|जलभराव|प्लास्टिक|प्रदूषण|पर्यावरण|संरक्षण|रीसाइकिल|गीला|सूखा|जलाना|धुआँ|पानी|जल|पेड़|कूड़ा|कूड़ेदान|गंदगी)/i;

const STOP =
  'this that there with have from near very much been they them their what when where which while about after again also because before being between both could does done each even every just into like many more most must only other over same some such than then these those through under until were will would your road area street still since really नहीं बहुत हमारे यहाँ वहाँ हमारे पास वाला वाली वाले लिए साथ और लेकिन क्योंकि'.split(
    ' '
  );

export function hasProfanity(txt: string): boolean {
  return BAD_RE.test(String(txt || ''));
}

export function isSwachhOnTopic(txt: string): boolean {
  const clean = String(txt || '').trim();
  return clean.length > 0 && !hasProfanity(clean) && TOPIC_GUARD_RE.test(clean);
}

export function inr(n: number): string {
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

export function catLabel(c: string, lang: Lang): string {
  if (lang === 'hi') return CAT_HI[c] || c;
  for (let i = 0; i < CATS.length; i++) {
    if (CATS[i].hi === c) return CATS[i].k;
  }
  return c;
}

export function impLabel(k: string, lang: Lang): string {
  return (lang === 'hi' ? IMP_HI[k] : k) || k;
}

export function postPin(p: Pick<IssuePost, 'pin'>): string {
  return String(p.pin || '825107');
}

export function postPubArea(p: Pick<IssuePost, 'pubArea'>, lang: Lang): string {
  return String(p.pubArea || '').trim() || I18N[lang].pubFallback;
}

export function filterActivePosts(posts: IssuePost[], pin: string): IssuePost[] {
  return posts.filter((p) => !p.archived && (pin === 'ALL' || postPin(p) === pin));
}

export function filterPublicPosts(posts: IssuePost[], pin: string): IssuePost[] {
  return filterActivePosts(posts, pin).filter((p) => (p.flags || 0) < 3);
}

export function filterActiveSurveys(resp: SurveyResponse[], pin: string): SurveyResponse[] {
  return resp.filter((r) => pin === 'ALL' || String(r.pin || '825107') === pin);
}

export function filterActivePolls(polls: MunicipalPoll[], pin: string): MunicipalPoll[] {
  return polls.filter(
    (pl) => !pl.archived && (pin === 'ALL' || String(pl.pin || '825107') === pin || pl.pin === 'ALL')
  );
}

export function filterActiveProjects(projects: GovtProject[], pin: string): GovtProject[] {
  return projects.filter((pr) => !pr.archived && (pin === 'ALL' || String(pr.pin || '825107') === pin));
}

export function fmtDur(ms: number, lang: Lang): string {
  const dict = I18N[lang];
  const m = Math.floor(Math.max(0, ms) / 60000);
  if (m < 1) return dict.justNow;
  if (m < 60) return m + dict.mAgo;
  const h = Math.floor(m / 60);
  if (h < 48) return h + dict.hAgo;
  return Math.floor(h / 24) + dict.dAgo;
}

export function slaInfo(p: IssuePost, lang: Lang, nowMs = Date.now()): SlaResult {
  const dict = I18N[lang];
  if (p.st === 2) {
    const dur = p.resAt && p.resAt >= p.at ? fmtDur(p.resAt - p.at, lang) : null;
    return {
      cls: 'ok',
      txt: dur ? dict.slaRes.replace('{t}', dur) : dict.slaDone,
      breach: false,
      hrs: 0,
    };
  }
  const ms = Math.max(0, nowMs - p.at);
  const hrs = ms / 3600000;
  if (hrs >= 48) {
    return {
      cls: 'breach',
      txt: `${dict.slaBreach} (${Math.floor(hrs)}${dict.hAgo})`,
      breach: true,
      hrs,
    };
  }
  return {
    cls: '',
    txt: dict.slaActive.replace('{t}', fmtDur(ms, lang)),
    breach: false,
    hrs,
  };
}

export function priorityIndex(p: IssuePost, nowMs = Date.now()): number {
  if (p.st === 2) return -1;
  const hrs = Math.max(0, (nowMs - p.at) / 3600000);
  return Math.round(p.v * 10 + Math.min(48, hrs) * 0.5 + (hrs >= 48 ? 20 : 0) + (p.img ? 2 : 0));
}

export function sortByPriority(posts: IssuePost[], nowMs = Date.now()): IssuePost[] {
  return posts.slice().sort((a, b) => {
    if ((a.st === 2) !== (b.st === 2)) return (a.st === 2 ? 1 : 0) - (b.st === 2 ? 1 : 0);
    if (a.st === 2) return (b.resAt || b.at) - (a.resAt || a.at) || b.v - a.v;
    return priorityIndex(b, nowMs) - priorityIndex(a, nowMs) || b.v - a.v || a.at - b.at;
  });
}

export function mapUrlFor(
  dec: DecryptedLocation | null | undefined,
  p: IssuePost,
  wardLabel: string,
  lang: Lang
): string {
  if (dec && typeof dec.lat === 'number' && typeof dec.lng === 'number' && isFinite(dec.lat) && isFinite(dec.lng)) {
    return `https://maps.google.com/?q=${dec.lat.toFixed(6)},${dec.lng.toFixed(6)}`;
  }
  if (dec && dec.lm) {
    return `https://maps.google.com/?q=${encodeURIComponent(`${dec.lm}, ${postPubArea(p, lang)}, ${wardLabel}`)}`;
  }
  return '';
}

export function fmtLatLng(lat: number | null | undefined, lng: number | null | undefined, lang: Lang): string {
  if (typeof lat !== 'number' || typeof lng !== 'number' || !isFinite(lat) || !isFinite(lng)) {
    return I18N[lang].noGps;
  }
  return `${Math.abs(lat).toFixed(5)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(5)}°${lng >= 0 ? 'E' : 'W'}`;
}

export function followUpQuestion(
  t: SurveyTrackConfig,
  answers: number[],
  lang: Lang
): { q: string; o: string[]; why: string } {
  const dict = I18N[lang];
  let mx = 0;
  let qi = 0;
  answers.forEach((v, i) => {
    if (v > mx) {
      mx = v;
      qi = i;
    }
  });
  if (mx === 0) {
    return { q: t.ok.q[lang], o: t.ok.o[lang], why: dict.fuPos };
  }
  const x = t.qs[qi];
  return {
    q: x.fu.q[lang],
    o: x.fu.o[lang],
    why: dict.fuNeg.replace('{o}', x.o[lang][answers[qi]]),
  };
}

export function analyzeCivicData(
  posts: IssuePost[],
  surveys: SurveyResponse[],
  pin: string,
  lang: Lang,
  nowMs = Date.now()
): CivicAnalysis {
  const dict = I18N[lang];
  const P = filterPublicPosts(posts, pin);
  const R = filterActiveSurveys(surveys, pin);
  const open = P.filter((p) => p.st !== 2);
  const res = P.length - open.length;
  const breaches = open.filter((p) => (nowMs - p.at) / 3600000 >= 48).length;
  const photos = P.filter((p) => Boolean(p.img)).length;
  const verified = P.filter((p) => Boolean(p.img && p.imgAfter)).length;

  const A: Record<TrackKey, AllocationBucket> = {
    pickup: { k: 'pickup', votes: 0, posts: 0, open: 0, breaches: 0, pi: 0, resp: 0, sev: 0, wt: 0, pct: 0 },
    bins: { k: 'bins', votes: 0, posts: 0, open: 0, breaches: 0, pi: 0, resp: 0, sev: 0, wt: 0, pct: 0 },
    drains: { k: 'drains', votes: 0, posts: 0, open: 0, breaches: 0, pi: 0, resp: 0, sev: 0, wt: 0, pct: 0 },
    seg: { k: 'seg', votes: 0, posts: 0, open: 0, breaches: 0, pi: 0, resp: 0, sev: 0, wt: 0, pct: 0 },
  };

  P.forEach((p) => {
    const key: TrackKey = CT[p.c] || 'bins';
    const a = A[key];
    a.posts++;
    if (p.st !== 2) {
      a.open++;
      a.votes += p.v;
      a.pi += priorityIndex(p, nowMs);
      if ((nowMs - p.at) / 3600000 >= 48) a.breaches++;
    }
  });

  R.forEach((r) => {
    const a = A[r.t];
    if (a) {
      a.resp++;
      a.sev += r.sev;
    }
  });

  const alloc = (Object.keys(A) as TrackKey[])
    .map((k) => {
      const a = A[k];
      a.wt = a.votes * 10 + a.sev * 28 + a.breaches * 18 + a.open * 5 + a.resp * 4;
      return a;
    })
    .filter((a) => a.wt > 0 || a.posts > 0 || a.resp > 0);

  const totWt = alloc.reduce((s, a) => s + a.wt, 0) || 1;
  alloc.forEach((a) => {
    a.pct = Math.round((a.wt / totWt) * 100);
  });
  if (alloc.length) {
    const diff = 100 - alloc.reduce((s, a) => s + a.pct, 0);
    alloc.sort((a, b) => b.wt - a.wt);
    alloc[0].pct += diff;
  }

  const ranked = alloc
    .slice()
    .sort((a, b) => b.pi - a.pi || b.votes - a.votes || b.sev - a.sev || b.posts - a.posts);

  const sevAvg = R.length ? R.reduce((s, r) => s + r.sev, 0) / R.length : 0;
  const openVotes = open.reduce((s, p) => s + p.v, 0);
  const wS = R.length ? 0.35 : 0;
  const wP = P.length ? 0.65 : 0;
  let score = 0;
  if (wS + wP > 0) {
    const postUrg = P.length
      ? 0.32 * Math.min(1, openVotes / 35) +
        0.15 * Math.min(1, open.length / 10) +
        0.1 * Math.min(1, breaches / 4) +
        0.08 * (1 - res / P.length)
      : 0;
    score = Math.min(100, Math.round((100 * (wS * sevAvg + postUrg)) / (wS + wP)));
  }

  const bands = dict.bands;
  const band = score < 25 ? bands[0] : score < 50 ? bands[1] : score < 75 ? bands[2] : bands[3];

  const locs: Record<string, { n: string; c: number; v: number; pi: number }> = {};
  const words: Record<string, number> = {};
  const faCounts: Record<string, number> = {};

  P.forEach((p) => {
    const area = postPubArea(p, lang);
    const l = area.toLowerCase().replace(/\s+/g, ' ');
    if (l) {
      locs[l] = locs[l] || { n: area, c: 0, v: 0, pi: 0 };
      locs[l].c++;
      locs[l].v += p.v;
      locs[l].pi += Math.max(0, priorityIndex(p, nowMs));
    }
    const seen: Record<string, 1> = {};
    (p.t.toLowerCase().match(/[a-z]{4,}|[\u0900-\u097F]{3,}/g) || []).forEach((w) => {
      if (STOP.indexOf(w) < 0 && !seen[w]) {
        seen[w] = 1;
        words[w] = (words[w] || 0) + 1;
      }
    });
  });

  R.forEach((r) => {
    if (r.fa) faCounts[r.fa] = (faCounts[r.fa] || 0) + 1;
  });

  const locL = Object.keys(locs)
    .map((k) => locs[k])
    .sort((a, b) => b.c - a.c || b.pi - a.pi || b.v - a.v)
    .slice(0, 4);

  const wordL = Object.keys(words)
    .filter((w) => words[w] >= 2)
    .sort((a, b) => words[b] - words[a])
    .slice(0, 6)
    .map((w) => ({ w, c: words[w] }));

  const srvSignals = Object.keys(faCounts)
    .sort((a, b) => faCounts[b] - faCounts[a])
    .slice(0, 4)
    .map((k) => ({ w: k, c: faCounts[k] }));

  const N = R.length + P.length;
  return {
    P,
    R,
    open,
    res,
    breaches,
    photos,
    verified,
    alloc,
    ranked: ranked.slice(0, 3),
    score,
    band,
    locL,
    wordL,
    srvSignals,
    N,
    saveRs: N * 350,
    saveHr: (N * 14) / 60,
    proj: 1000 * 350,
    projHr: (1000 * 14) / 60,
  };
}

export function buildOfficialBrief(
  a: CivicAnalysis,
  wardLabel: string,
  lang: Lang,
  isOfficialUnlocked: boolean,
  decCache: Record<string, DecryptedLocation>
): string {
  const d = new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const lines = [
    lang === 'hi' ? 'आधिकारिक वार्ड ब्रीफ़ — CivicPulse' : 'OFFICIAL MUNICIPAL BRIEF — CivicPulse',
    (lang === 'hi' ? 'क्षेत्र: ' : 'Jurisdiction: ') + wardLabel,
    (lang === 'hi' ? 'दिनांक: ' : 'Date: ') + d,
    '',
    (lang === 'hi' ? 'तात्कालिकता स्कोर: ' : 'Ward Urgency Score: ') + `${a.score}/100 (${a.band})`,
    (lang === 'hi' ? 'शिकायतें: ' : 'Reports: ') +
      `${a.P.length} (${a.res} resolved, ${a.open.length} open, ${a.breaches} SLA >48h)`,
    (lang === 'hi' ? 'बेसलाइन सर्वे बचत (₹350/घर): ' : 'Baseline Survey Savings (₹350/hh): ') +
      `${inr(a.saveRs)} (${a.N} inputs)`,
  ];

  if (isOfficialUnlocked) {
    lines.push(
      '',
      lang === 'hi' ? 'प्राथमिक टिकट व डिक्रिप्टेड स्थान:' : 'PRIORITY TICKETS & DECRYPTED LOCATIONS:'
    );
    sortByPriority(a.P)
      .filter((p) => p.st !== 2)
      .slice(0, 8)
      .forEach((p) => {
        const dc = decCache[p.id];
        const mu = mapUrlFor(dc, p, wardLabel, lang);
        const props = (p.comments || [])
          .filter((c) => !c.archived && (c.flags || 0) < 3)
          .slice(0, 2)
          .map((c) => `${c.fix} / ${c.prev}`)
          .join(' | ');
        lines.push(
          `- ${p.ticketId} [${p.v}▲] ${catLabel(p.c, lang)} @ ${postPubArea(p, lang)} | ${dc?.lm || '—'}${
            mu ? ` | ${mu}` : ''
          }${props ? ` | Citizen Proposal: ${props}` : ''}`
        );
      });
  }

  lines.push('', 'CivicPulse — Built by Rydham Rathore');
  return lines.join('\n');
}

export function csvSafe(v: string | number | null | undefined): string {
  let s = String(v === undefined || v === null ? '' : v).replace(/\r?\n/g, ' ');
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

export function buildCsvReport(
  a: CivicAnalysis,
  lang: Lang,
  decCache: Record<string, DecryptedLocation>,
  wardLabel: string,
  nowMs = Date.now()
): string {
  const stn = I18N[lang].stn;
  const rows: string[] = [
    [
      'Ticket ID',
      'PIN',
      'Status',
      'Category',
      'Public Area',
      'Decrypted Landmark',
      'Lat',
      'Lng',
      'Google Maps Link',
      'Upvotes',
      'SLA Hours',
      'Dispatched',
      'Description',
      'Citizen Proposals',
    ]
      .map(csvSafe)
      .join(','),
  ];

  sortByPriority(a.P, nowMs).forEach((p) => {
    const dc = decCache[p.id];
    const mu = mapUrlFor(dc, p, wardLabel, lang);
    const slaH = p.st === 2 ? 0 : Math.round((nowMs - p.at) / 3600000);
    const props = (p.comments || [])
      .filter((c) => !c.archived && (c.flags || 0) < 3)
      .map((c) => `[${c.imp}] ${c.fix} / ${c.prev}`)
      .join(' | ');
    rows.push(
      [
        p.ticketId,
        postPin(p),
        stn[p.st],
        catLabel(p.c, lang),
        postPubArea(p, lang),
        dc?.lm || '',
        typeof dc?.lat === 'number' ? dc.lat.toFixed(6) : '',
        typeof dc?.lng === 'number' ? dc.lng.toFixed(6) : '',
        mu,
        p.v,
        slaH,
        p.dispatchedAt ? new Date(p.dispatchedAt).toISOString() : '',
        p.t,
        props,
      ]
        .map(csvSafe)
        .join(',')
    );
  });

  rows.push(
    '',
    ['Survey Topic', 'PIN', 'Severity (0-1)', 'Follow-up Question', 'Follow-up Answer', 'Date']
      .map(csvSafe)
      .join(',')
  );

  a.R.forEach((r) => {
    rows.push(
      [
        T[r.t] ? T[r.t].n.en : r.t,
        r.pin || '825107',
        r.sev.toFixed(2),
        r.fq,
        r.fa,
        new Date(r.at).toISOString(),
      ]
        .map(csvSafe)
        .join(',')
    );
  });

  return '\uFEFF' + rows.join('\r\n');
}

export function waLink(p: IssuePost, lang: Lang, shareUrl: string): string {
  const dict = I18N[lang];
  const m = `${dict.waPre}${p.ticketId} (${catLabel(p.c, lang)} · ${postPubArea(p, lang)}): “${p.t}”${dict.waVote}${shareUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(m)}`;
}

export type SortMode = 'priority' | 'votes' | 'newest';

export function filterAndSortIssues(
  posts: IssuePost[],
  opts: {
    status: 'all' | number;
    query: string;
    sort: SortMode;
    lang: Lang;
    nowMs?: number;
  }
): IssuePost[] {
  const now = opts.nowMs ?? Date.now();
  const q = opts.query.trim().toLowerCase();

  const matching = posts.filter((p) => {
    if (opts.status !== 'all' && p.st !== opts.status) return false;
    if (!q) return true;
    const hay = `${p.ticketId} ${p.c} ${catLabel(p.c, opts.lang)} ${postPubArea(p, opts.lang)} ${postPin(p)} ${p.t}`.toLowerCase();
    return hay.includes(q);
  });

  if (opts.sort === 'votes') {
    return matching.slice().sort((a, b) => b.v - a.v || b.at - a.at);
  }
  if (opts.sort === 'newest') {
    return matching.slice().sort((a, b) => b.at - a.at);
  }
  return sortByPriority(matching, now);
}

