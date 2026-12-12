import React, { useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  Flag,
  Lightbulb,
  Lock,
  MapPin,
  Pencil,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { CATS, I18N, IMPACTS } from '../data/i18n';
import type {
  CloudinaryConfig,
  DecryptedLocation,
  IssuePost,
  Lang,
  PhotoStampMeta,
  SurveyResponse,
} from '../types/civic';
import {
  catLabel,
  filterAndSortIssues,
  fmtLatLng,
  hasProfanity,
  impLabel,
  inr,
  mapUrlFor,
  postPin,
  postPubArea,
  priorityIndex,
  slaInfo,
  sortByPriority,
  type SortMode,
  waLink,
} from '../utils/civicLogic';
import { captureGeo, stampPhoto } from '../utils/photoStamp';
import { OfficialAuthBox } from './OfficialAuthBox';

interface CivicFeedTabProps {
  lang: Lang;
  pin: string;
  wardLabel: string;
  shareUrl: string;
  cloudLoaded: boolean;
  publicPosts: IssuePost[];
  activePosts: IssuePost[];
  surveys: SurveyResponse[];
  onSelectAllIndia: () => void;
  votedMap: Record<string, 1>;
  volMap: Record<string, 1>;
  flagMap: Record<string, 1>;
  myAuthorHash: string;
  isOfficialUnlocked: boolean;
  decCache: Record<string, DecryptedLocation>;
  cloudinary: CloudinaryConfig;
  nowMs: number;
  onUnlock: (pass: string) => Promise<boolean>;
  onLock: () => void;
  onCreatePost: (payload: {
    cat: string;
    pubArea: string;
    secLm: string;
    text: string;
    img: string | null;
    geoMeta: PhotoStampMeta | null;
    rawGps: { lat: number; lng: number; acc: number } | null;
  }) => Promise<boolean>;
  onToggleVote: (post: IssuePost) => Promise<void>;
  onToggleVol: (post: IssuePost) => Promise<void>;
  onFlagPost: (post: IssuePost) => Promise<void>;
  onFlagComment: (postId: string, commentId: string) => Promise<void>;
  onSubmitSolution: (
    postId: string,
    payload: { imp: string; fix: string; prev: string }
  ) => Promise<boolean>;
  onSaveEdit: (
    post: IssuePost,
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
  ) => Promise<boolean>;
  onArchivePost: (post: IssuePost) => Promise<void>;
  onUpdateStatus: (post: IssuePost, nextStatus: number) => Promise<void>;
  onUploadAfterPhoto: (
    post: IssuePost,
    stamped: {
      dataUrl: string;
      rawGps: { lat: number; lng: number; acc: number } | null;
      meta: PhotoStampMeta;
    }
  ) => Promise<void>;
  onRemoveAfterPhoto: (post: IssuePost) => Promise<void>;
  onSaveCloudinary: (cfg: CloudinaryConfig) => Promise<void>;
  onRestoreQuarantinedPost: (postId: string) => Promise<void>;
  onArchiveQuarantinedPost: (postId: string) => Promise<void>;
  onRestoreQuarantinedComment: (postId: string, commentId: string) => Promise<void>;
  onArchiveQuarantinedComment: (postId: string, commentId: string) => Promise<void>;
  onOpenLightbox: (src: string, alt: string, cap: string) => void;
  onToast: (msg: string) => void;
}

export const CivicFeedTab: React.FC<CivicFeedTabProps> = ({
  lang,
  pin,
  wardLabel,
  shareUrl,
  cloudLoaded,
  publicPosts,
  activePosts,
  surveys,
  onSelectAllIndia,
  votedMap,
  volMap,
  flagMap,
  myAuthorHash,
  isOfficialUnlocked,
  decCache,
  cloudinary,
  nowMs,
  onUnlock,
  onLock,
  onCreatePost,
  onToggleVote,
  onToggleVol,
  onFlagPost,
  onFlagComment,
  onSubmitSolution,
  onSaveEdit,
  onArchivePost,
  onUpdateStatus,
  onUploadAfterPhoto,
  onRemoveAfterPhoto,
  onSaveCloudinary,
  onRestoreQuarantinedPost,
  onArchiveQuarantinedPost,
  onRestoreQuarantinedComment,
  onArchiveQuarantinedComment,
  onOpenLightbox,
  onToast,
}) => {
  const dict = I18N[lang];

  // Report composer state
  const [cat, setCat] = useState(CATS[0].k);
  const [pubLoc, setPubLoc] = useState('');
  const [secLoc, setSecLoc] = useState('');
  const [txt, setTxt] = useState('');
  const [pendingImg, setPendingImg] = useState<string | null>(null);
  const [pendingGeoRaw, setPendingGeoRaw] = useState<{ lat: number; lng: number; acc: number } | null>(
    null
  );
  const [pendingGeoMeta, setPendingGeoMeta] = useState<PhotoStampMeta | null>(null);
  const [posting, setPosting] = useState(false);

  // Feed filter, search & interactive state
  const pubInputRef = useRef<HTMLInputElement | null>(null);
  const [filterSt, setFilterSt] = useState<'all' | number>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('priority');
  const [officialMode, setOfficialMode] = useState(false);
  const [solOpenId, setSolOpenId] = useState<string | null>(null);
  const [armDelId, setArmDelId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    c: string;
    pubArea: string;
    secLm: string;
    t: string;
    img: string | null;
    geo: PhotoStampMeta | null;
    rawGps: { lat: number; lng: number; acc: number } | null;
    imgChanged: boolean;
  } | null>(null);

  // Solution form state
  const [solImp, setSolImp] = useState(IMPACTS[0].k);
  const [solFix, setSolFix] = useState('');
  const [solPrev, setSolPrev] = useState('');
  const [solBusy, setSolBusy] = useState(false);

  // Cloudinary form state
  const [cldName, setCldName] = useState(cloudinary.cloudName);
  const [cldPreset, setCldPreset] = useState(cloudinary.uploadPreset);

  const handleBeforePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onToast(dict.stamping);
    try {
      const res = await stampPhoto(file, 'before', pubLoc, wardLabel, lang);
      setPendingImg(res.dataUrl);
      setPendingGeoRaw(res.rawGps);
      setPendingGeoMeta(res.meta);
      onToast(dict.photoAdded);
    } catch {
      onToast(dict.badImg);
    }
    e.target.value = '';
  };

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTxt = txt.trim();
    if (cleanTxt.length < 8) {
      onToast(dict.errTxt);
      return;
    }
    if (hasProfanity(cleanTxt) || hasProfanity(pubLoc) || hasProfanity(secLoc)) {
      onToast(dict.solBad);
      return;
    }
    setPosting(true);
    try {
      const ok = await onCreatePost({
        cat,
        pubArea: pubLoc.trim(),
        secLm: secLoc.trim(),
        text: cleanTxt,
        img: pendingImg,
        geoMeta: pendingGeoMeta,
        rawGps: pendingGeoRaw,
      });
      if (ok) {
        setTxt('');
        setPubLoc('');
        setSecLoc('');
        setPendingImg(null);
        setPendingGeoRaw(null);
        setPendingGeoMeta(null);
        setFilterSt('all');
      }
    } finally {
      setPosting(false);
    }
  };

  const statusCounts = [0, 0, 0];
  publicPosts.forEach((p) => {
    statusCounts[p.st] = (statusCounts[p.st] || 0) + 1;
  });

  const allSorted = sortByPriority(publicPosts, nowMs);
  const filtered = filterAndSortIssues(publicPosts, {
    status: filterSt,
    query: searchQuery,
    sort: sortMode,
    lang,
    nowMs,
  });
  const topOpen = allSorted
    .filter((p) => p.st !== 2)
    .slice()
    .sort((a, b) => b.v - a.v || priorityIndex(b, nowMs) - priorityIndex(a, nowMs))[0];

  const openPosts = publicPosts.filter((p) => p.st !== 2);
  const breachedCount = openPosts.filter((p) => (nowMs - p.at) / 3600000 >= 48).length;
  const resolvedCount = publicPosts.length - openPosts.length;
  const resPct = publicPosts.length ? Math.round((resolvedCount / publicPosts.length) * 100) : 0;
  const totalSignals = publicPosts.reduce(
    (sum, p) =>
      sum +
      (p.v || 0) +
      (p.volCount || 0) +
      (p.comments || []).filter((c) => !c.archived && (c.flags || 0) < 3).length,
    0
  );
  const wardInputs = publicPosts.length + surveys.length;
  const wardSavings = wardInputs * 350;

  const quarantinedPosts = activePosts.filter((p) => (p.flags || 0) >= 3);
  const quarantinedComments: Array<{ post: IssuePost; commentId: string; imp: string; fix: string; prev: string; flags: number }> = [];
  activePosts.forEach((p) => {
    (p.comments || []).forEach((c) => {
      if (!c.archived && (c.flags || 0) >= 3) {
        quarantinedComments.push({
          post: p,
          commentId: c.id,
          imp: c.imp,
          fix: c.fix,
          prev: c.prev,
          flags: c.flags,
        });
      }
    });
  });

  return (
    <div className="space-y-6">
      {/* Real-Time Ward Telemetry Strip */}
      <section aria-label="Ward overview metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border cp-card px-4 py-3">
          <p className="text-xs font-medium" style={{ color: 'var(--mute)' }}>
            {dict.kpiOpenWard}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-head text-2xl font-extrabold tabular-nums" style={{ color: 'var(--ink)' }}>
              {openPosts.length}
            </span>
            <span
              className="text-xs font-semibold tabular-nums"
              style={{ color: breachedCount > 0 ? 'var(--red)' : 'var(--green)' }}
            >
              {breachedCount > 0 ? `${breachedCount} >48h` : dict.onSla}
            </span>
          </div>
        </div>

        <div className="rounded-xl border cp-card px-4 py-3">
          <p className="text-xs font-medium" style={{ color: 'var(--mute)' }}>
            {dict.kpiSolvedWard}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-head text-2xl font-extrabold tabular-nums" style={{ color: 'var(--green)' }}>
              {resolvedCount}
            </span>
            <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--mute)' }}>
              {publicPosts.length ? `${resPct}%` : '—'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border cp-card px-4 py-3">
          <p className="text-xs font-medium" style={{ color: 'var(--mute)' }}>
            {dict.kpiActionsWard}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-head text-2xl font-extrabold tabular-nums" style={{ color: 'var(--ink)' }}>
              {totalSignals}
            </span>
            <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--mute)' }}>
              {surveys.length} {dict.srvW}
            </span>
          </div>
        </div>

        <div className="rounded-xl border cp-card px-4 py-3">
          <p className="text-xs font-medium" style={{ color: 'var(--mute)' }}>
            {dict.kpiSavingsWard}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-head text-2xl font-extrabold tabular-nums" style={{ color: 'var(--green)' }}>
              {inr(wardSavings)}
            </span>
            <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--mute)' }}>
              {wardInputs} {dict.inputs}
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Issue Reporter & Officials Control Panel */}
        <div className="lg:col-span-5 space-y-5">
          <section
            aria-labelledby="report-heading"
            className="rounded-2xl border cp-card p-4 sm:p-5"
          >
            <h2 id="report-heading" className="font-head text-lg font-bold mb-3.5" style={{ color: 'var(--ink)' }}>
              {dict.reportHdr}
            </h2>
            <form onSubmit={handlePostSubmit} className="space-y-3">
              <div>
                <label htmlFor="cat" className="block text-xs font-semibold mb-1" style={{ color: 'var(--mute)' }}>
                  {dict.lblCat}
                </label>
                <select
                  id="cat"
                  aria-label={dict.catAria}
                  value={cat}
                  onChange={(e) => setCat(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm transition-colors"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)', color: 'var(--ink)' }}
                >
                  {CATS.map((c) => (
                    <option key={c.k} value={c.k}>
                      {lang === 'hi' ? c.hi : c.k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pubLoc" className="block text-xs font-semibold mb-1" style={{ color: 'var(--mute)' }}>
                  {dict.lblPubArea}
                </label>
                <input
                  ref={pubInputRef}
                  id="pubLoc"
                  type="text"
                  maxLength={80}
                  value={pubLoc}
                  onChange={(e) => setPubLoc(e.target.value)}
                  placeholder={dict.phPubLoc}
                  className="w-full rounded-xl border px-3 py-2 text-sm transition-colors"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)', color: 'var(--ink)' }}
                />
              </div>

              <div>
                <label htmlFor="secLoc" className="block text-xs font-semibold mb-1" style={{ color: 'var(--mute)' }}>
                  {dict.lblSecLm}
                </label>
                <input
                  id="secLoc"
                  type="text"
                  maxLength={100}
                  value={secLoc}
                  onFocus={() => {
                    void captureGeo(2400);
                  }}
                  onChange={(e) => setSecLoc(e.target.value)}
                  placeholder={dict.phSecLoc}
                  className="w-full rounded-xl border px-3 py-2 text-sm transition-colors"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)', color: 'var(--ink)' }}
                />
                <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: 'var(--green)' }}>
                  <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{dict.privNote}</span>
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="txt" className="text-xs font-semibold" style={{ color: 'var(--mute)' }}>
                    {dict.lblDesc}
                  </label>
                  <span className="text-[11px] font-mono-num" style={{ color: 'var(--mute)' }}>
                    {txt.length}/220
                  </span>
                </div>
                <textarea
                  id="txt"
                  maxLength={220}
                  rows={3}
                  value={txt}
                  onChange={(e) => setTxt(e.target.value)}
                  placeholder={dict.phTxt}
                  className="w-full rounded-xl border px-3 py-2 text-sm resize-y transition-colors"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)', color: 'var(--ink)' }}
                />
              </div>

            <div className="flex flex-wrap items-center gap-2">
              <label
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed text-xs font-semibold cursor-pointer min-h-[40px]"
                style={{
                  backgroundColor: 'var(--greenSoft)',
                  borderColor: 'var(--green)',
                  color: 'var(--green)',
                }}
              >
                <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{pendingImg ? dict.chgPhoto : dict.addPhoto}</span>
                <input
                  id="photoIn"
                  type="file"
                  accept="image/*"
                  onChange={handleBeforePhoto}
                  className="hidden"
                />
              </label>
            </div>

            {pendingImg && (
              <div
                className="relative inline-block rounded-xl overflow-hidden border"
                style={{ borderColor: 'var(--line)' }}
              >
                <img
                  src={pendingImg}
                  alt={dict.before}
                  className="block max-w-full max-h-40 object-cover"
                />
                <span
                  className="absolute left-2 top-2 px-2 py-0.5 rounded-md text-[11px] font-bold text-white"
                  style={{ backgroundColor: 'rgba(19, 33, 28, 0.85)' }}
                >
                  {dict.before}
                </span>
                <button
                  type="button"
                  aria-label={dict.remPhoto}
                  onClick={() => {
                    setPendingImg(null);
                    setPendingGeoRaw(null);
                    setPendingGeoMeta(null);
                  }}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-white cursor-pointer"
                  style={{ backgroundColor: 'rgba(19, 33, 28, 0.85)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              id="postBtn"
              type="submit"
              disabled={posting}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-50 min-h-[44px]"
              style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
            >
              {posting ? '...' : dict.postBtn}
            </button>
          </form>
        </section>

        {/* Officials View Toggle & Moderation / Cloudinary Tools */}
        <section
          className="rounded-2xl border p-4"
          style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
        >
          <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer" style={{ color: 'var(--ink)' }}>
            <input
              id="off"
              type="checkbox"
              checked={officialMode}
              onChange={(e) => {
                setOfficialMode(e.target.checked);
                setArmDelId(null);
              }}
              className="w-4 h-4 accent-emerald-700 cursor-pointer"
            />
            <span>{dict.offLbl}</span>
          </label>

          {officialMode && (
            <>
              <OfficialAuthBox
                lang={lang}
                isUnlocked={isOfficialUnlocked}
                onUnlock={onUnlock}
                onLock={onLock}
                onToast={onToast}
              />

              {isOfficialUnlocked && (
                <div className="mt-4 pt-4 border-t space-y-4" style={{ borderColor: 'var(--line)' }}>
                  {/* Cloudinary Config */}
                  <div>
                    <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                      {dict.cldHdr}
                    </p>
                    <p className="text-xs mb-2" style={{ color: 'var(--mute)' }}>
                      {dict.cldSub}
                    </p>
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={cldName}
                        onChange={(e) => setCldName(e.target.value)}
                        placeholder={dict.cldName}
                        className="w-full rounded-lg border px-3 py-2 text-xs"
                        style={{
                          backgroundColor: 'var(--bg)',
                          borderColor: 'var(--line)',
                          color: 'var(--ink)',
                        }}
                      />
                      <input
                        type="text"
                        value={cldPreset}
                        onChange={(e) => setCldPreset(e.target.value)}
                        placeholder={dict.cldPreset}
                        className="w-full rounded-lg border px-3 py-2 text-xs"
                        style={{
                          backgroundColor: 'var(--bg)',
                          borderColor: 'var(--line)',
                          color: 'var(--ink)',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onSaveCloudinary({
                            cloudName: cldName.trim(),
                            uploadPreset: cldPreset.trim(),
                          })
                        }
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                        style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
                      >
                        {dict.cldSave}
                      </button>
                    </div>
                  </div>

                  {/* Quarantine Review Queue */}
                  <div className="pt-3 border-t" style={{ borderColor: 'var(--line)' }}>
                    <p className="text-sm font-bold mb-2" style={{ color: 'var(--red)' }}>
                      {dict.quarHdr} ({quarantinedPosts.length + quarantinedComments.length})
                    </p>
                    {quarantinedPosts.length === 0 && quarantinedComments.length === 0 ? (
                      <p className="text-xs" style={{ color: 'var(--mute)' }}>
                        {dict.quarEmpty}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {quarantinedPosts.map((qp) => (
                          <div
                            key={qp.id}
                            className="rounded-xl border p-2.5 text-xs space-y-2"
                            style={{ backgroundColor: 'var(--redSoft)', borderColor: 'var(--red)' }}
                          >
                            <div className="font-semibold">
                              {qp.ticketId} · {catLabel(qp.c, lang)} ({qp.flags} flags)
                            </div>
                            <p>{qp.t}</p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => onRestoreQuarantinedPost(qp.id)}
                                className="px-2.5 py-1 rounded-md font-semibold cursor-pointer"
                                style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
                              >
                                {dict.quarRestore}
                              </button>
                              <button
                                type="button"
                                onClick={() => onArchiveQuarantinedPost(qp.id)}
                                className="px-2.5 py-1 rounded-md border font-semibold cursor-pointer"
                                style={{ borderColor: 'var(--red)', color: 'var(--red)' }}
                              >
                                {dict.quarArch}
                              </button>
                            </div>
                          </div>
                        ))}
                        {quarantinedComments.map((qc) => (
                          <div
                            key={qc.commentId}
                            className="rounded-xl border p-2.5 text-xs space-y-2"
                            style={{ backgroundColor: 'var(--redSoft)', borderColor: 'var(--red)' }}
                          >
                            <div className="font-semibold">
                              {qc.post.ticketId} · {impLabel(qc.imp, lang)} ({qc.flags} flags)
                            </div>
                            <p>
                              {qc.fix} / {qc.prev}
                            </p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  onRestoreQuarantinedComment(qc.post.id, qc.commentId)
                                }
                                className="px-2.5 py-1 rounded-md font-semibold cursor-pointer"
                                style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
                              >
                                {dict.quarRestore}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onArchiveQuarantinedComment(qc.post.id, qc.commentId)
                                }
                                className="px-2.5 py-1 rounded-md border font-semibold cursor-pointer"
                                style={{ borderColor: 'var(--red)', color: 'var(--red)' }}
                              >
                                {dict.quarArch}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Right Column: Ward Feed & Prioritized Issues */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-head text-xl font-bold" style={{ color: 'var(--ink)' }}>
            {dict.issuesHdr}
          </h2>

          {publicPosts.length > 0 && (
            <div
              role="group"
              aria-label="Filter issues by status"
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => setFilterSt('all')}
                className="px-3 py-1.5 rounded-lg border text-xs font-semibold tabular-nums cursor-pointer whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: filterSt === 'all' ? 'var(--greenSoft)' : 'var(--card)',
                  borderColor: filterSt === 'all' ? 'var(--green)' : 'var(--line)',
                  color: filterSt === 'all' ? 'var(--green)' : 'var(--mute)',
                }}
              >
                {dict.fAll} ({publicPosts.length})
              </button>
              {[0, 1, 2].map((k) =>
                statusCounts[k] > 0 ? (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilterSt(k)}
                    className="px-3 py-1.5 rounded-lg border text-xs font-semibold tabular-nums cursor-pointer whitespace-nowrap transition-colors"
                    style={{
                      backgroundColor: filterSt === k ? 'var(--greenSoft)' : 'var(--card)',
                      borderColor: filterSt === k ? 'var(--green)' : 'var(--line)',
                      color: filterSt === k ? 'var(--green)' : 'var(--mute)',
                    }}
                  >
                    {dict.stn[k]} ({statusCounts[k]})
                  </button>
                ) : null
              )}
            </div>
          )}
        </div>

        {publicPosts.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--mute)' }}
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={dict.searchPh}
                aria-label={dict.searchPh}
                className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs sm:text-sm"
                style={{
                  backgroundColor: 'var(--card)',
                  borderColor: 'var(--line)',
                  color: 'var(--ink)',
                }}
              />
            </div>
            <select
              aria-label="Sort issues"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="sm:w-44 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold"
              style={{
                backgroundColor: 'var(--card)',
                borderColor: 'var(--line)',
                color: 'var(--ink)',
              }}
            >
              <option value="priority">{dict.sortPriority}</option>
              <option value="votes">{dict.sortVotes}</option>
              <option value="newest">{dict.sortNewest}</option>
            </select>
          </div>
        )}

        {!cloudLoaded && publicPosts.length === 0 ? (
          <div
            className="rounded-2xl border cp-card p-8 text-center text-sm font-semibold"
            style={{ color: 'var(--mute)' }}
          >
            {dict.loadingCloud}...
          </div>
        ) : publicPosts.length === 0 ? (
          <div className="rounded-2xl border cp-card p-8 text-center space-y-3">
            <div
              className="w-11 h-11 rounded-xl mx-auto flex items-center justify-center"
              style={{ backgroundColor: 'var(--greenSoft)', color: 'var(--green)' }}
            >
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p className="font-head font-bold text-lg mb-1" style={{ color: 'var(--ink)' }}>
                {dict.emptyTitle}
              </p>
              <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--mute)' }}>
                {dict.emptySub}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => pubInputRef.current?.focus()}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
              >
                {dict.focusReport}
              </button>
              {pin !== 'ALL' && (
                <button
                  type="button"
                  onClick={onSelectAllIndia}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--line)', color: 'var(--ink)', backgroundColor: 'var(--bg)' }}
                >
                  <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--green)' }} aria-hidden="true" />
                  <span>{dict.switchAllIndia}</span>
                </button>
              )}
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border cp-card p-8 text-center space-y-3">
            <p className="text-sm font-semibold" style={{ color: 'var(--mute)' }}>
              {dict.noMatch}
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterSt('all');
                setSearchQuery('');
              }}
              className="px-3.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
              style={{ borderColor: 'var(--line)', color: 'var(--ink)', backgroundColor: 'var(--bg)' }}
            >
              {dict.noMatchReset}
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filtered.map((p) => {
              const isTop = topOpen && String(p.id) === String(topOpen.id);
              const sla = slaInfo(p, lang, nowMs);
              const pi = priorityIndex(p, nowMs);
              const pubArea = postPubArea(p, lang);
              const dec = isOfficialUnlocked ? decCache[p.id] : undefined;
              const canManage = Boolean(
                isOfficialUnlocked || (p.authorHash && myAuthorHash && p.authorHash === myAuthorHash)
              );
              const visComments = (p.comments || []).filter((c) => !c.archived && (c.flags || 0) < 3);
              const isSolOpen = solOpenId === p.id;
              const isEditing = editingId === p.id && editDraft !== null;
              const isArmed = armDelId === p.id;

              const repTs =
                p.geo?.at ||
                new Date(p.at).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                });
              const resTs =
                p.geoAfter?.at ||
                (p.resAt
                  ? new Date(p.resAt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                    })
                  : '');

              return (
                <article
                  key={p.id}
                  className="rounded-2xl border p-4 transition-opacity"
                  style={{
                    backgroundColor: 'var(--card)',
                    borderColor: sla.breach
                      ? 'var(--red)'
                      : isTop
                        ? 'var(--amber)'
                        : 'var(--line)',
                    opacity: p.st === 2 ? 0.85 : 1,
                  }}
                >
                  {isTop && (
                    <div
                      className="mb-3 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between"
                      style={{ backgroundColor: 'var(--amberSoft)', color: 'var(--ink)' }}
                    >
                      <span>{dict.topSpot}</span>
                      <span className="tabular-nums">{p.v} ▲</span>
                    </div>
                  )}

                  <div className="flex gap-3.5 items-start">
                    <button
                      type="button"
                      onClick={() => onToggleVote(p)}
                      aria-pressed={Boolean(votedMap[p.id])}
                      aria-label={dict.voteAria.replace('{n}', String(p.v))}
                      className="w-13 shrink-0 rounded-xl border py-2.5 flex flex-col items-center justify-center gap-0.5 font-bold tabular-nums cursor-pointer min-h-[54px] transition-colors"
                      style={{
                        backgroundColor: votedMap[p.id] ? 'var(--amber)' : 'var(--bg)',
                        borderColor: votedMap[p.id] ? 'var(--amber)' : 'var(--line)',
                        color: votedMap[p.id] ? '#2a1d00' : 'var(--ink)',
                      }}
                    >
                      <span className="text-sm leading-none">▲</span>
                      <span className="text-sm">{p.v}</span>
                    </button>

                    <div className="min-w-0 flex-1">
                      {/* Clean unboxed metadata header line */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="font-mono-num font-bold" style={{ color: 'var(--ink)' }}>
                          {p.ticketId}
                        </span>
                        <span aria-hidden="true" style={{ color: 'var(--mute)' }}>
                          ·
                        </span>
                        <span className="font-semibold" style={{ color: 'var(--red)' }}>
                          {catLabel(p.c, lang)}
                        </span>
                        <span aria-hidden="true" style={{ color: 'var(--mute)' }}>
                          ·
                        </span>
                        <span
                          className="font-bold"
                          style={{
                            color:
                              p.st === 2
                                ? 'var(--green)'
                                : p.st === 1
                                  ? 'var(--blue)'
                                  : 'var(--amber)',
                          }}
                        >
                          {dict.stn[p.st]}
                        </span>
                        {pi >= 0 && (
                          <>
                            <span aria-hidden="true" style={{ color: 'var(--mute)' }}>
                              ·
                            </span>
                            <span className="font-mono-num" style={{ color: 'var(--mute)' }}>
                              {dict.piLbl} {pi}
                            </span>
                          </>
                        )}
                      </div>

                      {/* SLA & dispatch line */}
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold">
                        <span
                          style={{
                            color:
                              sla.cls === 'breach'
                                ? 'var(--red)'
                                : sla.cls === 'ok'
                                  ? 'var(--green)'
                                  : 'var(--amber)',
                          }}
                        >
                          {sla.txt}
                        </span>
                        {p.dispatchedAt && (
                          <span style={{ color: 'var(--blue)' }}>
                            ·{' '}
                            {dict.slaDisp.replace(
                              '{d}',
                              new Date(p.dispatchedAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                              })
                            )}
                          </span>
                        )}
                        {p.volCount > 0 && (
                          <span style={{ color: 'var(--green)' }}>
                            · {dict.volDone} ({p.volCount})
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-sm sm:text-[15px] break-words" style={{ color: 'var(--ink)' }}>
                        {p.t}
                      </p>

                      {/* Before / After Watermarked Photos */}
                      {(p.img || p.imgAfter) && (
                        <div className="mt-2.5">
                          <div
                            className={`grid gap-2 ${
                              p.img && p.imgAfter ? 'grid-cols-2' : 'grid-cols-1'
                            }`}
                          >
                            {p.img && (
                              <button
                                type="button"
                                onClick={() => {
                                  let cap = p.geo
                                    ? `📍 ${p.geo.area} · 🔒 ${dict.wmGpsEnc} · ${p.geo.at} · ${p.geo.id}`
                                    : '';
                                  if (dec && typeof dec.lat === 'number') {
                                    cap += ` · ${fmtLatLng(dec.lat, dec.lng, lang)}`;
                                  }
                                  onOpenLightbox(p.img!, dict.before, cap);
                                }}
                                className="relative rounded-xl overflow-hidden border text-left cursor-zoom-in block w-full"
                                style={{ borderColor: 'var(--line)', backgroundColor: 'var(--bg)' }}
                              >
                                <img
                                  src={p.img}
                                  alt={dict.before}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-36 sm:h-40 object-cover block"
                                />
                                <span
                                  className="absolute left-2 top-2 px-2 py-0.5 rounded text-[11px] font-bold text-white"
                                  style={{ backgroundColor: 'rgba(19, 33, 28, 0.84)' }}
                                >
                                  {dict.before}
                                </span>
                                <span
                                  className="absolute right-2 top-2 px-2 py-0.5 rounded text-[10px] font-semibold text-white tabular-nums"
                                  style={{ backgroundColor: 'rgba(19, 33, 28, 0.72)' }}
                                >
                                  {repTs}
                                </span>
                              </button>
                            )}
                            {p.imgAfter && (
                              <button
                                type="button"
                                onClick={() => {
                                  let cap = p.geoAfter
                                    ? `📍 ${p.geoAfter.area} · 🔒 ${dict.wmGpsEnc} · ${p.geoAfter.at} · ${p.geoAfter.id}`
                                    : '';
                                  if (dec && typeof dec.afterLat === 'number') {
                                    cap += ` · ${fmtLatLng(dec.afterLat, dec.afterLng, lang)}`;
                                  }
                                  onOpenLightbox(p.imgAfter!, dict.after, cap);
                                }}
                                className="relative rounded-xl overflow-hidden border text-left cursor-zoom-in block w-full"
                                style={{ borderColor: 'var(--line)', backgroundColor: 'var(--bg)' }}
                              >
                                <img
                                  src={p.imgAfter}
                                  alt={dict.after}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-36 sm:h-40 object-cover block"
                                />
                                <span
                                  className="absolute left-2 top-2 px-2 py-0.5 rounded text-[11px] font-bold"
                                  style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
                                >
                                  {dict.after}
                                </span>
                                {resTs && (
                                  <span
                                    className="absolute right-2 top-2 px-2 py-0.5 rounded text-[10px] font-semibold text-white tabular-nums"
                                    style={{ backgroundColor: 'rgba(19, 33, 28, 0.72)' }}
                                  >
                                    {resTs}
                                  </span>
                                )}
                              </button>
                            )}
                          </div>
                          {p.img && p.imgAfter && (
                            <div
                              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold"
                              style={{ color: 'var(--green)' }}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{dict.proof}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Public Area & Time */}
                      <div className="mt-2 text-xs" style={{ color: 'var(--mute)' }}>
                        <span>{pubArea}</span>
                        {pin === 'ALL' && <span> · PIN {postPin(p)}</span>}
                        <span>
                          {' '}
                          · {new Date(p.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      {/* Encrypted vs Decrypted Pinpoint Box */}
                      {isOfficialUnlocked && dec ? (
                        <div
                          className="mt-2 rounded-xl border px-3 py-2 text-xs space-y-0.5"
                          style={{ backgroundColor: 'var(--greenSoft)', borderColor: 'var(--green)' }}
                        >
                          <div>
                            <strong style={{ color: 'var(--green)' }}>{dict.decLm}: </strong>
                            <span>{dec.lm || '—'}</span>
                          </div>
                          <div>
                            <strong style={{ color: 'var(--green)' }}>{dict.decGps}: </strong>
                            <span className="font-mono-num">{fmtLatLng(dec.lat, dec.lng, lang)}</span>
                          </div>
                          {mapUrlFor(dec, p, wardLabel, lang) && (
                            <a
                              href={mapUrlFor(dec, p, wardLabel, lang)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-bold underline pt-0.5"
                              style={{ color: 'var(--green)' }}
                            >
                              <span>{dict.openMap}</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <div
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium"
                          style={{ color: 'var(--mute)' }}
                        >
                          <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{dict.encMask}</span>
                        </div>
                      )}

                      {/* Action Row */}
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSolOpenId(isSolOpen ? null : p.id);
                            setEditingId(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap min-h-[34px]"
                          style={{
                            borderColor: 'var(--blue)',
                            color: 'var(--blue)',
                            backgroundColor: isSolOpen ? 'var(--blueSoft)' : 'transparent',
                          }}
                        >
                          <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {dict.solBtn} ({visComments.length})
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleVol(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap min-h-[34px]"
                          style={{
                            borderColor: volMap[p.id] ? 'var(--green)' : 'var(--line)',
                            backgroundColor: volMap[p.id] ? 'var(--greenSoft)' : 'var(--bg)',
                            color: volMap[p.id] ? 'var(--green)' : 'var(--ink)',
                          }}
                        >
                          <Users className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{dict.volBtn}</span>
                        </button>

                        <a
                          href={waLink(p, lang, shareUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap min-h-[34px]"
                          style={{ borderColor: 'var(--green)', color: 'var(--green)' }}
                        >
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{dict.shareWa}</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => onFlagPost(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap min-h-[34px]"
                          style={{
                            borderColor: flagMap['p_' + p.id] ? 'var(--red)' : 'var(--line)',
                            color: flagMap['p_' + p.id] ? 'var(--red)' : 'var(--mute)',
                            backgroundColor: 'var(--bg)',
                          }}
                        >
                          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {dict.flagBtn}
                            {p.flags ? ` (${p.flags})` : ''}
                          </span>
                        </button>

                        {canManage && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                setEditingId(null);
                                setEditDraft(null);
                              } else {
                                setEditingId(p.id);
                                setSolOpenId(null);
                                setArmDelId(null);
                                setEditDraft({
                                  c: p.c,
                                  pubArea: p.pubArea || '',
                                  secLm: isOfficialUnlocked && dec?.lm ? dec.lm : '',
                                  t: p.t,
                                  img: p.img || null,
                                  geo: p.geo || null,
                                  rawGps: null,
                                  imgChanged: false,
                                });
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap min-h-[34px]"
                            style={{
                              borderColor: 'var(--line)',
                              color: 'var(--ink)',
                              backgroundColor: 'var(--bg)',
                            }}
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{dict.editBtn}</span>
                          </button>
                        )}

                        {canManage && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!isArmed) {
                                setArmDelId(p.id);
                              } else {
                                setArmDelId(null);
                                void onArchivePost(p);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap min-h-[34px]"
                            style={{
                              borderColor: 'var(--red)',
                              backgroundColor: isArmed ? 'var(--red)' : 'transparent',
                              color: isArmed ? '#ffffff' : 'var(--red)',
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isArmed ? dict.delArm : dict.delBtn}</span>
                          </button>
                        )}
                      </div>

                      {/* Citizen Solution & Prevention Drawer */}
                      {isSolOpen && (
                        <div
                          className="mt-3 pt-3 border-t space-y-2.5"
                          style={{ borderColor: 'var(--line)' }}
                        >
                          <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                            {dict.solHdr}
                          </p>
                          {visComments.length === 0 ? (
                            <p className="text-xs" style={{ color: 'var(--mute)' }}>
                              {dict.solEmpty}
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {visComments.map((c) => (
                                <div
                                  key={c.id}
                                  className="rounded-xl border p-2.5 text-xs space-y-1"
                                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold" style={{ color: 'var(--blue)' }}>
                                      {impLabel(c.imp, lang)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onFlagComment(p.id, c.id)}
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                                      style={{
                                        color: flagMap['c_' + c.id] ? 'var(--red)' : 'var(--mute)',
                                      }}
                                    >
                                      <Flag className="w-3 h-3" aria-hidden="true" />
                                      <span>
                                        {dict.flagBtn}
                                        {c.flags ? ` (${c.flags})` : ''}
                                      </span>
                                    </button>
                                  </div>
                                  <div>
                                    <strong>Fix: </strong>
                                    {c.fix}
                                  </div>
                                  <div>
                                    <strong>Prevention: </strong>
                                    {c.prev}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="space-y-2 pt-1">
                            <select
                              aria-label={dict.solImp}
                              value={solImp}
                              onChange={(e) => setSolImp(e.target.value)}
                              className="w-full rounded-lg border px-2.5 py-2 text-xs"
                              style={{
                                backgroundColor: 'var(--bg)',
                                borderColor: 'var(--line)',
                                color: 'var(--ink)',
                              }}
                            >
                              {IMPACTS.map((im) => (
                                <option key={im.k} value={im.k}>
                                  {lang === 'hi' ? im.hi : im.k}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              maxLength={160}
                              value={solFix}
                              onChange={(e) => setSolFix(e.target.value)}
                              placeholder={dict.solFixPh}
                              className="w-full rounded-lg border px-2.5 py-2 text-xs"
                              style={{
                                backgroundColor: 'var(--bg)',
                                borderColor: 'var(--line)',
                                color: 'var(--ink)',
                              }}
                            />
                            <input
                              type="text"
                              maxLength={160}
                              value={solPrev}
                              onChange={(e) => setSolPrev(e.target.value)}
                              placeholder={dict.solPrevPh}
                              className="w-full rounded-lg border px-2.5 py-2 text-xs"
                              style={{
                                backgroundColor: 'var(--bg)',
                                borderColor: 'var(--line)',
                                color: 'var(--ink)',
                              }}
                            />
                            <button
                              type="button"
                              disabled={solBusy}
                              onClick={async () => {
                                if (hasProfanity(solFix) || hasProfanity(solPrev)) {
                                  onToast(dict.solBad);
                                  return;
                                }
                                if (solFix.trim().length < 6 || solPrev.trim().length < 6) {
                                  onToast(dict.solLen);
                                  return;
                                }
                                setSolBusy(true);
                                try {
                                  const ok = await onSubmitSolution(p.id, {
                                    imp: solImp,
                                    fix: solFix.trim(),
                                    prev: solPrev.trim(),
                                  });
                                  if (ok) {
                                    setSolFix('');
                                    setSolPrev('');
                                  }
                                } finally {
                                  setSolBusy(false);
                                }
                              }}
                              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                              style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
                            >
                              {dict.solSub}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Edit Issue Panel */}
                      {canManage && isEditing && editDraft && (
                        <div
                          className="mt-3 pt-3 border-t space-y-2"
                          style={{ borderColor: 'var(--line)' }}
                        >
                          <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                            {dict.editTitle}
                          </p>
                          <select
                            aria-label={dict.catAria}
                            value={editDraft.c}
                            onChange={(e) => setEditDraft({ ...editDraft, c: e.target.value })}
                            className="w-full rounded-lg border px-2.5 py-2 text-xs"
                            style={{
                              backgroundColor: 'var(--bg)',
                              borderColor: 'var(--line)',
                              color: 'var(--ink)',
                            }}
                          >
                            {CATS.map((c) => (
                              <option key={c.k} value={c.k}>
                                {lang === 'hi' ? c.hi : c.k}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            maxLength={80}
                            value={editDraft.pubArea}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, pubArea: e.target.value })
                            }
                            placeholder={dict.phPubLoc}
                            className="w-full rounded-lg border px-2.5 py-2 text-xs"
                            style={{
                              backgroundColor: 'var(--bg)',
                              borderColor: 'var(--line)',
                              color: 'var(--ink)',
                            }}
                          />
                          <input
                            type="text"
                            maxLength={100}
                            value={editDraft.secLm}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, secLm: e.target.value })
                            }
                            placeholder={isOfficialUnlocked ? dict.phSecLoc : dict.editSecHint}
                            className="w-full rounded-lg border px-2.5 py-2 text-xs"
                            style={{
                              backgroundColor: 'var(--bg)',
                              borderColor: 'var(--line)',
                              color: 'var(--ink)',
                            }}
                          />
                          <textarea
                            maxLength={220}
                            rows={2}
                            value={editDraft.t}
                            onChange={(e) => setEditDraft({ ...editDraft, t: e.target.value })}
                            placeholder={dict.phTxt}
                            className="w-full rounded-lg border px-2.5 py-2 text-xs"
                            style={{
                              backgroundColor: 'var(--bg)',
                              borderColor: 'var(--line)',
                              color: 'var(--ink)',
                            }}
                          />

                          <div className="flex flex-wrap items-center gap-2">
                            <label
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed text-xs font-semibold cursor-pointer"
                              style={{
                                backgroundColor: 'var(--greenSoft)',
                                borderColor: 'var(--green)',
                                color: 'var(--green)',
                              }}
                            >
                              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{editDraft.img ? dict.chgPhoto : dict.addPhoto}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  try {
                                    const res = await stampPhoto(
                                      f,
                                      'before',
                                      editDraft.pubArea,
                                      wardLabel,
                                      lang
                                    );
                                    setEditDraft({
                                      ...editDraft,
                                      img: res.dataUrl,
                                      geo: res.meta,
                                      rawGps: res.rawGps,
                                      imgChanged: true,
                                    });
                                    onToast(dict.photoAdded);
                                  } catch {
                                    onToast(dict.badImg);
                                  }
                                }}
                              />
                            </label>
                            {editDraft.img && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditDraft({
                                    ...editDraft,
                                    img: null,
                                    geo: null,
                                    rawGps: null,
                                    imgChanged: true,
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold underline cursor-pointer"
                                style={{ color: 'var(--red)' }}
                              >
                                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                                <span>{dict.remPhoto}</span>
                              </button>
                            )}
                          </div>

                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={async () => {
                                if (editDraft.t.trim().length < 8) {
                                  onToast(dict.errTxt);
                                  return;
                                }
                                if (hasProfanity(editDraft.t) || hasProfanity(editDraft.pubArea)) {
                                  onToast(dict.solBad);
                                  return;
                                }
                                const ok = await onSaveEdit(p, editDraft);
                                if (ok) {
                                  setEditingId(null);
                                  setEditDraft(null);
                                }
                              }}
                              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                              style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
                            >
                              {dict.saveEdit}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditDraft(null);
                              }}
                              className="px-3.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                              style={{ borderColor: 'var(--green)', color: 'var(--green)' }}
                            >
                              {dict.cancelEdit}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Officials Status & After-Photo Controls */}
                      {officialMode && isOfficialUnlocked && (
                        <div
                          className="mt-3 pt-3 border-t flex flex-wrap items-center gap-2"
                          style={{ borderColor: 'var(--line)' }}
                        >
                          <select
                            aria-label={dict.statusAria}
                            value={p.st}
                            onChange={(e) => onUpdateStatus(p, Number(e.target.value))}
                            className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                            style={{
                              backgroundColor: 'var(--bg)',
                              borderColor: 'var(--line)',
                              color: 'var(--ink)',
                            }}
                          >
                            {dict.stn.map((s, idx) => (
                              <option key={s} value={idx}>
                                {s}
                              </option>
                            ))}
                          </select>

                          <label
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                            style={{
                              backgroundColor:
                                p.st === 2 && !p.imgAfter ? 'var(--amberSoft)' : 'var(--greenSoft)',
                              borderColor:
                                p.st === 2 && !p.imgAfter ? 'var(--amber)' : 'var(--green)',
                              color: p.st === 2 && !p.imgAfter ? 'var(--ink)' : 'var(--green)',
                            }}
                          >
                            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{p.imgAfter ? dict.chgAfter : dict.attachAfter}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                try {
                                  const stamped = await stampPhoto(
                                    f,
                                    'after',
                                    pubArea,
                                    wardLabel,
                                    lang
                                  );
                                  await onUploadAfterPhoto(p, stamped);
                                } catch {
                                  onToast(dict.badImg);
                                }
                              }}
                            />
                          </label>

                          {p.imgAfter && (
                            <button
                              type="button"
                              onClick={() => onRemoveAfterPhoto(p)}
                              className="text-xs font-semibold underline cursor-pointer"
                              style={{ color: 'var(--red)' }}
                            >
                              {dict.remAfter}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
    </div>
  );
};
