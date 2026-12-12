import test from 'node:test';
import assert from 'node:assert/strict';
import { I18N, T } from '../data/i18n';
import type { IssuePost, SurveyResponse } from '../types/civic';
import {
  analyzeCivicData,
  buildOfficialBrief,
  csvSafe,
  filterAndSortIssues,
  filterPublicPosts,
  followUpQuestion,
  hasProfanity,
  isSwachhOnTopic,
  priorityIndex,
  slaInfo,
  sortByPriority,
} from './civicLogic';

function makePost(overrides: Partial<IssuePost> = {}): IssuePost {
  return {
    id: 'p1',
    ticketId: '#CP-825107-001',
    pin: '825107',
    c: 'Overflowing bins',
    pubArea: 'Isri Bazar Chowk',
    encLoc: null,
    authorHash: 'abc',
    archived: false,
    flags: 0,
    volCount: 0,
    comments: [],
    t: 'Public bin overflowing near market entrance',
    v: 5,
    at: 1_700_000_000_000,
    st: 0,
    ...overrides,
  };
}

test('I18N defines trkShort labels for all 4 tracks in both EN and HI', () => {
  for (const lang of ['en', 'hi'] as const) {
    assert.ok(I18N[lang].trkShort.pickup);
    assert.ok(I18N[lang].trkShort.bins);
    assert.ok(I18N[lang].trkShort.drains);
    assert.ok(I18N[lang].trkShort.seg);
  }
});

test('priorityIndex and slaInfo score open, breached, and resolved issues accurately', () => {
  const now = 1_700_000_000_000 + 50 * 3600_000; // 50 hours later
  const breached = makePost({ v: 4, img: 'data:image/jpeg;base64,x' });
  const resolved = makePost({ id: 'p2', st: 2, resAt: 1_700_000_000_000 + 2 * 3600_000 });

  const slaBreached = slaInfo(breached, 'en', now);
  assert.equal(slaBreached.breach, true);
  assert.equal(slaBreached.cls, 'breach');

  // 4*10 + 48*0.5 + 20 (breach) + 2 (photo) = 86
  assert.equal(priorityIndex(breached, now), 86);
  assert.equal(priorityIndex(resolved, now), -1);

  const slaDone = slaInfo(resolved, 'en', now);
  assert.equal(slaDone.cls, 'ok');
  assert.equal(slaDone.breach, false);
});

test('filterPublicPosts hides archived and >=3 flagged posts and respects PIN filter', () => {
  const posts = [
    makePost({ id: '1', pin: '825107', flags: 0 }),
    makePost({ id: '2', pin: '825107', flags: 3 }),
    makePost({ id: '3', pin: '825107', archived: true }),
    makePost({ id: '4', pin: '110001', flags: 0 }),
  ];
  assert.deepEqual(
    filterPublicPosts(posts, '825107').map((p) => p.id),
    ['1']
  );
  assert.deepEqual(
    filterPublicPosts(posts, 'ALL').map((p) => p.id),
    ['1', '4']
  );
});

test('sortByPriority places highest-PI open issues first and resolved issues last', () => {
  const now = 1_700_000_000_000 + 10 * 3600_000;
  const low = makePost({ id: 'low', v: 1 });
  const high = makePost({ id: 'high', v: 10 });
  const done = makePost({ id: 'done', v: 99, st: 2, resAt: now - 1000 });
  const sorted = sortByPriority([low, done, high], now);
  assert.deepEqual(
    sorted.map((p) => p.id),
    ['high', 'low', 'done']
  );
});

test('analyzeCivicData computes urgency, 100%-summed allocation, hotspots, and ₹350/hh savings', () => {
  const now = 1_700_000_000_000 + 52 * 3600_000;
  const posts: IssuePost[] = [
    makePost({ id: 'a', v: 6, pubArea: 'Station Chowk', t: 'Overflowing garbage bins near market' }),
    makePost({ id: 'b', v: 4, pubArea: 'Station Chowk', c: 'Clogged drain', t: 'Blocked drain and waterlogging near market' }),
    makePost({ id: 'c', v: 2, st: 2, resAt: now - 3600_000, pubArea: 'Bus Stand' }),
  ];
  const surveys: SurveyResponse[] = [
    { id: 's1', pin: '825107', t: 'bins', a: [2, 3, 2], fq: 'Where?', fa: 'Near the market', sev: 0.78, at: now },
  ];

  const analysis = analyzeCivicData(posts, surveys, '825107', 'en', now);
  assert.equal(analysis.P.length, 3);
  assert.equal(analysis.R.length, 1);
  assert.equal(analysis.breaches, 2);
  assert.equal(analysis.N, 4);
  assert.equal(analysis.saveRs, 1400);
  assert.ok(analysis.score > 0 && analysis.score <= 100);
  const pctSum = analysis.alloc.reduce((s, x) => s + x.pct, 0);
  assert.equal(pctSum, 100);
  assert.equal(analysis.locL[0].n, 'Station Chowk');
  assert.equal(analysis.locL[0].c, 2);
});

test('followUpQuestion chooses positive improvement when all answers are 0, else targets worst answer', () => {
  const pos = followUpQuestion(T.pickup, [0, 0, 0], 'en');
  assert.equal(pos.q, T.pickup.ok.q.en);

  const neg = followUpQuestion(T.pickup, [0, 3, 1], 'en');
  assert.equal(neg.q, T.pickup.qs[1].fu.q.en);
});

test('profanity filter, Swachh AI topic guard, and csvSafe formula-injection protection work', () => {
  assert.equal(hasProfanity('Clean the street drain please'), false);
  assert.equal(hasProfanity('Total shit waste'), true);
  assert.equal(isSwachhOnTopic('How to compost kitchen waste at home?'), true);
  assert.equal(isSwachhOnTopic('What is the cricket match score?'), false);
  assert.equal(csvSafe('=CMD()'), `"'=CMD()"`);
  assert.equal(csvSafe('Normal "quoted" text'), '"Normal ""quoted"" text"');
});

test('buildOfficialBrief includes decrypted locations only when official access is unlocked', () => {
  const now = 1_700_000_000_000;
  const posts = [makePost({ id: 'p1', at: now })];
  const analysis = analyzeCivicData(posts, [], '825107', 'en', now);
  const dec = {
    p1: { lm: 'Behind Shiv Mandir Gate 2', lat: 23.98765, lng: 86.01234, afterLat: null, afterLng: null },
  };
  const publicBrief = buildOfficialBrief(analysis, '825107 · Isri Bazar', 'en', false, dec);
  assert.equal(publicBrief.includes('Behind Shiv Mandir Gate 2'), false);

  const officialBrief = buildOfficialBrief(analysis, '825107 · Isri Bazar', 'en', true, dec);
  assert.equal(officialBrief.includes('Behind Shiv Mandir Gate 2'), true);
});

test('filterAndSortIssues filters by status/query and supports votes and newest sorts', () => {
  const now = 1_700_000_000_000 + 20 * 3600_000;
  const a = makePost({ id: 'a', ticketId: '#CP-825107-001', v: 3, at: now - 3000, pubArea: 'Station Chowk', t: 'Garbage truck missed on station road', st: 0 });
  const b = makePost({ id: 'b', ticketId: '#CP-825107-002', v: 9, at: now - 5000, pubArea: 'Market Road', st: 0 });
  const c = makePost({ id: 'c', ticketId: '#CP-825107-003', v: 1, at: now - 1000, pubArea: 'Market Road', st: 2 });

  const marketOpenVotes = filterAndSortIssues([a, b, c], {
    status: 0,
    query: 'market',
    sort: 'votes',
    lang: 'en',
    nowMs: now,
  });
  assert.deepEqual(
    marketOpenVotes.map((x) => x.id),
    ['b']
  );

  const allNewest = filterAndSortIssues([a, b, c], {
    status: 'all',
    query: '',
    sort: 'newest',
    lang: 'en',
    nowMs: now,
  });
  assert.deepEqual(
    allNewest.map((x) => x.id),
    ['c', 'a', 'b']
  );
});

