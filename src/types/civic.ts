export type Lang = 'en' | 'hi';

export type TrackKey = 'pickup' | 'bins' | 'drains' | 'seg';

export type TabKey = 'tabFeed' | 'tabSurvey' | 'tabExec';

export interface EncryptedBlob {
  iv: string;
  ct: string;
}

export interface PhotoStampMeta {
  area: string;
  at: string;
  id: string;
}

export interface SolutionComment {
  id: string;
  imp: string;
  fix: string;
  prev: string;
  flags: number;
  archived: boolean;
  at: number;
}

export interface IssuePost {
  id: string;
  ticketId: string;
  pin: string;
  c: string;
  pubArea: string;
  encLoc: EncryptedBlob | null;
  encPhotoGps?: EncryptedBlob | null;
  encAfterGps?: EncryptedBlob | null;
  authorHash: string;
  archived: boolean;
  archivedAt?: number;
  flags: number;
  volCount: number;
  dispatchedAt?: number | null;
  comments: SolutionComment[];
  t: string;
  v: number;
  at: number;
  st: number; // 0=OPEN, 1=VERIFIED, 2=RESOLVED
  resAt?: number | null;
  img?: string | null;
  geo?: PhotoStampMeta | null;
  imgAfter?: string | null;
  geoAfter?: PhotoStampMeta | null;
}

export interface SurveyResponse {
  id: string;
  pin: string;
  t: TrackKey;
  a: number[];
  fq: string;
  fa: string;
  sev: number;
  at: number;
}

export interface MunicipalPoll {
  id: string;
  pin: string;
  q: string;
  opts: string[];
  votes: number[];
  archived: boolean;
  at: number;
}

export interface GovtProject {
  id: string;
  pin: string;
  ticketId: string;
  title: string;
  stage: number; // 0=Inspected, 1=Work In Progress, 2=Completed
  targetDate: string;
  issueId?: string | null;
  archived?: boolean;
  at: number;
}

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
}

export interface DecryptedLocation {
  lm: string;
  lat: number | null;
  lng: number | null;
  afterLat: number | null;
  afterLng: number | null;
}

export interface PinPreset {
  pin: string;
  en: string;
  hi: string;
}

export interface AllocationBucket {
  k: TrackKey;
  votes: number;
  posts: number;
  open: number;
  breaches: number;
  pi: number;
  resp: number;
  sev: number;
  wt: number;
  pct: number;
}

export interface HotspotArea {
  n: string;
  c: number;
  v: number;
  pi: number;
}

export interface TermCount {
  w: string;
  c: number;
}

export interface CivicAnalysis {
  P: IssuePost[];
  R: SurveyResponse[];
  open: IssuePost[];
  res: number;
  breaches: number;
  photos: number;
  verified: number;
  alloc: AllocationBucket[];
  ranked: AllocationBucket[];
  score: number;
  band: string;
  locL: HotspotArea[];
  wordL: TermCount[];
  srvSignals: TermCount[];
  N: number;
  saveRs: number;
  saveHr: number;
  proj: number;
  projHr: number;
}

export interface SlaResult {
  cls: '' | 'breach' | 'ok';
  txt: string;
  breach: boolean;
  hrs: number;
}
