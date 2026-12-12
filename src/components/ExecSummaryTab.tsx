import React, { useState } from 'react';
import {
  Copy,
  Database,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Lock,
  Share2,
} from 'lucide-react';
import { FIX, I18N, T } from '../data/i18n';
import type {
  DecryptedLocation,
  GovtProject,
  IssuePost,
  Lang,
  MunicipalPoll,
  SurveyResponse,
} from '../types/civic';
import {
  analyzeCivicData,
  buildCsvReport,
  buildOfficialBrief,
  catLabel,
  fmtLatLng,
  inr,
  mapUrlFor,
  postPubArea,
  sortByPriority,
} from '../utils/civicLogic';
import { OfficialAuthBox } from './OfficialAuthBox';

interface ExecSummaryTabProps {
  lang: Lang;
  pin: string;
  wardLabel: string;
  posts: IssuePost[];
  surveys: SurveyResponse[];
  polls: MunicipalPoll[];
  projects: GovtProject[];
  isOfficialUnlocked: boolean;
  decCache: Record<string, DecryptedLocation>;
  nowMs: number;
  onUnlock: (pass: string) => Promise<boolean>;
  onLock: () => void;
  onStampDispatched: (openIssues: IssuePost[]) => Promise<void>;
  onToast: (msg: string) => void;
}

function downloadFile(name: string, mime: string, content: string) {
  const b = new Blob([content], { type: mime });
  const u = URL.createObjectURL(b);
  const a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}

export const ExecSummaryTab: React.FC<ExecSummaryTabProps> = ({
  lang,
  pin,
  wardLabel,
  posts,
  surveys,
  polls,
  projects,
  isOfficialUnlocked,
  decCache,
  nowMs,
  onUnlock,
  onLock,
  onStampDispatched,
  onToast,
}) => {
  const dict = I18N[lang];
  const [copyFallbackText, setCopyFallbackText] = useState<string | null>(null);

  const analysis = analyzeCivicData(posts, surveys, pin, lang, nowMs);
  const briefText = analysis.N
    ? buildOfficialBrief(analysis, wardLabel, lang, isOfficialUnlocked, decCache)
    : '';

  const handlePdfAndEmail = async () => {
    if (!isOfficialUnlocked || !analysis.N) return;
    const openList = analysis.P.filter((p) => p.st !== 2);
    await onStampDispatched(openList);
    onToast(dict.dispatchedToast);
    const mailHref = `mailto:?subject=${encodeURIComponent(
      `CivicPulse Official Briefing — ${wardLabel}`
    )}&body=${encodeURIComponent(briefText)}`;
    try {
      window.print();
    } catch {
      onToast(dict.printErr);
    }
    setTimeout(() => {
      const ml = document.createElement('a');
      ml.href = mailHref;
      ml.click();
    }, 450);
  };

  const handleCsvDownload = () => {
    if (!isOfficialUnlocked || !analysis.N) return;
    const csv = buildCsvReport(analysis, lang, decCache, wardLabel, nowMs);
    downloadFile(
      `civicpulse-${pin}-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8',
      csv
    );
  };

  const handleJsonDownload = () => {
    if (!isOfficialUnlocked) return;
    const snap = {
      exportedAt: new Date().toISOString(),
      jurisdiction: wardLabel,
      pin,
      issues: posts,
      decryptedLocations: decCache,
      surveys,
      polls,
      projects,
    };
    downloadFile(
      `civicpulse-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json',
      JSON.stringify(snap, null, 2)
    );
  };

  const handleCopyBrief = async () => {
    if (!briefText) return;
    try {
      await navigator.clipboard.writeText(briefText);
      onToast(dict.copied);
      setCopyFallbackText(null);
    } catch {
      setCopyFallbackText(briefText);
      onToast(dict.copyFb);
    }
  };

  const barColor =
    analysis.score >= 75 ? 'var(--red)' : analysis.score >= 50 ? 'var(--amber)' : 'var(--green)';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="font-head text-2xl font-bold text-balance" style={{ color: 'var(--ink)' }}>
          {dict.sumHdr}
        </h2>
        <div className="w-full md:w-96">
          <OfficialAuthBox
            lang={lang}
            isUnlocked={isOfficialUnlocked}
            onUnlock={onUnlock}
            onLock={onLock}
            onToast={onToast}
          />
        </div>
      </div>

      {analysis.N === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
        >
          <p className="font-bold text-base mb-1" style={{ color: 'var(--ink)' }}>
            {dict.noData}
          </p>
          <p className="text-sm" style={{ color: 'var(--mute)' }}>
            {dict.noDataSub}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Analytics Column */}
          <div className="lg:col-span-7 space-y-4">
            {/* Urgency Gauge */}
            <div className="rounded-2xl border cp-card p-5">
              <p className="text-sm font-bold mb-3" style={{ color: 'var(--ink)' }}>
                {dict.urgTitle}
              </p>
              <div className="flex items-center gap-5">
                <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                    <circle
                      cx="40"
                      cy="40"
                      r="33"
                      fill="none"
                      stroke="var(--line)"
                      strokeWidth="7"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="33"
                      fill="none"
                      stroke={barColor}
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 33}
                      strokeDashoffset={2 * Math.PI * 33 * (1 - analysis.score / 100)}
                      style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                    />
                  </svg>
                  <span
                    className="absolute font-head text-2xl font-extrabold tabular-nums"
                    style={{ color: 'var(--ink)' }}
                  >
                    {analysis.score}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-base mb-1" style={{ color: barColor }}>
                    {analysis.band} {dict.urgWord}
                  </div>
                  <div
                    className="h-2 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--line)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${analysis.score}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs" style={{ color: 'var(--mute)' }}>
                    {dict.urgNote}
                  </p>
                </div>
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-3 gap-3">
              <div
                className="rounded-2xl border p-3.5 text-center"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
              >
                <div className="font-head text-2xl font-extrabold tabular-nums">{analysis.P.length}</div>
                <div className="text-xs" style={{ color: 'var(--mute)' }}>
                  {dict.kpiPosts}
                </div>
              </div>
              <div
                className="rounded-2xl border p-3.5 text-center"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
              >
                <div className="font-head text-2xl font-extrabold tabular-nums">{analysis.R.length}</div>
                <div className="text-xs" style={{ color: 'var(--mute)' }}>
                  {dict.kpiReplies}
                </div>
              </div>
              <div
                className="rounded-2xl border p-3.5 text-center"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
              >
                <div
                  className="font-head text-2xl font-extrabold tabular-nums"
                  style={{ color: analysis.breaches > 0 ? 'var(--red)' : 'var(--ink)' }}
                >
                  {analysis.breaches}
                </div>
                <div className="text-xs" style={{ color: 'var(--mute)' }}>
                  {dict.kpiBreach}
                </div>
              </div>
            </div>

            {/* Evidence summary text strip */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold px-1" style={{ color: 'var(--mute)' }}>
              <span>
                {dict.resRate}:{' '}
                <strong style={{ color: 'var(--ink)' }}>
                  {analysis.P.length ? `${Math.round((analysis.res / analysis.P.length) * 100)}%` : '–'}
                </strong>
              </span>
              {analysis.photos > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {analysis.photos} {dict.photoEvidence}
                  </span>
                </>
              )}
              {analysis.verified > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span style={{ color: 'var(--green)' }}>
                    {analysis.verified} {dict.verifiedFixes}
                  </span>
                </>
              )}
            </div>

            {/* Resource Allocation Engine */}
            {analysis.alloc.length > 0 && (
              <div
                className="rounded-2xl border p-5 space-y-3"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
              >
                <div>
                  <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                    {dict.allocHdr}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--mute)' }}>
                    {dict.allocSub}
                  </p>
                </div>
                <div
                  className="flex h-3 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--line)' }}
                >
                  {analysis.alloc.map((x) => (
                    <div
                      key={x.k}
                      style={{ width: `${x.pct}%`, backgroundColor: T[x.k].col }}
                      title={`${dict.trkShort[x.k]}: ${x.pct}%`}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {analysis.alloc.map((x) => (
                    <div key={x.k} className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: T[x.k].col }}
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">
                        <strong>{x.pct}%</strong> {dict.trkShort[x.k]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Priority Fixes */}
            <div
              className="rounded-2xl border p-5 space-y-4"
              style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
            >
              <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                {dict.fixesHdr}
              </p>
              <div className="divide-y" style={{ borderColor: 'var(--line)' }}>
                {analysis.ranked.map((x, idx) => {
                  const f = FIX[x.k];
                  return (
                    <div key={x.k} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="text-xs font-semibold tabular-nums" style={{ color: idx === 0 ? 'var(--amber)' : 'var(--green)' }}>
                        #{idx + 1} · {x.votes} {dict.votesWord} · {x.resp} {dict.srvWord} · {x.pct}%
                      </div>
                      <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                        {f[lang][0]}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--mute)' }}>
                        {f[lang][1]}
                      </p>
                      <p className="text-xs font-bold tabular-nums" style={{ color: 'var(--green)' }}>
                        {dict.savesPre}
                        {inr(f.s)}
                        {dict.savesSuf}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Analytics & Export Column */}
          <div className="lg:col-span-5 space-y-4">
            {/* Root-cause & Hotspot Clustering */}
            <div
              className="rounded-2xl border p-5 space-y-3"
              style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
            >
              <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                {dict.patHdr}
              </p>

              {analysis.locL.length > 0 && (
                <div>
                  <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--mute)' }}>
                    {dict.locsLbl}
                  </p>
                  <ul className="space-y-1 text-xs">
                    {analysis.locL.map((loc) => (
                      <li key={loc.n} className="flex items-center justify-between gap-2">
                        <span className="font-medium truncate">{loc.n}</span>
                        <span className="tabular-nums shrink-0" style={{ color: 'var(--mute)' }}>
                          ×{loc.c}
                          {loc.c > 1 ? ` · ${dict.hotspot}` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {analysis.srvSignals.length > 0 && (
                <div className="pt-2 border-t" style={{ borderColor: 'var(--line)' }}>
                  <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--mute)' }}>
                    {dict.srvInsLbl}
                  </p>
                  <div className="text-xs flex flex-wrap gap-x-3 gap-y-1">
                    {analysis.srvSignals.map((sig) => (
                      <span key={sig.w} className="tabular-nums">
                        {sig.w} <strong>×{sig.c}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t" style={{ borderColor: 'var(--line)' }}>
                <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--mute)' }}>
                  {dict.termsLbl}
                </p>
                {analysis.wordL.length > 0 ? (
                  <div className="text-xs flex flex-wrap gap-x-3 gap-y-1">
                    {analysis.wordL.map((term) => (
                      <span key={term.w} className="tabular-nums">
                        {term.w} <strong>×{term.c}</strong>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--mute)' }}>
                    {dict.noTerms}
                  </p>
                )}
              </div>

              {analysis.P.length > 0 && (
                <div className="pt-2 border-t" style={{ borderColor: 'var(--line)' }}>
                  <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--mute)' }}>
                    {dict.decLocHdr}
                  </p>
                  {isOfficialUnlocked ? (
                    <div className="space-y-2">
                      {sortByPriority(analysis.P, nowMs)
                        .filter((p) => decCache[p.id])
                        .map((p) => {
                          const dc = decCache[p.id];
                          const mu = mapUrlFor(dc, p, wardLabel, lang);
                          return (
                            <div
                              key={p.id}
                              className="rounded-xl border p-2.5 text-xs space-y-0.5"
                              style={{
                                backgroundColor: 'var(--greenSoft)',
                                borderColor: 'var(--green)',
                              }}
                            >
                              <div className="font-bold" style={{ color: 'var(--green)' }}>
                                {p.ticketId} · {catLabel(p.c, lang)} · {postPubArea(p, lang)}
                              </div>
                              <div>
                                <strong>{dict.decLm}: </strong>
                                {dc.lm || '—'} ·{' '}
                                <span className="font-mono-num">
                                  {fmtLatLng(dc.lat, dc.lng, lang)}
                                </span>
                              </div>
                              {mu && (
                                <a
                                  href={mu}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-bold underline"
                                  style={{ color: 'var(--green)' }}
                                >
                                  <span>{dict.openMap}</span>
                                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <p className="flex items-start gap-1.5 text-xs" style={{ color: 'var(--mute)' }}>
                      <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{dict.decMaskNote}</span>
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Baseline Survey Cost Savings */}
            <div
              className="rounded-2xl border p-5 space-y-2.5"
              style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
            >
              <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                {dict.costHdr}
              </p>
              <div className="flex justify-between items-center text-sm">
                <span>
                  {dict.soFar} ({analysis.N} {dict.inputs})
                </span>
                <span className="font-bold tabular-nums" style={{ color: 'var(--green)' }}>
                  {inr(analysis.saveRs)} · {analysis.saveHr.toFixed(1)} {dict.hrs}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span>{dict.at1k}</span>
                <span className="font-bold tabular-nums" style={{ color: 'var(--green)' }}>
                  {inr(analysis.proj)} · {Math.round(analysis.projHr)} {dict.hrs}
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--mute)' }}>
                {dict.costNote}
              </p>
            </div>

            {/* 1-Click Admin Data Extractor */}
            <div
              className="rounded-2xl border p-5 space-y-2.5"
              style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
            >
              <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                {dict.extHdr}
              </p>
              {isOfficialUnlocked ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handlePdfAndEmail}
                    className="w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                    style={{ backgroundColor: 'var(--amber)', color: '#2a1d00' }}
                  >
                    <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{dict.btnPdfMail}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCsvDownload}
                    className="w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                    style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
                  >
                    <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{dict.btnCsv}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleJsonDownload}
                    className="w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer text-white"
                    style={{ backgroundColor: 'var(--blue)' }}
                  >
                    <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{dict.btnJson}</span>
                  </button>
                </div>
              ) : (
                <p className="flex items-start gap-1.5 text-xs" style={{ color: 'var(--mute)' }}>
                  <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{dict.extLock}</span>
                </p>
              )}
            </div>

            {/* Copy Brief & WhatsApp */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleCopyBrief}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
              >
                <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{dict.cpyBtn}</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(briefText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2"
                style={{ borderColor: 'var(--green)', color: 'var(--green)' }}
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{dict.waBriefBtn}</span>
              </a>
              {copyFallbackText && (
                <textarea
                  readOnly
                  rows={6}
                  value={copyFallbackText}
                  onFocus={(e) => e.target.select()}
                  className="w-full rounded-xl border p-3 text-xs font-mono-num"
                  style={{
                    backgroundColor: 'var(--card)',
                    borderColor: 'var(--line)',
                    color: 'var(--ink)',
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Printable A4 Official Municipal Ward Dossier (hidden on screen, shown in @media print) */}
      <PrintDossier
        lang={lang}
        pin={pin}
        wardLabel={wardLabel}
        analysis={analysis}
        isOfficialUnlocked={isOfficialUnlocked}
        decCache={decCache}
        nowMs={nowMs}
      />
    </div>
  );
};

interface PrintDossierProps {
  lang: Lang;
  pin: string;
  wardLabel: string;
  analysis: ReturnType<typeof analyzeCivicData>;
  isOfficialUnlocked: boolean;
  decCache: Record<string, DecryptedLocation>;
  nowMs: number;
}

const PrintDossier: React.FC<PrintDossierProps> = ({
  lang,
  pin,
  wardLabel,
  analysis,
  isOfficialUnlocked,
  decCache,
  nowMs,
}) => {
  const dict = I18N[lang];
  const hi = lang === 'hi';
  if (!analysis.N) return <div id="printDossier" aria-hidden="true" />;

  const d = new Date().toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const ref = `CP-${pin === 'ALL' ? 'ALL' : pin}-${new Date().getFullYear()}`;
  const resRate = analysis.P.length
    ? `${Math.round((analysis.res / analysis.P.length) * 100)}%`
    : '–';
  const topOpen = sortByPriority(analysis.P, nowMs)
    .filter((p) => p.st !== 2)
    .slice(0, 5);

  return (
    <div id="printDossier" aria-hidden="true">
      <div className="pd-hdr">
        <div>
          <h1 className="pd-title">
            {hi ? 'आधिकारिक नगर पालिका वार्ड डोज़ियर' : 'OFFICIAL MUNICIPAL WARD DOSSIER'}
          </h1>
          <div className="pd-sub">
            CivicPulse Municipal Intelligence · Encrypted Civic Governance Report
          </div>
        </div>
        <div className="pd-meta">
          <b>{hi ? 'क्षेत्र: ' : 'Jurisdiction: '}</b>
          {wardLabel}
          <br />
          <b>{hi ? 'दिनांक: ' : 'Date: '}</b>
          {d} &nbsp;|&nbsp; <b>Ref:</b> {ref}
        </div>
      </div>

      <div className="pd-grid">
        <div
          className={`pd-kpi ${
            analysis.score >= 75 ? 'crit' : analysis.score >= 50 ? 'warn' : ''
          }`}
        >
          <b>
            {analysis.score}/100 ({analysis.band})
          </b>
          <span>{dict.urgTitle}</span>
        </div>
        <div className="pd-kpi">
          <b>
            {analysis.P.length} / {resRate}
          </b>
          <span>
            {dict.kpiPosts} / {dict.resRate}
          </span>
        </div>
        <div className={`pd-kpi ${analysis.breaches ? 'crit' : ''}`}>
          <b>{analysis.breaches}</b>
          <span>{dict.kpiBreach} (&gt;48h)</span>
        </div>
        <div className="pd-kpi">
          <b>{inr(analysis.saveRs)}</b>
          <span>{hi ? 'सर्वे बचत (₹350/घर)' : 'Survey Savings (₹350/hh)'}</span>
        </div>
      </div>

      <div className="pd-sec">
        <h3>
          {hi
            ? '1. शीर्ष टिकट, डिक्रिप्टेड स्थान और नागरिक समाधान प्रस्ताव'
            : '1. Priority Tickets, Decrypted Locations & Citizen Prevention Proposals'}
        </h3>
        <table className="pd-tbl">
          <thead>
            <tr>
              <th>Ticket ID</th>
              <th>{hi ? 'समस्या व वोट' : 'Issue & Votes'}</th>
              <th>{hi ? 'सटीक स्थान / मैप' : 'Decrypted Location / Map'}</th>
              <th>{hi ? 'नागरिक समाधान व रोकथाम' : 'Citizen Proposal'}</th>
            </tr>
          </thead>
          <tbody>
            {topOpen.length > 0 ? (
              topOpen.map((p) => {
                const dc = isOfficialUnlocked ? decCache[p.id] : undefined;
                const mu = dc ? mapUrlFor(dc, p, wardLabel, lang) : '';
                const props = (p.comments || [])
                  .filter((c) => !c.archived && (c.flags || 0) < 3)
                  .slice(0, 2);
                return (
                  <tr key={p.id}>
                    <td>
                      <b>{p.ticketId}</b>
                    </td>
                    <td>
                      {catLabel(p.c, lang)} ({p.v}▲)
                      <br />
                      {p.t}
                    </td>
                    <td>
                      {postPubArea(p, lang)}
                      {dc ? (
                        <>
                          <br />
                          <b>{dc.lm || '—'}</b>
                          {mu ? (
                            <>
                              <br />
                              {mu}
                            </>
                          ) : null}
                        </>
                      ) : (
                        ' 🔒'
                      )}
                    </td>
                    <td>
                      {props.length > 0
                        ? props.map((c, idx) => (
                            <div key={c.id || idx}>
                              • [{c.imp}] {c.fix} / {c.prev}
                            </div>
                          ))
                        : '—'}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4}>{hi ? 'कोई लंबित टिकट नहीं' : 'No open tickets pending'}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pd-sec">
        <div className="pd-two">
          <div className="pd-box">
            <h3>{hi ? '2. संसाधन आवंटन' : '2. Resource Allocation'}</h3>
            <ul>
              {analysis.alloc.map((x) => (
                <li key={x.k}>
                  <b>
                    {x.pct}% {dict.trkShort[x.k]}
                  </b>{' '}
                  — {FIX[x.k][lang][0]}
                </li>
              ))}
            </ul>
          </div>
          <div className="pd-box">
            <h3>{hi ? '3. हॉटस्पॉट व सर्वे संकेत' : '3. Hotspots & Survey Signals'}</h3>
            <ul>
              {analysis.locL.map((loc) => (
                <li key={loc.n}>
                  <b>{loc.n}</b>: {loc.c} ({loc.v}▲)
                </li>
              ))}
              {analysis.srvSignals.length > 0 && (
                <li>
                  <b>{hi ? 'सर्वे संकेत' : 'Survey Signals'}: </b>
                  {analysis.srvSignals.map((x) => x.w).join(', ')}
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      <div className="pd-roi">
        <div>
          <b>{hi ? 'ऑडिट प्रमाण: ' : 'Audit Proof: '}</b>
          {analysis.photos} EXIF-free photos ({analysis.verified} Before/After) ·{' '}
          {analysis.saveHr.toFixed(1)} staff hrs saved
        </div>
        <div>
          <b>1,000 Households Baseline: </b>
          {inr(analysis.proj)}
        </div>
      </div>

      <div className="pd-sign">
        <div>
          <div className="pd-line" />
          {hi ? 'वार्ड पार्षद / अध्यक्ष के हस्ताक्षर व मुहर' : 'Ward Councillor Signature & Stamp'}
        </div>
        <div>
          <div className="pd-line" />
          {hi ? 'वार्ड अधिकारी / सफ़ाई निरीक्षक' : 'Ward Officer / Sanitation Inspector'}
        </div>
      </div>
      <div className="pd-foot">CivicPulse — Built by Rydham Rathore</div>
    </div>
  );
};
