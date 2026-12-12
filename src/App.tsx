import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Lightbulb, MessageSquare } from 'lucide-react';
import { CivicFeedTab } from './components/CivicFeedTab';
import { ExecSummaryTab } from './components/ExecSummaryTab';
import { HeaderBar } from './components/HeaderBar';
import { LightboxModal } from './components/LightboxModal';
import { SurveySwachhTab } from './components/SurveySwachhTab';
import { I18N, PINS } from './data/i18n';
import type {
  CloudinaryConfig,
  GovtProject,
  IssuePost,
  Lang,
  MunicipalPoll,
  PhotoStampMeta,
  SurveyResponse,
  TabKey,
  TrackKey,
} from './types/civic';
import {
  filterActivePolls,
  filterActiveProjects,
  filterActiveSurveys,
  filterPublicPosts,
  postPin,
} from './utils/civicLogic';
import { initAuthorHash, sealObj } from './utils/crypto';
import {
  fbReq,
  FIREBASE_DB_URL,
  parseCloudinaryConfig,
  parseIssuesMap,
  parsePollsMap,
  parseProjectsMap,
  parseSurveysMap,
} from './utils/firebaseApi';
import { captureGeo, maybeUploadCloudinary } from './utils/photoStamp';

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('cp_theme');
      if (saved === 'light' || saved === 'dark') return saved;
      if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {
      // ignore storage access issues
    }
    return 'light';
  });
  const [activeTab, setActiveTab] = useState<TabKey>('tabFeed');
  const [pin, setPin] = useState('825107');
  const [pinLabelEn, setPinLabelEn] = useState(
    '825107 · Ward 04, Isri Bazar, Giridih, Jharkhand'
  );
  const [pinLabelHi, setPinLabelHi] = useState(
    '825107 · वार्ड 04, इसरी बाज़ार, गिरिडीह, झारखंड'
  );

  const [posts, setPosts] = useState<IssuePost[]>([]);
  const [surveys, setSurveys] = useState<SurveyResponse[]>([]);
  const [polls, setPolls] = useState<MunicipalPoll[]>([]);
  const [projects, setProjects] = useState<GovtProject[]>([]);
  const [cloudinary, setCloudinary] = useState<CloudinaryConfig>({
    cloudName: '',
    uploadPreset: '',
  });

  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [cloudState, setCloudState] = useState<'live' | 'sync' | 'err'>('sync');
  const [myAuthorHash, setMyAuthorHash] = useState('');
  const [votedMap, setVotedMap] = useState<Record<string, 1>>({});
  const [myPostsMap, setMyPostsMap] = useState<Record<string, 1>>({});
  const [mySurveysCount, setMySurveysCount] = useState(0);
  const [pollVotesLocal, setPollVotesLocal] = useState<Record<string, number>>(() =>
    readLocalJson<Record<string, number>>('cp_poll_votes', {})
  );
  const [flagLocal, setFlagLocal] = useState<Record<string, 1>>(() =>
    readLocalJson<Record<string, 1>>('cp_flagged', {})
  );
  const [volLocal, setVolLocal] = useState<Record<string, 1>>(() =>
    readLocalJson<Record<string, 1>>('cp_vol', {})
  );

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string; cap: string } | null>(null);

  const syncInFlightRef = useRef(false);
  const lastSigsRef = useRef({ i: '', s: '', p: '', j: '', c: '' });

  const dict = I18N[lang];
  const wardLabel = lang === 'hi' ? pinLabelHi : pinLabelEn;
  const shareUrl =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
      ? window.location.href.split('#')[0]
      : FIREBASE_DB_URL;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
    }, 2600);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('cp_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const syncFromCloud = useCallback(async (initial = false) => {
    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    if (initial) setCloudState('sync');
    try {
      const aHash = await initAuthorHash();
      setMyAuthorHash(aHash);

      const [resIssues, resSurveys, resPolls, resProjects, resCld] = await Promise.all([
        fbReq<Record<string, unknown> | null>('/issues.json'),
        fbReq<Record<string, unknown> | null>('/surveys.json'),
        fbReq<Record<string, unknown> | null>('/polls.json'),
        fbReq<Record<string, unknown> | null>('/projects.json'),
        fbReq<Record<string, unknown> | null>('/config/cloudinary.json').catch(() => null),
      ]);

      const sigs = {
        i: JSON.stringify(resIssues || {}),
        s: JSON.stringify(resSurveys || {}),
        p: JSON.stringify(resPolls || {}),
        j: JSON.stringify(resProjects || {}),
        c: JSON.stringify(resCld || {}),
      };

      setCloudLoaded(true);
      setCloudState('live');

      if (sigs.c !== lastSigsRef.current.c) {
        lastSigsRef.current.c = sigs.c;
        setCloudinary(parseCloudinaryConfig(resCld));
      }

      if (sigs.i !== lastSigsRef.current.i) {
        lastSigsRef.current.i = sigs.i;
        const parsed = parseIssuesMap(resIssues);
        setPosts(parsed);
        const mine: Record<string, 1> = {};
        parsed.forEach((p) => {
          if (p.authorHash && p.authorHash === aHash) mine[p.id] = 1;
        });
        setMyPostsMap((prev) => ({ ...prev, ...mine }));
      }

      if (sigs.s !== lastSigsRef.current.s) {
        lastSigsRef.current.s = sigs.s;
        setSurveys(parseSurveysMap(resSurveys));
      }

      if (sigs.p !== lastSigsRef.current.p) {
        lastSigsRef.current.p = sigs.p;
        setPolls(parsePollsMap(resPolls));
      }

      if (sigs.j !== lastSigsRef.current.j) {
        lastSigsRef.current.j = sigs.j;
        setProjects(parseProjectsMap(resProjects));
      }
    } catch {
      setCloudLoaded(true);
      setCloudState('err');
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    void syncFromCloud(true);
    const pollTimer = window.setInterval(() => {
      if (!document.hidden) void syncFromCloud(false);
    }, 5000);
    const onVis = () => {
      if (!document.hidden) void syncFromCloud(false);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [syncFromCloud]);

  const publicPostsList = useMemo(() => filterPublicPosts(posts, pin), [posts, pin]);
  const activeSurveysList = useMemo(() => filterActiveSurveys(surveys, pin), [surveys, pin]);
  const activePollsList = useMemo(() => filterActivePolls(polls, pin), [polls, pin]);
  const activeProjectsList = useMemo(() => filterActiveProjects(projects, pin), [projects, pin]);

  const handleCreatePost = async (payload: {
    cat: string;
    pubArea: string;
    secLm: string;
    text: string;
    img: string | null;
    geoMeta: PhotoStampMeta | null;
    rawGps: { lat: number; lng: number; acc: number } | null;
  }): Promise<boolean> => {
    setCloudState('sync');
    try {
      const aHash = await initAuthorHash();
      let gps = payload.rawGps;
      if (!gps) {
        const reading = await captureGeo(1400);
        gps = reading ? { lat: reading.lat, lng: reading.lng, acc: reading.acc } : null;
      }
      const usePin = pin === 'ALL' ? '825107' : pin;
      const pinCount = posts.filter((x) => postPin(x) === usePin).length + 1;
      const ticketId = `#CP-${usePin}-${String(pinCount).padStart(3, '0')}`;
      const encLoc = await sealObj({
        lm: payload.secLm,
        lat: gps ? gps.lat : null,
        lng: gps ? gps.lng : null,
        acc: gps ? gps.acc : null,
      });

      const body: Record<string, unknown> = {
        ticketId,
        pin: usePin,
        c: payload.cat,
        pubArea: payload.pubArea,
        encLoc,
        authorHash: aHash,
        archived: false,
        flags: 0,
        volCount: 0,
        comments: [],
        t: payload.text,
        v: 1,
        at: Date.now(),
        st: 0,
      };
      if (payload.img) {
        body.img = await maybeUploadCloudinary(payload.img, cloudinary);
        if (payload.geoMeta) body.geo = payload.geoMeta;
      }

      const postRes = await fbReq<{ name?: string }>('/issues.json', 'POST', body);
      const fbKey = postRes?.name || String(Date.now());
      const newPost: IssuePost = {
        id: fbKey,
        ticketId,
        pin: usePin,
        c: payload.cat,
        pubArea: payload.pubArea,
        encLoc,
        authorHash: aHash,
        archived: false,
        flags: 0,
        volCount: 0,
        comments: [],
        t: payload.text,
        v: 1,
        at: body.at as number,
        st: 0,
        img: (body.img as string | undefined) || null,
        geo: payload.geoMeta || null,
      };

      setPosts((prev) => [...prev, newPost]);
      setMyPostsMap((prev) => ({ ...prev, [fbKey]: 1 }));
      setVotedMap((prev) => ({ ...prev, [fbKey]: 1 }));
      setCloudState('live');
      showToast(dict.posted);
      void syncFromCloud(false);
      return true;
    } catch (err) {
      setCloudState('err');
      showToast(err instanceof Error && err.message === 'no-crypto' ? dict.cryptoErr : dict.cloudErrMsg);
      return false;
    }
  };

  const handleToggleVote = async (p: IssuePost) => {
    const delta = votedMap[p.id] ? -1 : 1;
    setVotedMap((prev) => {
      const next = { ...prev };
      if (delta === 1) next[p.id] = 1;
      else delete next[p.id];
      return next;
    });
    setPosts((prev) =>
      prev.map((x) => (x.id === p.id ? { ...x, v: Math.max(0, x.v + delta) } : x))
    );
    try {
      const cur = await fbReq<number | null>(`/issues/${encodeURIComponent(p.id)}/v.json`);
      const nextV = Math.max(0, (Number(cur) || 0) + delta);
      await fbReq(`/issues/${encodeURIComponent(p.id)}/v.json`, 'PUT', nextV);
      setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, v: nextV } : x)));
      void syncFromCloud(false);
    } catch {
      setVotedMap((prev) => {
        const next = { ...prev };
        if (delta === 1) delete next[p.id];
        else next[p.id] = 1;
        return next;
      });
      setPosts((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, v: Math.max(0, x.v - delta) } : x))
      );
      setCloudState('err');
      showToast(dict.cloudErrMsg);
    }
  };

  const handleToggleVol = async (p: IssuePost) => {
    if (volLocal[p.id]) return;
    const nextVol = { ...volLocal, [p.id]: 1 as const };
    setVolLocal(nextVol);
    writeLocalJson('cp_vol', nextVol);
    setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, volCount: (x.volCount || 0) + 1 } : x)));
    try {
      const curV = await fbReq<number | null>(`/issues/${encodeURIComponent(p.id)}/volCount.json`);
      const nv = (Number(curV) || 0) + 1;
      await fbReq(`/issues/${encodeURIComponent(p.id)}/volCount.json`, 'PUT', nv);
      setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, volCount: nv } : x)));
    } catch {
      const rollback = { ...nextVol };
      delete rollback[p.id];
      setVolLocal(rollback);
      writeLocalJson('cp_vol', rollback);
      setPosts((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, volCount: Math.max(0, x.volCount - 1) } : x))
      );
      showToast(dict.cloudErrMsg);
    }
  };

  const handleFlagPost = async (p: IssuePost) => {
    const key = 'p_' + p.id;
    if (flagLocal[key]) {
      showToast(dict.alreadyFlag);
      return;
    }
    const nextFlags = { ...flagLocal, [key]: 1 as const };
    setFlagLocal(nextFlags);
    writeLocalJson('cp_flagged', nextFlags);
    try {
      const curF = await fbReq<number | null>(`/issues/${encodeURIComponent(p.id)}/flags.json`);
      const nf = (Number(curF) || 0) + 1;
      await fbReq(`/issues/${encodeURIComponent(p.id)}/flags.json`, 'PUT', nf);
      setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, flags: nf } : x)));
      showToast(dict.flagged);
    } catch {
      const rollback = { ...nextFlags };
      delete rollback[key];
      setFlagLocal(rollback);
      writeLocalJson('cp_flagged', rollback);
      showToast(dict.cloudErrMsg);
    }
  };

  const handleFlagComment = async (postId: string, commentId: string) => {
    const key = 'c_' + commentId;
    if (flagLocal[key]) {
      showToast(dict.alreadyFlag);
      return;
    }
    const nextFlags = { ...flagLocal, [key]: 1 as const };
    setFlagLocal(nextFlags);
    writeLocalJson('cp_flagged', nextFlags);
    try {
      const curCF = await fbReq<number | null>(
        `/issues/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/flags.json`
      );
      const ncf = (Number(curCF) || 0) + 1;
      await fbReq(
        `/issues/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/flags.json`,
        'PUT',
        ncf
      );
      showToast(dict.flagged);
      await syncFromCloud(false);
    } catch {
      const rollback = { ...nextFlags };
      delete rollback[key];
      setFlagLocal(rollback);
      writeLocalJson('cp_flagged', rollback);
      showToast(dict.cloudErrMsg);
    }
  };

  const handleSubmitSolution = async (
    postId: string,
    payload: { imp: string; fix: string; prev: string }
  ): Promise<boolean> => {
    try {
      const rec = { ...payload, flags: 0, archived: false, at: Date.now() };
      const r = await fbReq<{ name?: string }>(
        `/issues/${encodeURIComponent(postId)}/comments.json`,
        'POST',
        rec
      );
      const cid = r?.name || String(Date.now());
      setPosts((prev) =>
        prev.map((x) =>
          x.id === postId
            ? { ...x, comments: [...(x.comments || []), { ...rec, id: cid }] }
            : x
        )
      );
      showToast(dict.solSaved);
      void syncFromCloud(false);
      return true;
    } catch {
      showToast(dict.cloudErrMsg);
      return false;
    }
  };

  const handleSaveEdit = async (
    p: IssuePost,
    draft: {
      c: string;
      pubArea: string;
      secLm: string;
      t: string;
      img: string | null;
      geo: PhotoStampMeta | null;
      rawGps: { lat: number; lng: number; acc: number } | null;
      imgChanged: boolean;
    }
  ): Promise<boolean> => {
    setCloudState('sync');
    try {
      const patch: Record<string, unknown> = {
        c: draft.c,
        pubArea: draft.pubArea.trim(),
        t: draft.t.trim(),
      };
      if (draft.imgChanged) {
        if (draft.img) {
          patch.img = await maybeUploadCloudinary(draft.img, cloudinary);
          patch.geo = draft.geo;
        } else {
          patch.img = null;
          patch.geo = null;
          patch.encPhotoGps = null;
        }
      }

      const lmIn = draft.secLm.trim();
      if (lmIn) {
        const cached = await captureGeo(100);
        const gpsUse =
          draft.rawGps || (cached ? { lat: cached.lat, lng: cached.lng, acc: cached.acc } : null);
        patch.encLoc = await sealObj({
          lm: lmIn,
          lat: gpsUse ? gpsUse.lat : null,
          lng: gpsUse ? gpsUse.lng : null,
        });
        patch.encPhotoGps = null;
      } else if (draft.rawGps) {
        patch.encPhotoGps = await sealObj(draft.rawGps);
      }

      await fbReq(`/issues/${encodeURIComponent(p.id)}.json`, 'PATCH', patch);
      setPosts((prev) =>
        prev.map((x) => {
          if (x.id !== p.id) return x;
          const updated = { ...x } as Record<string, unknown>;
          Object.keys(patch).forEach((k) => {
            if (patch[k] === null) delete updated[k];
            else updated[k] = patch[k];
          });
          return updated as unknown as IssuePost;
        })
      );
      setCloudState('live');
      showToast(dict.postUpdated);
      void syncFromCloud(false);
      return true;
    } catch {
      setCloudState('err');
      showToast(dict.cloudErrMsg);
      return false;
    }
  };

  const handleArchivePost = async (p: IssuePost) => {
    setCloudState('sync');
    try {
      await fbReq(`/issues/${encodeURIComponent(p.id)}.json`, 'PATCH', {
        archived: true,
        archivedAt: Date.now(),
      });
      setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, archived: true } : x)));
      setCloudState('live');
      showToast(dict.deleted);
      void syncFromCloud(false);
    } catch {
      setCloudState('err');
      showToast(dict.cloudErrMsg);
    }
  };

  const handleVotePoll = async (pl: MunicipalPoll, idx: number) => {
    if (pollVotesLocal[pl.id] !== undefined) return;
    const nextVotesLocal = { ...pollVotesLocal, [pl.id]: idx };
    setPollVotesLocal(nextVotesLocal);
    writeLocalJson('cp_poll_votes', nextVotesLocal);
    setPolls((prev) =>
      prev.map((x) => {
        if (x.id !== pl.id) return x;
        const v = x.votes.slice();
        v[idx] = (v[idx] || 0) + 1;
        return { ...x, votes: v };
      })
    );
    try {
      const cur = await fbReq<number | null>(
        `/polls/${encodeURIComponent(pl.id)}/votes/${idx}.json`
      );
      const nv = (Number(cur) || 0) + 1;
      await fbReq(`/polls/${encodeURIComponent(pl.id)}/votes/${idx}.json`, 'PUT', nv);
    } catch {
      const rollback = { ...nextVotesLocal };
      delete rollback[pl.id];
      setPollVotesLocal(rollback);
      writeLocalJson('cp_poll_votes', rollback);
      showToast(dict.cloudErrMsg);
    }
  };

  const handleSubmitSurvey = async (payload: {
    t: TrackKey;
    a: number[];
    fq: string;
    fa: string;
    sev: number;
  }): Promise<boolean> => {
    setCloudState('sync');
    try {
      const rec = {
        pin: pin === 'ALL' ? '825107' : pin,
        ...payload,
        at: Date.now(),
      };
      const r = await fbReq<{ name?: string }>('/surveys.json', 'POST', rec);
      setSurveys((prev) => [...prev, { ...rec, id: r?.name || String(Date.now()) }]);
      setMySurveysCount((c) => c + 1);
      setCloudState('live');
      showToast(dict.srvSaved);
      void syncFromCloud(false);
      return true;
    } catch {
      setCloudState('err');
      showToast(dict.cloudErrMsg);
      return false;
    }
  };

  const myReportedCount = Object.keys(myPostsMap).length;
  const myUpvotedCount = Object.keys(votedMap).filter((id) => !myPostsMap[id]).length;

  return (
    <div id="appShell" className="min-h-screen flex flex-col pb-20 md:pb-8">
      <HeaderBar
        lang={lang}
        onChangeLang={setLang}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        activeTab={activeTab}
        onSelectTab={(t) => {
          setActiveTab(t);
          window.scrollTo(0, 0);
        }}
        pin={pin}
        wardLabel={wardLabel}
        onSelectPin={(nextPin, labelEn, labelHi) => {
          setPin(nextPin);
          setPinLabelEn(labelEn);
          setPinLabelHi(labelHi);
        }}
        projects={activeProjectsList}
        cloudState={cloudState}
        myReportedCount={myReportedCount}
        myUpvotedCount={myUpvotedCount}
        mySurveysCount={mySurveysCount}
        onToast={showToast}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'tabFeed' && (
          <CivicFeedTab
            lang={lang}
            pin={pin}
            wardLabel={wardLabel}
            shareUrl={shareUrl}
            cloudLoaded={cloudLoaded}
            publicPosts={publicPostsList}
            surveys={activeSurveysList}
            onSelectAllIndia={() => {
              setPin('ALL');
              setPinLabelEn(PINS[1].en);
              setPinLabelHi(PINS[1].hi);
            }}
            votedMap={votedMap}
            volMap={volLocal}
            flagMap={flagLocal}
            myAuthorHash={myAuthorHash}
            nowMs={nowMs}
            onCreatePost={handleCreatePost}
            onToggleVote={handleToggleVote}
            onToggleVol={handleToggleVol}
            onFlagPost={handleFlagPost}
            onFlagComment={handleFlagComment}
            onSubmitSolution={handleSubmitSolution}
            onSaveEdit={handleSaveEdit}
            onArchivePost={handleArchivePost}
            onOpenLightbox={(src, alt, cap) => setLightbox({ src, alt, cap })}
            onToast={showToast}
          />
        )}

        {activeTab === 'tabSurvey' && (
          <SurveySwachhTab
            lang={lang}
            shareUrl={shareUrl}
            polls={activePollsList}
            pollVotesLocal={pollVotesLocal}
            surveys={activeSurveysList}
            isOfficialUnlocked={false}
            onVotePoll={handleVotePoll}
            onCreatePoll={async () => false}
            onSubmitSurvey={handleSubmitSurvey}
            onToast={showToast}
          />
        )}

        {activeTab === 'tabExec' && (
          <ExecSummaryTab
            lang={lang}
            pin={pin}
            wardLabel={wardLabel}
            posts={posts}
            surveys={surveys}
            polls={polls}
            projects={projects}
            isOfficialUnlocked={false}
            decCache={{}}
            nowMs={nowMs}
            onUnlock={async () => false}
            onLock={() => {}}
            onStampDispatched={async () => {}}
            onToast={showToast}
          />
        )}
      </main>

      <footer
        className="text-center text-xs py-5 px-4 border-t mt-8 space-y-1"
        style={{ borderColor: 'var(--line)', color: 'var(--mute)' }}
      >
        <div>CivicPulse — Built by Rydham Rathore</div>
        <div>© 2026 CivicPulse Global. All Rights Reserved.</div>
      </footer>

      <nav
        role="tablist"
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-20 border-t grid grid-cols-3 h-[60px]"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
      >
        {(
          [
            { k: 'tabFeed', label: dict.tab1, Icon: MessageSquare },
            { k: 'tabSurvey', label: dict.tab2, Icon: Lightbulb },
            { k: 'tabExec', label: dict.tab3, Icon: BarChart3 },
          ] as const
        ).map(({ k, label, Icon }) => {
          const active = activeTab === k;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(k);
                window.scrollTo(0, 0);
              }}
              className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer px-1"
              style={{ color: active ? 'var(--green)' : 'var(--mute)' }}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="truncate max-w-full">{label}</span>
            </button>
          );
        })}
      </nav>

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-20 md:bottom-6 z-40 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold shadow-lg max-w-[90%] text-center"
          style={{ backgroundColor: 'var(--ink)', color: 'var(--bg)' }}
        >
          {toastMsg}
        </div>
      )}

      {lightbox && (
        <LightboxModal
          src={lightbox.src}
          alt={lightbox.alt}
          caption={lightbox.cap}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}