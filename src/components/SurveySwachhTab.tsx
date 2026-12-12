import React, { useState } from 'react';
import { Check, Copy, Share2, ShieldAlert, Sparkles } from 'lucide-react';
import { I18N, SWACHH_PLAYBOOKS, T } from '../data/i18n';
import type { Lang, MunicipalPoll, SurveyResponse, TrackKey } from '../types/civic';
import { followUpQuestion, hasProfanity, isSwachhOnTopic } from '../utils/civicLogic';

interface SurveySwachhTabProps {
  lang: Lang;
  shareUrl: string;
  polls: MunicipalPoll[];
  pollVotesLocal: Record<string, number>;
  surveys: SurveyResponse[];
  isOfficialUnlocked: boolean;
  onVotePoll: (poll: MunicipalPoll, optIndex: number) => Promise<void>;
  onCreatePoll: (q: string, opts: string[]) => Promise<boolean>;
  onSubmitSurvey: (payload: {
    t: TrackKey;
    a: number[];
    fq: string;
    fa: string;
    sev: number;
  }) => Promise<boolean>;
  onToast: (msg: string) => void;
}

export const SurveySwachhTab: React.FC<SurveySwachhTabProps> = ({
  lang,
  shareUrl,
  polls,
  pollVotesLocal,
  surveys,
  isOfficialUnlocked,
  onVotePoll,
  onCreatePoll,
  onSubmitSurvey,
  onToast,
}) => {
  const dict = I18N[lang];

  // Official Poll Creator state
  const [npQ, setNpQ] = useState('');
  const [npOpts, setNpOpts] = useState(['', '', '', '']);
  const [pollSaving, setPollSaving] = useState(false);

  // Swachh AI state
  const [swInput, setSwInput] = useState('');
  const [swLoading, setSwLoading] = useState(false);
  const [swBlocked, setSwBlocked] = useState(false);
  const [swResult, setSwResult] = useState<{
    title: string;
    points: string[];
    wikiExtract: string;
    shareTxt: string;
  } | null>(null);

  // 30-second Adaptive Priority Survey state
  const [track, setTrack] = useState<TrackKey | null>(null);
  const [answers, setAnswers] = useState<Array<number | null>>([null, null, null]);
  const [followChoice, setFollowChoice] = useState<number | null>(null);
  const [submittingSurvey, setSubmittingSurvey] = useState(false);

  const handlePublishPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQ = npQ.trim();
    const cleanOpts = npOpts.map((s) => s.trim()).filter(Boolean);
    if (cleanQ.length < 5 || cleanOpts.length < 2) {
      onToast(dict.pollNeed);
      return;
    }
    setPollSaving(true);
    try {
      const ok = await onCreatePoll(cleanQ, cleanOpts);
      if (ok) {
        setNpQ('');
        setNpOpts(['', '', '', '']);
      }
    } finally {
      setPollSaving(false);
    }
  };

  const askSwachh = async (queryText: string) => {
    const q = queryText.trim();
    if (!q) return;
    setSwInput(q);
    if (hasProfanity(q) || !isSwachhOnTopic(q)) {
      setSwBlocked(true);
      setSwLoading(false);
      setSwResult(null);
      return;
    }

    setSwBlocked(false);
    setSwLoading(true);
    const ql = q.toLowerCase();
    const match =
      SWACHH_PLAYBOOKS.find((pb) => pb.keys.some((k) => ql.includes(k))) ||
      SWACHH_PLAYBOOKS[SWACHH_PLAYBOOKS.length - 1];

    let wikiExtract = '';
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 2600) : null;
      const wPage = lang === 'hi' ? match.wiki.hi : match.wiki.en;
      const wr = await fetch(
        `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wPage)}`,
        ctrl ? { signal: ctrl.signal } : undefined
      );
      if (timer) clearTimeout(timer);
      if (wr.ok) {
        const wj = (await wr.json()) as { extract?: string };
        if (wj?.extract) {
          wikiExtract =
            wj.extract.length > 240 ? wj.extract.slice(0, 240).trim() + '…' : wj.extract;
        }
      }
    } catch {
      // Wikipedia enrichment is optional; built-in playbook still responds immediately
    }

    const title = match.title[lang];
    const points = match.points[lang];
    const shareTxt = `CivicPulse Swachh AI Tip:\n${title}\n${points.join('\n')}${
      wikiExtract ? `\n\n${wikiExtract}` : ''
    }\n${shareUrl}`;

    setSwLoading(false);
    setSwResult({ title, points, wikiExtract, shareTxt });
  };

  const swachhChips =
    lang === 'hi'
      ? [
          'गीला-सूखा कचरा कैसे अलग करें?',
          'घर पर खाद कैसे बनाएँ?',
          'कचरा जलाने के विकल्प',
          'मानसून में नाली सुरक्षा',
        ]
      : [
          'How to segregate wet & dry waste?',
          'Zero-cost home composting',
          'Alternatives to burning waste',
          'Monsoon drain care',
        ];

  const done3 = answers.every((v) => v !== null);
  const currentTrackCfg = track ? T[track] : null;
  const followUp =
    currentTrackCfg && done3
      ? followUpQuestion(currentTrackCfg, answers as number[], lang)
      : null;

  const handleSurveySubmit = async () => {
    if (!track || !currentTrackCfg || !done3 || followChoice === null || !followUp) return;
    setSubmittingSurvey(true);
    try {
      const nums = answers as number[];
      const sev =
        nums.reduce((s, v, i) => s + v / (currentTrackCfg.qs[i].o[lang].length - 1), 0) / 3;
      const ok = await onSubmitSurvey({
        t: track,
        a: nums,
        fq: followUp.q,
        fa: followUp.o[followChoice],
        sev,
      });
      if (ok) {
        setTrack(null);
        setAnswers([null, null, null]);
        setFollowChoice(null);
      }
    } finally {
      setSubmittingSurvey(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Official Municipal Polls & Swachh AI */}
      <div className="lg:col-span-6 space-y-6">
        {/* Official Municipal Polls */}
        <section className="space-y-3">
          <h2 className="font-head text-xl font-bold" style={{ color: 'var(--ink)' }}>
            {dict.pollHdr}
          </h2>

          {isOfficialUnlocked && (
            <form
              onSubmit={handlePublishPoll}
              className="rounded-2xl border p-4 space-y-2.5"
              style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
            >
              <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                {dict.pollNewHdr}
              </p>
              <input
                type="text"
                maxLength={140}
                value={npQ}
                onChange={(e) => setNpQ(e.target.value)}
                placeholder={dict.pollQPh}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--line)',
                  color: 'var(--ink)',
                }}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {npOpts.map((val, idx) => (
                  <input
                    key={idx}
                    type="text"
                    maxLength={60}
                    value={val}
                    onChange={(e) => {
                      const next = npOpts.slice();
                      next[idx] = e.target.value;
                      setNpOpts(next);
                    }}
                    placeholder={`${dict.pollOptPh} ${idx + 1}`}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'var(--bg)',
                      borderColor: 'var(--line)',
                      color: 'var(--ink)',
                    }}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={pollSaving}
                className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
              >
                {dict.pollPub}
              </button>
            </form>
          )}

          {polls.length === 0 ? (
            <div
              className="rounded-2xl border p-4 text-sm"
              style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)', color: 'var(--mute)' }}
            >
              {dict.pollEmpty}
            </div>
          ) : (
            <div className="space-y-3">
              {polls
                .slice()
                .sort((a, b) => b.at - a.at)
                .map((pl) => {
                  const tot = pl.votes.reduce((s, n) => s + (Number(n) || 0), 0);
                  const chosen = pollVotesLocal[pl.id];
                  const voted = chosen !== undefined;
                  return (
                    <div
                      key={pl.id}
                      className="rounded-2xl border p-4 space-y-2.5"
                      style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
                    >
                      <p className="font-bold text-sm sm:text-base" style={{ color: 'var(--ink)' }}>
                        {pl.q}
                      </p>
                      <div className="space-y-2">
                        {pl.opts.map((opt, idx) => {
                          const v = pl.votes[idx] || 0;
                          const pct = tot ? Math.round((v * 100) / tot) : 0;
                          const isChosen = chosen === idx;
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={voted}
                              onClick={() => onVotePoll(pl, idx)}
                              className="relative w-full text-left rounded-xl border px-3.5 py-2.5 text-sm overflow-hidden flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default"
                              style={{
                                backgroundColor: 'var(--bg)',
                                borderColor: isChosen ? 'var(--green)' : 'var(--line)',
                                fontWeight: isChosen ? 700 : 500,
                                color: 'var(--ink)',
                              }}
                            >
                              <span
                                className="absolute inset-y-0 left-0 transition-all duration-300"
                                style={{
                                  width: voted ? `${pct}%` : '0%',
                                  backgroundColor: 'var(--greenSoft)',
                                }}
                                aria-hidden="true"
                              />
                              <span className="relative z-10 flex items-center gap-1.5">
                                {isChosen && (
                                  <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--green)' }} />
                                )}
                                <span>{opt}</span>
                              </span>
                              {voted && (
                                <span className="relative z-10 text-xs font-semibold tabular-nums">
                                  {pct}% ({v})
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-xs tabular-nums" style={{ color: 'var(--mute)' }}>
                        {tot} {dict.pollVotes}
                        {voted ? ` · ${dict.pollVoted}` : ''}
                      </p>
                    </div>
                  );
                })}
            </div>
          )}
        </section>

        {/* Swachh AI Assistant */}
        <section className="space-y-3">
          <h2 className="font-head text-xl font-bold" style={{ color: 'var(--ink)' }}>
            {dict.swachhHdr}
          </h2>
          <div
            className="rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--card)', borderColor: 'var(--green)' }}
          >
            <p className="text-xs sm:text-sm" style={{ color: 'var(--mute)' }}>
              {dict.swachhSub}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {swachhChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => askSwachh(chip)}
                  className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--line)',
                    color: 'var(--ink)',
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askSwachh(swInput);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                maxLength={140}
                value={swInput}
                onChange={(e) => setSwInput(e.target.value)}
                placeholder={dict.swachhPh}
                aria-label={dict.swachhHdr}
                className="flex-1 rounded-xl border px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--line)',
                  color: 'var(--ink)',
                }}
              />
              <button
                type="submit"
                disabled={swLoading}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
                style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{swLoading ? '...' : dict.swachhGo}</span>
              </button>
            </form>

            {swBlocked && (
              <div
                className="rounded-xl border p-3 text-sm flex items-start gap-2"
                style={{
                  backgroundColor: 'var(--redSoft)',
                  borderColor: 'var(--red)',
                  color: 'var(--red)',
                }}
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{dict.swachhGuard}</span>
              </div>
            )}

            {!swBlocked && swResult && (
              <div
                className="rounded-xl border p-3.5 space-y-2 text-sm"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}
              >
                <p className="font-bold" style={{ color: 'var(--green)' }}>
                  {swResult.title}
                </p>
                <ul className="space-y-1 text-xs sm:text-sm list-disc pl-4">
                  {swResult.points.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
                {swResult.wikiExtract && (
                  <p
                    className="pt-2 border-t text-xs"
                    style={{ borderColor: 'var(--line)', color: 'var(--mute)' }}
                  >
                    <strong>{dict.swachhWiki}: </strong>
                    {swResult.wikiExtract}
                  </p>
                )}
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(swResult.shareTxt)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold"
                    style={{ borderColor: 'var(--green)', color: 'var(--green)' }}
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{dict.swachhShare}</span>
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(swResult.shareTxt);
                        onToast(dict.tipCopied);
                      } catch {
                        onToast(dict.copyFb);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                    style={{ borderColor: 'var(--line)', color: 'var(--ink)', backgroundColor: 'var(--card)' }}
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{dict.copyTip}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Right Column: 30-Second Ward Priority Survey */}
      <section className="lg:col-span-6 space-y-3">
        <div>
          <h2 className="font-head text-xl font-bold" style={{ color: 'var(--ink)' }}>
            {dict.srvHdr}
          </h2>
          <p className="text-sm" style={{ color: 'var(--mute)' }}>
            {dict.srvSub}
          </p>
        </div>

        {!track || !currentTrackCfg ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(Object.keys(T) as TrackKey[]).map((k) => {
              const count = surveys.filter((r) => r.t === k).length;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setTrack(k);
                    setAnswers([null, null, null]);
                    setFollowChoice(null);
                  }}
                  className="text-left rounded-2xl border p-4 flex flex-col gap-1.5 cursor-pointer transition-colors hover:border-emerald-700"
                  style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
                >
                  <span className="text-2xl" aria-hidden="true">
                    {T[k].ic}
                  </span>
                  <span className="font-bold text-sm leading-snug" style={{ color: 'var(--ink)' }}>
                    {T[k].n[lang]}
                  </span>
                  <span className="text-xs tabular-nums" style={{ color: 'var(--mute)' }}>
                    {count} {count === 1 ? dict.resp1 : dict.respN}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setTrack(null);
                setAnswers([null, null, null]);
                setFollowChoice(null);
              }}
              className="text-sm font-bold underline cursor-pointer"
              style={{ color: 'var(--green)' }}
            >
              {dict.allTopics}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-head text-lg font-bold" style={{ color: 'var(--ink)' }}>
                {currentTrackCfg.ic} {currentTrackCfg.n[lang]}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--mute)' }}>
                  {dict.stepLbl} {answers.filter((a) => a !== null).length + (followChoice !== null ? 1 : 0)}/4
                </span>
                <div className="flex items-center gap-1" aria-hidden="true">
                  {[0, 1, 2, 3].map((stepIdx) => {
                    const filled = stepIdx < 3 ? answers[stepIdx] !== null : followChoice !== null;
                    return (
                      <span
                        key={stepIdx}
                        className="w-4 h-1.5 rounded-sm transition-colors"
                        style={{ backgroundColor: filled ? 'var(--green)' : 'var(--line)' }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {currentTrackCfg.qs.map((qItem, qIdx) => (
              <div
                key={qIdx}
                className="rounded-2xl border p-4 space-y-2.5"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
              >
                <p className="font-bold text-sm" style={{ color: 'var(--ink)' }}>
                  {qIdx + 1}. {qItem.q[lang]}
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {qItem.o[lang].map((opt, optIdx) => {
                    const selected = answers[qIdx] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          const next = answers.slice();
                          next[qIdx] = optIdx;
                          setAnswers(next);
                          setFollowChoice(null);
                        }}
                        className="text-left rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition-colors"
                        style={{
                          backgroundColor: selected ? 'var(--greenSoft)' : 'var(--bg)',
                          borderColor: selected ? 'var(--green)' : 'var(--line)',
                          fontWeight: selected ? 700 : 500,
                          color: 'var(--ink)',
                        }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {done3 && followUp && (
              <div className="space-y-2">
                <p className="text-xs font-semibold" style={{ color: 'var(--mute)' }}>
                  <span className="font-bold mr-1.5" style={{ color: 'var(--amber)' }}>
                    {dict.aiFu}:
                  </span>
                  {followUp.why}
                </p>
                <div
                  className="rounded-2xl border p-4 space-y-2.5"
                  style={{ backgroundColor: 'var(--amberSoft)', borderColor: 'var(--amber)' }}
                >
                  <p className="font-bold text-sm" style={{ color: 'var(--ink)' }}>
                    4. {followUp.q}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {followUp.o.map((opt, optIdx) => {
                      const selected = followChoice === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setFollowChoice(optIdx)}
                          className="text-left rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition-colors"
                          style={{
                            backgroundColor: selected ? 'var(--greenSoft)' : 'var(--card)',
                            borderColor: selected ? 'var(--green)' : 'var(--line)',
                            fontWeight: selected ? 700 : 500,
                            color: 'var(--ink)',
                          }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={!done3 || followChoice === null || submittingSurvey}
              onClick={handleSurveySubmit}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-45 min-h-[44px]"
              style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
            >
              {submittingSurvey ? '...' : dict.subBtn}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
