import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { formatKoreaDate, formatKoreaTime, todayKorea } from './vedic/korea';
import { searchPlaces, type Place } from './vedic/places';
import { chartFor, cityOf, dailyReading, lifePeriods, type Profile } from './vedic/reading';
import { DASHA_TEXT, GRAHA_KO, HOUSE_THEME, NAKSHATRA, RASHI, SADE_SATI, TITHI_PAKSHA } from './vedic/texts';
import { GANA_KO, NAKSHATRA_DETAIL, NATURE_DAY, padaElement } from './vedic/nakshatra-detail';
import { GRAHAS, lahiriAyanamsa, nakshatraLord, type Chart } from './vedic/engine';
import { adsLimited, mountBanner, onAdsLimitedChange, preloadReward, showReward } from './ads/ads';
import { PRODUCTS, buy, isOwned, isSellable, onOwnedChange, restorePurchases, type ReportProduct, purchaseHistory, onSale, priceNow, SALE_END } from './pay/iap';
import { dashaChapters, goldenPeriods, loveReport } from './vedic/reports';
import { compatibility, compatLabel, type MoonKey } from './vedic/compat';
import { draftCompatInvite, draftCompatResult, draftStarShare, readInvite, saveImage, sendMessage, type Invite, type ShareDraft } from './share/share';
import { drawStarCard } from './share/card';
import { checkIn, completeMission, MISSIONS, type CheckinState } from './daily/checkin';
import { BirthWheel, DashaBar, DayBar, MoonPhase, NakshatraEmblem, ScoreRing, WheelLegend } from './ui/visuals';
import { haptic } from './ui/haptic';
import { askReview, track } from './growth/track';
import { dayInfo, monthDays, SPECIAL_KO, type DayInfo } from './vedic/panchang';
import { TARA as TARA_TEXT, MOON_HOUSE as MOON_HOUSE_TEXT } from './vedic/texts';
import { NATURE_DAY as NATURE } from './vedic/nakshatra-detail';
import { j } from './vedic/josa';
import {
  allDashaReadings, antarReading, areaReadings, basisNote, dashaReading, findYogas, placementReading, transits, DIGNITY_KO,
} from './vedic/interpret';

const PROFILE_KEY = 'vedic.profile.v1';
const ORD = ['첫', '두', '세', '네'];
const UNLOCK_KEY = 'vedic.unlocks.v1';
/** 웹 미리보기용 빌드(VITE_PREVIEW=1)에서만 광고 자리를 점선으로 보여 줘요 */
const PREVIEW = import.meta.env.VITE_PREVIEW === '1';

type Tab = 'today' | 'cal' | 'me' | 'compat' | 'life';
type UnlockId = 'today' | 'planets' | 'life' | 'areas' | 'calday';
const DAILY: UnlockId[] = ['today', 'calday'];

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장이 막힌 환경이면 이번 방문에만 기억해요 */
  }
}
function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

/** 오늘 풀이는 하루 동안, 나머지는 한 번 열면 계속 열려 있어요 */
function useUnlocks() {
  const [map, setMap] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(UNLOCK_KEY) || '{}');
    } catch {
      return {};
    }
  });
  const isOpen = (id: UnlockId) => (DAILY.includes(id) ? map[id] === todayKorea() : !!map[id]);
  const open = (id: UnlockId) => {
    const next = { ...map, [id]: todayKorea() };
    setMap(next);
    save(UNLOCK_KEY, next);
  };
  return { isOpen, open };
}

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [tab, setTab] = useState<Tab>(() => {
    // 콘솔 '주요 기능' 링크용: intoss://moon-star/?tab=cal 처럼 열면 그 탭으로 시작해요
    try {
      const t = new URLSearchParams(window.location.search).get('tab');
      if (t === 'me' || t === 'cal' || t === 'compat' || t === 'life' || t === 'today') return t;
    } catch {
      /* 무시 */
    }
    return 'me';
  });
  const [stage, setStage] = useState<'form' | 'reveal' | 'app'>(() => (loadProfile() ? 'app' : 'form'));
  const [invite, setInvite] = useState<Invite | null>(() => readInvite());
  const [showCompat, setShowCompat] = useState(() => !!readInvite() && !!loadProfile());

  useEffect(() => {
    preloadReward();
    restorePurchases();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, stage]);

  if (stage === 'form' || !profile) {
    return (
      <Onboarding
        invite={invite}
        initial={profile}
        onDone={(p) => {
          track('chart_created', { first: !profile, from_invite: !!invite, has_time: !!p.time });
          save(PROFILE_KEY, p);
          setProfile(p);
          setStage('reveal');
        }}
      />
    );
  }
  if (stage === 'reveal') {
    return (
      <Reveal
        profile={profile}
        invite={invite}
        onDone={() => {
          setTab('me');
          setStage('app');
          if (invite) {
            setShowCompat(true);
            track('compat_result_view', { source: 'invite' });
          }
        }}
      />
    );
  }

  return (
    <div className="app">
      <div key={tab} className="fade-in">
        {tab === 'today' && <TodayScreen profile={profile} />}
        {tab === 'cal' && <CalendarScreen profile={profile} />}
        {tab === 'me' && <MeScreen profile={profile} onEdit={() => setStage('form')} />}
        {tab === 'compat' && <CompatScreen profile={profile} />}
        {tab === 'life' && <LifeHub profile={profile} />}
      </div>
      {showCompat && invite && (
        <CompatSheet me={profile} other={{ nakshatra: invite.nak, rashi: invite.rashi }} otherName={invite.name || '친구'} onClose={() => { setShowCompat(false); setInvite(null); }} />
      )}
      <nav className="tabbar">
        {([
          ['me', '내 하늘', '✦'],
          ['cal', '인도 달력', '☾'],
          ['compat', '별 궁합', '◇'],
          ['life', '대운', '◐'],
          ['today', '오늘', '☀︎'],
        ] as const).map(([id, label, ico]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => { haptic('tickWeak'); setTab(id); }}>
            <span className="ico">{ico}</span>
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}

// ───────── 출생지 검색 칸 (직접 쓰고, 나온 후보에서 고르기) ─────────
function PlaceField({ place, onChange, placeholder }: { place: Place | null; onChange: (p: Place | null) => void; placeholder?: string }) {
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchPlaces(query), [query]);
  return (
    <div className="place-pick">
      {place && (
        <div className="place-chosen">
          <span className="pin" aria-hidden>◉</span>
          <b>{place.name}</b>
          <button onClick={() => { onChange(null); setQuery(''); }}>바꾸기</button>
        </div>
      )}
      {!place && (
        <>
          <input
            className="big-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder || '예: 파주, 수원 영통, 도쿄, Paris'}
            autoComplete="off"
          />
          {query && (
            <ul className="place-results">
              {results.map((p) => (
                <li key={p.name}>
                  <button onClick={() => { haptic('tickWeak'); onChange(p); }}>
                    {p.name}
                    {p.tz && <small>해외</small>}
                  </button>
                </li>
              ))}
              {results.length === 0 && <li className="empty">찾는 곳이 없어요. 가까운 큰 도시로 골라 주세요.</li>}
            </ul>
          )}
          {!query && <p className="hint">해외 도시는 한국어 또는 영어로 찾을 수 있어요.</p>}
        </>
      )}
    </div>
  );
}

// ───────── 입력 (한 화면에 한 가지씩) ─────────
function Onboarding({ initial, invite, onDone }: { initial: Profile | null; invite: Invite | null; onDone: (p: Profile) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initial?.name ?? '');
  const [date, setDate] = useState(initial?.date ?? (PREVIEW ? '1988-06-15' : ''));
  const [time, setTime] = useState(initial?.time ?? (PREVIEW ? '09:30' : ''));
  const [noTime, setNoTime] = useState(initial ? initial.time === null : false);
  const [approx, setApprox] = useState(initial?.approx ?? false);
  const [place, setPlace] = useState<Place | null>(() => {
    if (initial?.lat != null && initial.lon != null) return { name: initial.city, lat: initial.lat, lon: initial.lon, tz: initial.tz };
    if (initial?.city) return searchPlaces(initial.city.replace('해외 · ', ''))[0] ?? null;
    return PREVIEW ? searchPlaces('서울 종로구')[0] ?? null : null;
  });
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= '1930-01-01' && date <= todayKorea();
  const timeOk = noTime || /^\d{2}:\d{2}$/.test(time);
  const steps = [
    {
      title: '어떻게 불러 드릴까요?',
      sub: '풀이에 이름을 넣어 드려요. 비워 둬도 괜찮아요.',
      ok: true,
      body: <input className="big-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="이름 또는 별명" maxLength={10} />,
    },
    {
      title: '태어난 날을 알려 주세요',
      sub: '양력 기준이에요.',
      ok: dateOk,
      body: <input className="big-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />,
    },
    {
      title: '몇 시에 태어났나요?',
      sub: '태어난 시각의 하늘을 그대로 계산해요. 시간을 알수록 풀이가 정확해져요.',
      ok: timeOk,
      body: (
        <>
          <input className="big-input" type="time" value={noTime ? '' : time} disabled={noTime} onChange={(e) => setTime(e.target.value)} />
          {!noTime && (
            <label className="check">
              <input type="checkbox" checked={approx} onChange={(e) => setApprox(e.target.checked)} />
              대략적인 시간이에요 (앞뒤 1시간쯤)
            </label>
          )}
          <label className="check">
            <input type="checkbox" checked={noTime} onChange={(e) => setNoTime(e.target.checked)} />
            시간을 몰라요 (달 위주로 봐 드려요)
          </label>
          <p className="hint">출생증명서나 산모수첩에 적힌 시간이 가장 정확해요.</p>
        </>
      ),
    },
    {
      title: '어디에서 태어났나요?',
      sub: '시·군·구까지 검색할 수 있어요. 태어난 곳의 위도·경도와 그때의 시간대로 계산해요.',
      ok: !!place,
      body: (
        <PlaceField place={place} onChange={setPlace} />
      ),
    },
  ];
  const s = steps[step];
  const last = step === steps.length - 1;

  return (
    <div className="onboard">
      <div className={`sky intro ${step > 0 ? 'compact' : ''}`}>
        <Stars />
        {step === 0 && invite && (
          <div className="invite-banner fade-in">
            <b>{invite.name ? `${invite.name}님이` : '친구가'} 별 궁합을 보자고 했어요</b>
            <span>내 생일을 넣으면 두 사람의 36점 만점 궁합이 바로 나와요.</span>
          </div>
        )}
        {step === 0 && (
          <div className="intro-copy fade-in">
            <p className="eyebrow">달의 별 · 인도 베딕 점성학</p>
            <h1>
              태어난 순간의
              <br />
              <span className="gold">하늘 지도</span>를
              <br />
              그려 드려요
            </h1>
            <p className="sub">인도 베딕 점성학으로 태어난 날의 실제 별 위치를 계산해요.</p>
            <ul className="pillars">
              <li><b>출생 차트</b>9개 행성과 27개 탄생 별</li>
              <li><b>인도 달력</b>나에게 맞는 날과 피할 시간</li>
              <li><b>별 궁합</b>36점 만점 8가지 궁합</li>
            </ul>
          </div>
        )}
        <div className="dots">
          {steps.map((_, i) => (
            <span key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>
      </div>
      <div key={step} className="form slide-in">
        <h2>{s.title}</h2>
        <p className="sub">{s.sub}</p>
        {s.body}
      </div>
      <div className="form-actions">
        {step > 0 && (
          <button className="ghost-btn" onClick={() => setStep(step - 1)}>
            이전
          </button>
        )}
        <button
          className="primary"
          disabled={!s.ok}
          onClick={() => {
            haptic('tickWeak');
            if (!last) return setStep(step + 1);
            if (!place) return;
            onDone({
              name: name.trim(), date, time: noTime ? null : time, approx: !noTime && approx,
              city: place.name, lat: place.lat, lon: place.lon, tz: place.tz,
            });
          }}
        >
          {last ? '내 하늘 계산하기' : '다음'}
        </button>
      </div>
      <p className="fine">입력한 정보는 이 기기에만 저장돼요. 운세는 재미로 봐 주세요.</p>
    </div>
  );
}

// ───────── 계산 연출 ─────────
function Reveal({ profile, invite, onDone }: { profile: Profile; invite: Invite | null; onDone: () => void }) {
  const chart = useMemo(() => chartFor(profile), [profile]);
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const ts = [700, 1500, 2300, 3100].map((ms, i) => setTimeout(() => setPhase(i + 1), ms));
    const h = setTimeout(() => haptic('success'), 3100);
    return () => {
      ts.forEach(clearTimeout);
      clearTimeout(h);
    };
  }, []);
  const moon = chart.planets.Moon;
  const [y, m, d] = profile.date.split('-').map(Number);
  return (
    <div className="reveal">
      <Stars />
      <p className="eyebrow center">
        {y}년 {m}월 {d}일 {profile.time ? fmtHM(profile.time) : ''} · {profile.city.replace('해외 · ', '')}의 하늘
      </p>
      <div className="wheel-wrap">
        <BirthWheel chart={chart} animate />
      </div>
      <ul className="reveal-lines">
        <li className={phase >= 1 ? 'on' : ''}>
          해는 <b>{RASHI[chart.planets.Sun.rashi].ko}</b>
          <span className="muted"> · 서양 별자리와 다를 수 있어요</span>
        </li>
        <li className={phase >= 2 ? 'on' : ''}>
          달은 <b>{RASHI[moon.rashi].ko} {Math.floor(moon.degreeInRashi)}°</b>
        </li>
        {chart.ascendant && (
          <li className={phase >= 3 ? 'on' : ''}>
            동쪽 지평선에는 <b>{RASHI[chart.ascendant.rashi].ko}</b>
          </li>
        )}
        <li className={`final ${phase >= 4 ? 'on' : ''}`}>
          당신의 탄생 별은 <b className="gold">{NAKSHATRA[moon.nakshatra].name}</b>
        </li>
      </ul>
      <button className={`primary gold-btn ${phase >= 4 ? 'show' : ''}`} onClick={onDone} disabled={phase < 4}>
        {invite ? `${invite.name || '친구'}님과의 궁합 보기` : '나의 별 풀이 보기'}
      </button>
      {phase >= 4 && !invite && <ShareStarButton profile={profile} chart={chart} className="ghost-light" label="친구에게 내 별 보내기" />}
    </div>
  );
}

// ───────── 오늘 ─────────
function TodayScreen({ profile }: { profile: Profile }) {
  const chart = useMemo(() => chartFor(profile), [profile]);
  const city = cityOf(profile);
  const now = useMemo(() => new Date(), []);
  const r = useMemo(() => dailyReading(chart, now, city.lat, city.lon), [chart, now, city]);
  const di = useMemo(() => dayInfo(todayKorea(now), city.lat, city.lon, chart), [chart, now, city]);
  const life = useMemo(() => lifePeriods(chart, now), [chart, now]);
  const moonNak = NAKSHATRA[chart.planets.Moon.nakshatra];
  const todayNak = NAKSHATRA[r.todayNakshatra];
  const nature = NATURE_DAY[NAKSHATRA_DETAIL[r.todayNakshatra].nature];
  const unlocks = useUnlocks();
  const k = new Date(now.getTime() + 9 * 3600000);
  const weekday = '일월화수목금토'[k.getUTCDay()];

  return (
    <main className="screen">
      <header className="sky today-hero">
        <Stars />
        <div className="hero-row">
          <div>
            <p className="eyebrow">
              {k.getUTCMonth() + 1}월 {k.getUTCDate()}일 {weekday}요일
            </p>
            <h2>
              {profile.name ? `${profile.name}님의 오늘은` : '오늘 나의 하루는'}
              <br />
              <span className="gold">{r.tara.ko}</span>
            </h2>
          </div>
          <div className="moon-box">
            <MoonPhase elongation={r.elongation} size={84} />
            <span>
              {di.paksha === 'shukla' ? '차오르는' : '기우는'} 달 {(di.tithi % 15) + 1}일
            </span>
          </div>
        </div>
        <div className="hero-bottom">
          <ScoreRing value={r.stars} label="오늘의 흐름" />
          <p className="sub">{r.tara.line}</p>
        </div>
      </header>

      <section className="card rise" style={{ animationDelay: '.05s' }}>
        <p className="kicker">오늘의 주제</p>
        <h3>{r.houseText.theme}에 마음이 가는 날</h3>
        <p>{r.houseText.line}</p>
        <p className="muted">
          태어난 달의 별 {moonNak.name}에서 오늘 달이 {r.house}번째 칸을 지나요. {TITHI_PAKSHA[di.paksha]}
        </p>
      </section>

      <section className="card rise" style={{ animationDelay: '.1s' }}>
        <p className="kicker">오늘 하늘의 달 · {todayNak.name}</p>
        <h3>{nature.name}</h3>
        <p>{nature.good}.</p>
        <p className="muted">
          지금 {GRAHA_KO[life.maha.lord].name}의 대운이라서 {j(GRAHA_KO[life.maha.lord].theme, '과')} 이어진 일이면 더 힘이 실려요.
        </p>
      </section>

      {r.sunrise && r.sunset && r.avoid && (
        <section className="card rise" style={{ animationDelay: '.15s' }}>
          <p className="kicker">오늘의 시간</p>
          <h3>
            새 일은 <span className="saffron">{formatKoreaTime(r.avoid.start)}~{formatKoreaTime(r.avoid.end).replace(/오[전후] /, '')}</span>만 피해요
          </h3>
          <DayBar sunrise={r.sunrise} sunset={r.sunset} avoid={r.avoid} best={unlocks.isOpen('today') || adsLimited() ? r.best : undefined} now={now} fmt={formatKoreaTime} />
          <p className="muted">빨간 구간은 인도에서 '라후 칼람'이라 부르는 시간이에요. 계약, 첫 연락, 큰 결제는 이때를 피하는 전통이 있어요.</p>
        </section>
      )}

      <Locked id="today" unlocks={unlocks} title="오늘 자세히" teaser="사랑 · 일 · 조심할 점, 오늘 가장 좋은 시간과 색">
        <section className="card">
          <p className="kicker">오늘 자세히</p>
          <dl className="lines">
            <dt>사랑</dt>
            <dd>{r.houseText.love}</dd>
            <dt>일</dt>
            <dd>{r.houseText.work}</dd>
            <dt>조심</dt>
            <dd>{r.houseText.care}</dd>
          </dl>
          <div className="mini-grid">
            <div>
              <span>가장 좋은 시간</span>
              <b>{r.best ? formatKoreaTime(r.best.start) : '오전 첫 시간'}</b>
            </div>
            <div>
              <span>오늘의 색</span>
              <b>{r.luckyColor}</b>
            </div>
            <div>
              <span>오늘의 별</span>
              <b>{r.weekdayLord}</b>
            </div>
          </div>
        </section>
      </Locked>

      <Banner />
    </main>
  );
}

// ───────── 달력 (판창가) ─────────
function CalendarScreen({ profile }: { profile: Profile }) {
  const chart = useMemo(() => chartFor(profile), [profile]);
  const city = cityOf(profile);
  const today = todayKorea();
  const [ym, setYm] = useState(() => today.slice(0, 7));
  const [sel, setSel] = useState(today);
  const [y, m] = ym.split('-').map(Number);
  const days = useMemo(() => monthDays(y, m).map((d) => dayInfo(d, city.lat, city.lon, chart)), [y, m, city, chart]);
  const first = days[0].weekday;
  const info = days.find((d) => d.date === sel) ?? days[0];
  const move = (k: number) => {
    const t = new Date(Date.UTC(y, m - 1 + k, 1));
    const next = `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}`;
    setYm(next);
    setSel(next === today.slice(0, 7) ? today : `${next}-01`);
  };
  const good = days.filter((d) => d.taraGood && d.yogaGood).length;
  const unlocks = useUnlocks();

  return (
    <main className="screen">
      <header className="sky">
        <Stars />
        <p className="eyebrow">Pañcāṅga · 인도 달력</p>
        <h2>
          나에게 맞춘
          <br />
          <span className="gold">달의 달력</span>
        </h2>
        <p className="sub">
          이번 달 {days.length}일 중 <b className="gold">{good}일</b>이 나와 잘 맞는 날이에요. 금색 점이 그날이에요.
        </p>
      </header>

      <section className="card rise cal-card">
        <div className="cal-head">
          <button onClick={() => move(-1)} aria-label="이전 달">‹</button>
          <b>
            {y}년 {m}월
          </b>
          <button onClick={() => move(1)} aria-label="다음 달">›</button>
        </div>
        <div className="cal-grid">
          {'일월화수목금토'.split('').map((w, i) => (
            <span key={w} className={`wd ${i === 0 ? 'sun' : ''}`}>
              {w}
            </span>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <span key={`b${i}`} />
          ))}
          {days.map((d) => {
            const dd = Number(d.date.slice(8));
            const mark = d.taraGood && d.yogaGood;
            return (
              <button
                key={d.date}
                className={`day ${d.date === sel ? 'sel' : ''} ${d.date === today ? 'today' : ''}`}
                onClick={() => { haptic('tickWeak'); setSel(d.date); }}
              >
                <span className="n">{dd}</span>
                <MoonPhase elongation={d.elongation} size={16} />
                <span className={`dot ${mark ? 'on' : ''}`} />
                {d.special && <span className="sp">{SPECIAL_KO[d.special].name}</span>}
              </button>
            );
          })}
        </div>
      </section>

      {info.date === today ? (
        <DayDetail d={info} />
      ) : (
        <Locked id="calday" unlocks={unlocks} title="다른 날 자세히 보기" teaser="이번 달 모든 날의 음력일, 나와 맞는지, 피할 시간과 좋은 시간">
          <DayDetail d={info} />
        </Locked>
      )}
      <p className="muted center-note">해 뜨는 순간 기준, {city.name.replace('해외 · ', '')}의 하늘로 계산했어요.</p>
      <Banner />
    </main>
  );
}

function DayDetail({ d }: { d: DayInfo }) {
  const [, mm, dd] = d.date.split('-').map(Number);
  const nature = NATURE[NAKSHATRA_DETAIL[d.nakshatra].nature];
  const tara = TARA_TEXT[d.tara];
  const house = MOON_HOUSE_TEXT[d.moonHouse - 1];
  return (
    <section className="card rise day-detail" key={d.date}>
      <div className="dd-top">
        <MoonPhase elongation={d.elongation} size={56} />
        <div>
          <p className="kicker">
            {mm}월 {dd}일 {'일월화수목금토'[d.weekday]}요일
          </p>
          <h3>
            {d.paksha === 'shukla' ? '차오르는' : '기우는'} 달 {(d.tithi % 15) + 1}일째
          </h3>
        </div>
      </div>
      {d.special && <p className="pill-line">{SPECIAL_KO[d.special].line}</p>}
      <div className="mini-grid two">
        <div>
          <span>나에게는</span>
          <b className={tara.good ? 'saffron' : ''}>{tara.ko}</b>
        </div>
        <div>
          <span>오늘의 주제</span>
          <b>{house.theme}</b>
        </div>
        <div>
          <span>오늘 달이 지나는 별</span>
          <b>{NAKSHATRA[d.nakshatra].name}</b>
        </div>
        <div>
          <span>오늘의 기운</span>
          <b>{YOGA_LABEL(d)}</b>
        </div>
      </div>
      <p>{tara.line}</p>
      <p className="muted">{nature.name}: {nature.good}.</p>
      {d.sunrise && d.sunset && d.avoid && (
        <>
          <DayBar sunrise={d.sunrise} sunset={d.sunset} avoid={d.avoid} best={d.best} now={new Date()} fmt={formatKoreaTime} />
          <p className="muted">
            피할 시간 {formatKoreaTime(d.avoid.start)}~{formatKoreaTime(d.avoid.end)}
            {d.best ? ` · 좋은 시간 ${formatKoreaTime(d.best.start)}~${formatKoreaTime(d.best.end)}` : ''}
          </p>
        </>
      )}
    </section>
  );
}

function YOGA_LABEL(d: DayInfo) {
  return d.yogaGood ? '순한 기운' : '조심할 기운';
}

// ───────── 내 별 ─────────
function MeScreen({ profile, onEdit }: { profile: Profile; onEdit: () => void }) {
  const chart = useMemo(() => chartFor(profile), [profile]);
  const moon = chart.planets.Moon;
  const nak = NAKSHATRA[moon.nakshatra];
  const det = NAKSHATRA_DETAIL[moon.nakshatra];
  const rashi = RASHI[moon.rashi];
  const el = padaElement(moon.nakshatra, moon.pada);
  const unlocks = useUnlocks();
  const unsure = chart.moonUncertain;
  const altNaks = unsure?.nakshatraChanges ? unsure.possibleNakshatras : chart.moonCandidates;
  const yogas = useMemo(() => findYogas(chart), [chart]);
  const note = basisNote(chart);

  return (
    <main className="screen">
      <header className="nak-card">
        <Stars />
        <div className="nak-top">
          <NakshatraEmblem index={moon.nakshatra} />
          <div className="nak-title">
            <p className="eyebrow">나의 탄생 별</p>
            <h2>{nak.name}</h2>
            <p className="roman">{det.roman}</p>
            <p className="nick">“{nak.nick}”</p>
          </div>
        </div>
        <p className="nak-line">{nak.line}</p>
        <div className="facts">
          <div>
            <span>지키는 신</span>
            <b>{det.deity}</b>
          </div>
          <div>
            <span>상징</span>
            <b>{det.symbol}</b>
          </div>
          <div>
            <span>기질</span>
            <b>{GANA_KO[det.gana].name}</b>
          </div>
          <div>
            <span>별 안의 {ORD[moon.pada - 1]} 번째 구역</span>
            <b>{el.name}의 성향</b>
          </div>
        </div>
        <div className="nak-actions">
          <ShareStarButton profile={profile} chart={chart} className="gold-solid" label="내 별 카드 공유하기" />
        </div>
      </header>

      <CheckinCard profile={profile} chart={chart} />

      {altNaks && (
        <section className="card note">
          {unsure?.nakshatraChanges ? '태어난 날' : '태어난 시각 근처에서'} 달이 별을 옮겨 갔어요. 시간에 따라{' '}
          {altNaks.map((n) => NAKSHATRA[n].name).join(' 또는 ')}일 수 있어요.
        </section>
      )}

      <section className="card rise" style={{ animationDelay: '.05s' }}>
        <p className="kicker">이 별을 가진 사람</p>
        <ul className="points">
          <li>
            <i>✦</i>
            {det.strengths[0]}
          </li>
          <li>
            <i>✦</i>
            {det.strengths[1]}
          </li>
          <li className="warn">
            <i>◇</i>
            {det.caution}
          </li>
        </ul>
        <p className="muted">
          {GANA_KO[det.gana].line}이에요. 별 하나를 4구역으로 나누는데, 그중 {ORD[moon.pada - 1]} 번째 구역에서 태어나서 {el.line}이 더해져요.
        </p>
      </section>

      <section className="card rise wheel-card" style={{ animationDelay: '.1s' }}>
        <p className="kicker">태어난 순간의 하늘</p>
        <BirthWheel chart={chart} />
        <WheelLegend />
        <p className="muted">바깥 원은 하늘을 27칸으로 나눈 탄생 별이고, 금색 칸이 태어날 때 달이 머물던 내 별이에요.{chart.ascendant ? ' 점선은 그때 동쪽에서 떠오르던 별자리예요.' : ''}</p>
      </section>

      <section className="card rise" style={{ animationDelay: '.15s' }}>
        <p className="kicker">달 별자리 · 내 마음의 모습</p>
        <h3>
          {rashi.ko}의 달, {rashi.mood}
        </h3>
        <p>{rashi.line}</p>
        {chart.ascendant ? (
          <>
            <div className="divider" />
            <p className="kicker">첫인상 별자리 · 태어날 때 동쪽에서 떠오르던 별자리</p>
            <h3>남들이 처음 보는 나는 {RASHI[chart.ascendant.rashi].ko}</h3>
            <p>{RASHI[chart.ascendant.rashi].mood}처럼 보이기 쉬워요.</p>
            {chart.ascendantCandidates && (
              <p className="pill-line">
                {profile.approx ? '대략적인 시간이라' : '별자리 경계에 걸려 있어서'} 첫인상 별자리가{' '}
                <b>{chart.ascendantCandidates.map((x) => RASHI[x].ko).join(' 또는 ')}</b>일 수 있어요.
              </p>
            )}
          </>
        ) : (
          <p className="pill-line">태어난 시간을 넣으면 첫인상 별자리와 12개 인생 영역까지 볼 수 있어요.</p>
        )}
      </section>

      <section className="card rise" style={{ animationDelay: '.2s' }}>
        <p className="kicker">타고난 특별한 복 · {yogas.length}개</p>
        <h3>내 차트에 숨은 좋은 조합</h3>
        {yogas.length === 0 && <p>눈에 띄는 특별한 조합은 없지만, 그만큼 한쪽에 치우치지 않은 고른 차트예요.</p>}
        {yogas.map((y) => (
          <div key={y.name} className="yoga">
            <h4>
              {y.name}
              <span className="roman-s">{y.roman}</span>
            </h4>
            <p>{y.line}</p>
          </div>
        ))}
      </section>

      <Locked id="planets" unlocks={unlocks} title="9개 행성 배치 풀이" teaser="행성마다 어느 인생 영역에 있는지, 힘이 센지 약한지 하나씩 풀어 드려요">
        <section className="card">
          <p className="kicker">9개 행성 배치 풀이</p>
          {note && <p className="pill-line">{note}</p>}
          {GRAHAS.map((g) => {
            const pr = placementReading(chart, g);
            return (
              <div key={g} className="reading">
                <h4>
                  {pr.title}
                  <span className={`tag ${pr.dignity === 'exalted' || pr.dignity === 'own' ? 'good' : pr.dignity === 'debilitated' ? 'weak' : ''}`}>{DIGNITY_KO[pr.dignity].tag}</span>
                </h4>
                <p>{pr.body}</p>
              </div>
            );
          })}
        </section>
        <section className="card">
          <p className="kicker">사랑과 일</p>
          <dl className="lines">
            <dt>사랑</dt>
            <dd>{det.love}</dd>
            <dt>일</dt>
            <dd>{det.work}</dd>
          </dl>
        </section>
        <PlanetTable chart={chart} />
      </Locked>

      <section className="card basis">
        <p className="kicker">계산 기준</p>
        <p className="muted">
          출생 시각 {profile.date} {profile.time ?? '정오(시간 모름)'} · {utcLabel(chart.input.instant, profile)}
          <br />
          사이더리얼 황도 · 라히리 아야남샤 {lahiriAyanamsa(chart.input.instant).toFixed(3)}° · 홀사인 집 · 평균 라후
          <br />
          인도 점성 프로그램들이 쓰는 스위스 에페메리스와 0.003° 안에서 같아요.
          <br />
          출생지 {profile.city} ({cityOf(profile).lat.toFixed(2)}°, {cityOf(profile).lon.toFixed(2)}°) · 지명 좌표 korea-sigungu-geocoding, city-timezones
        </p>
      </section>

      <PurchaseHistory />
      <button className="ghost" onClick={onEdit}>
        생년월일 다시 입력하기
      </button>
    </main>
  );
}

function PlanetTable({ chart }: { chart: Chart }) {
  return (
    <section className="card">
      <p className="kicker">9개 행성의 자리</p>
      <table className="planets">
        <tbody>
          {GRAHAS.map((g) => {
            const p = chart.planets[g];
            const house = chart.ascendant ? ((p.rashi - chart.ascendant.rashi + 12) % 12) + 1 : null;
            return (
              <tr key={g}>
                <th>
                  {GRAHA_KO[g].name}
                  <small>{GRAHA_KO[g].sk}</small>
                </th>
                <td>
                  {RASHI[p.rashi].ko} {Math.floor(p.degreeInRashi)}°
                  {p.retrograde && g !== 'Rahu' && g !== 'Ketu' ? <em className="retro">역행</em> : null}
                  <small>{NAKSHATRA[p.nakshatra].name}</small>
                </td>
                <td className="muted">
                  {house ? (
                    <>
                      <b>{house}번 자리</b>
                      <small>{HOUSE_THEME[house - 1]}</small>
                    </>
                  ) : (
                    GRAHA_KO[g].theme
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted">
        내 탄생 별 {j(NAKSHATRA[chart.planets.Moon.nakshatra].name, '을')} 맡은 행성은 {j(GRAHA_KO[nakshatraLord(chart.planets.Moon.nakshatra)].name, '이에요')}. 그래서 인생 첫 대운도 이 행성부터 시작해요.
      </p>
    </section>
  );
}

// ───────── 대운 ─────────
function LifeScreen({ profile }: { profile: Profile }) {
  const chart = useMemo(() => chartFor(profile), [profile]);
  const now = useMemo(() => new Date(), []);
  const life = useMemo(() => lifePeriods(chart, now), [chart, now]);
  const all = useMemo(() => allDashaReadings(chart), [chart]);
  const cur = useMemo(() => dashaReading(chart, life.maha), [chart, life]);
  const unlocks = useUnlocks();
  const t = DASHA_TEXT[life.maha.lord];
  const sade = SADE_SATI[life.sadeSati];
  const progress = (now.getTime() - life.maha.start.getTime()) / (life.maha.end.getTime() - life.maha.start.getTime());
  const note = basisNote(chart);

  return (
    <main className="screen">
      <header className="sky">
        <Stars />
        <p className="eyebrow">Vimśottarī Daśā · 지금 나의 대운</p>
        <h2>
          <span className="gold">{GRAHA_KO[life.maha.lord].name}</span> 대운
          <span className="age-chip">
            {cur.ageFrom}~{cur.ageTo}세
          </span>
        </h2>
        <p className="nick">“{t.title}”</p>
        <div className="progress">
          <span style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <p className="sub small">
          {formatKoreaDate(life.maha.start)} ~ {formatKoreaDate(life.maha.end)} · {Math.round(progress * 100)}% 지남
        </p>
      </header>

      <section className="card rise">
        <p className="kicker">이번 대운, 내 차트로 보면</p>
        <p>{t.summary}</p>
        <p>{cur.body}</p>
        {note && <p className="muted">{note}</p>}
        <p className="pill-line">{t.tip}</p>
      </section>

      <section className="card rise" style={{ animationDelay: '.08s' }}>
        <p className="kicker">한눈에 보는 인생 흐름</p>
        <DashaBar periods={life.all} birth={chart.input.instant} now={now} />
        <p className="muted">대운은 6~20년씩 이어지는 인생의 큰 계절이에요. 태어날 때 달의 위치로 순서가 정해지고, 9개 행성이 차례로 한 계절씩 맡아요.</p>
      </section>

      <Locked id="life" unlocks={unlocks} title="세부 운과 평생 대운 풀이" teaser="지금 작은 시기, 다음 대운, 평생 대운 9개, 토성 7년 반">
        <section className="card">
          <p className="kicker">지금 작은 시기 · {formatKoreaDate(life.antar.end)}까지</p>
          <h3>{GRAHA_KO[life.maha.lord].name} 대운 속 {GRAHA_KO[life.antar.lord].name}의 시기</h3>
          <p>{antarReading(chart, life.maha.lord, life.antar)}</p>
          <ol className="timeline">
            {life.antars.map((a) => {
              const isCur = a.start <= now && now < a.end;
              return (
                <li key={a.start.toISOString()} className={isCur ? 'cur' : a.end < now ? 'past' : ''}>
                  <b>{GRAHA_KO[a.lord].name}</b>
                  <span>{formatKoreaDate(a.start)}</span>
                </li>
              );
            })}
          </ol>
          {(() => {
            const nextAntar = life.antars.find((a) => a.start >= life.antar.end);
            return nextAntar ? (
              <p className="muted">
                다음 작은 시기({formatKoreaDate(nextAntar.start)}~): {antarReading(chart, life.maha.lord, nextAntar)}
              </p>
            ) : null;
          })()}
        </section>

        <section className="card">
          <p className="kicker">평생 대운 · 나이별 풀이</p>
          <ul className="life-list">
            {all.map((d) => {
              const isCur = d.start <= now && now < d.end;
              return (
                <li key={d.start.toISOString()} className={isCur ? 'cur' : ''}>
                  <details open={isCur}>
                    <summary>
                      <span className="age">
                        {d.ageFrom}~{d.ageTo}
                      </span>
                      <span className="who">
                        <b>
                          {GRAHA_KO[d.lord].name} 대운{isCur && <em className="now-badge">지금</em>}
                        </b>
                        <span>
                          {DASHA_TEXT[d.lord].title} · {d.focus}
                        </span>
                      </span>
                      <span className="chev">›</span>
                    </summary>
                    <p>{DASHA_TEXT[d.lord].summary} 내 차트로 본 자세한 풀이는 평생 대운 정밀 리포트에 있어요.</p>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card">
          <p className="kicker">토성이 내 달 곁을 지나는 7년 반 (사데사티)</p>
          <div className="sade">
            {[1, 2, 3].map((n) => (
              <span key={n} className={life.sadeSati === n ? 'on' : ''}>
                {n}단계
              </span>
            ))}
          </div>
          <h3>{sade.title}</h3>
          <p>{sade.line}</p>
        </section>
      </Locked>

      <ReportCard product={PRODUCTS[0]} chart={chart} />
      <Banner />
    </main>
  );
}

// ───────── 영역 ─────────
function AreasScreen({ profile }: { profile: Profile }) {
  const chart = useMemo(() => chartFor(profile), [profile]);
  const now = useMemo(() => new Date(), []);
  const tr = useMemo(() => transits(chart, now), [chart, now]);
  const areas = useMemo(() => areaReadings(chart), [chart]);
  const note = basisNote(chart);
  const glyph: Record<string, string> = { Jupiter: '♃', Saturn: '♄', Rahu: '☊' };
  const unlocks = useUnlocks();
  const k = new Date(now.getTime() + 9 * 3600000);

  return (
    <main className="screen">
      <header className="sky">
        <Stars />
        <p className="eyebrow">영역별 풀이</p>
        <h2>
          재물 · 사랑 · 일,
          <br />
          <span className="gold">내 차트가 말하는 것</span>
        </h2>
        <p className="sub">돈, 사랑, 일을 맡은 별이 내 차트 어디에 있는지로 풀었어요.</p>
      </header>

      <section className="card rise">
        <p className="kicker">{k.getUTCFullYear()}년 지금, 하늘의 큰 행성들</p>
        <h3>올해의 흐름</h3>
        {tr.map((t) => (
          <div key={t.graha} className="transit">
            <div className="glyph">
              {glyph[t.graha]}
              <small>{t.houseFromMoon}번째</small>
            </div>
            <div>
              <h4>
                {GRAHA_KO[t.graha].name} · {RASHI[t.sign].ko}
              </h4>
              <p>{t.line}</p>
              {t.nextChange && <p className="next">{formatKoreaDate(t.nextChange)}에 다음 별자리로 옮겨 가요</p>}
            </div>
          </div>
        ))}
        <p className="muted">태어난 달의 별자리에서 몇 번째 칸을 지나는지로 봐요.</p>
      </section>

      {areas.map((a, i) => (
        <section key={a.key} className="card rise" style={{ animationDelay: `${0.06 * (i + 1)}s` }}>
          <p className="kicker">{a.title}</p>
          <ul className="area-lines">
            {a.lines.slice(0, 2).map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>
      ))}

      <Locked id="areas" unlocks={unlocks} title="영역별 자세히 보기" teaser="재물·연애·직업·컨디션, 영역마다 나머지 풀이를 모두 보여 드려요">
        <section className="card">
          <p className="kicker">영역별 자세히</p>
          {areas.map((a) => (
            <div key={a.key} className="reading">
              <h4>{a.title}</h4>
              {a.lines.slice(2).map((l) => (
                <p key={l}>{l}</p>
              ))}
            </div>
          ))}
        </section>
      </Locked>

      <ReportCard product={PRODUCTS[1]} chart={chart} />
      {note && <p className="muted center-note">{note}</p>}
      <Banner />
    </main>
  );
}

// ───────── 대운 + 영역 묶음 탭 ─────────
function LifeHub({ profile }: { profile: Profile }) {
  const [seg, setSeg] = useState<'dasha' | 'areas'>('dasha');
  return (
    <>
      <div className="seg-bar">
        <button className={seg === 'dasha' ? 'on' : ''} onClick={() => { haptic('tickWeak'); setSeg('dasha'); }}>
          인생 대운
        </button>
        <button className={seg === 'areas' ? 'on' : ''} onClick={() => { haptic('tickWeak'); setSeg('areas'); }}>
          재물 · 사랑 · 일
        </button>
      </div>
      {seg === 'dasha' ? <LifeScreen profile={profile} /> : <AreasScreen profile={profile} />}
    </>
  );
}

// ───────── 별 궁합 탭 ─────────
const KOOTA_GUIDE: [string, string, number][] = [
  ['바르나 · 성향', '일과 삶을 대하는 태도', 1],
  ['바쉬야 · 끌림', '서로에게 끌리는 힘', 2],
  ['타라 · 운의 흐름', '함께 있을 때 운이 도는지', 3],
  ['요니 · 본능', '생활 습관과 본능', 4],
  ['그라하 마이트리 · 마음', '생각과 대화가 통하는지', 5],
  ['가나 · 기질', '타고난 기질의 조화', 6],
  ['바쿠트 · 함께 이루는 것', '살림과 목표', 7],
  ['나디 · 에너지', '몸과 에너지의 균형', 8],
];

function CompatScreen({ profile }: { profile: Profile }) {
  const chart = useMemo(() => chartFor(profile), [profile]);
  const moon = chart.planets.Moon;
  return (
    <main className="screen">
      <header className="sky">
        <Stars />
        <p className="eyebrow">Aṣṭa Kūṭa · 별 궁합</p>
        <h2>
          두 사람의 <span className="gold">탄생 별</span>로
          <br />
          보는 궁합
        </h2>
        <p className="sub">
          내 별은 {j(NAKSHATRA[moon.nakshatra].name, '이에요')}. 상대의 생일만 있으면 인도에서 결혼 전에 보는 8가지 궁합을 36점 만점으로 매겨요.
        </p>
      </header>
      <CompatCard profile={profile} chart={chart} />
      <section className="card rise" style={{ animationDelay: '.24s' }}>
        <p className="kicker">8가지 궁합은 이렇게 봐요</p>
        <ul className="koota-guide">
          {KOOTA_GUIDE.map(([name, what, max]) => (
            <li key={name}>
              <b>{name}</b>
              <span>{what}</span>
              <em>{max}점</em>
            </li>
          ))}
        </ul>
        <p className="muted">18점이 넘으면 무난한 궁합으로 봐요. 궁합은 재미로 봐 주세요.</p>
      </section>
      <Banner />
    </main>
  );
}

// ───────── 전체 화면 시트 (본문 밖에 그려서 글씨 색·겹침이 섞이지 않게) ─────────
function Sheet({ label, children }: { label: string; children: ReactNode }) {
  return createPortal(
    <div className="sheet" role="dialog" aria-label={label}>
      {children}
    </div>,
    document.body,
  );
}

// ───────── 별빛 출석 + 오늘의 미션 ─────────
function CheckinCard({ profile, chart }: { profile: Profile; chart: Chart }) {
  const [st, setSt] = useState<CheckinState>(() => checkIn());
  const [showWeek, setShowWeek] = useState(false);
  const [showGolden, setShowGolden] = useState(false);
  const city = useMemo(() => cityOf(profile), [profile]);
  const now = useMemo(() => new Date(), []);
  const house = useMemo(() => dailyReading(chart, now, city.lat, city.lon).house, [chart, now, city]);
  const mission = MISSIONS[(house - 1 + 12) % 12];
  useEffect(() => {
    if (st.justStamped) track('checkin_stamp', { streak: st.streak, day_in_week: st.cyclePos });
    if (st.justGolden) haptic('success');
    else if (st.justStamped) haptic('tickWeak');
  }, []);
  const goodDays = useMemo(() => {
    if (!showWeek) return [];
    const out: { date: string; label: string }[] = [];
    for (let i = 0; i < 7; i++) {
      const t = new Date(`${st.today}T00:00:00Z`).getTime() + i * 86400000;
      const date = new Date(t).toISOString().slice(0, 10);
      const d = dayInfo(date, city.lat, city.lon, chart);
      if (d.taraGood && d.yogaGood) {
        const [, m, dd] = date.split('-').map(Number);
        out.push({ date, label: `${m}월 ${dd}일 ${'일월화수목금토'[d.weekday]}요일` });
      }
    }
    return out;
  }, [showWeek, st.today, city, chart]);
  return (
    <section className="card rise checkin" style={{ animationDelay: '.03s' }}>
      <div className="checkin-head">
        <p className="kicker">별빛 출석 · {st.streak}일째</p>
        {st.justStamped && <span className="stamp-new">오늘 도장 ✦</span>}
      </div>
      <div className="stamps">
        {st.week.map((w, i) => (
          <div key={w.date} className={`stamp ${w.stamped ? 'on' : ''} ${w.mission ? 'mission' : ''} ${i + 1 === st.cyclePos ? 'today' : ''}`}>
            <span className="dot">{w.stamped ? (w.mission ? '★' : '✦') : i === 2 || i === 6 ? '🎁' : ''}</span>
            <small>{i + 1}일</small>
          </div>
        ))}
      </div>
      <div className="mission">
        <p className="mission-kicker">오늘의 미션</p>
        <h4>{mission.title}</h4>
        <p>{mission.line}</p>
        <button
          className={`primary ${st.missionDone ? 'done' : 'gold-solid'}`}
          disabled={st.missionDone}
          onClick={() => {
            completeMission();
            haptic('success');
            const next = checkIn();
            setSt(next);
            track('mission_complete', { streak: next.streak });
            // 3일 넘게 꾸준히 온 분이 미션까지 끝낸 순간에만 리뷰를 부탁해요 (보상과는 무관)
            if (next.streak >= 3) setTimeout(() => askReview('streak'), 1500);
          }}
        >
          {st.missionDone ? '오늘 미션 완료 ★' : '했어요'}
        </button>
      </div>
      <div className="rewards">
        {st.weekGoodUnlocked ? (
          <button className="ghost-btn wide" onClick={() => setShowWeek((v) => !v)}>
            {showWeek ? '이번 주 좋은 날 닫기' : '🎁 이번 주 나와 잘 맞는 날 보기'}
          </button>
        ) : (
          <p className="hint">3일 이어서 오면 이번 주 나와 잘 맞는 날이 열려요.</p>
        )}
        {showWeek && (
          <ul className="good-days">
            {goodDays.length ? goodDays.map((g) => <li key={g.date}>{g.label}</li>) : <li>이번 주는 조용히 힘을 모으는 주예요. 큰 결정은 다음 주로 미뤄도 좋아요.</li>}
          </ul>
        )}
        {st.goldenUnlocked ? (
          <button className="ghost-btn wide" onClick={() => setShowGolden(true)}>
            🎁 인생 황금기 TOP 3 보기
          </button>
        ) : (
          <p className="hint">7일 이어서 오면 유료 리포트에 있는 '인생 황금기 TOP 3'가 열려요.</p>
        )}
      </div>
      {showGolden && <GoldenSheet chart={chart} onClose={() => setShowGolden(false)} />}
    </section>
  );
}

function GoldenSheet({ chart, onClose }: { chart: Chart; onClose: () => void }) {
  const top = useMemo(() => goldenPeriods(chart).slice(0, 3), [chart]);
  return (
    <Sheet label="인생 황금기 TOP 3">
      <div className="sheet-head">
        <b>인생 황금기 TOP 3</b>
        <button onClick={onClose}>닫기</button>
      </div>
      <div className="sheet-body">
        <section className="card">
          <p className="kicker">7일 출석 선물</p>
          <p className="muted">내 차트에서 힘이 가장 크게 모이는 대운 세 시기예요.</p>
          <ol className="golden-list">
            {top.map((g) => (
              <li key={g.lord + g.ageFrom}>
                <b>
                  {g.ageFrom}~{g.ageTo}세 · {GRAHA_KO[g.lord].name} 대운
                </b>
                <span>{g.why}</span>
              </li>
            ))}
          </ol>
          <p className="muted">시기마다 자세한 풀이는 평생 대운 정밀 리포트에 있어요.</p>
        </section>
      </div>
    </Sheet>
  );
}

// ───────── 공유와 궁합 ─────────
function ShareStarButton({ profile, chart, className, label }: { profile: Profile; chart: Chart; className: string; label: string }) {
  const [draft, setDraft] = useState<ShareDraft | null>(null);
  const [img, setImg] = useState('');
  const open = async () => {
    haptic('tickWeak');
    const nak = chart.planets.Moon.nakshatra;
    const [d, i] = await Promise.all([draftStarShare(nak), drawStarCard(nak, profile.name).catch(() => '')]);
    setImg(i);
    setDraft(d);
  };
  return (
    <>
      <button className={`primary ${className}`} onClick={open}>
        {label}
      </button>
      {draft && <ShareSheet title="내 탄생 별 공유" kind="star" draft={draft} image={img} fileName="dal-star.png" onClose={() => setDraft(null)} />}
    </>
  );
}

function ShareSheet({ title, kind, draft, image, fileName, onClose }: { title: string; kind: 'star' | 'invite' | 'compat_result'; draft: ShareDraft; image?: string; fileName?: string; onClose: () => void }) {
  const [msg, setMsg] = useState('');
  return (
    <Sheet label={title}>
      <div className="sheet-head">
        <b>{title}</b>
        <button onClick={onClose}>닫기</button>
      </div>
      <div className="sheet-body share-body">
        {image && <img className="share-img" src={image} alt="공유할 탄생 별 카드" />}
        <section className="card">
          <p className="kicker">친구에게 가는 메시지</p>
          <p className="share-msg">{draft.message}</p>
          <p className="muted">{draft.link ? '아래에 토스 링크가 함께 붙어요. 친구가 누르면 달의 별이 바로 열려요.' : '토스 안에서는 누르면 달의 별이 열리는 링크가 함께 붙어요.'}</p>
        </section>
        <div className="share-actions">
          <button
            className="primary"
            onClick={async () => {
              const r = await sendMessage(draft);
              if (r !== 'failed') track('share_send', { kind, result: r });
              setMsg(r === 'copied' ? '메시지를 복사했어요. 카톡에 붙여 넣어 보내 주세요.' : r === 'failed' ? '보내지 못했어요. 잠시 뒤 다시 해 주세요.' : '');
            }}
          >
            메시지로 보내기
          </button>
          {image && fileName && (
            <button
              className="ghost-btn wide"
              onClick={async () => {
                const r = await saveImage(image, fileName);
                setMsg(r === 'saved' ? '사진첩에 저장했어요. 인스타 스토리에 올려 보세요.' : r === 'shared' ? '' : '이미지를 길게 눌러 저장해 주세요.');
              }}
            >
              이미지 저장
            </button>
          )}
        </div>
        {msg && <p className="toast center">{msg}</p>}
      </div>
    </Sheet>
  );
}

function CompatCard({ profile, chart }: { profile: Profile; chart: Chart }) {
  const [inviteDraft, setInviteDraft] = useState<ShareDraft | null>(null);
  const [form, setForm] = useState(false);
  const [fname, setFname] = useState('');
  const [fdate, setFdate] = useState('');
  const [ftime, setFtime] = useState('');
  const [fplace, setFplace] = useState<Place | null>(null);
  const [other, setOther] = useState<{ key: MoonKey; name: string } | null>(null);
  const me: Invite = { nak: chart.planets.Moon.nakshatra, rashi: chart.planets.Moon.rashi, name: profile.name };
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(fdate) && fdate >= '1930-01-01' && fdate <= todayKorea();
  return (
    <section className="card rise compat-card" style={{ animationDelay: '.18s' }}>
      <p className="kicker">별 궁합 · 아슈타 쿠타 36점</p>
      <h3>그 사람과 나, 별로 보면 몇 점일까요?</h3>
      <p className="muted">인도에서 결혼 전에 꼭 본다는 8가지 궁합으로 매겨요.</p>
      {!form ? (
        <div className="row2">
          <button className="primary" onClick={async () => setInviteDraft(await draftCompatInvite(me))}>
            친구 초대하기
          </button>
          <button className="ghost-btn wide" onClick={() => setForm(true)}>
            생일로 바로 보기
          </button>
        </div>
      ) : (
        <div className="compat-form">
          <input className="big-input" placeholder="상대 이름 또는 별명" value={fname} maxLength={10} onChange={(e) => setFname(e.target.value)} />
          <input className="big-input" type="date" value={fdate} onChange={(e) => setFdate(e.target.value)} />
          <input className="big-input" type="time" value={ftime} onChange={(e) => setFtime(e.target.value)} />
          <p className="hint">태어난 시간을 모르면 비워 두세요. 낮 12시로 계산해요.</p>
          <PlaceField place={fplace} onChange={setFplace} placeholder="상대가 태어난 곳 (예: 파주, 부산, 도쿄)" />
          {!fplace && <p className="hint">태어난 곳을 모르면 비워 두세요. 서울로 계산해요.</p>}
          <button
            className="primary"
            disabled={!valid}
            onClick={() => {
              const c = chartFor(fplace ? { name: fname, date: fdate, time: ftime || null, city: fplace.name, lat: fplace.lat, lon: fplace.lon, tz: fplace.tz } : { name: fname, date: fdate, time: ftime || null, city: '서울' });
              setOther({ key: { nakshatra: c.planets.Moon.nakshatra, rashi: c.planets.Moon.rashi }, name: fname.trim() || '상대' });
              track('compat_result_view', { source: 'form', has_place: !!fplace });
            }}
          >
            궁합 보기
          </button>
        </div>
      )}
      {inviteDraft && <ShareSheet title="궁합 초대 보내기" kind="invite" draft={inviteDraft} onClose={() => setInviteDraft(null)} />}
      {other && <CompatSheet me={profile} other={other.key} otherName={other.name} onClose={() => setOther(null)} />}
    </section>
  );
}

function CompatSheet({ me, other, otherName, onClose }: { me: Profile; other: MoonKey; otherName: string; onClose: () => void }) {
  const chart = useMemo(() => chartFor(me), [me]);
  const mine: MoonKey = { nakshatra: chart.planets.Moon.nakshatra, rashi: chart.planets.Moon.rashi };
  const res = useMemo(() => compatibility(mine, other), [mine.nakshatra, mine.rashi, other.nakshatra, other.rashi]);
  const label = compatLabel(res.total);
  const best = [...res.items].sort((a, b) => b.score / b.max - a.score / a.max)[0];
  const [draft, setDraft] = useState<ShareDraft | null>(null);
  useEffect(() => haptic('success'), []);
  return (
    <Sheet label="별 궁합">
      <div className="sheet-head">
        <b>별 궁합</b>
        <button onClick={onClose}>닫기</button>
      </div>
      <div className="sheet-body">
        <header className="sky compat-hero">
          <Stars />
          <p className="eyebrow center">
            {me.name || '나'} · {NAKSHATRA[mine.nakshatra].name} ✦ {otherName} · {NAKSHATRA[other.nakshatra].name}
          </p>
          <div className="compat-score">
            <b>{res.total % 1 ? res.total.toFixed(1) : res.total}</b>
            <span>/ 36</span>
          </div>
          <h2 className="center gold">{label.title}</h2>
          <p className="sub center">{label.line}</p>
        </header>
        <section className="card">
          <p className="kicker">8가지 궁합</p>
          {res.items.map((it) => (
            <div key={it.key} className="koota">
              <div className="koota-top">
                <b>{it.name}</b>
                <span>
                  {it.score}/{it.max}
                </span>
              </div>
              <div className="koota-bar">
                <span style={{ width: `${(it.score / it.max) * 100}%` }} />
              </div>
              <p>{it.line}</p>
            </div>
          ))}
        </section>
        <div className="share-actions pad">
          <button className="primary gold-solid" onClick={async () => setDraft(await draftCompatResult(res.total, label.title, best.name.split(' · ')[1]?.split(' (')[0] || best.name, { nak: mine.nakshatra, rashi: mine.rashi, name: me.name }))}>
            결과 공유하고 다른 친구와도 보기
          </button>
        </div>
        <p className="muted center-note">궁합은 재미로 봐 주세요. 관계를 만드는 건 두 사람의 마음이에요.</p>
      </div>
      {draft && <ShareSheet title="궁합 결과 공유" kind="compat_result" draft={draft} onClose={() => setDraft(null)} />}
    </Sheet>
  );
}

// ───────── 구매 내역 ─────────
function PurchaseHistory() {
  const [, setTick] = useState(0);
  useEffect(() => onOwnedChange(() => setTick((t) => t + 1)), []);
  const [busy, setBusy] = useState(false);
  const list = purchaseHistory();
  if (!PREVIEW && !PRODUCTS.some((p) => p.sku)) return null;
  return (
    <section className="card purchase-history">
      <p className="kicker">구매 내역</p>
      {list.length === 0 ? (
        <p className="muted">아직 구매한 리포트가 없어요.</p>
      ) : (
        <ul>
          {list.map((r) => (
            <li key={r.id}>
              <b>{r.product.name}</b>
              <span>
                {(r.price ?? r.product.price).toLocaleString()}원{r.at ? ` · ${new Date(r.at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' })}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
      <button
        className="ghost-btn wide"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await restorePurchases();
          setBusy(false);
        }}
      >
        {busy ? '불러오는 중…' : '구매한 리포트 다시 불러오기'}
      </button>
    </section>
  );
}

// ───────── 유료 리포트 ─────────
function useOwned(id: ReportProduct['id']) {
  const [owned, setOwnedState] = useState(() => isOwned(id));
  useEffect(() => onOwnedChange(() => setOwnedState(isOwned(id))), [id]);
  return owned;
}

function ReportCard({ product, chart }: { product: ReportProduct; chart: Chart }) {
  const owned = useOwned(product.id);
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const boughtNow = useRef(false);
  const [msg, setMsg] = useState('');
  if (!isSellable(product) && !owned) return null;

  const onBuy = async () => {
    setBusy(true);
    setMsg('');
    const r = await buy(product);
    setBusy(false);
    setConfirm(false);
    if (r.ok) {
      haptic('success');
      track('report_purchase_complete', { product: product.id, price: priceNow(product) });
      boughtNow.current = true;
      setOpen(true);
    } else setMsg(r.message);
  };

  return (
    <>
      <section className="report-card rise">
        <p className="rc-kicker">{owned ? '구매한 리포트' : '깊이 보는 리포트'}</p>
        {!owned && onSale() && <span className="sale-badge">출시 기념 할인 · {Number(SALE_END.slice(5, 7))}월 {Number(SALE_END.slice(8))}일까지</span>}
        <h3>{product.name}</h3>
        <p className="rc-sum">{product.summary}</p>
        <ul>
          {product.includes.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        {owned ? (
          <button className="primary gold-solid" onClick={() => setOpen(true)}>
            리포트 보기
          </button>
        ) : confirm ? (
          <div className="rc-confirm">
            <p>
              <b>{priceNow(product).toLocaleString()}원</b>이 결제돼요. 토스 결제창이 열려요.
            </p>
            <div className="row">
              <button className="ghost-btn" onClick={() => setConfirm(false)} disabled={busy}>
                취소
              </button>
              <button className="primary gold-solid" onClick={onBuy} disabled={busy}>
                {busy ? '결제 중…' : `${priceNow(product).toLocaleString()}원 결제하기`}
              </button>
            </div>
          </div>
        ) : (
          <button className="primary gold-solid" onClick={() => setConfirm(true)}>
            {onSale() && <s className="list-price">{product.listPrice.toLocaleString()}원</s>}
            {priceNow(product).toLocaleString()}원 · 리포트 열기
          </button>
        )}
        {PREVIEW && !owned && <p className="ad-note">미리보기에서는 결제 없이 열려요.</p>}
        {msg && <p className="toast">{msg}</p>}
      </section>
      {open && (
        <ReportSheet
          product={product}
          chart={chart}
          onClose={() => {
            setOpen(false);
            // 방금 산 리포트를 다 읽고 닫을 때 한 번 리뷰를 부탁해요
            if (boughtNow.current) {
              boughtNow.current = false;
              setTimeout(() => askReview('purchase'), 800);
            }
          }}
        />
      )}
    </>
  );
}

function ReportSheet({ product, chart, onClose }: { product: ReportProduct; chart: Chart; onClose: () => void }) {
  const now = useMemo(() => new Date(), []);
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);
  return (
    <Sheet label={product.name}>
      <div className="sheet-head">
        <b>{product.name}</b>
        <button onClick={onClose} aria-label="닫기">닫기</button>
      </div>
      <div className="sheet-body">{product.id === 'dasha' ? <DashaReport chart={chart} now={now} /> : <LoveReportView chart={chart} now={now} />}</div>
    </Sheet>
  );
}

function DashaReport({ chart, now }: { chart: Chart; now: Date }) {
  const golden = useMemo(() => goldenPeriods(chart), [chart]);
  const chapters = useMemo(() => dashaChapters(chart), [chart]);
  const note = basisNote(chart);
  return (
    <>
      <section className="card">
        <p className="kicker">인생 황금기 TOP 3</p>
        <h3>차트가 가장 힘을 내는 시기</h3>
        <ol className="golden">
          {golden.map((g, i) => (
            <li key={g.lord}>
              <span className="rank">{i + 1}</span>
              <div>
                <b>
                  {g.ageFrom}~{g.ageTo}세 · {GRAHA_KO[g.lord].name} 대운
                </b>
                <span>
                  {formatKoreaDate(g.start)} ~ {formatKoreaDate(g.end)}
                </span>
                <p>{g.why}</p>
              </div>
            </li>
          ))}
        </ol>
        {note && <p className="muted">{note}</p>}
      </section>
      {chapters.map((c) => {
        const cur = c.start <= now && now < c.end;
        return (
          <section key={c.start.toISOString()} className={`card chapter ${cur ? 'cur' : ''}`}>
            <p className="kicker">
              {c.ageFrom}~{c.ageTo}세 · {formatKoreaDate(c.start)}부터{cur ? ' · 지금' : ''}
            </p>
            <h3>
              {GRAHA_KO[c.lord].name} 대운 “{c.title}”
            </h3>
            <p>{c.body}</p>
            {c.areas.length > 0 && <p className="pill-line">이 시기에 움직이는 것: {c.areas.join(', ')}</p>}
            <ul className="antar-list">
              {c.antars.map((a) => (
                <li key={a.start.toISOString()} className={a.tone}>
                  <b>
                    {formatKoreaDate(a.start)} · {GRAHA_KO[a.lord].name}
                    {a.tone === 'good' ? <em className="tag good">좋은 때</em> : a.tone === 'care' ? <em className="tag weak">조심할 때</em> : null}
                  </b>
                  <p>{a.text}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="muted center-note">운세는 재미로 봐 주세요. 중요한 결정은 스스로의 판단을 먼저 믿어 주세요.</p>
    </>
  );
}

function LoveReportView({ chart, now }: { chart: Chart; now: Date }) {
  const r = useMemo(() => loveReport(chart, now), [chart, now]);
  return (
    <>
      <section className="card">
        <p className="kicker">나와 맞는 배우자</p>
        {r.partner.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
      <section className="card">
        <p className="kicker">결혼 뒤의 삶을 보는 차트 (나밤샤)</p>
        {r.navamsa.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
      <section className="card">
        <p className="kicker">인연이 들어오기 쉬운 시기 (20~50세)</p>
        {r.timing.length === 0 && <p>특별히 몰리는 시기는 없어요. 언제든 꾸준히 인연을 만들 수 있는 차트예요.</p>}
        <ul className="antar-list">
          {r.timing.map((t) => (
            <li key={t.from.toISOString()} className={t.to < now ? 'past' : ''}>
              <b>
                {formatKoreaDate(t.from)} ~ {formatKoreaDate(t.to)}
              </b>
              <p>
                {t.label}. {t.why}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <p className="kicker">목성이 배우자 자리를 지나는 해</p>
        {r.jupiter.length === 0 ? (
          <p>앞으로 13년 안에는 없어요.</p>
        ) : (
          r.jupiter.map((p) => (
            <p key={p.from.toISOString()}>
              <b>
                {formatKoreaDate(p.from)} ~ {formatKoreaDate(p.to)}
              </b>
              : 복의 별 목성이 배우자 자리를 지나는 때라 좋은 인연과 약속이 생기기 쉬워요.
            </p>
          ))
        )}
      </section>
      <section className="card">
        <p className="kicker">달의 별이 드리는 한마디</p>
        {r.advice.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
      <p className="muted center-note">운세는 재미로 봐 주세요.</p>
    </>
  );
}

// ───────── 공통 ─────────
function Locked({
  id, unlocks, title, teaser, children,
}: {
  id: UnlockId;
  unlocks: ReturnType<typeof useUnlocks>;
  title: string;
  teaser: string;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [justOpened, setJustOpened] = useState(false);
  const [, force] = useState(0);
  useEffect(() => onAdsLimitedChange(() => force((n) => n + 1)), []);
  if (adsLimited()) return <>{children}</>;
  if (unlocks.isOpen(id)) return <div className={justOpened ? 'unveil' : ''}>{children}</div>;

  const onTap = async () => {
    setBusy(true);
    const r = await showReward();
    setBusy(false);
    if (r.kind === 'closed') {
      setToast('광고를 끝까지 보면 열려요');
      return;
    }
    if (r.kind === 'free') setToast(PREVIEW ? '미리보기라서 광고 없이 열었어요.' : '지금은 광고 없이 열어 드려요');
    haptic('success');
    setJustOpened(true);
    unlocks.open(id);
  };

  return (
    <div className="locked-wrap">
      <div className="locked-preview" aria-hidden>
        {children}
      </div>
      <div className="locked-panel">
        <p className="lock-title">{title}</p>
        <p className="muted">{teaser}</p>
        <button className="primary" onClick={onTap} disabled={busy}>
          {busy ? '잠시만요…' : '광고 보고 열기'}
        </button>
        <p className="ad-note">짧은 광고 1편 · {DAILY.includes(id) ? '오늘 하루 열려요' : '한 번 열면 계속 볼 수 있어요'}</p>
        {toast && <p className="toast">{toast}</p>}
      </div>
    </div>
  );
}

function Banner() {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    return mountBanner(ref.current, () => setFailed(true));
  }, []);
  if (failed) return PREVIEW ? <div className="banner preview">배너 광고 자리 (토스 안에서만 보여요)</div> : null;
  return <div className="banner" ref={ref} />;
}

function Stars() {
  const stars = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const a = Math.sin(i * 12.9898 + 1) * 43758.5453;
        const b = Math.sin(i * 78.233 + 1) * 12345.6789;
        return { x: (a - Math.floor(a)) * 360, y: (b - Math.floor(b)) * 220, r: 0.4 + ((i * 7) % 5) * 0.25, d: (i % 6) * 0.7 };
      }),
    [],
  );
  return (
    <svg className="starfield" viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} className="twinkle" style={{ animationDelay: `${s.d}s` }} />
      ))}
    </svg>
  );
}

function fmtHM(hm: string) {
  const [h, m] = hm.split(':').map(Number);
  return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}`;
}

/** 입력한 현지 시각과 실제 UTC 순간의 차이로 'UTC+9:30' 같은 표기를 만들어요 */
function utcLabel(instant: Date, p: Profile): string {
  const [y, m, d] = p.date.split('-').map(Number);
  const [hh, mm] = (p.time ?? '12:00').split(':').map(Number);
  const off = (Date.UTC(y, m - 1, d, hh, mm) - instant.getTime()) / 60000;
  const sign = off >= 0 ? '+' : '-';
  const a = Math.abs(off);
  const label = `UTC${sign}${Math.floor(a / 60)}${a % 60 ? ':' + String(a % 60).padStart(2, '0') : ''}`;
  const note = p.tz || p.city.startsWith('해외') ? '' : off === 600 || off === 570 ? ' (서머타임)' : off === 510 ? ' (당시 한국 표준시)' : '';
  return label + note;
}
