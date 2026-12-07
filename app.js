(() => {
  const STATE_KEY = "trotwork_v32_user_cache";
  const FIXED_STAR_KEY = "trotwork_fixed_star_id";
  const CLIENT_ID_KEY = "trotwork_client_uid";
  const SHARE_URL = "https://tellabo.github.io/trotwork/";
  const DB_JSON_URL = "./db.json";
  const FIREBASE_DB_URL = "https://trotwork-22604-default-rtdb.asia-southeast1.firebasedatabase.app";
  const APP_VERSION = "v32";
  const DEFAULT_BASE_JOINED_FANS = 0;
  const SHARED_POLL_INTERVAL_MS = 3500;
  const SYNC_FLUSH_INTERVAL_MS = 1200;

  // 보행 측정 기본 설정 (기종별 프로파일로 감도/보정 배율 적용)
  const CALIBRATION_MS = 450;
  const CALIBRATION_MIN_SAMPLES = 3;
  const STEP_RETURN_RATIO = 0.48;
  const STEP_WINDOW_MS = 2400;

  const DEVICE_PROFILES = {
    ios: {
      platform: "ios",
      linearThreshold: 1.55,
      gravityThreshold: 1.95,
      minIntervalMs: 250,
      requiredConsecutiveSteps: 1,
      stepMultiplier: 1.0,
      calibrationMs: 300,
      baselineAlpha: 0.92
    },
    android: {
      platform: "android",
      linearThreshold: 3.15,
      gravityThreshold: 3.85,
      minIntervalMs: 320,
      requiredConsecutiveSteps: 2,
      stepMultiplier: 1.0,
      calibrationMs: 550,
      baselineAlpha: 0.94
    },
    default: {
      platform: "default",
      linearThreshold: 2.55,
      gravityThreshold: 3.15,
      minIntervalMs: 290,
      requiredConsecutiveSteps: 2,
      stepMultiplier: 1.0,
      calibrationMs: 450,
      baselineAlpha: 0.93
    }
  };

  function detectDevicePlatform() {
    const ua = String((navigator && navigator.userAgent) || "");
    const maxTouch = Number((navigator && navigator.maxTouchPoints) || 0);
    const isIOS =
      /iPhone|iPad|iPod/i.test(ua) ||
      (/Macintosh/i.test(ua) && maxTouch > 1);
    if (isIOS) return "ios";
    if (/Android/i.test(ua)) return "android";
    return "default";
  }

  const activePlatform = detectDevicePlatform();
  const deviceProfile = DEVICE_PROFILES[activePlatform] || DEVICE_PROFILES.default;

  const singersList =
    typeof TROT_SINGERS !== "undefined" && Array.isArray(TROT_SINGERS) && TROT_SINGERS.length > 0
      ? TROT_SINGERS
      : [
          { id: "lim-young-woong", name: "임영웅", githubBaseSteps: 0 },
          { id: "kim-yong-bin", name: "김용빈", githubBaseSteps: 0 },
          { id: "lee-chan-won", name: "이찬원", githubBaseSteps: 0 },
          { id: "park-seo-jin", name: "박서진", githubBaseSteps: 0 },
          { id: "young-tak", name: "영탁", githubBaseSteps: 0 },
          { id: "jang-min-ho", name: "장민호", githubBaseSteps: 0 },
          { id: "son-tae-jin", name: "손태진", githubBaseSteps: 0 },
          { id: "sung-ri", name: "성리", githubBaseSteps: 0 },
          { id: "park-ji-hyun", name: "박지현", githubBaseSteps: 0 },
          { id: "ahn-sung-hoon", name: "안성훈", githubBaseSteps: 0 },
          { id: "jeong-dong-won", name: "정동원", githubBaseSteps: 0 },
          { id: "kim-hee-jae", name: "김희재", githubBaseSteps: 0 },
          { id: "son-bin-ah", name: "손빈아", githubBaseSteps: 0 },
          { id: "jang-han-byul", name: "장한별", githubBaseSteps: 0 },
          { id: "kang-moon-kyung", name: "강문경", githubBaseSteps: 0 },
          { id: "song-min-jun", name: "송민준", githubBaseSteps: 0 },
          { id: "shin-seung-tae", name: "신승태", githubBaseSteps: 0 },
          { id: "choi-su-ho", name: "최수호", githubBaseSteps: 0 },
          { id: "cheon-rok-dam", name: "천록담", githubBaseSteps: 0 },
          { id: "jin-hae-sung", name: "진해성", githubBaseSteps: 0 }
        ];

  const brandPulseDotEl = document.getElementById("brand-pulse-dot");
  const appVersionBadgeEl = document.getElementById("app-version-badge");
  const starSelectEl = document.getElementById("star-select");
  const starPickerTriggerEl = document.getElementById("star-picker-trigger");
  const starPickerPopoverEl = document.getElementById("star-picker-popover");
  const starPickerListEl = document.getElementById("star-picker-list");
  const selectDisplayTextEl = document.getElementById("select-display-text");

  const leaderStarNameEl = document.getElementById("leader-star-name");
  const leaderStarStepsEl = document.getElementById("leader-star-steps");

  const currentStarRankTextEl = document.getElementById("current-star-rank-text");
  const currentStarNameEl = document.getElementById("current-star-name");
  const starTotalStepsEl = document.getElementById("star-total-steps");

  const myTodayStepsEl = document.getElementById("my-today-steps");
  const myWeekStepsEl = document.getElementById("my-week-steps");
  const myMonthStepsEl = document.getElementById("my-month-steps");
  const myTotalStepsEl = document.getElementById("my-total-steps");

  const fandomTodayStepsEl = document.getElementById("fandom-today-steps");
  const fandomWeekStepsEl = document.getElementById("fandom-week-steps");
  const fandomMonthStepsEl = document.getElementById("fandom-month-steps");
  const fandomTotalStepsEl = document.getElementById("fandom-total-steps");

  const toggleSensorBtn = document.getElementById("toggle-sensor-btn");
  const sensorBtnTextEl = document.getElementById("sensor-btn-text");

  const rankingColLeftEl = document.getElementById("ranking-col-left");
  const rankingColRightEl = document.getElementById("ranking-col-right");
  const shareWalkBtn = document.getElementById("share-walk-btn");
  const joinedFansCountEl = document.getElementById("joined-fans-count");
  const toastEl = document.getElementById("toast");

  function getDateKeys() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const dayKey = `${y}-${m}-${d}`;
    const monthKey = `${y}-${m}`;

    const dayOfWeek = now.getDay();
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monDate = new Date(y, now.getMonth(), now.getDate() + diffToMon);
    const weekKey = `${monDate.getFullYear()}-${String(monDate.getMonth() + 1).padStart(2, "0")}-${String(monDate.getDate()).padStart(2, "0")}`;

    return { dayKey, weekKey, monthKey };
  }

  function createEmptySingerEntry(keys) {
    return {
      dayKey: keys.dayKey,
      weekKey: keys.weekKey,
      monthKey: keys.monthKey,
      today: 0,
      week: 0,
      month: 0,
      total: 0
    };
  }

  function normalizeSingerEntry(rawEntry, keys) {
    if (!rawEntry) return createEmptySingerEntry(keys);
    const today = rawEntry.dayKey === keys.dayKey ? Number(rawEntry.today || 0) : 0;
    const week = rawEntry.weekKey === keys.weekKey ? Number(rawEntry.week || today) : today;
    const month = rawEntry.monthKey === keys.monthKey ? Number(rawEntry.month || week) : week;
    const total = Math.max(Number(rawEntry.total || 0), month);
    return {
      dayKey: keys.dayKey,
      weekKey: keys.weekKey,
      monthKey: keys.monthKey,
      today,
      week,
      month,
      total
    };
  }

  const memoryStore = {
    fixedStarId: singersList[0].id,
    state: null,
    sharedDbMap: {},
    firebaseSingersMap: {},
    firebaseVisitorsCount: 0,
    baseJoinedFans: DEFAULT_BASE_JOINED_FANS,
    isNewLocalVisitor: false,
    clientId: "",
    fractionalRemainder: 0,
    pendingDeltaByStar: {},
    flushTimerId: null,
    isFlushing: false
  };

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {}
  }

  function registerCumulativeVisitor() {
    let existingId = safeStorageGet(CLIENT_ID_KEY);
    if (!existingId) {
      existingId = `fan_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      safeStorageSet(CLIENT_ID_KEY, existingId);
      memoryStore.isNewLocalVisitor = true;
    }
    memoryStore.clientId = existingId;
  }

  function getCumulativeJoinedFansCount() {
    const baseCount = Number(memoryStore.baseJoinedFans || DEFAULT_BASE_JOINED_FANS);
    const remoteVisitors = Number(memoryStore.firebaseVisitorsCount || 0);
    const localExtra = memoryStore.isNewLocalVisitor ? 1 : 0;
    return baseCount + Math.max(remoteVisitors, localExtra);
  }

  function getFirebaseRootUrl() {
    return String(FIREBASE_DB_URL || "").replace(/\/+$/, "");
  }

  async function syncVisitorToFirebase() {
    const root = getFirebaseRootUrl();
    if (!root || window.location.protocol === "file:" || !memoryStore.clientId) return;
    try {
      const visitorUrl = `${root}/visitors/${encodeURIComponent(memoryStore.clientId)}.json`;
      await fetch(visitorUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: activePlatform,
          version: APP_VERSION,
          updatedAt: Date.now()
        })
      });
    } catch (_) {}
  }

  function queueFirebaseStepDelta(starId, stepsDelta) {
    if (!starId || stepsDelta <= 0) return;
    const prev = Number(memoryStore.pendingDeltaByStar[starId] || 0);
    memoryStore.pendingDeltaByStar[starId] = prev + stepsDelta;

    if (!memoryStore.flushTimerId) {
      memoryStore.flushTimerId = setTimeout(() => {
        memoryStore.flushTimerId = null;
        flushFirebaseStepDeltas();
      }, SYNC_FLUSH_INTERVAL_MS);
    }
  }

  async function flushFirebaseStepDeltas() {
    const root = getFirebaseRootUrl();
    if (!root || window.location.protocol === "file:" || memoryStore.isFlushing) return;

    const entries = Object.entries(memoryStore.pendingDeltaByStar).filter(([, v]) => Number(v) > 0);
    if (entries.length === 0) return;

    memoryStore.isFlushing = true;
    memoryStore.pendingDeltaByStar = {};

    const keys = getDateKeys();

    try {
      for (const [starId, deltaRaw] of entries) {
        const delta = Math.floor(Number(deltaRaw || 0));
        if (delta <= 0) continue;

        const starUrl = `${root}/singers/${encodeURIComponent(starId)}.json`;
        const currentRes = await fetch(`${starUrl}?t=${Date.now()}`, { cache: "no-store" });
        const currentRaw = currentRes.ok ? await currentRes.json() : null;
        const normalized = normalizeSingerEntry(currentRaw, keys);

        const nextEntry = {
          dayKey: keys.dayKey,
          weekKey: keys.weekKey,
          monthKey: keys.monthKey,
          today: normalized.today + delta,
          week: normalized.week + delta,
          month: normalized.month + delta,
          total: normalized.total + delta,
          updatedAt: Date.now()
        };

        await fetch(starUrl, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextEntry)
        });

        memoryStore.firebaseSingersMap[starId] = nextEntry;
      }
      renderAll();
    } catch (_) {
      // 전송 실패 시 큐에 다시 합산하여 다음 주기에 재시도
      entries.forEach(([starId, deltaRaw]) => {
        const currentQueued = Number(memoryStore.pendingDeltaByStar[starId] || 0);
        memoryStore.pendingDeltaByStar[starId] = currentQueued + Number(deltaRaw || 0);
      });
    } finally {
      memoryStore.isFlushing = false;
      if (Object.values(memoryStore.pendingDeltaByStar).some((v) => Number(v) > 0) && !memoryStore.flushTimerId) {
        memoryStore.flushTimerId = setTimeout(() => {
          memoryStore.flushTimerId = null;
          flushFirebaseStepDeltas();
        }, SYNC_FLUSH_INTERVAL_MS);
      }
    }
  }

  async function loadFirebaseRealtimeSnapshot() {
    const root = getFirebaseRootUrl();
    if (!root || window.location.protocol === "file:") return;
    const keys = getDateKeys();

    try {
      const res = await fetch(`${root}.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || typeof data !== "object") return;

      if (data.visitors && typeof data.visitors === "object") {
        memoryStore.firebaseVisitorsCount = Object.keys(data.visitors).length;
      }

      if (data.singers && typeof data.singers === "object") {
        const nextMap = {};
        singersList.forEach((s) => {
          const rawStar = data.singers[s.id];
          if (rawStar) {
            nextMap[s.id] = normalizeSingerEntry(rawStar, keys);
          }
        });
        memoryStore.firebaseSingersMap = nextMap;
      }

      renderAll();
    } catch (_) {}
  }

  // 공용 기준치(db.json / githubBaseSteps) + Firebase Realtime Database에 누적된 전체 팬덤 걸음수 반환
  // (내 기기 개인 걸음수 myEntry는 아래 getRankedSingers / getFandomTotals에서 별도로 1회만 합산)
  function getSharedBase(starId) {
    const dbItem = memoryStore.sharedDbMap[starId];
    const singer = singersList.find((s) => s.id === starId);
    const fallbackTotal = Number((singer && singer.githubBaseSteps) || 0);

    const staticBase = dbItem
      ? {
          today: Number(dbItem.baseToday || 0),
          week: Number(dbItem.baseWeek || 0),
          month: Number(dbItem.baseMonth || 0),
          total: typeof dbItem.baseTotal === "number" ? Number(dbItem.baseTotal) : fallbackTotal
        }
      : { today: 0, week: 0, month: 0, total: fallbackTotal };

    const keys = getDateKeys();
    const remote = normalizeSingerEntry(memoryStore.firebaseSingersMap[starId], keys);
    const queued = Number(memoryStore.pendingDeltaByStar[starId] || 0);

    return {
      today: staticBase.today + remote.today + queued,
      week: staticBase.week + remote.week + queued,
      month: staticBase.month + remote.month + queued,
      total: staticBase.total + remote.total + queued
    };
  }

  async function loadSharedDbFile() {
    if (window.location.protocol === "file:") return;
    try {
      const res = await fetch(`${DB_JSON_URL}?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data.baseJoinedFans === "number" && Number.isFinite(data.baseJoinedFans)) {
        memoryStore.baseJoinedFans = Math.max(0, Math.floor(data.baseJoinedFans));
      }
      if (data && Array.isArray(data.singers)) {
        const nextMap = {};
        data.singers.forEach((item) => {
          if (item && item.id) {
            nextMap[item.id] = item;
          }
        });
        memoryStore.sharedDbMap = nextMap;
        renderAll();
      }
    } catch (_) {}
  }

  function loadFixedStarId() {
    const saved = safeStorageGet(FIXED_STAR_KEY);
    if (saved && singersList.some((s) => s.id === saved)) {
      memoryStore.fixedStarId = saved;
      return saved;
    }
    return memoryStore.fixedStarId || singersList[0].id;
  }

  function saveFixedStarId(starId) {
    memoryStore.fixedStarId = starId;
    safeStorageSet(FIXED_STAR_KEY, starId);
  }

  function loadState() {
    const keys = getDateKeys();
    const fixedId = loadFixedStarId();
    const byStar = {};
    singersList.forEach((s) => {
      byStar[s.id] = createEmptySingerEntry(keys);
    });

    try {
      const rawStr = safeStorageGet(STATE_KEY);
      const raw = rawStr ? JSON.parse(rawStr) : null;
      if (raw && raw.byStar) {
        singersList.forEach((s) => {
          byStar[s.id] = normalizeSingerEntry(raw.byStar[s.id], keys);
        });
      }
      const candidateId = fixedId || (raw && raw.selectedStarId);
      const selectedStarId = singersList.some((s) => s.id === candidateId)
        ? candidateId
        : singersList[0].id;

      return {
        selectedStarId,
        byStar
      };
    } catch (_) {}

    return {
      selectedStarId: fixedId || singersList[0].id,
      byStar
    };
  }

  registerCumulativeVisitor();
  let state = loadState();
  memoryStore.state = state;
  saveFixedStarId(state.selectedStarId);

  function saveState() {
    memoryStore.state = state;
    safeStorageSet(STATE_KEY, JSON.stringify(state));
    saveFixedStarId(state.selectedStarId);
  }

  function getSingerEntry(starId) {
    const keys = getDateKeys();
    const current = normalizeSingerEntry(state.byStar[starId], keys);
    state.byStar[starId] = current;
    return current;
  }

  function syncAllSingerPeriods() {
    singersList.forEach((s) => {
      getSingerEntry(s.id);
    });
  }

  let isWalking = false;
  let lastStepTimestamp = 0;
  let sessionStartTimestamp = 0;
  let calibrationSamples = [];
  let baselineMag = null;
  let awaitingPeakReturn = false;
  let candidatePeakTimestamps = [];
  let pickerOpen = false;

  function formatNumber(num) {
    return Number(num || 0).toLocaleString("ko-KR");
  }

  function addStepsToSelectedStar(rawCount) {
    // 수동으로 만보기를 시작한 활성 상태에서만 걸음을 적립 (자동 적립 원천 차단)
    if (isWalking !== true || rawCount <= 0) return;
    syncAllSingerPeriods();

    const adjustedFloat = rawCount * Number(deviceProfile.stepMultiplier || 1) + memoryStore.fractionalRemainder;
    const integerSteps = Math.floor(adjustedFloat);
    memoryStore.fractionalRemainder = Math.max(0, adjustedFloat - integerSteps);
    if (integerSteps <= 0) return;

    const entry = getSingerEntry(state.selectedStarId);
    entry.today += integerSteps;
    entry.week += integerSteps;
    entry.month += integerSteps;
    entry.total += integerSteps;

    queueFirebaseStepDelta(state.selectedStarId, integerSteps);
    saveState();
    renderAll();
  }

  function getRankedSingers() {
    syncAllSingerPeriods();
    const list = singersList.map((s) => {
      const shared = getSharedBase(s.id);
      const myEntry = getSingerEntry(s.id);
      // 공용(Firebase + 기준치) + 내 개인 걸음수 (각 1회씩만 합산)
      const totalSteps = shared.total + myEntry.total;
      return {
        ...s,
        shared,
        myEntry,
        totalSteps
      };
    });

    list.sort((a, b) => b.totalSteps - a.totalSteps);
    return list;
  }

  function getFandomTotals() {
    syncAllSingerPeriods();
    let today = 0;
    let week = 0;
    let month = 0;
    let total = 0;

    singersList.forEach((s) => {
      const shared = getSharedBase(s.id);
      const myEntry = getSingerEntry(s.id);
      today += shared.today + myEntry.today;
      week += shared.week + myEntry.week;
      month += shared.month + myEntry.month;
      total += shared.total + myEntry.total;
    });

    return { today, week, month, total };
  }

  function populateSelectOptions() {
    if (!starSelectEl) return;
    starSelectEl.innerHTML = "";
    singersList.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.name;
      if (s.id === state.selectedStarId) {
        opt.selected = true;
      }
      starSelectEl.appendChild(opt);
    });
    starSelectEl.value = state.selectedStarId;
  }

  function renderPickerOptions() {
    if (!starPickerListEl) return;
    starPickerListEl.innerHTML = "";
    singersList.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `picker-opt-btn ${s.id === state.selectedStarId ? "active" : ""}`;
      btn.textContent = s.name;
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        selectStar(s.id);
        setPickerOpen(false);
      });
      starPickerListEl.appendChild(btn);
    });
  }

  function setPickerOpen(nextOpen) {
    pickerOpen = Boolean(nextOpen);
    if (starPickerPopoverEl) {
      starPickerPopoverEl.classList.toggle("hidden", !pickerOpen);
    }
    if (starPickerTriggerEl) {
      starPickerTriggerEl.setAttribute("aria-expanded", String(pickerOpen));
    }
    if (pickerOpen) {
      renderPickerOptions();
    }
  }

  function buildRankCell(star, rankIndex, hasAnySteps) {
    const displayRank = hasAnySteps ? rankIndex + 1 : 0;
    const isSelected = star.id === state.selectedStarId;

    const cell = document.createElement("div");
    cell.className = `rank-cell ${hasAnySteps ? `top${displayRank}` : ""} ${isSelected ? "my-star" : ""}`;
    cell.innerHTML = `
      <div class="rank-left">
        <span class="rank-idx">${displayRank}</span>
        <span class="rank-name">${star.name}</span>
      </div>
      <span class="rank-score">${formatNumber(star.totalSteps)}</span>
    `;
    cell.addEventListener("click", () => selectStar(star.id));
    return cell;
  }

  function renderAll() {
    const ranked = getRankedSingers();
    const fandom = getFandomTotals();
    const leader = ranked[0];

    const currentIdx = ranked.findIndex((s) => s.id === state.selectedStarId);
    const currentStar = currentIdx >= 0 ? ranked[currentIdx] : leader;
    const hasAnySteps = fandom.total > 0;
    const currentRank = hasAnySteps && currentIdx >= 0 ? currentIdx + 1 : 0;
    const selectedMyEntry = getSingerEntry(state.selectedStarId);

    if (appVersionBadgeEl) {
      appVersionBadgeEl.textContent = APP_VERSION;
    }
    if (joinedFansCountEl) {
      joinedFansCountEl.textContent = formatNumber(getCumulativeJoinedFansCount());
    }
    if (leaderStarNameEl) leaderStarNameEl.textContent = hasAnySteps ? leader.name : "-";
    if (leaderStarStepsEl) leaderStarStepsEl.textContent = formatNumber(hasAnySteps ? leader.totalSteps : 0);

    if (starSelectEl && starSelectEl.value !== currentStar.id) {
      starSelectEl.value = currentStar.id;
    }
    if (selectDisplayTextEl) selectDisplayTextEl.textContent = currentStar.name;
    if (currentStarRankTextEl) currentStarRankTextEl.textContent = `${currentRank}위`;
    if (currentStarNameEl) currentStarNameEl.textContent = currentStar.name;
    if (starTotalStepsEl) starTotalStepsEl.textContent = formatNumber(currentStar.totalSteps);

    if (myTodayStepsEl) myTodayStepsEl.textContent = formatNumber(selectedMyEntry.today);
    if (myWeekStepsEl) myWeekStepsEl.textContent = formatNumber(selectedMyEntry.week);
    if (myMonthStepsEl) myMonthStepsEl.textContent = formatNumber(selectedMyEntry.month);
    if (myTotalStepsEl) myTotalStepsEl.textContent = formatNumber(selectedMyEntry.total);

    if (fandomTodayStepsEl) fandomTodayStepsEl.textContent = formatNumber(fandom.today);
    if (fandomWeekStepsEl) fandomWeekStepsEl.textContent = formatNumber(fandom.week);
    if (fandomMonthStepsEl) fandomMonthStepsEl.textContent = formatNumber(fandom.month);
    if (fandomTotalStepsEl) fandomTotalStepsEl.textContent = formatNumber(fandom.total);

    if (pickerOpen) {
      renderPickerOptions();
    }

    if (rankingColLeftEl && rankingColRightEl) {
      rankingColLeftEl.innerHTML = "";
      rankingColRightEl.innerHTML = "";
      const top10 = ranked.slice(0, 10);

      // 좌측 열 위->아래 1~5위
      top10.slice(0, 5).forEach((star, idx) => {
        rankingColLeftEl.appendChild(buildRankCell(star, idx, hasAnySteps));
      });

      // 우측 열 위~아래 6~10위
      top10.slice(5, 10).forEach((star, idx) => {
        rankingColRightEl.appendChild(buildRankCell(star, idx + 5, hasAnySteps));
      });
    }
  }

  function selectStar(starId) {
    if (!singersList.some((s) => s.id === starId)) return;
    state.selectedStarId = starId;
    saveState();
    renderAll();
    const star = singersList.find((s) => s.id === starId);
    const entry = getSingerEntry(starId);
    if (star) {
      showToast(`${star.name} · 내 걸음 ${formatNumber(entry.today)}보`);
    }
  }

  function extractMotionSignal(event) {
    const lin = event.acceleration;
    const grav = event.accelerationIncludingGravity;

    if (lin && (lin.x !== null || lin.y !== null || lin.z !== null)) {
      const lx = Number(lin.x || 0);
      const ly = Number(lin.y || 0);
      const lz = Number(lin.z || 0);
      return {
        rawMag: Math.sqrt(lx * lx + ly * ly + lz * lz),
        threshold: deviceProfile.linearThreshold
      };
    }

    if (grav && (grav.x !== null || grav.y !== null || grav.z !== null)) {
      const gx = Number(grav.x || 0);
      const gy = Number(grav.y || 0);
      const gz = Number(grav.z || 0);
      return {
        rawMag: Math.sqrt(gx * gx + gy * gy + gz * gz),
        threshold: deviceProfile.gravityThreshold
      };
    }

    return null;
  }

  function handleDeviceMotion(event) {
    if (isWalking !== true) return;

    const now = Date.now();
    const signal = extractMotionSignal(event);
    if (!signal) return;

    const calWindow = Number(deviceProfile.calibrationMs || CALIBRATION_MS);
    if (now - sessionStartTimestamp < calWindow) {
      calibrationSamples.push(signal.rawMag);
      return;
    }

    if (baselineMag === null) {
      if (calibrationSamples.length < CALIBRATION_MIN_SAMPLES) {
        calibrationSamples.push(signal.rawMag);
        return;
      }
      const sum = calibrationSamples.reduce((acc, v) => acc + v, 0);
      baselineMag = sum / calibrationSamples.length;
    }

    const diff = Math.abs(signal.rawMag - baselineMag);
    const alpha = Number(deviceProfile.baselineAlpha || 0.93);
    if (diff < signal.threshold * 0.5) {
      baselineMag = baselineMag * alpha + signal.rawMag * (1 - alpha);
    }

    const minInterval = Number(deviceProfile.minIntervalMs || 290);
    const reqSteps = Number(deviceProfile.requiredConsecutiveSteps || 2);

    if (!awaitingPeakReturn) {
      if (diff >= signal.threshold && now - lastStepTimestamp >= minInterval) {
        awaitingPeakReturn = true;
        lastStepTimestamp = now;

        candidatePeakTimestamps = candidatePeakTimestamps.filter((ts) => now - ts <= STEP_WINDOW_MS);
        candidatePeakTimestamps.push(now);

        if (candidatePeakTimestamps.length >= reqSteps) {
          const gained = candidatePeakTimestamps.length;
          candidatePeakTimestamps = [];
          addStepsToSelectedStar(gained);
        }
      }
    } else if (diff <= signal.threshold * STEP_RETURN_RATIO) {
      awaitingPeakReturn = false;
    }
  }

  function syncWalkingBlinkState() {
    if (toggleSensorBtn) {
      toggleSensorBtn.classList.toggle("active-walking", isWalking);
    }
    if (brandPulseDotEl) {
      brandPulseDotEl.classList.toggle("walking-blink", isWalking);
    }
  }

  function startPedometerSession() {
    const now = Date.now();
    isWalking = true;
    sessionStartTimestamp = now;
    lastStepTimestamp = 0;
    calibrationSamples = [];
    baselineMag = null;
    awaitingPeakReturn = false;
    candidatePeakTimestamps = [];
    memoryStore.fractionalRemainder = 0;
    syncWalkingBlinkState();
    if (sensorBtnTextEl) sensorBtnTextEl.textContent = "걷는 중 (정지)";
    showToast(`만보기 시작 (${activePlatform.toUpperCase()} 보정 적용)`);

    try {
      window.addEventListener("devicemotion", handleDeviceMotion);
    } catch (_) {}
  }

  function stopPedometerSession() {
    isWalking = false;
    awaitingPeakReturn = false;
    calibrationSamples = [];
    baselineMag = null;
    candidatePeakTimestamps = [];
    memoryStore.fractionalRemainder = 0;
    try {
      window.removeEventListener("devicemotion", handleDeviceMotion);
    } catch (_) {}
    syncWalkingBlinkState();
    if (sensorBtnTextEl) sensorBtnTextEl.textContent = "만보기 시작";
    flushFirebaseStepDeltas();
    showToast("만보기 측정 정지");
  }

  function togglePedometer() {
    if (isWalking) {
      stopPedometerSession();
      return;
    }

    if (
      typeof window.DeviceMotionEvent !== "undefined" &&
      typeof window.DeviceMotionEvent.requestPermission === "function"
    ) {
      window.DeviceMotionEvent.requestPermission()
        .then((perm) => {
          if (perm === "granted") {
            startPedometerSession();
          } else {
            showToast("모션 센서 권한이 필요합니다");
          }
        })
        .catch(() => {
          showToast("모션 센서 권한을 확인해 주세요");
        });
      return;
    }

    startPedometerSession();
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 2000);
  }

  function copyShareUrlFallback(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  if (starSelectEl) {
    starSelectEl.addEventListener("change", (e) => {
      selectStar(e.target.value);
      setPickerOpen(false);
    });
  }

  if (starPickerTriggerEl) {
    starPickerTriggerEl.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      setPickerOpen(!pickerOpen);
    });
  }

  document.addEventListener("click", (e) => {
    if (!pickerOpen) return;
    const insidePopover = starPickerPopoverEl && starPickerPopoverEl.contains(e.target);
    const insideTrigger = starPickerTriggerEl && starPickerTriggerEl.contains(e.target);
    const insideSelect = starSelectEl && starSelectEl.contains(e.target);
    if (!insidePopover && !insideTrigger && !insideSelect) {
      setPickerOpen(false);
    }
  });

  if (toggleSensorBtn) {
    toggleSensorBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      togglePedometer();
    });
  }

  if (shareWalkBtn) {
    shareWalkBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        try {
          await navigator.clipboard.writeText(SHARE_URL);
          showToast(`${SHARE_URL} 복사됨`);
          return;
        } catch (_) {}
      }
      if (copyShareUrlFallback(SHARE_URL)) {
        showToast(`${SHARE_URL} 복사됨`);
      } else {
        showToast(SHARE_URL);
      }
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      loadSharedDbFile();
      loadFirebaseRealtimeSnapshot();
    } else {
      flushFirebaseStepDeltas();
    }
  });

  setInterval(() => {
    if (document.visibilityState === "visible") {
      loadFirebaseRealtimeSnapshot();
    }
  }, SHARED_POLL_INTERVAL_MS);

  populateSelectOptions();
  renderAll();
  syncVisitorToFirebase();
  loadSharedDbFile();
  loadFirebaseRealtimeSnapshot();
})();
