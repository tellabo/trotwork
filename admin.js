(() => {
  const FIREBASE_DB_URL = "https://trotwork-22604-default-rtdb.asia-southeast1.firebasedatabase.app";
  const SIM_CONFIG_KEY = "trotwork_v58_sim_config";

  const FALLBACK_SINGERS = [
    { id: "lim-young-woong", name: "임영웅" },
    { id: "kim-yong-bin", name: "김용빈" },
    { id: "lee-chan-won", name: "이찬원" },
    { id: "park-seo-jin", name: "박서진" },
    { id: "young-tak", name: "영탁" },
    { id: "jang-min-ho", name: "장민호" },
    { id: "son-tae-jin", name: "손태진" },
    { id: "sung-ri", name: "성리" },
    { id: "park-ji-hyun", name: "박지현" },
    { id: "ahn-sung-hoon", name: "안성훈" },
    { id: "jeong-dong-won", name: "정동원" },
    { id: "kim-hee-jae", name: "김희재" },
    { id: "son-bin-ah", name: "손빈아" },
    { id: "jang-han-byul", name: "장한별" },
    { id: "kang-moon-kyung", name: "강문경" },
    { id: "song-min-jun", name: "송민준" },
    { id: "shin-seung-tae", name: "신승태" },
    { id: "choi-su-ho", name: "최수호" },
    { id: "cheon-rok-dam", name: "천록담" },
    { id: "jin-hae-sung", name: "진해성" },
    { id: "enoch", name: "에녹" },
    { id: "kim-jung-yeon", name: "김중연" },
    { id: "kim-soo-chan", name: "김수찬" },
    { id: "na-tae-joo", name: "나태주" },
    { id: "na-sang-do", name: "나상도" },
    { id: "jin-wook", name: "진욱" },
    { id: "park-sung-on", name: "박성온" },
    { id: "park-gu-yoon", name: "박구윤" },
    { id: "shin-yu", name: "신유" },
    { id: "noh-ji-hoon", name: "노지훈" },
    { id: "jae-ha", name: "재하" },
    { id: "hwang-min-ho", name: "황민호" },
    { id: "han-gang", name: "한강" },
    { id: "kim-kyung-min", name: "김경민" },
    { id: "nam-jin", name: "남진" },
    { id: "na-hoon-a", name: "나훈아" }
  ];

  const singersList =
    typeof TROT_SINGERS !== "undefined" && Array.isArray(TROT_SINGERS) && TROT_SINGERS.length > 0
      ? TROT_SINGERS
      : FALLBACK_SINGERS;

  const SINGER_WEIGHTS = {
    "lim-young-woong": 22,
    "kim-yong-bin": 15,
    "lee-chan-won": 14,
    "park-seo-jin": 13,
    "young-tak": 12,
    "jang-min-ho": 10,
    "son-tae-jin": 10,
    "park-ji-hyun": 9,
    "ahn-sung-hoon": 8,
    "jeong-dong-won": 8,
    "kim-hee-jae": 7,
    "son-bin-ah": 7,
    "kang-moon-kyung": 6,
    "jin-hae-sung": 6,
    "enoch": 6,
    "shin-seung-tae": 5,
    "choi-su-ho": 5,
    "cheon-rok-dam": 5,
    "na-hoon-a": 7,
    "nam-jin": 5
  };

  const PRESETS = {
    dawn: { activeWalkerPct: 6, fanGrowthRatePct: 8, stepsPerPersonHour: 2400 },
    day: { activeWalkerPct: 15, fanGrowthRatePct: 18, stepsPerPersonHour: 3600 },
    peak: { activeWalkerPct: 32, fanGrowthRatePct: 38, stepsPerPersonHour: 4800 }
  };

  function initAdminPanel() {
    const switchCardEl = document.getElementById("sim-switch-card");
    const masterSwitchBtn = document.getElementById("sim-master-switch");
    const statusTitleEl = document.getElementById("sim-status-title");
    const statusDescEl = document.getElementById("sim-status-desc");
    const pulseDotEl = document.getElementById("ctrl-pulse-dot");
    const syncHintEl = document.getElementById("ctrl-sync-hint");

    const activeWalkerPctInput = document.getElementById("cfg-active-walker-pct");
    const fanGrowthRateInput = document.getElementById("cfg-fan-growth-rate");
    const stepsPerHourInput = document.getElementById("cfg-steps-per-person-hour");
    const focusStarSelect = document.getElementById("cfg-focus-star");
    const presetBtns = Array.from(document.querySelectorAll(".preset-btn"));

    const adjStarSelect = document.getElementById("adj-star-select");
    const adjTargetRankSelect = document.getElementById("adj-target-rank");
    const adjRankApplyBtn = document.getElementById("adj-rank-apply-btn");

    const statRealFansEl = document.getElementById("stat-real-fans");
    const statSimFansEl = document.getElementById("stat-sim-fans");
    const statRealStepsEl = document.getElementById("stat-real-steps");
    const statSimStepsEl = document.getElementById("stat-sim-steps");
    const statTop1NameEl = document.getElementById("stat-top1-name");
    const statTop1StepsEl = document.getElementById("stat-top1-steps");
    const statEstFansHrEl = document.getElementById("stat-est-fans-hr");
    const statEstStepsHrEl = document.getElementById("stat-est-steps-hr");
    const previewShiftSummaryEl = document.getElementById("preview-rank-shift-summary");
    const previewCombinedMetaEl = document.getElementById("preview-combined-meta");
    const previewCombinedTop1El = document.getElementById("preview-combined-top1");
    const previewCombinedListEl = document.getElementById("preview-combined-list");
    const previewRealMetaEl = document.getElementById("preview-real-meta");
    const previewRealTop1El = document.getElementById("preview-real-top1");
    const previewRealListEl = document.getElementById("preview-real-list");
    const activityLogEl = document.getElementById("ctrl-activity-log");
    const purgeSimBtn = document.getElementById("purge-sim-btn");
    const toastEl = document.getElementById("toast");

    let isRunning = false;
    let nextTickTimeoutId = null;
    let seq = 0;
    let latestTotalJoinedFans = 0;
    let latestRealFans = 0;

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

    function formatCompact(num) {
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

    function showToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.remove("hidden");
      clearTimeout(showToast._tid);
      showToast._tid = setTimeout(() => toastEl.classList.add("hidden"), 2500);
    }

    function appendLog(text) {
      if (!activityLogEl) return;
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const ss = String(now.getSeconds()).padStart(2, "0");
      const row = document.createElement("div");
      row.textContent = `[${hh}:${mm}:${ss}] ${text}`;
      activityLogEl.prepend(row);
      while (activityLogEl.children.length > 45) {
        activityLogEl.removeChild(activityLogEl.lastChild);
      }
    }

    function populateSingerDropdowns() {
      const sorted = [...singersList].sort((a, b) => String(a.name).localeCompare(String(b.name), "ko-KR"));
      if (focusStarSelect) {
        sorted.forEach((s) => {
          const opt = document.createElement("option");
          opt.value = s.id;
          opt.textContent = `${s.name} 자연 부스트`;
          focusStarSelect.appendChild(opt);
        });
      }
      if (adjStarSelect) {
        adjStarSelect.innerHTML = "";
        sorted.forEach((s) => {
          const opt = document.createElement("option");
          opt.value = s.id;
          opt.textContent = s.name;
          if (s.id === "lim-young-woong") opt.selected = true;
          adjStarSelect.appendChild(opt);
        });
      }
    }

    function getActiveWalkerPct() {
      const raw = Number(activeWalkerPctInput ? activeWalkerPctInput.value : 15);
      return Math.max(1, Math.min(100, Number.isFinite(raw) ? raw : 15));
    }

    function computeConcurrentWalkers(totalFansCount, pct) {
      const fans = Math.max(0, Math.floor(Number(totalFansCount || 0)));
      const ratio = Math.max(0.01, Math.min(1, Number(pct || 15) / 100));
      if (fans <= 0) return 1;
      return Math.max(1, Math.min(fans, Math.round(fans * ratio)));
    }

    function getFanGrowthRatePct() {
      const raw = Number(fanGrowthRateInput ? fanGrowthRateInput.value : 18);
      return Math.max(0, Math.min(200, Number.isFinite(raw) ? raw : 18));
    }

    // 현재 실사용자 수(latestRealFans)에 비례해 기하급수적으로 늘어나는 시간당 평균 유입 팬 수 계산
    function computeExponentialFansPerHour(realFansCount, ratePct) {
      const realUsers = Math.max(0, Math.floor(Number(realFansCount || 0)));
      const rate = Math.max(0, Math.min(2, Number(ratePct || 0) / 100));
      if (rate <= 0) return 0;
      const baseSeedUsers = Math.max(1, realUsers);
      const exponentScale = 1 + Math.log10(1 + realUsers / 10) * 0.45;
      const expFactor = Math.pow(1 + rate, Math.min(12, Math.sqrt(baseSeedUsers) * 0.45 * exponentScale));
      const rawRate = (1.5 + realUsers * 0.12) * expFactor;
      return Math.max(1, Math.min(50000, Math.round(rawRate)));
    }

    function saveConfig() {
      try {
        window.localStorage.setItem(
          SIM_CONFIG_KEY,
          JSON.stringify({
            activeWalkerPct: getActiveWalkerPct(),
            fanGrowthRatePct: getFanGrowthRatePct(),
            stepsPerPersonHour: Number(stepsPerHourInput.value || 3600),
            focusStar: focusStarSelect ? focusStarSelect.value : "auto"
          })
        );
      } catch (_) {}
      updateEstimateLabels();
    }

    function loadConfig() {
      try {
        const raw = JSON.parse(window.localStorage.getItem(SIM_CONFIG_KEY) || "null");
        if (!raw) return;
        if (raw.activeWalkerPct !== undefined && activeWalkerPctInput) {
          activeWalkerPctInput.value = raw.activeWalkerPct;
        } else if (raw.activeWalkers && activeWalkerPctInput) {
          activeWalkerPctInput.value = Math.max(1, Math.min(100, Number(raw.activeWalkers)));
        }
        if (raw.fanGrowthRatePct !== undefined && fanGrowthRateInput) {
          fanGrowthRateInput.value = raw.fanGrowthRatePct;
        } else if (raw.newFansPerHour !== undefined && fanGrowthRateInput) {
          fanGrowthRateInput.value = Math.max(0, Math.min(200, Number(raw.newFansPerHour)));
        }
        if (raw.stepsPerPersonHour) stepsPerHourInput.value = raw.stepsPerPersonHour;
        if (raw.focusStar && focusStarSelect) focusStarSelect.value = raw.focusStar;
      } catch (_) {}
      updateEstimateLabels();
    }

    function updateEstimateLabels() {
      const pct = getActiveWalkerPct();
      const walkers = computeConcurrentWalkers(latestTotalJoinedFans, pct);
      const growthPct = getFanGrowthRatePct();
      const newFans = computeExponentialFansPerHour(latestRealFans, growthPct);
      const perPerson = Math.max(500, Math.min(6000, Number(stepsPerHourInput.value || 3600)));

      if (statEstFansHrEl) {
        statEstFansHrEl.textContent = `~${newFans.toLocaleString("ko-KR")}명/h (${growthPct}%)`;
      }
      if (statEstStepsHrEl) {
        statEstStepsHrEl.textContent = `~${formatCompact(walkers * perPerson)}/h (${pct}%·${walkers}명)`;
      }
    }

    function pickWeightedSinger() {
      const focus = focusStarSelect ? focusStarSelect.value : "auto";
      if (focus && focus !== "auto" && Math.random() < 0.42) {
        const found = singersList.find((s) => s.id === focus);
        if (found) return found;
      }

      if (Math.random() < 0.18) {
        const idx = Math.floor(Math.random() * singersList.length);
        return singersList[idx];
      }

      const weighted = singersList.map((s) => ({
        singer: s,
        w: Number(SINGER_WEIGHTS[s.id] || 3)
      }));
      const totalW = weighted.reduce((acc, x) => acc + x.w, 0);
      let r = Math.random() * totalW;
      for (const item of weighted) {
        r -= item.w;
        if (r <= 0) return item.singer;
      }
      return singersList[0];
    }

    function sampleIrregularFanArrivals(expectedLambda) {
      if (expectedLambda <= 0) return 0;
      const L = Math.exp(-Math.min(expectedLambda, 10));
      let k = 0;
      let p = 1;
      do {
        k += 1;
        p *= Math.random();
      } while (p > L && k < 8);
      let count = Math.max(0, k - 1);

      if (count > 0 && Math.random() < 0.12) {
        count += 1 + Math.floor(Math.random() * 2);
      }
      return count;
    }

    function scheduleNextIrregularTick() {
      if (!isRunning) return;
      const randomDelayMs = Math.round(1500 + Math.random() * 7000);
      nextTickTimeoutId = setTimeout(() => {
        runSimulationTick(randomDelayMs);
      }, randomDelayMs);
    }

    async function putJsonStrict(url, bodyObj) {
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyObj)
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res;
    }

    async function runSimulationTick(elapsedMs) {
      if (!isRunning) return;

      const pct = getActiveWalkerPct();
      const totalFansNow = Math.max(latestTotalJoinedFans, 1);
      const walkersAvg = computeConcurrentWalkers(totalFansNow, pct);
      const newFansPerHour = computeExponentialFansPerHour(latestRealFans, getFanGrowthRatePct());
      const perPersonHourAvg = Math.max(500, Math.min(6000, Number(stepsPerHourInput.value || 3600)));

      const elapsedSec = Math.max(1.5, Number(elapsedMs || 4000) / 1000);

      const instantWalkers = Math.max(1, Math.min(totalFansNow, walkersAvg * (0.4 + Math.random() * 1.25)));
      const instantSpeed = Math.min(6000, perPersonHourAvg * (0.55 + Math.random() * 0.9));

      const baseExpectedSteps = (instantWalkers * instantSpeed * elapsedSec) / 3600;
      const waveMultiplier = 0.25 + Math.pow(Math.random(), 1.15) * 1.85;
      const totalTickSteps = Math.max(1, Math.round(baseExpectedSteps * waveMultiplier));

      const batchCount = Math.min(5, Math.max(1, 1 + Math.floor(Math.random() * 4)));
      const keys = getDateKeys();
      const requests = [];
      const logSummary = [];

      let remainSteps = totalTickSteps;
      for (let i = 0; i < batchCount; i += 1) {
        if (remainSteps <= 0) break;
        const ratio = i === batchCount - 1 ? 1 : (0.15 + Math.random() * 0.65);
        const share = Math.max(1, Math.round(remainSteps * ratio));
        remainSteps = Math.max(0, remainSteps - share);

        const singer = pickWeightedSinger();
        seq += 1;
        const logKey = `sim_${Date.now()}_${seq}_${Math.random().toString(36).slice(2, 6)}`;
        const payload = {
          uid: `sim_fan_${Math.floor(Math.random() * Math.max(15, walkersAvg * 2)) + 1}`,
          steps: share,
          dayKey: keys.dayKey,
          weekKey: keys.weekKey,
          monthKey: keys.monthKey,
          ts: Date.now(),
          isSim: true
        };

        requests.push(
          putJsonStrict(
            `${FIREBASE_DB_URL}/simStepLogs/${encodeURIComponent(singer.id)}/${encodeURIComponent(logKey)}.json`,
            payload
          )
        );
        logSummary.push(`${singer.name} +${share}보`);
      }

      const expectedFanLambda = (newFansPerHour * elapsedSec) / 3600;
      const addedFans = sampleIrregularFanArrivals(expectedFanLambda);
      let fanLinkedStepsTotal = 0;
      for (let f = 0; f < addedFans; f += 1) {
        const vid = `sim_visitor_${Date.now().toString(36)}_${f}_${Math.random().toString(36).slice(2, 7)}`;
        const fanSinger = pickWeightedSinger();
        // 신규 유입 팬 1명당 350~1,450보 사이의 자연스러운 초기/동행 걸음 부여
        const perFanSteps = Math.round((350 + Math.random() * 1100) * (0.75 + Math.random() * 0.5));
        fanLinkedStepsTotal += perFanSteps;

        requests.push(
          putJsonStrict(
            `${FIREBASE_DB_URL}/simVisitors/${encodeURIComponent(vid)}.json`,
            { isSim: true, starId: fanSinger.id, initialSteps: perFanSteps, createdAt: Date.now() }
          )
        );

        seq += 1;
        const fanStepKey = `sim_fan_${Date.now()}_${seq}_${f}_${Math.random().toString(36).slice(2, 5)}`;
        requests.push(
          putJsonStrict(
            `${FIREBASE_DB_URL}/simStepLogs/${encodeURIComponent(fanSinger.id)}/${encodeURIComponent(fanStepKey)}.json`,
            {
              uid: vid,
              steps: perFanSteps,
              dayKey: keys.dayKey,
              weekKey: keys.weekKey,
              monthKey: keys.monthKey,
              ts: Date.now(),
              isSim: true,
              fromNewFan: true
            }
          )
        );
        logSummary.push(`신규팬(${fanSinger.name}) +${perFanSteps}보`);
      }

      try {
        await Promise.all(requests);
        if (syncHintEl) {
          syncHintEl.textContent = "실시간 불규칙 전송 중";
          syncHintEl.classList.remove("sync-err");
          syncHintEl.classList.add("sync-ok");
        }
        const fanTxt = addedFans > 0 ? ` · 신규 팬 +${addedFans}명 (유입 걸음 +${fanLinkedStepsTotal.toLocaleString("ko-KR")}보)` : "";
        appendLog(`(${elapsedSec.toFixed(1)}s 간격) ${logSummary.join(", ")}${fanTxt}`);
        await refreshStats();
      } catch (err) {
        const errCode = err && err.message ? err.message : "네트워크 오류";
        if (syncHintEl) {
          syncHintEl.textContent = `전송 오류 (${errCode})`;
          syncHintEl.classList.remove("sync-ok");
          syncHintEl.classList.add("sync-err");
        }
        appendLog(`[오류] DB 기록 실패 (${errCode}) — Firebase 권한 또는 네트워크 확인`);
      } finally {
        if (isRunning) {
          scheduleNextIrregularTick();
        }
      }
    }

    function sumAllLogs(logsRoot) {
      let total = 0;
      const perStar = {};
      if (!logsRoot || typeof logsRoot !== "object") return { total, perStar };
      Object.entries(logsRoot).forEach(([starId, entries]) => {
        if (!entries || typeof entries !== "object") return;
        let starSum = 0;
        Object.values(entries).forEach((item) => {
          if (!item || typeof item !== "object") return;
          const s = Math.max(0, Math.floor(Number(item.steps || 0)));
          starSum += s;
          total += s;
        });
        perStar[starId] = starSum;
      });
      return { total, perStar };
    }

    async function fetchFullLeaderboard() {
      const t = Date.now();
      const [singersRes, stepLogsRes, visitorsRes, simLogsRes, simVisitorsRes] = await Promise.all([
        fetch(`${FIREBASE_DB_URL}/singers.json?t=${t}`, { cache: "no-store" }),
        fetch(`${FIREBASE_DB_URL}/stepLogs.json?t=${t}`, { cache: "no-store" }),
        fetch(`${FIREBASE_DB_URL}/visitors.json?t=${t}`, { cache: "no-store" }),
        fetch(`${FIREBASE_DB_URL}/simStepLogs.json?t=${t}`, { cache: "no-store" }),
        fetch(`${FIREBASE_DB_URL}/simVisitors.json?t=${t}`, { cache: "no-store" })
      ]);

      const [singersData, stepLogsData, visitorsData, simLogsData, simVisitorsData] = await Promise.all([
        singersRes.ok ? singersRes.json() : {},
        stepLogsRes.ok ? stepLogsRes.json() : {},
        visitorsRes.ok ? visitorsRes.json() : {},
        simLogsRes.ok ? simLogsRes.json() : {},
        simVisitorsRes.ok ? simVisitorsRes.json() : {}
      ]);

      const snap = {
        singers: singersData || {},
        stepLogs: stepLogsData || {},
        visitors: visitorsData || {},
        simStepLogs: simLogsData || {},
        simVisitors: simVisitorsData || {}
      };

      const legacyPerStar = {};
      let legacyRealSteps = 0;
      Object.entries(snap.singers).forEach(([sid, val]) => {
        const tot = Math.max(0, Math.floor(Number((val && val.total) || 0)));
        legacyPerStar[sid] = tot;
        legacyRealSteps += tot;
      });

      const realLogAgg = sumAllLogs(snap.stepLogs);
      const simLogAgg = sumAllLogs(snap.simStepLogs);

      const ranked = singersList.map((s) => {
        const realOnly =
          Number(legacyPerStar[s.id] || 0) +
          Number(realLogAgg.perStar[s.id] || 0);
        const simOnly = Number(simLogAgg.perStar[s.id] || 0);
        return {
          id: s.id,
          name: s.name,
          realSteps: realOnly,
          simSteps: simOnly,
          totalSteps: realOnly + simOnly
        };
      });

      ranked.sort((a, b) => b.totalSteps - a.totalSteps);

      const realRanked = singersList
        .map((s) => {
          const realOnly =
            Number(legacyPerStar[s.id] || 0) +
            Number(realLogAgg.perStar[s.id] || 0);
          return {
            id: s.id,
            name: s.name,
            totalSteps: realOnly
          };
        })
        .sort((a, b) => b.totalSteps - a.totalSteps);

      return {
        snap,
        ranked,
        realRanked,
        realFans: Object.keys(snap.visitors).length,
        simFans: Object.keys(snap.simVisitors).length,
        totalRealSteps: legacyRealSteps + realLogAgg.total,
        totalSimSteps: simLogAgg.total
      };
    }

    function renderPreviewComparison(data) {
      if (!previewCombinedListEl || !previewRealListEl) return;

      const combinedTotalFans = data.realFans + data.simFans;
      const combinedTotalSteps = data.totalRealSteps + data.totalSimSteps;
      const combTop1 = data.ranked[0];
      const realTop1 = data.realRanked[0];

      if (previewCombinedMetaEl) {
        previewCombinedMetaEl.textContent = `${combinedTotalFans.toLocaleString("ko-KR")}명 · ${formatCompact(combinedTotalSteps)}`;
      }
      if (previewRealMetaEl) {
        previewRealMetaEl.textContent = `${data.realFans.toLocaleString("ko-KR")}명 · ${formatCompact(data.totalRealSteps)}`;
      }
      if (previewCombinedTop1El) {
        previewCombinedTop1El.textContent =
          combTop1 && combTop1.totalSteps > 0
            ? `1위: ${combTop1.name} (${formatCompact(combTop1.totalSteps)})`
            : "1위: -";
      }
      if (previewRealTop1El) {
        previewRealTop1El.textContent =
          realTop1 && realTop1.totalSteps > 0
            ? `1위: ${realTop1.name} (${formatCompact(realTop1.totalSteps)})`
            : "1위: -";
      }

      const combinedRankMap = {};
      data.ranked.forEach((item, idx) => {
        combinedRankMap[item.id] = item.totalSteps > 0 ? idx + 1 : 0;
      });

      let changedCount = 0;
      data.realRanked.slice(0, 10).forEach((item, idx) => {
        const realRank = item.totalSteps > 0 ? idx + 1 : 0;
        const combRank = combinedRankMap[item.id] || 0;
        if (realRank !== combRank) changedCount += 1;
      });

      if (previewShiftSummaryEl) {
        if (data.totalSimSteps === 0 && data.simFans === 0) {
          previewShiftSummaryEl.textContent = "더미 없음 (동일)";
        } else if (changedCount === 0) {
          previewShiftSummaryEl.textContent = "삭제 시 TOP10 순위 동일";
        } else {
          previewShiftSummaryEl.textContent = `삭제 시 TOP10 중 ${changedCount}명 순위 변동`;
        }
      }

      previewCombinedListEl.innerHTML = "";
      data.ranked.slice(0, 10).forEach((item, idx) => {
        const rankNum = item.totalSteps > 0 ? idx + 1 : 0;
        const row = document.createElement("div");
        row.className = "preview-rank-row";
        row.innerHTML = `
          <span class="pr-left"><span class="pr-idx">${rankNum}</span>${item.name}</span>
          <span class="pr-val">${formatCompact(item.totalSteps)}</span>
        `;
        previewCombinedListEl.appendChild(row);
      });

      previewRealListEl.innerHTML = "";
      data.realRanked.slice(0, 10).forEach((item, idx) => {
        const realRank = item.totalSteps > 0 ? idx + 1 : 0;
        const combRank = combinedRankMap[item.id] || 0;
        let badgeHtml = `<span class="preview-diff-tag preview-diff-same">-</span>`;
        if (realRank > 0 && combRank > 0 && realRank !== combRank) {
          const diff = combRank - realRank;
          badgeHtml =
            diff > 0
              ? `<span class="preview-diff-tag preview-diff-up">▲${diff}</span>`
              : `<span class="preview-diff-tag preview-diff-down">▼${Math.abs(diff)}</span>`;
        } else if (realRank > 0 && combRank === 0) {
          badgeHtml = `<span class="preview-diff-tag preview-diff-up">NEW</span>`;
        }
        const row = document.createElement("div");
        row.className = "preview-rank-row";
        row.innerHTML = `
          <span class="pr-left"><span class="pr-idx">${realRank}</span>${item.name} ${badgeHtml}</span>
          <span class="pr-val">${formatCompact(item.totalSteps)}</span>
        `;
        previewRealListEl.appendChild(row);
      });
    }

    async function refreshStats() {
      try {
        const data = await fetchFullLeaderboard();
        latestRealFans = Number(data.realFans || 0);
        latestTotalJoinedFans = latestRealFans + Number(data.simFans || 0);
        updateEstimateLabels();

        if (statRealFansEl) statRealFansEl.textContent = `${data.realFans.toLocaleString("ko-KR")}명`;
        if (statSimFansEl) statSimFansEl.textContent = `${data.simFans.toLocaleString("ko-KR")}명`;
        if (statRealStepsEl) statRealStepsEl.textContent = formatCompact(data.totalRealSteps);
        if (statSimStepsEl) statSimStepsEl.textContent = formatCompact(data.totalSimSteps);

        const topStar = data.ranked[0];
        if (statTop1NameEl) statTop1NameEl.textContent = topStar && topStar.totalSteps > 0 ? topStar.name : "-";
        if (statTop1StepsEl) statTop1StepsEl.textContent = formatCompact(topStar ? topStar.totalSteps : 0);

        renderPreviewComparison(data);

        if (!isRunning && syncHintEl) {
          syncHintEl.textContent = "실시간 현황 동기화 완료";
          syncHintEl.classList.remove("sync-err");
          syncHintEl.classList.add("sync-ok");
        }
      } catch (_) {
        if (syncHintEl) {
          syncHintEl.textContent = "DB 연결 확인 필요";
          syncHintEl.classList.remove("sync-ok");
          syncHintEl.classList.add("sync-err");
        }
      }
    }

    async function applyTargetRankForSinger() {
      if (!adjStarSelect || !adjTargetRankSelect) return;
      const starId = adjStarSelect.value;
      const targetRank = Math.max(1, Math.min(singersList.length, Number(adjTargetRankSelect.value || 1)));
      const targetSinger = singersList.find((s) => s.id === starId);
      if (!targetSinger) return;

      if (adjRankApplyBtn) {
        adjRankApplyBtn.disabled = true;
        adjRankApplyBtn.textContent = "조정 중...";
      }

      try {
        const data = await fetchFullLeaderboard();
        const others = data.ranked.filter((item) => item.id !== starId);
        const currentObj = data.ranked.find((item) => item.id === starId) || { totalSteps: 0 };
        const currentSteps = currentObj.totalSteps;

        const rivalIndex = targetRank - 1;
        const rivalSteps = others[rivalIndex] ? others[rivalIndex].totalSteps : 0;

        if (currentSteps > rivalSteps && (targetRank === 1 || currentSteps <= (others[rivalIndex - 1]?.totalSteps ?? Infinity))) {
          showToast(`${targetSinger.name}님은 이미 ${targetRank}위입니다`);
          appendLog(`${targetSinger.name} 이미 ${targetRank}위 상태 (${formatCompact(currentSteps)}보)`);
          return;
        }

        if (currentSteps > rivalSteps && targetRank > 1) {
          showToast(`${targetSinger.name}님이 이미 ${targetRank}위보다 높은 순위입니다`);
          appendLog(`${targetSinger.name} 현재 상위권 유지 중 — 걸음 차감 없이 유지`);
          return;
        }

        const naturalMargin = 15 + Math.floor(Math.random() * 71);
        const neededDelta = Math.max(naturalMargin, rivalSteps - currentSteps + naturalMargin);

        const keys = getDateKeys();
        seq += 1;
        const logKey = `sim_rank_${Date.now()}_${seq}`;
        const payload = {
          uid: "sim_rank_adjuster",
          steps: neededDelta,
          dayKey: keys.dayKey,
          weekKey: keys.weekKey,
          monthKey: keys.monthKey,
          ts: Date.now(),
          isSim: true
        };

        await putJsonStrict(
          `${FIREBASE_DB_URL}/simStepLogs/${encodeURIComponent(starId)}/${encodeURIComponent(logKey)}.json`,
          payload
        );

        appendLog(`[순위 조정] ${targetSinger.name} → ${targetRank}위 달성 (+${neededDelta.toLocaleString("ko-KR")}보 보정)`);
        showToast(`${targetSinger.name} ${targetRank}위로 반영되었습니다!`);
        await refreshStats();
      } catch (err) {
        const msg = err && err.message ? err.message : "네트워크 오류";
        appendLog(`[순위 조정 실패] ${msg}`);
        showToast(`순위 조정 오류: ${msg}`);
      } finally {
        if (adjRankApplyBtn) {
          adjRankApplyBtn.disabled = false;
          adjRankApplyBtn.textContent = "순위 적용";
        }
      }
    }

    function setSimulationState(nextOn) {
      isRunning = Boolean(nextOn);
      if (masterSwitchBtn) {
        masterSwitchBtn.classList.toggle("on", isRunning);
        masterSwitchBtn.setAttribute("aria-pressed", String(isRunning));
      }
      if (pulseDotEl) {
        pulseDotEl.classList.toggle("walking-blink", isRunning);
      }
      if (statusTitleEl) {
        statusTitleEl.textContent = isRunning
          ? "시뮬레이션 ON (불규칙 가상 팬 · 걸음 누적 중)"
          : "시뮬레이션 OFF (실제 유저 데이터만 누적)";
      }
      if (statusDescEl) {
        statusDescEl.textContent = isRunning
          ? "이 창이 열려 있는 동안 1.5~8.5초 랜덤 주기로 순위와 팬 수가 자연스럽게 움직입니다."
          : "가상 생성이 중단되었습니다. 실제 접속자의 걸음만 정상 기록됩니다.";
      }

      if (nextTickTimeoutId) {
        clearTimeout(nextTickTimeoutId);
        nextTickTimeoutId = null;
      }

      if (isRunning) {
        appendLog("시뮬레이션 ON — 불규칙 보행·유입 시작");
        showToast("시뮬레이션 ON");
        runSimulationTick(3000);
      } else {
        appendLog("시뮬레이션 OFF — 실제 유저 모드");
        showToast("시뮬레이션 OFF");
      }
    }

    function handleToggleTrigger(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      setSimulationState(!isRunning);
    }

    if (masterSwitchBtn) {
      masterSwitchBtn.addEventListener("click", handleToggleTrigger);
    }
    if (switchCardEl) {
      switchCardEl.addEventListener("click", (e) => {
        if (e.target === masterSwitchBtn) return;
        handleToggleTrigger(e);
      });
    }

    if (adjRankApplyBtn) {
      adjRankApplyBtn.addEventListener("click", (e) => {
        e.preventDefault();
        applyTargetRankForSinger();
      });
    }

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-preset");
        const p = PRESETS[key];
        if (!p) return;
        presetBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        if (activeWalkerPctInput) activeWalkerPctInput.value = p.activeWalkerPct;
        if (fanGrowthRateInput) fanGrowthRateInput.value = p.fanGrowthRatePct;
        stepsPerHourInput.value = p.stepsPerPersonHour;
        saveConfig();
        showToast(`프리셋 적용: ${btn.textContent}`);
      });
    });

    [activeWalkerPctInput, fanGrowthRateInput, stepsPerHourInput, focusStarSelect].forEach((el) => {
      if (el) el.addEventListener("change", saveConfig);
    });

    if (purgeSimBtn) {
      purgeSimBtn.addEventListener("click", async () => {
        const ok = window.confirm(
          "가상으로 생성된 더미 팬 수와 더미 걸음만 모두 삭제할까요?\n(실제 유저가 걷고 접속한 기록은 전혀 삭제되지 않습니다.)"
        );
        if (!ok) return;

        if (isRunning) {
          setSimulationState(false);
        }

        try {
          await Promise.all([
            fetch(`${FIREBASE_DB_URL}/simStepLogs.json`, { method: "DELETE" }),
            fetch(`${FIREBASE_DB_URL}/simVisitors.json`, { method: "DELETE" })
          ]);
          appendLog("더미 데이터(simStepLogs, simVisitors) 전체 삭제 완료 — 실제 유저 데이터 보존됨");
          showToast("더미 데이터가 깔끔하게 삭제되었습니다");
          await refreshStats();
        } catch (_) {
          showToast("삭제 중 네트워크 오류가 발생했습니다");
        }
      });
    }

    populateSingerDropdowns();
    loadConfig();
    appendLog("컨트롤 패널 v58 준비 완료 (스위치 카드 또는 버튼 터치 시 즉시 작동)");
    refreshStats();
    setInterval(refreshStats, 5000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAdminPanel);
  } else {
    initAdminPanel();
  }
})();
