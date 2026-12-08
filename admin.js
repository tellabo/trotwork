(() => {
  const FIREBASE_DB_URL = "https://trotwork-22604-default-rtdb.asia-southeast1.firebasedatabase.app";
  const SIM_CONFIG_KEY = "trotwork_v48_sim_config";
  const TICK_INTERVAL_MS = 3200; // 3.2초 주기로 자연스러운 비정형 걸음 전송

  const singersList =
    typeof TROT_SINGERS !== "undefined" && Array.isArray(TROT_SINGERS) && TROT_SINGERS.length > 0
      ? TROT_SINGERS
      : [{ id: "lim-young-woong", name: "임영웅" }];

  // 팬덤 체급별 기본 가중치 (상위권 화력 + 중하위권 추격 역전 드라마 반영)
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
    dawn: { activeWalkers: 6, newFansPerHour: 6, stepsPerPersonHour: 2400 },
    day: { activeWalkers: 18, newFansPerHour: 24, stepsPerPersonHour: 3600 },
    peak: { activeWalkers: 42, newFansPerHour: 65, stepsPerPersonHour: 4800 }
  };

  const masterSwitchBtn = document.getElementById("sim-master-switch");
  const statusTitleEl = document.getElementById("sim-status-title");
  const statusDescEl = document.getElementById("sim-status-desc");
  const pulseDotEl = document.getElementById("ctrl-pulse-dot");
  const syncHintEl = document.getElementById("ctrl-sync-hint");

  const activeWalkersInput = document.getElementById("cfg-active-walkers");
  const newFansInput = document.getElementById("cfg-new-fans-per-hour");
  const stepsPerHourInput = document.getElementById("cfg-steps-per-person-hour");
  const focusStarSelect = document.getElementById("cfg-focus-star");
  const presetBtns = Array.from(document.querySelectorAll(".preset-btn"));

  const statRealFansEl = document.getElementById("stat-real-fans");
  const statSimFansEl = document.getElementById("stat-sim-fans");
  const statRealStepsEl = document.getElementById("stat-real-steps");
  const statSimStepsEl = document.getElementById("stat-sim-steps");
  const statTop1NameEl = document.getElementById("stat-top1-name");
  const statTop1StepsEl = document.getElementById("stat-top1-steps");
  const statEstFansHrEl = document.getElementById("stat-est-fans-hr");
  const statEstStepsHrEl = document.getElementById("stat-est-steps-hr");
  const activityLogEl = document.getElementById("ctrl-activity-log");
  const purgeSimBtn = document.getElementById("purge-sim-btn");
  const toastEl = document.getElementById("toast");

  let isRunning = false;
  let tickTimerId = null;
  let fanCarry = 0;
  let seq = 0;
  let lastSnapshot = {
    singers: {},
    stepLogs: {},
    visitors: {},
    simStepLogs: {},
    simVisitors: {}
  };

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
    showToast._tid = setTimeout(() => toastEl.classList.add("hidden"), 2200);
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
    while (activityLogEl.children.length > 35) {
      activityLogEl.removeChild(activityLogEl.lastChild);
    }
  }

  function populateFocusSelect() {
    if (!focusStarSelect) return;
    const sorted = [...singersList].sort((a, b) => String(a.name).localeCompare(String(b.name), "ko-KR"));
    sorted.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.name} 집중 부스트`;
      focusStarSelect.appendChild(opt);
    });
  }

  function saveConfig() {
    try {
      localStorage.setItem(
        SIM_CONFIG_KEY,
        JSON.stringify({
          activeWalkers: Number(activeWalkersInput.value || 18),
          newFansPerHour: Number(newFansInput.value || 24),
          stepsPerPersonHour: Number(stepsPerHourInput.value || 3600),
          focusStar: focusStarSelect.value || "auto"
        })
      );
    } catch (_) {}
    updateEstimateLabels();
  }

  function loadConfig() {
    try {
      const raw = JSON.parse(localStorage.getItem(SIM_CONFIG_KEY) || "null");
      if (!raw) return;
      if (raw.activeWalkers) activeWalkersInput.value = raw.activeWalkers;
      if (raw.newFansPerHour !== undefined) newFansInput.value = raw.newFansPerHour;
      if (raw.stepsPerPersonHour) stepsPerHourInput.value = raw.stepsPerPersonHour;
      if (raw.focusStar) focusStarSelect.value = raw.focusStar;
    } catch (_) {}
    updateEstimateLabels();
  }

  function updateEstimateLabels() {
    const walkers = Math.max(1, Math.min(150, Number(activeWalkersInput.value || 18)));
    const newFans = Math.max(0, Math.min(500, Number(newFansInput.value || 24)));
    // 50~70대 1인당 시간당 최대 6,000보 상한 엄격 적용
    const perPerson = Math.max(500, Math.min(6000, Number(stepsPerHourInput.value || 3600)));

    if (statEstFansHrEl) statEstFansHrEl.textContent = `${newFans.toLocaleString("ko-KR")}명/h`;
    if (statEstStepsHrEl) statEstStepsHrEl.textContent = `${formatCompact(walkers * perPerson)}/h`;
  }

  function pickWeightedSinger() {
    const focus = focusStarSelect.value;
    if (focus && focus !== "auto" && Math.random() < 0.45) {
      const found = singersList.find((s) => s.id === focus);
      if (found) return found;
    }

    // 15% 확률로 중위권 다크호스 역전 추격 이벤트 발생
    if (Math.random() < 0.15) {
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

  async function runSimulationTick() {
    if (!isRunning) return;

    const walkers = Math.max(1, Math.min(150, Number(activeWalkersInput.value || 18)));
    const newFansPerHour = Math.max(0, Math.min(500, Number(newFansInput.value || 24)));
    const perPersonHour = Math.max(500, Math.min(6000, Number(stepsPerHourInput.value || 3600)));

    const tickSec = TICK_INTERVAL_MS / 1000;
    // 시간당 총 예상 걸음을 틱 단위로 환산 + 0.65~1.35 자연 난수 변동 (50~70대 보폭 리듬)
    const expectedTickSteps = (walkers * perPersonHour * tickSec) / 3600;
    const jitter = 0.65 + Math.random() * 0.7;
    const totalTickSteps = Math.max(2, Math.round(expectedTickSteps * jitter));

    // 한 틱에 2~4명의 가상 팬이 각자 다른 가수에게 걸음을 보태는 형태로 분산
    const batchCount = Math.min(4, Math.max(1, Math.round(walkers / 8)));
    const keys = getDateKeys();
    const requests = [];
    const logSummary = [];

    let remainSteps = totalTickSteps;
    for (let i = 0; i < batchCount; i += 1) {
      const share = i === batchCount - 1
        ? remainSteps
        : Math.max(1, Math.round((remainSteps / (batchCount - i)) * (0.7 + Math.random() * 0.6)));
      remainSteps = Math.max(0, remainSteps - share);
      if (share <= 0) continue;

      const singer = pickWeightedSinger();
      seq += 1;
      const logKey = `sim_${Date.now()}_${seq}_${Math.random().toString(36).slice(2, 6)}`;
      const payload = {
        uid: `sim_fan_${(seq % Math.max(10, walkers)) + 1}`,
        steps: share,
        dayKey: keys.dayKey,
        weekKey: keys.weekKey,
        monthKey: keys.monthKey,
        ts: Date.now(),
        isSim: true
      };

      requests.push(
        fetch(`${FIREBASE_DB_URL}/simStepLogs/${encodeURIComponent(singer.id)}/${encodeURIComponent(logKey)}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        })
      );
      logSummary.push(`${singer.name} +${share}보`);
    }

    // 시간당 신규 팬 유입 계산 (소수 누적 후 1명 단위로 simVisitors에 기록)
    fanCarry += (newFansPerHour * tickSec) / 3600;
    let addedFans = 0;
    while (fanCarry >= 1) {
      fanCarry -= 1;
      addedFans += 1;
      const vid = `sim_visitor_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      requests.push(
        fetch(`${FIREBASE_DB_URL}/simVisitors/${encodeURIComponent(vid)}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isSim: true, createdAt: Date.now() })
        })
      );
    }

    try {
      await Promise.all(requests);
      if (syncHintEl) {
        syncHintEl.textContent = "시뮬레이터 실시간 전송 중";
        syncHintEl.classList.add("sync-ok");
      }
      const fanTxt = addedFans > 0 ? ` · 신규 팬 +${addedFans}명` : "";
      appendLog(`${logSummary.join(", ")}${fanTxt}`);
      await refreshStats();
    } catch (_) {
      if (syncHintEl) {
        syncHintEl.textContent = "전송 재시도 중...";
        syncHintEl.classList.remove("sync-ok");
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

  async function refreshStats() {
    try {
      const t = Date.now();
      const [singersRes, stepLogsRes, visitorsRes, simLogsRes, simVisitorsRes] = await Promise.all([
        fetch(`${FIREBASE_DB_URL}/singers.json?t=${t}`, { cache: "no-store" }),
        fetch(`${FIREBASE_DB_URL}/stepLogs.json?t=${t}`, { cache: "no-store" }),
        fetch(`${FIREBASE_DB_URL}/visitors.json?t=${t}`, { cache: "no-store" }),
        fetch(`${FIREBASE_DB_URL}/simStepLogs.json?t=${t}`, { cache: "no-store" }),
        fetch(`${FIREBASE_DB_URL}/simVisitors.json?t=${t}`, { cache: "no-store" })
      ]);

      const [singersData, stepLogsData, visitorsData, simLogsData, simVisitorsData] = await Promise.all([
        singersRes.json(),
        stepLogsRes.json(),
        visitorsRes.json(),
        simLogsRes.json(),
        simVisitorsRes.json()
      ]);

      lastSnapshot = {
        singers: singersData || {},
        stepLogs: stepLogsData || {},
        visitors: visitorsData || {},
        simStepLogs: simLogsData || {},
        simVisitors: simVisitorsData || {}
      };

      const realFans = Object.keys(lastSnapshot.visitors).length;
      const simFans = Object.keys(lastSnapshot.simVisitors).length;

      let legacyRealSteps = 0;
      const legacyPerStar = {};
      Object.entries(lastSnapshot.singers).forEach(([sid, val]) => {
        const tot = Math.max(0, Math.floor(Number((val && val.total) || 0)));
        legacyRealSteps += tot;
        legacyPerStar[sid] = tot;
      });

      const realLogAgg = sumAllLogs(lastSnapshot.stepLogs);
      const simLogAgg = sumAllLogs(lastSnapshot.simStepLogs);

      const totalRealSteps = legacyRealSteps + realLogAgg.total;
      const totalSimSteps = simLogAgg.total;

      if (statRealFansEl) statRealFansEl.textContent = `${realFans.toLocaleString("ko-KR")}명`;
      if (statSimFansEl) statSimFansEl.textContent = `${simFans.toLocaleString("ko-KR")}명`;
      if (statRealStepsEl) statRealStepsEl.textContent = formatCompact(totalRealSteps);
      if (statSimStepsEl) statSimStepsEl.textContent = formatCompact(totalSimSteps);

      // 통합 1위 계산
      let topStar = singersList[0];
      let topScore = -1;
      singersList.forEach((s) => {
        const combined =
          Number(legacyPerStar[s.id] || 0) +
          Number(realLogAgg.perStar[s.id] || 0) +
          Number(simLogAgg.perStar[s.id] || 0);
        if (combined > topScore) {
          topScore = combined;
          topStar = s;
        }
      });

      if (statTop1NameEl) statTop1NameEl.textContent = topScore > 0 ? topStar.name : "-";
      if (statTop1StepsEl) statTop1StepsEl.textContent = formatCompact(Math.max(0, topScore));

      if (!isRunning && syncHintEl) {
        syncHintEl.textContent = "실시간 현황 동기화 완료";
        syncHintEl.classList.add("sync-ok");
      }
    } catch (_) {
      if (syncHintEl) {
        syncHintEl.textContent = "DB 연결 확인 필요";
        syncHintEl.classList.remove("sync-ok");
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
        ? "시뮬레이션 ON (가상 팬 · 걸음 실시간 누적 중)"
        : "시뮬레이션 OFF (실제 유저 데이터만 누적)";
    }
    if (statusDescEl) {
      statusDescEl.textContent = isRunning
        ? "이 창이 열려 있는 동안 설정된 속도로 순위와 팬 수가 동적으로 움직입니다."
        : "가상 생성이 중단되었습니다. 실제 접속자의 걸음만 정상 기록됩니다.";
    }

    if (tickTimerId) {
      clearInterval(tickTimerId);
      tickTimerId = null;
    }

    if (isRunning) {
      appendLog("시뮬레이션 ON — 가상 팬 보행 시작");
      showToast("시뮬레이션 ON");
      runSimulationTick();
      tickTimerId = setInterval(runSimulationTick, TICK_INTERVAL_MS);
    } else {
      appendLog("시뮬레이션 OFF — 실제 유저 모드");
      showToast("시뮬레이션 OFF");
    }
  }

  if (masterSwitchBtn) {
    masterSwitchBtn.addEventListener("click", () => {
      setSimulationState(!isRunning);
    });
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-preset");
      const p = PRESETS[key];
      if (!p) return;
      presetBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeWalkersInput.value = p.activeWalkers;
      newFansInput.value = p.newFansPerHour;
      stepsPerHourInput.value = p.stepsPerPersonHour;
      saveConfig();
      showToast(`프리셋 적용: ${btn.textContent}`);
    });
  });

  [activeWalkersInput, newFansInput, stepsPerHourInput, focusStarSelect].forEach((el) => {
    if (el) el.addEventListener("change", saveConfig);
  });

  if (purgeSimBtn) {
    purgeSimBtn.addEventListener("click", async () => {
      const ok = window.confirm(
        "가상으로 생성된 더미 팬 수와 더미 걸음만 모두 삭제할까요?
(실제 유저가 걷고 접속한 기록은 전혀 삭제되지 않습니다.)"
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

  populateFocusSelect();
  loadConfig();
  refreshStats();
  setInterval(refreshStats, 5000);
})();
