import React, { useState } from 'react';
import { Award, Building2, ChevronDown, MapPin, Moon, Sprout, Sun } from 'lucide-react';
import { I18N, PINS } from '../data/i18n';
import type { GovtProject, Lang, TabKey } from '../types/civic';

interface HeaderBarProps {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  activeTab: TabKey;
  onSelectTab: (t: TabKey) => void;
  pin: string;
  wardLabel: string;
  onSelectPin: (pin: string, labelEn: string, labelHi: string) => void;
  projects: GovtProject[];
  isOfficialUnlocked: boolean;
  onAdvanceProject: (proj: GovtProject) => Promise<void>;
  onCreateProject: (data: { title: string; ticketId: string; targetDate: string }) => Promise<void>;
  cloudState: 'live' | 'sync' | 'err';
  myReportedCount: number;
  myUpvotedCount: number;
  mySurveysCount: number;
  onToast: (msg: string) => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  lang,
  onChangeLang,
  theme,
  onToggleTheme,
  activeTab,
  onSelectTab,
  pin,
  wardLabel,
  onSelectPin,
  projects,
  isOfficialUnlocked,
  onAdvanceProject,
  onCreateProject,
  cloudState,
  myReportedCount,
  myUpvotedCount,
  mySurveysCount,
  onToast,
}) => {
  const dict = I18N[lang];
  const [pinOpen, setPinOpen] = useState(false);
  const [projOpen, setProjOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [cPin, setCPin] = useState('');
  const [cPlace, setCPlace] = useState('');
  const [prjTitle, setPrjTitle] = useState('');
  const [prjTkt, setPrjTkt] = useState('');
  const [prjDate, setPrjDate] = useState('');
  const [savingProj, setSavingProj] = useState(false);

  const openProjCount = projects.filter((p) => p.stage < 2).length;
  const totalActions = myReportedCount + myUpvotedCount + mySurveysCount;
  const isChamp = totalActions >= 3;

  const hasPreset = PINS.some((x) => x.pin === pin);

  const handlePinSelect = (val: string) => {
    if (val === 'CUSTOM') {
      setCustomOpen(true);
      return;
    }
    setCustomOpen(false);
    const f = PINS.find((x) => x.pin === val);
    if (f) {
      onSelectPin(f.pin, f.en, f.hi);
    }
    setPinOpen(false);
  };

  const handleCustomPinGo = () => {
    const cleanPin = cPin.trim();
    const cleanPlace = cPlace.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      onToast(dict.pinErr);
      return;
    }
    const lbl = cleanPin + (cleanPlace ? ` · ${cleanPlace}` : '');
    onSelectPin(cleanPin, lbl, lbl);
    setCPin('');
    setCPlace('');
    setCustomOpen(false);
    setPinOpen(false);
  };

  const handleCreateProj = async (e: React.FormEvent) => {
    e.preventDefault();
    const ttl = prjTitle.trim();
    if (ttl.length < 4 || savingProj) return;
    setSavingProj(true);
    try {
      await onCreateProject({
        title: ttl,
        ticketId: prjTkt.trim(),
        targetDate: prjDate || new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10),
      });
      setPrjTitle('');
      setPrjTkt('');
      setPrjDate('');
    } finally {
      setSavingProj(false);
    }
  };

  const syncText =
    cloudState === 'err' ? dict.cloudErr : cloudState === 'sync' ? dict.cloudSync : dict.cloudLive;

  return (
    <header className="border-b" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--card)' }}>
      {/* Top Bar Contract: Zone 1 Brand — Zone 2 Nav Links — Zone 3 Language Toggle */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 md:gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('tabFeed');
          }}
          className="font-head text-2xl font-extrabold tracking-tight whitespace-nowrap shrink-0 no-underline"
          style={{ color: 'var(--ink)' }}
        >
          Civic<span style={{ color: 'var(--green)' }}>Pulse</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-semibold"
        >
          {(
            [
              { k: 'tabFeed', label: dict.tab1 },
              { k: 'tabSurvey', label: dict.tab2 },
              { k: 'tabExec', label: dict.tab3 },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.k;
            return (
              <button
                key={tab.k}
                type="button"
                onClick={() => onSelectTab(tab.k)}
                className="py-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2"
                style={{
                  color: active ? 'var(--green)' : 'var(--mute)',
                  borderColor: active ? 'var(--green)' : 'transparent',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            id="themeBtn"
            onClick={onToggleTheme}
            aria-label={dict.toggleThemeAria}
            title={theme === 'dark' ? dict.themeLight : dict.themeDark}
            className="p-2 rounded-lg border cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--line)',
              color: 'var(--ink)',
            }}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <div
            role="group"
            aria-label="Language toggle"
            className="inline-flex rounded-lg p-0.5 border"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}
          >
            <button
              type="button"
              id="langEn"
              onClick={() => onChangeLang('en')}
              className="px-2.5 py-1 text-xs font-bold rounded-md whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor: lang === 'en' ? 'var(--green)' : 'transparent',
                color: lang === 'en' ? 'var(--onb)' : 'var(--mute)',
              }}
            >
              EN
            </button>
            <button
              type="button"
              id="langHi"
              onClick={() => onChangeLang('hi')}
              className="px-2.5 py-1 text-xs font-bold rounded-md whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor: lang === 'hi' ? 'var(--green)' : 'transparent',
                color: lang === 'hi' ? 'var(--onb)' : 'var(--mute)',
              }}
            >
              हिंदी
            </button>
          </div>
        </div>
      </div>

      {/* Ward Jurisdiction, Active Govt Projects, Impact & Live Cloud Telemetry Strip */}
      <div
        className="border-t"
        style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface-alt)' }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 min-w-0">
            <button
              type="button"
              id="pinBtn"
              aria-expanded={pinOpen}
              onClick={() => {
                setPinOpen((o) => !o);
                setProjOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-semibold min-h-[38px] max-w-full cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--card)',
                borderColor: pinOpen ? 'var(--green)' : 'var(--line)',
                color: 'var(--ink)',
              }}
            >
              <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--green)' }} aria-hidden="true" />
              <span className="truncate max-w-[220px] sm:max-w-[270px]">{wardLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
            </button>

            <button
              type="button"
              id="projBtn"
              aria-expanded={projOpen}
              onClick={() => {
                setProjOpen((o) => !o);
                setPinOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-semibold min-h-[38px] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--card)',
                borderColor: projOpen ? 'var(--blue)' : 'var(--line)',
                color: 'var(--blue)',
              }}
            >
              <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {dict.projBtn} ({openProjCount})
              </span>
            </button>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-2.5 text-xs font-medium min-w-0">
            <div
              className="inline-flex items-center gap-1.5 tabular-nums min-w-0"
              style={{ color: isChamp ? 'var(--amber)' : 'var(--ink)' }}
            >
              {isChamp ? (
                <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Sprout className="w-4 h-4 shrink-0" style={{ color: 'var(--green)' }} aria-hidden="true" />
              )}
              <span className="font-semibold sm:whitespace-nowrap">
                {isChamp
                  ? `${dict.champTitle} · ${totalActions} ${dict.actW}`
                  : `${dict.impactTitle} (${totalActions}/3 ${dict.toChamp})`}
              </span>
              <span className="hidden sm:inline-flex items-center gap-0.5" aria-hidden="true">
                {[0, 1, 2].map((stepIdx) => (
                  <span
                    key={stepIdx}
                    className="w-2.5 h-1.5 rounded-sm transition-colors"
                    style={{
                      backgroundColor:
                        totalActions > stepIdx
                          ? isChamp
                            ? 'var(--amber)'
                            : 'var(--green)'
                          : 'var(--line)',
                    }}
                  />
                ))}
              </span>
              <span className="hidden 2xl:inline whitespace-nowrap" style={{ color: 'var(--mute)' }}>
                · {myReportedCount} {dict.repW} · {myUpvotedCount} {dict.upvW} · {mySurveysCount}{' '}
                {dict.srvW}
              </span>
            </div>

            <span aria-hidden="true" className="hidden lg:inline shrink-0" style={{ color: 'var(--line)' }}>
              |
            </span>

            {/* Real Firebase telemetry connection indicator */}
            <div
              id="syncPill"
              className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap shrink-0"
              style={{ color: cloudState === 'err' ? 'var(--red)' : 'var(--green)' }}
            >
              <span
                className={`w-2 h-2 rounded-full ${cloudState !== 'err' ? 'animate-pulse' : ''}`}
                style={{ backgroundColor: 'currentColor' }}
                aria-hidden="true"
              />
              <span>{syncText}</span>
            </div>
          </div>
        </div>

        {/* Jurisdiction Switcher Drawer */}
        {pinOpen && (
          <div
            id="pinDrawer"
            className="max-w-6xl mx-auto px-4 sm:px-6 pb-3.5 pt-2 border-t"
            style={{ borderColor: 'var(--line)' }}
          >
            <p className="text-sm font-semibold mb-2" style={{ color: 'var(--ink)' }}>
              {dict.pinHdr}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
              <select
                id="pinSel"
                aria-label={dict.pinHdr}
                value={customOpen ? 'CUSTOM' : pin}
                onChange={(e) => handlePinSelect(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--card)',
                  borderColor: 'var(--line)',
                  color: 'var(--ink)',
                }}
              >
                {PINS.map((x) => (
                  <option key={x.pin} value={x.pin}>
                    {lang === 'hi' ? x.hi : x.en}
                  </option>
                ))}
                {!hasPreset && (
                  <option value={pin}>{wardLabel}</option>
                )}
              </select>

              {customOpen && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={cPin}
                    onChange={(e) => setCPin(e.target.value)}
                    maxLength={6}
                    inputMode="numeric"
                    placeholder={dict.pinPh}
                    className="sm:w-40 rounded-lg border px-3 py-2 text-sm"
                    style={{
                      backgroundColor: 'var(--card)',
                      borderColor: 'var(--line)',
                      color: 'var(--ink)',
                    }}
                  />
                  <input
                    type="text"
                    value={cPlace}
                    onChange={(e) => setCPlace(e.target.value)}
                    maxLength={60}
                    placeholder={dict.placePh}
                    className="flex-1 rounded-lg border px-3 py-2 text-sm"
                    style={{
                      backgroundColor: 'var(--card)',
                      borderColor: 'var(--line)',
                      color: 'var(--ink)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleCustomPinGo}
                    className="px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer"
                    style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
                  >
                    {dict.pinGo}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Active Govt Projects Drawer */}
        {projOpen && (
          <div
            id="projDrawer"
            className="max-w-6xl mx-auto px-4 sm:px-6 pb-4 pt-2.5 border-t"
            style={{ borderColor: 'var(--line)' }}
          >
            <p className="text-sm font-semibold mb-2.5" style={{ color: 'var(--ink)' }}>
              {dict.projBtn}
            </p>
            {projects.length === 0 ? (
              <p className="text-sm mb-2" style={{ color: 'var(--mute)' }}>
                {dict.projEmpty}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                {projects
                  .slice()
                  .sort((a, b) => a.stage - b.stage || b.at - a.at)
                  .map((pr) => (
                    <div
                      key={pr.id}
                      className="rounded-xl border p-3 text-sm"
                      style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-semibold">
                          {pr.ticketId && (
                            <span className="font-mono-num text-xs mr-2" style={{ color: 'var(--mute)' }}>
                              {pr.ticketId}
                            </span>
                          )}
                          <span>{pr.title}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 my-2.5">
                        {dict.projStages.map((stLabel, idx) => {
                          const isCurrent = idx === pr.stage;
                          const isDone = idx < pr.stage || (isCurrent && pr.stage === 2);
                          return (
                            <div
                              key={stLabel}
                              className="text-center text-[11px] font-semibold py-1 px-1.5 rounded-md"
                              style={{
                                backgroundColor: isDone
                                  ? 'var(--green)'
                                  : isCurrent
                                    ? 'var(--blue)'
                                    : 'var(--surface-alt)',
                                color: isDone ? 'var(--onb)' : isCurrent ? '#ffffff' : 'var(--mute)',
                              }}
                            >
                              {stLabel}
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between text-xs" style={{ color: 'var(--mute)' }}>
                        <span>{pr.targetDate ? `${dict.projTarget}: ${pr.targetDate}` : ''}</span>
                        {isOfficialUnlocked && pr.stage < 2 && (
                          <button
                            type="button"
                            onClick={() => onAdvanceProject(pr)}
                            className="font-semibold underline cursor-pointer"
                            style={{ color: 'var(--green)' }}
                          >
                            {dict.projNext}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {isOfficialUnlocked && (
              <form
                onSubmit={handleCreateProj}
                className="pt-3 border-t flex flex-col md:flex-row gap-2"
                style={{ borderColor: 'var(--line)' }}
              >
                <input
                  type="text"
                  value={prjTitle}
                  onChange={(e) => setPrjTitle(e.target.value)}
                  maxLength={90}
                  placeholder={dict.projTitlePh}
                  className="flex-1 rounded-lg border px-3 py-2 text-sm"
                  style={{
                    backgroundColor: 'var(--card)',
                    borderColor: 'var(--line)',
                    color: 'var(--ink)',
                  }}
                />
                <input
                  type="text"
                  value={prjTkt}
                  onChange={(e) => setPrjTkt(e.target.value)}
                  maxLength={24}
                  placeholder={dict.projTktPh}
                  className="md:w-44 rounded-lg border px-3 py-2 text-sm"
                  style={{
                    backgroundColor: 'var(--card)',
                    borderColor: 'var(--line)',
                    color: 'var(--ink)',
                  }}
                />
                <input
                  type="date"
                  value={prjDate}
                  onChange={(e) => setPrjDate(e.target.value)}
                  aria-label={dict.projTarget}
                  className="md:w-40 rounded-lg border px-3 py-2 text-sm"
                  style={{
                    backgroundColor: 'var(--card)',
                    borderColor: 'var(--line)',
                    color: 'var(--ink)',
                  }}
                />
                <button
                  type="submit"
                  disabled={savingProj}
                  className="px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer"
                  style={{ backgroundColor: 'var(--blue)', color: '#ffffff' }}
                >
                  {dict.projSave}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
