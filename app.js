(() => {
  const STATE_KEY = "trotwork_v56_user_cache";
  const FIXED_STAR_KEY = "trotwork_fixed_star_id";
  const CLIENT_ID_KEY = "trotwork_client_uid";
  const SHARE_URL = "https://tellabo.github.io/trotwork/";
  const DB_JSON_URL = "./db.json";
  const FIREBASE_DB_URL = "https://trotwork-22604-default-rtdb.asia-southeast1.firebasedatabase.app";
  const APP_VERSION = "v56";
  const DEFAULT_BASE_JOINED_FANS = 0;
  const SHARED_POLL_INTERVAL_MS = 1500;
  const ACTIVE_WALK_POLL_INTERVAL_MS = 900;
  const DELTA_BATCH_WINDOW_MS = 350;
  const SYNC_FLUSH_INTERVAL_MS = 350;

  // iOS 감도 2배 강화 및 서버 동기화 안정화 설정
  const CALIBRATION_MS = 250;
  const CALIBRATION_MIN_SAMPLES = 2;
  const STEP_RETURN_RATIO = 0.42;
  const STEP_WINDOW_MS = 2500;

  const DEVICE_PROFILES = {
    ios: {
      platform: "ios",
      linearThreshold: 2.05,
      gravityThreshold: 2.50,
      minIntervalMs: 310,
      requiredConsecutiveSteps: 1,
      stepMultiplier: 0.85,
      calibrationMs: 340,
      baselineAlpha: 0.93
    },
    android: {
      platform: "android",
      linearThreshold: 3.15,
      gravityThreshold: 3.85,
      minIntervalMs: 320,
      requiredConsecutiveSteps: 1,
      stepMultiplier: 1.0,
      calibrationMs: 450,
      baselineAlpha: 0.94
    },
    default: {
      platform: "default",
      linearThreshold: 2.4,
      gravityThreshold: 2.9,
      minIntervalMs: 280,
      requiredConsecutiveSteps: 1,
      stepMultiplier: 1.0,
      calibrationMs: 400,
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
          { id: "jin-hae-sung", name: "진해성", githubBaseSteps: 0 },
          { id: "enoch", name: "에녹", githubBaseSteps: 0 },
          { id: "kim-jung-yeon", name: "김중연", githubBaseSteps: 0 },
          { id: "kim-soo-chan", name: "김수찬", githubBaseSteps: 0 },
          { id: "na-tae-joo", name: "나태주", githubBaseSteps: 0 },
          { id: "na-sang-do", name: "나상도", githubBaseSteps: 0 },
          { id: "jin-wook", name: "진욱", githubBaseSteps: 0 },
          { id: "park-sung-on", name: "박성온", githubBaseSteps: 0 },
          { id: "park-gu-yoon", name: "박구윤", githubBaseSteps: 0 },
          { id: "shin-yu", name: "신유", githubBaseSteps: 0 },
          { id: "noh-ji-hoon", name: "노지훈", githubBaseSteps: 0 },
          { id: "jae-ha", name: "재하", githubBaseSteps: 0 },
          { id: "hwang-min-ho", name: "황민호", githubBaseSteps: 0 },
          { id: "han-gang", name: "한강", githubBaseSteps: 0 },
          { id: "kim-kyung-min", name: "김경민", githubBaseSteps: 0 },
          { id: "nam-jin", name: "남진", githubBaseSteps: 0 },
          { id: "na-hoon-a", name: "나훈아", githubBaseSteps: 0 }
        ];

  const brandPulseDotEl = document.getElementById("brand-pulse-dot");
  const appVersionBadgeEl = document.getElementById("app-version-badge");
  const syncStatusHintEl = document.getElementById("sync-status-hint");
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

  function normalizeSharedEntry(rawEntry, keys) {
    if (!rawEntry || typeof rawEntry !== "object") return createEmptySingerEntry(keys);
    const hasDayKey = typeof rawEntry.dayKey === "string" && rawEntry.dayKey.length > 0;
    const hasWeekKey = typeof rawEntry.weekKey === "string" && rawEntry.weekKey.length > 0;
    const hasMonthKey = typeof rawEntry.monthKey === "string" && rawEntry.monthKey.length > 0;

    const today = !hasDayKey || rawEntry.dayKey === keys.dayKey ? Number(rawEntry.today || 0) : 0;
    const week = !hasWeekKey || rawEntry.weekKey === keys.weekKey ? Number(rawEntry.week || today) : today;
    const month = !hasMonthKey || rawEntry.monthKey === keys.monthKey ? Number(rawEntry.month || week) : week;
    const total = Math.max(Number(rawEntry.total || 0), month, today);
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

  function normalizeLocalEntry(rawEntry, keys) {
    if (!rawEntry || typeof rawEntry !== "object") return createEmptySingerEntry(keys);
    const today = !rawEntry.dayKey || rawEntry.dayKey === keys.dayKey ? Number(rawEntry.today || 0) : 0;
    const week = !rawEntry.weekKey || rawEntry.weekKey === keys.weekKey ? Number(rawEntry.week || today) : today;
    const month = !rawEntry.monthKey || rawEntry.monthKey === keys.monthKey ? Number(rawEntry.month || week) : week;
    const total = Math.max(Number(rawEntry.total || 0), month, today);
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
    firebaseVisitorsMap: {},
    firebaseVisitorsCount: 0,
    firebaseSimVisitorsMap: {},
    firebaseSimVisitorsCount: 0,
    baseJoinedFans: DEFAULT_BASE_JOINED_FANS,
    isNewLocalVisitor: false,
    clientId: "",
    fractionalRemainder: 0,
    pendingDeltaByStar: {},
    flushTimerId: null,
    isFlushing: false,
    sseSource: null,
    syncState: "init",
    lastSyncError: ""
  };

  function setSyncState(nextState, errMsg = "") {
    memoryStore.syncState = nextState;
    memoryStore.lastSyncError = errMsg || "";
    if (!syncStatusHintEl) return;

    syncStatusHintEl.classList.remove("sync-ok", "sync-err");
    if (nextState === "synced") {
      syncStatusHintEl.textContent = "터치 시 가수 고정 · 실시간 동기화됨";
      syncStatusHintEl.classList.add("sync-ok");
    } else if (nextState === "syncing") {
      syncStatusHintEl.textContent = "터치 시 가수 고정 · 동기화 중...";
    } else if (nextState === "error") {
      syncStatusHintEl.textContent = `터치 시 가수 고정 · DB연결확인(${memoryStore.lastSyncError || "오류"})`;
      syncStatusHintEl.classList.add("sync-err");
    } else {
      syncStatusHintEl.textContent = "터치 시 가수 고정 · 동기화 대기";
    }
  }

  function safeCookieGet(name) {
    try {
      const prefix = `${encodeURIComponent(name)}=`;
      const parts = String(document.cookie || "").split(";");
      for (const part of parts) {
        const trimmed = part.trim();
        if (trimmed.startsWith(prefix)) {
          return decodeURIComponent(trimmed.slice(prefix.length));
        }
      }
    } catch (_) {}
    return null;
  }

  function safeCookieSet(name, value) {
    try {
      document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
    } catch (_) {}
  }

  function safeStorageGet(key) {
    try {
      const v = window.localStorage.getItem(key);
      if (v !== null && v !== "") return v;
    } catch (_) {}
    return safeCookieGet(key);
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {}
    safeCookieSet(key, value);
  }

  function registerCumulativeVisitor() {
    let existingId = safeStorageGet(CLIENT_ID_KEY);
    if (!existingId) {
      existingId = `fan_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      memoryStore.isNewLocalVisitor = true;
    }
    safeStorageSet(CLIENT_ID_KEY, existingId);
    memoryStore.clientId = existingId;
    if (memoryStore.clientId) {
      const prevVisitor = memoryStore.firebaseVisitorsMap[memoryStore.clientId] || {};
      memoryStore.firebaseVisitorsMap[memoryStore.clientId] = {
        ...prevVisitor,
        platform: activePlatform,
        version: APP_VERSION,
        updatedAt: Date.now()
      };
      memoryStore.firebaseVisitorsCount = Math.max(
        Number(memoryStore.firebaseVisitorsCount || 0),
        Object.keys(memoryStore.firebaseVisitorsMap).length
      );
    }
  }

  function buildVisitorProfilePayload() {
    syncAllSingerPeriods();
    const keys = getDateKeys();
    const compactByStar = {};
    singersList.forEach((s) => {
      const entry = getSingerEntry(s.id);
      if (entry.today > 0 || entry.week > 0 || entry.month > 0 || entry.total > 0) {
        compactByStar[s.id] = {
          dayKey: keys.dayKey,
          weekKey: keys.weekKey,
          monthKey: keys.monthKey,
          today: entry.today,
          week: entry.week,
          month: entry.month,
          total: entry.total
        };
      }
    });
    return {
      platform: activePlatform,
      version: APP_VERSION,
      selectedStarId: state.selectedStarId,
      byStar: compactByStar,
      updatedAt: Date.now()
    };
  }

  function mergeRemoteUserRecordsIntoLocal(remoteVisitorObj, stepLogsByStar) {
    if (!state || !state.byStar) return false;
    const keys = getDateKeys();
    let changed = false;

    if (
      remoteVisitorObj &&
      typeof remoteVisitorObj === "object" &&
      remoteVisitorObj.selectedStarId &&
      singersList.some((s) => s.id === remoteVisitorObj.selectedStarId) &&
      !safeStorageGet(FIXED_STAR_KEY)
    ) {
      if (state.selectedStarId !== remoteVisitorObj.selectedStarId) {
        state.selectedStarId = remoteVisitorObj.selectedStarId;
        saveFixedStarId(state.selectedStarId);
        changed = true;
      }
    }

    const remoteByStar =
      remoteVisitorObj && typeof remoteVisitorObj === "object" && remoteVisitorObj.byStar && typeof remoteVisitorObj.byStar === "object"
        ? remoteVisitorObj.byStar
        : {};

    singersList.forEach((s) => {
      const localEntry = getSingerEntry(s.id);
      const rEntry = normalizeLocalEntry(remoteByStar[s.id], keys);

      // Also sum this user's own stepLogs from server as fail-safe backup
      const logSum = createEmptySingerEntry(keys);
      const starLogs = stepLogsByStar && stepLogsByStar[s.id];
      if (starLogs && typeof starLogs === "object" && memoryStore.clientId) {
        Object.values(starLogs).forEach((item) => {
          if (!item || typeof item !== "object") return;
          if (item.uid !== memoryStore.clientId) return;
          const st = Math.max(0, Math.floor(Number(item.steps || 0)));
          if (st <= 0) return;
          if (!item.dayKey || item.dayKey === keys.dayKey) logSum.today += st;
          if (!item.weekKey || item.weekKey === keys.weekKey) logSum.week += st;
          if (!item.monthKey || item.monthKey === keys.monthKey) logSum.month += st;
          logSum.total += st;
        });
      }

      const queued = Number(memoryStore.pendingDeltaByStar[s.id] || 0);
      const mergedToday = Math.max(localEntry.today, rEntry.today + queued, logSum.today + queued);
      const mergedWeek = Math.max(localEntry.week, rEntry.week + queued, logSum.week + queued, mergedToday);
      const mergedMonth = Math.max(localEntry.month, rEntry.month + queued, logSum.month + queued, mergedWeek);
      const mergedTotal = Math.max(localEntry.total, rEntry.total + queued, logSum.total + queued, mergedMonth);

      if (
        mergedToday !== localEntry.today ||
        mergedWeek !== localEntry.week ||
        mergedMonth !== localEntry.month ||
        mergedTotal !== localEntry.total
      ) {
        state.byStar[s.id] = {
          dayKey: keys.dayKey,
          weekKey: keys.weekKey,
          monthKey: keys.monthKey,
          today: mergedToday,
          week: mergedWeek,
          month: mergedMonth,
          total: mergedTotal
        };
        changed = true;
      }
    });

    if (changed) {
      saveState();
    }
    return changed;
  }

  function getCumulativeJoinedFansCount() {
    const baseCount = Number(memoryStore.baseJoinedFans || DEFAULT_BASE_JOINED_FANS);
    const mapKeys = Object.keys(memoryStore.firebaseVisitorsMap || {});
    const countFromMap = mapKeys.length;
    const remoteVisitors = Math.max(Number(memoryStore.firebaseVisitorsCount || 0), countFromMap);
    const simMapKeys = Object.keys(memoryStore.firebaseSimVisitorsMap || {});
    const simVisitors = Math.max(Number(memoryStore.firebaseSimVisitorsCount || 0), simMapKeys.length);
    const localExtra = memoryStore.clientId || memoryStore.isNewLocalVisitor ? 1 : 0;
    return baseCount + Math.max(remoteVisitors, localExtra) + simVisitors;
  }

  function getFirebaseRootUrl() {
    return String(FIREBASE_DB_URL || "").replace(/\/+$/, "");
  }

  function applyFirebaseSnapshotData(data) {
    const keys = getDateKeys();

    if (!data || typeof data !== "object") {
      memoryStore.firebaseSingersMap = {};
      memoryStore.firebaseVisitorsMap = memoryStore.clientId
        ? {
            [memoryStore.clientId]: {
              platform: activePlatform,
              version: APP_VERSION,
              updatedAt: Date.now()
            }
          }
        : {};
      memoryStore.firebaseVisitorsCount = Object.keys(memoryStore.firebaseVisitorsMap).length;
      renderAll();
      return;
    }

    if (data.visitors && typeof data.visitors === "object") {
      const mergedVisitors = { ...data.visitors };
      if (memoryStore.clientId && !mergedVisitors[memoryStore.clientId]) {
        mergedVisitors[memoryStore.clientId] = {
          platform: activePlatform,
          version: APP_VERSION,
          updatedAt: Date.now()
        };
      }
      memoryStore.firebaseVisitorsMap = mergedVisitors;
      memoryStore.firebaseVisitorsCount = Object.keys(mergedVisitors).length;
    } else {
      memoryStore.firebaseVisitorsMap = memoryStore.clientId
        ? {
            [memoryStore.clientId]: {
              platform: activePlatform,
              version: APP_VERSION,
              updatedAt: Date.now()
            }
          }
        : {};
      memoryStore.firebaseVisitorsCount = Object.keys(memoryStore.firebaseVisitorsMap).length;
    }

    if (data.singers && typeof data.singers === "object") {
      const nextMap = {};
      Object.entries(data.singers).forEach(([rawKey, rawStar]) => {
        if (!rawStar || typeof rawStar !== "object") return;
        const matched = singersList.find(
          (s) => s.id === rawKey || s.id.toLowerCase() === String(rawKey).toLowerCase()
        );
        const starId = matched ? matched.id : rawKey;
        nextMap[starId] = normalizeSharedEntry(rawStar, keys);
      });
      memoryStore.firebaseSingersMap = nextMap;
    } else {
      memoryStore.firebaseSingersMap = {};
    }

    renderAll();
  }

  function applyFirebasePatch(path, value) {
    const keys = getDateKeys();
    const cleanPath = String(path || "/").replace(/^\/+|\/+$/g, "");

    if (!cleanPath) {
      if (value && typeof value === "object") {
        applyFirebaseSnapshotData(value);
      } else {
        memoryStore.firebaseSingersMap = {};
        memoryStore.firebaseVisitorsMap = memoryStore.clientId
          ? {
              [memoryStore.clientId]: {
                platform: activePlatform,
                version: APP_VERSION,
                updatedAt: Date.now()
              }
            }
          : {};
        memoryStore.firebaseVisitorsCount = Object.keys(memoryStore.firebaseVisitorsMap).length;
        renderAll();
      }
      return;
    }

    const parts = cleanPath.split("/");
    if (parts[0] === "singers") {
      if (parts.length === 1) {
        const nextMap = {};
        if (value && typeof value === "object") {
          Object.entries(value).forEach(([rawKey, rawStar]) => {
            if (!rawStar || typeof rawStar !== "object") return;
            const matched = singersList.find(
              (s) => s.id === rawKey || s.id.toLowerCase() === String(rawKey).toLowerCase()
            );
            const starId = matched ? matched.id : rawKey;
            nextMap[starId] = normalizeSharedEntry(rawStar, keys);
          });
        }
        memoryStore.firebaseSingersMap = nextMap;
        renderAll();
      } else if (parts.length >= 2) {
        const rawStarKey = decodeURIComponent(parts[1]);
        const matched = singersList.find(
          (s) => s.id === rawStarKey || s.id.toLowerCase() === rawStarKey.toLowerCase()
        );
        const starId = matched ? matched.id : rawStarKey;
        const current = normalizeSharedEntry(memoryStore.firebaseSingersMap[starId], keys);
        if (parts.length === 2) {
          if (value && typeof value === "object") {
            memoryStore.firebaseSingersMap[starId] = normalizeSharedEntry(value, keys);
          } else {
            delete memoryStore.firebaseSingersMap[starId];
          }
        } else {
          const prop = parts[2];
          const updated = { ...current, [prop]: value };
          memoryStore.firebaseSingersMap[starId] = normalizeSharedEntry(updated, keys);
        }
        renderAll();
      }
    } else if (parts[0] === "visitors") {
      if (parts.length === 1) {
        const nextVisitors = value && typeof value === "object" ? { ...value } : {};
        if (memoryStore.clientId && !nextVisitors[memoryStore.clientId]) {
          nextVisitors[memoryStore.clientId] = {
            platform: activePlatform,
            version: APP_VERSION,
            updatedAt: Date.now()
          };
        }
        memoryStore.firebaseVisitorsMap = nextVisitors;
        memoryStore.firebaseVisitorsCount = Object.keys(nextVisitors).length;
        renderAll();
      } else {
        const vid = decodeURIComponent(parts[1]);
        if (value) {
          memoryStore.firebaseVisitorsMap[vid] = value;
        } else {
          delete memoryStore.firebaseVisitorsMap[vid];
        }
        if (memoryStore.clientId && !memoryStore.firebaseVisitorsMap[memoryStore.clientId]) {
          memoryStore.firebaseVisitorsMap[memoryStore.clientId] = {
            platform: activePlatform,
            version: APP_VERSION,
            updatedAt: Date.now()
          };
        }
        memoryStore.firebaseVisitorsCount = Object.keys(memoryStore.firebaseVisitorsMap).length;
        renderAll();
      }
    }
  }

  function connectFirebaseStream() {
    // WebKit(iOS Chrome/Safari) 환경에서 SSE 장기 연결이 fetch와 충돌해 'Load failed'를 유발하므로 폴링 동기화로 일원화
    if (memoryStore.sseSource) {
      try { memoryStore.sseSource.close(); } catch (_) {}
      memoryStore.sseSource = null;
    }
  }

  async function syncVisitorToFirebase(skipSnapshotReload = false) {
    const root = getFirebaseRootUrl();
    if (!root || window.location.protocol === "file:" || !memoryStore.clientId) return;
    setSyncState("syncing");
    try {
      const visitorUrl = `${root}/visitors/${encodeURIComponent(memoryStore.clientId)}.json`;
      const vCtrl = typeof AbortController === "function" ? new AbortController() : null;
      const vTid = vCtrl ? setTimeout(() => vCtrl.abort(), 5000) : null;
      const payload = buildVisitorProfilePayload();
      const res = await fetch(visitorUrl, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        signal: vCtrl ? vCtrl.signal : undefined,
        body: JSON.stringify(payload)
      });
      if (vTid) clearTimeout(vTid);
      if (!res.ok) {
        setSyncState("error", `HTTP ${res.status}`);
        return;
      }
      memoryStore.firebaseVisitorsMap[memoryStore.clientId] = {
        ...(memoryStore.firebaseVisitorsMap[memoryStore.clientId] || {}),
        ...payload
      };
      if (!skipSnapshotReload) {
        await loadFirebaseRealtimeSnapshot();
      }
    } catch (_) {
      setSyncState("error", "네트워크");
    }
  }

  function queueFirebaseStepDelta(starId, stepsDelta) {
    if (!starId || stepsDelta <= 0) return;
    const prev = Number(memoryStore.pendingDeltaByStar[starId] || 0);
    memoryStore.pendingDeltaByStar[starId] = prev + stepsDelta;
    setSyncState("syncing");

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
    setSyncState("syncing");

    const keys = getDateKeys();

    try {
      for (const [starId, deltaRaw] of entries) {
        const delta = Math.floor(Number(deltaRaw || 0));
        if (delta <= 0) continue;

        const starUrl = `${root}/singers/${encodeURIComponent(starId)}.json`;
        const currentRes = await fetch(`${starUrl}?t=${Date.now()}`, { cache: "no-store" });
        if (!currentRes.ok) {
          throw new Error(`HTTP ${currentRes.status}`);
        }
        const currentRaw = await currentRes.json();
        const normalized = normalizeSharedEntry(currentRaw, keys);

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

        const putRes = await fetch(starUrl, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextEntry)
        });
        if (!putRes.ok) {
          throw new Error(`HTTP ${putRes.status}`);
        }

        memoryStore.firebaseSingersMap[starId] = nextEntry;
      }
      await loadFirebaseRealtimeSnapshot();
    } catch (err) {
      entries.forEach(([starId, deltaRaw]) => {
        const currentQueued = Number(memoryStore.pendingDeltaByStar[starId] || 0);
        memoryStore.pendingDeltaByStar[starId] = currentQueued + Number(deltaRaw || 0);
      });
      setSyncState("error", err && err.message ? err.message : "쓰기실패");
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

  let snapshotFailStreak = 0;
  let isSnapshotLoading = false;

  async function fetchJsonWithRetry(url, timeoutMs = 6000) {
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const tid = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const sep = url.includes("?") ? "&" : "?";
        const res = await fetch(`${url}${sep}t=${Date.now()}_${attempt}`, {
          method: "GET",
          cache: "no-store",
          credentials: "omit",
          signal: controller ? controller.signal : undefined
        });
        if (tid) clearTimeout(tid);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return await res.json();
      } catch (err) {
        if (tid) clearTimeout(tid);
        lastErr = err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 250));
        }
      }
    }
    throw lastErr || new Error("네트워크오류");
  }

  async function loadFirebaseRealtimeSnapshot() {
    const root = getFirebaseRootUrl();
    if (!root || window.location.protocol === "file:" || isSnapshotLoading) return;

    isSnapshotLoading = true;
    try {
      const [singersData, stepLogsData, visitorsData, simStepLogsData, simVisitorsData] = await Promise.all([
        fetchJsonWithRetry(`${root}/singers.json`),
        fetchJsonWithRetry(`${root}/stepLogs.json`),
        fetchJsonWithRetry(`${root}/visitors.json`),
        fetchJsonWithRetry(`${root}/simStepLogs.json`).catch(() => null),
        fetchJsonWithRetry(`${root}/simVisitors.json`).catch(() => null)
      ]);

      snapshotFailStreak = 0;
      applyFirebaseSnapshotData({
        singers: singersData,
        stepLogs: stepLogsData,
        visitors: visitorsData,
        simStepLogs: simStepLogsData,
        simVisitors: simVisitorsData
      });
      setSyncState("synced");
    } catch (err) {
      snapshotFailStreak += 1;
      if (snapshotFailStreak >= 2 || memoryStore.syncState === "init") {
        const rawMsg = err && err.message ? String(err.message) : "";
        const detail = err && err.name === "AbortError"
          ? "응답지연"
          : (/load failed|failed to fetch|networkerror/i.test(rawMsg)
              ? "네트워크차단/재시도중"
              : (rawMsg ? rawMsg.slice(0, 18) : "연결확인"));
        setSyncState("error", detail);
      }
    } finally {
      isSnapshotLoading = false;
    }
  }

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
    const remote = normalizeSharedEntry(memoryStore.firebaseSingersMap[starId], keys);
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
          byStar[s.id] = normalizeLocalEntry(raw.byStar[s.id], keys);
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
    const current = normalizeLocalEntry(state.byStar[starId], keys);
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

  function formatCompactSteps(num) {
    const n = Math.max(0, Number(num || 0));
    if (n >= 100000000) {
      const eok = Math.floor((n / 100000000) * 10) / 10;
      return `${Number.isInteger(eok) ? eok.toFixed(0) : eok.toFixed(1)}억`;
    }
    if (n >= 10000) {
      const man = Math.floor((n / 10000) * 10) / 10;
      return `${Number.isInteger(man) ? man.toFixed(0) : man.toFixed(1)}만`;
    }
    return n.toLocaleString("ko-KR");
  }

  // 순위란 전용 포맷: 100만(1,000,000) 이상부터 '만' 단위 표시, 그 미만은 전체 숫자 표시
  function formatRankSteps(num) {
    const n = Math.max(0, Math.floor(Number(num || 0)));
    if (n >= 100000000) {
      const eok = Math.floor((n / 100000000) * 10) / 10;
      return `${Number.isInteger(eok) ? eok.toFixed(0) : eok.toFixed(1)}억`;
    }
    if (n >= 1000000) {
      const man = Math.floor((n / 10000) * 10) / 10;
      return `${Number.isInteger(man) ? man.toFixed(0) : man.toFixed(1)}만`;
    }
    return n.toLocaleString("ko-KR");
  }

  const displayedRankStepsMap = {};
  const rankRollAnimMap = {};

  function animateRankScore(scoreEl, cellEl, starId, targetSteps) {
    const target = Math.max(0, Math.floor(Number(targetSteps || 0)));
    const hasPrev = Object.prototype.hasOwnProperty.call(displayedRankStepsMap, starId);
    const prev = hasPrev ? displayedRankStepsMap[starId] : target;

    if (rankRollAnimMap[starId]) {
      cancelAnimationFrame(rankRollAnimMap[starId]);
      delete rankRollAnimMap[starId];
    }

    if (!hasPrev || prev === target) {
      displayedRankStepsMap[starId] = target;
      scoreEl.textContent = formatRankSteps(target);
      scoreEl.classList.remove("score-rolling");
      return;
    }

    if (target > prev && cellEl) {
      cellEl.classList.remove("score-bump");
      void cellEl.offsetWidth;
      cellEl.classList.add("score-bump");
    }

    scoreEl.classList.add("score-rolling");
    const durationMs = Math.min(2100, Math.max(1350, Math.abs(target - prev) * 28));
    const startTs = performance.now();

    function stepFrame(nowTs) {
      const elapsed = nowTs - startTs;
      const progress = Math.min(1, elapsed / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const currentVal = Math.round(prev + (target - prev) * eased);
      displayedRankStepsMap[starId] = currentVal;
      scoreEl.textContent = formatRankSteps(currentVal);

      if (progress < 1) {
        rankRollAnimMap[starId] = requestAnimationFrame(stepFrame);
      } else {
        displayedRankStepsMap[starId] = target;
        scoreEl.textContent = formatRankSteps(target);
        scoreEl.classList.remove("score-rolling");
        delete rankRollAnimMap[starId];
      }
    }

    rankRollAnimMap[starId] = requestAnimationFrame(stepFrame);
  }

  function formatHeroTotalSteps(num) {
    const n = Math.max(0, Number(num || 0));
    if (n >= 100000000) {
      const eok = Math.floor(n / 100000000);
      const remMan = Math.floor((n % 100000000) / 10000);
      return remMan > 0 ? `${eok.toLocaleString("ko-KR")}억 ${remMan.toLocaleString("ko-KR")}만` : `${eok.toLocaleString("ko-KR")}억`;
    }
    if (n >= 100000) {
      const man = Math.floor((n / 10000) * 10) / 10;
      return `${Number.isInteger(man) ? man.toFixed(0) : man.toFixed(1)}만`;
    }
    return n.toLocaleString("ko-KR");
  }

  function addStepsToSelectedStar(rawCount) {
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
      return {
        ...s,
        shared,
        myEntry,
        totalSteps: shared.total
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
      today += shared.today;
      week += shared.week;
      month += shared.month;
      total += shared.total;
    });

    return { today, week, month, total };
  }

  function getSortedSingersByName() {
    return [...singersList].sort((a, b) => String(a.name).localeCompare(String(b.name), "ko-KR"));
  }

  function populateSelectOptions() {
    if (!starSelectEl) return;
    starSelectEl.innerHTML = "";
    getSortedSingersByName().forEach((s) => {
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
    getSortedSingersByName().forEach((s) => {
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
    const startVal = Object.prototype.hasOwnProperty.call(displayedRankStepsMap, star.id)
      ? displayedRankStepsMap[star.id]
      : star.totalSteps;
    cell.innerHTML = `
      <div class="rank-left">
        <span class="rank-idx">${displayRank}</span>
        <span class="rank-name">${star.name}</span>
      </div>
      <span class="rank-score">${formatRankSteps(startVal)}</span>
    `;
    const scoreEl = cell.querySelector(".rank-score");
    if (scoreEl) {
      animateRankScore(scoreEl, cell, star.id, star.totalSteps);
    }
    cell.addEventListener("click", () => selectStar(star.id));
    return cell;
  }

  // 공용 DB(Firebase) 기준으로 순위/팬덤/스타총누적/내걸음을 단일 진실 공급원으로 정렬·표시
  function renderAll() {
    const ranked = getRankedSingers();
    const fandom = getFandomTotals();
    const leader = ranked[0];

    const currentIdx = ranked.findIndex((s) => s.id === state.selectedStarId);
    const currentStar = currentIdx >= 0 ? ranked[currentIdx] : leader;
    const hasAnySteps = fandom.total > 0;
    const currentRank = hasAnySteps && currentIdx >= 0 ? currentIdx + 1 : 0;
    const myEntry = getSingerEntry(state.selectedStarId);

    if (appVersionBadgeEl) {
      appVersionBadgeEl.textContent = APP_VERSION;
    }
    if (joinedFansCountEl) {
      joinedFansCountEl.textContent = formatNumber(getCumulativeJoinedFansCount());
    }
    if (leaderStarNameEl) leaderStarNameEl.textContent = hasAnySteps ? leader.name : "-";
    if (leaderStarStepsEl) leaderStarStepsEl.textContent = formatCompactSteps(hasAnySteps ? leader.totalSteps : 0);

    if (starSelectEl && starSelectEl.value !== currentStar.id) {
      starSelectEl.value = currentStar.id;
    }
    if (selectDisplayTextEl) selectDisplayTextEl.textContent = currentStar.name;
    if (currentStarRankTextEl) currentStarRankTextEl.textContent = `${currentRank}위`;
    if (currentStarNameEl) currentStarNameEl.textContent = currentStar.name;
    if (starTotalStepsEl) starTotalStepsEl.textContent = formatHeroTotalSteps(currentStar.totalSteps);

    if (myTodayStepsEl) myTodayStepsEl.textContent = formatCompactSteps(myEntry.today);
    if (myWeekStepsEl) myWeekStepsEl.textContent = formatCompactSteps(myEntry.week);
    if (myMonthStepsEl) myMonthStepsEl.textContent = formatCompactSteps(myEntry.month);
    if (myTotalStepsEl) myTotalStepsEl.textContent = formatCompactSteps(myEntry.total);

    if (fandomTodayStepsEl) fandomTodayStepsEl.textContent = formatCompactSteps(fandom.today);
    if (fandomWeekStepsEl) fandomWeekStepsEl.textContent = formatCompactSteps(fandom.week);
    if (fandomMonthStepsEl) fandomMonthStepsEl.textContent = formatCompactSteps(fandom.month);
    if (fandomTotalStepsEl) fandomTotalStepsEl.textContent = formatCompactSteps(fandom.total);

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
    syncVisitorToFirebase(true);
    const star = singersList.find((s) => s.id === starId);
    const myEntry = getSingerEntry(starId);
    if (star) {
      showToast(`${star.name} · 내 오늘 ${formatNumber(myEntry.today)}보`);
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
    const alpha = Number(deviceProfile.baselineAlpha || 0.94);
    if (diff < signal.threshold * 0.5) {
      baselineMag = baselineMag * alpha + signal.rawMag * (1 - alpha);
    }

    const minInterval = Number(deviceProfile.minIntervalMs || 320);
    const reqSteps = Number(deviceProfile.requiredConsecutiveSteps || 1);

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
    showToast("만보기 시작");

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
      const selectedStar = singersList.find((s) => s.id === state.selectedStarId) || singersList[0];
      const myEntry = getSingerEntry(state.selectedStarId);
      const starName = selectedStar ? selectedStar.name : "내 가수";
      const shareTitle = `트로트워크 - ${starName} 걸음보태기`;
      const shareText = `${starName} 응원 중! 오늘 내가 보탠 걸음 ${formatNumber(myEntry.today)}보 (누적 ${formatNumber(myEntry.total)}보) · 함께 걸어요!`;

      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            url: SHARE_URL
          });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") {
            return;
          }
        }
      }

      const fallbackMessage = `${shareTitle}\n${shareText}\n${SHARE_URL}`;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        try {
          await navigator.clipboard.writeText(fallbackMessage);
          showToast("공유 문구와 링크가 복사되었어요");
          return;
        } catch (_) {}
      }
      if (copyShareUrlFallback(fallbackMessage)) {
        showToast("공유 문구와 링크가 복사되었어요");
      } else {
        showToast(SHARE_URL);
      }
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      syncVisitorToFirebase();
      loadSharedDbFile();
      loadFirebaseRealtimeSnapshot();
      connectFirebaseStream();
    } else {
      flushFirebaseStepDeltas();
    }
  });

  setInterval(() => {
    if (document.visibilityState === "visible") {
      loadFirebaseRealtimeSnapshot();
    }
  }, SHARED_POLL_INTERVAL_MS);


  // 다수 동시 접속 대응: 개별 유저·배치 단위 고유 키로 델타를 기록해 덮어쓰기 충돌 방지
  memoryStore.firebaseStepLogsMap = {};
  memoryStore.firebaseSimStepLogsMap = {};
  memoryStore.seqCounter = 0;

  function accumulateStepLogMap(rawLogs, keys, targetMap) {
    if (!rawLogs || typeof rawLogs !== "object") return;
    Object.values(rawLogs).forEach((item) => {
      if (!item || typeof item !== "object") return;
      const steps = Math.max(0, Math.floor(Number(item.steps || 0)));
      if (steps <= 0) return;

      const cur = targetMap || { today: 0, week: 0, month: 0, total: 0 };
      if (!item.dayKey || item.dayKey === keys.dayKey) {
        cur.today += steps;
      }
      if (!item.weekKey || item.weekKey === keys.weekKey) {
        cur.week += steps;
      }
      if (!item.monthKey || item.monthKey === keys.monthKey) {
        cur.month += steps;
      }
      cur.total += steps;
    });
  }

  const origApplyFirebaseSnapshotData = applyFirebaseSnapshotData;
  applyFirebaseSnapshotData = function(data) {
    const nextLogs = {};
    if (data && data.stepLogs && typeof data.stepLogs === "object") {
      Object.entries(data.stepLogs).forEach(([rawKey, starLogs]) => {
        const matched = singersList.find(
          (s) => s.id === rawKey || s.id.toLowerCase() === String(rawKey).toLowerCase()
        );
        const starId = matched ? matched.id : rawKey;
        if (starLogs && typeof starLogs === "object") {
          nextLogs[starId] = starLogs;
        }
      });
    }
    memoryStore.firebaseStepLogsMap = nextLogs;

    const nextSimLogs = {};
    if (data && data.simStepLogs && typeof data.simStepLogs === "object") {
      Object.entries(data.simStepLogs).forEach(([rawKey, starLogs]) => {
        const matched = singersList.find(
          (s) => s.id === rawKey || s.id.toLowerCase() === String(rawKey).toLowerCase()
        );
        const starId = matched ? matched.id : rawKey;
        if (starLogs && typeof starLogs === "object") {
          nextSimLogs[starId] = starLogs;
        }
      });
    }
    memoryStore.firebaseSimStepLogsMap = nextSimLogs;

    if (data && data.simVisitors && typeof data.simVisitors === "object") {
      memoryStore.firebaseSimVisitorsMap = { ...data.simVisitors };
      memoryStore.firebaseSimVisitorsCount = Object.keys(data.simVisitors).length;
    } else {
      memoryStore.firebaseSimVisitorsMap = {};
      memoryStore.firebaseSimVisitorsCount = 0;
    }

    const remoteVisitorForMe =
      data && data.visitors && typeof data.visitors === "object" && memoryStore.clientId
        ? data.visitors[memoryStore.clientId]
        : null;
    mergeRemoteUserRecordsIntoLocal(remoteVisitorForMe, nextLogs);

    origApplyFirebaseSnapshotData(data);
  };

  const origApplyFirebasePatch = applyFirebasePatch;
  applyFirebasePatch = function(path, value) {
    const cleanPath = String(path || "/").replace(/^\/+|\/+$/g, "");
    const parts = cleanPath ? cleanPath.split("/") : [];
    if (parts[0] === "stepLogs") {
      if (parts.length === 1) {
        const nextLogs = {};
        if (value && typeof value === "object") {
          Object.entries(value).forEach(([rawKey, starLogs]) => {
            const matched = singersList.find(
              (s) => s.id === rawKey || s.id.toLowerCase() === String(rawKey).toLowerCase()
            );
            const starId = matched ? matched.id : rawKey;
            if (starLogs && typeof starLogs === "object") nextLogs[starId] = starLogs;
          });
        }
        memoryStore.firebaseStepLogsMap = nextLogs;
      } else if (parts.length === 2) {
        const rawStarKey = decodeURIComponent(parts[1]);
        const matched = singersList.find(
          (s) => s.id === rawStarKey || s.id.toLowerCase() === rawStarKey.toLowerCase()
        );
        const starId = matched ? matched.id : rawStarKey;
        if (value && typeof value === "object") {
          memoryStore.firebaseStepLogsMap[starId] = value;
        } else {
          delete memoryStore.firebaseStepLogsMap[starId];
        }
      } else if (parts.length >= 3) {
        const rawStarKey = decodeURIComponent(parts[1]);
        const matched = singersList.find(
          (s) => s.id === rawStarKey || s.id.toLowerCase() === rawStarKey.toLowerCase()
        );
        const starId = matched ? matched.id : rawStarKey;
        const logId = decodeURIComponent(parts[2]);
        if (!memoryStore.firebaseStepLogsMap[starId]) memoryStore.firebaseStepLogsMap[starId] = {};
        if (value) {
          memoryStore.firebaseStepLogsMap[starId][logId] = value;
        } else {
          delete memoryStore.firebaseStepLogsMap[starId][logId];
        }
      }
      renderAll();
      return;
    }
    origApplyFirebasePatch(path, value);
  };

  const origGetSharedBase = getSharedBase;
  getSharedBase = function(starId) {
    const base = origGetSharedBase(starId);
    const keys = getDateKeys();
    const logTotals = { today: 0, week: 0, month: 0, total: 0 };
    accumulateStepLogMap(memoryStore.firebaseStepLogsMap[starId], keys, logTotals);
    accumulateStepLogMap(memoryStore.firebaseSimStepLogsMap[starId], keys, logTotals);
    return {
      today: base.today + logTotals.today,
      week: base.week + logTotals.week,
      month: base.month + logTotals.month,
      total: base.total + logTotals.total
    };
  };

  flushFirebaseStepDeltas = async function() {
    const root = getFirebaseRootUrl();
    if (!root || window.location.protocol === "file:" || memoryStore.isFlushing) return;

    const entries = Object.entries(memoryStore.pendingDeltaByStar).filter(([, v]) => Number(v) > 0);
    if (entries.length === 0) return;

    memoryStore.isFlushing = true;
    memoryStore.pendingDeltaByStar = {};
    setSyncState("syncing");
    const keys = getDateKeys();

    try {
      for (const [starId, deltaRaw] of entries) {
        const delta = Math.floor(Number(deltaRaw || 0));
        if (delta <= 0) continue;
        memoryStore.seqCounter += 1;
        const logKey = `${memoryStore.clientId || "anon"}_${Date.now()}_${memoryStore.seqCounter}`;
        const logPayload = {
          uid: memoryStore.clientId || "anon",
          steps: delta,
          dayKey: keys.dayKey,
          weekKey: keys.weekKey,
          monthKey: keys.monthKey,
          ts: Date.now()
        };
        const logUrl = `${root}/stepLogs/${encodeURIComponent(starId)}/${encodeURIComponent(logKey)}.json`;
        const pCtrl = typeof AbortController === "function" ? new AbortController() : null;
        const pTid = pCtrl ? setTimeout(() => pCtrl.abort(), 5000) : null;
        const putRes = await fetch(logUrl, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          signal: pCtrl ? pCtrl.signal : undefined,
          body: JSON.stringify(logPayload)
        });
        if (pTid) clearTimeout(pTid);
        if (!putRes.ok) {
          throw new Error(`HTTP ${putRes.status}`);
        }
        if (!memoryStore.firebaseStepLogsMap[starId]) memoryStore.firebaseStepLogsMap[starId] = {};
        memoryStore.firebaseStepLogsMap[starId][logKey] = logPayload;
      }
      await syncVisitorToFirebase(true);
      await loadFirebaseRealtimeSnapshot();
    } catch (err) {
      entries.forEach(([starId, deltaRaw]) => {
        const currentQueued = Number(memoryStore.pendingDeltaByStar[starId] || 0);
        memoryStore.pendingDeltaByStar[starId] = currentQueued + Number(deltaRaw || 0);
      });
      setSyncState("error", err && err.message ? err.message : "쓰기실패");
    } finally {
      memoryStore.isFlushing = false;
      if (Object.values(memoryStore.pendingDeltaByStar).some((v) => Number(v) > 0) && !memoryStore.flushTimerId) {
        memoryStore.flushTimerId = setTimeout(() => {
          memoryStore.flushTimerId = null;
          flushFirebaseStepDeltas();
        }, SYNC_FLUSH_INTERVAL_MS);
      }
    }
  };

  populateSelectOptions();
  renderAll();
  syncVisitorToFirebase();
  loadSharedDbFile();
  loadFirebaseRealtimeSnapshot();
  connectFirebaseStream();
})();
