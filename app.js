(() => {
  const STATE_KEY = "trotwork_v12_user_cache";
  const FIXED_STAR_KEY = "trotwork_fixed_star_id";

  const starPickerTriggerEl = document.getElementById("star-picker-trigger");
  const starPickerPopoverEl = document.getElementById("star-picker-popover");
  const starPickerListEl = document.getElementById("star-picker-list");
  const closePickerBtnEl = document.getElementById("close-picker-btn");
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
  const sensorStatusMsgEl = document.getElementById("sensor-status-msg");

  const allFandomStepsEl = document.getElementById("all-fandom-steps");
  const rankingListEl = document.getElementById("ranking-list");
  const shareWalkBtn = document.getElementById("share-walk-btn");
  const syncGithubBtn = document.getElementById("sync-github-btn");
  const resetDemoBtn = document.getElementById("reset-demo-btn");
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

  function loadFixedStarId() {
    try {
      const saved = localStorage.getItem(FIXED_STAR_KEY);
      if (saved && TROT_SINGERS.some((s) => s.id === saved)) {
        return saved;
      }
    } catch (_) {}
    return null;
  }

  function saveFixedStarId(starId) {
    try {
      localStorage.setItem(FIXED_STAR_KEY, starId);
    } catch (_) {}
  }

  function loadState() {
    const keys = getDateKeys();
    const fixedId = loadFixedStarId();
    const byStar = {};
    TROT_SINGERS.forEach((s) => {
      byStar[s.id] = createEmptySingerEntry(keys);
    });

    try {
      const raw = JSON.parse(localStorage.getItem(STATE_KEY) || "null");
      if (raw && raw.byStar) {
        TROT_SINGERS.forEach((s) => {
          byStar[s.id] = normalizeSingerEntry(raw.byStar[s.id], keys);
        });
      }
      const candidateId = fixedId || (raw && raw.selectedStarId);
      const selectedStarId = TROT_SINGERS.some((s) => s.id === candidateId)
        ? candidateId
        : TROT_SINGERS[0].id;

      return {
        selectedStarId,
        byStar
      };
    } catch (_) {}

    return {
      selectedStarId: fixedId || TROT_SINGERS[0].id,
      byStar
    };
  }

  let state = loadState();
  saveFixedStarId(state.selectedStarId);

  function saveState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
      saveFixedStarId(state.selectedStarId);
    } catch (_) {}
  }

  function getSingerEntry(starId) {
    const keys = getDateKeys();
    const current = normalizeSingerEntry(state.byStar[starId], keys);
    state.byStar[starId] = current;
    return current;
  }

  function syncAllSingerPeriods() {
    TROT_SINGERS.forEach((s) => {
      getSingerEntry(s.id);
    });
  }

  let isWalking = false;
  let lastStepTimestamp = 0;
  let prevMag = null;
  let simTimerId = null;
  let sensorDetected = false;
  let pickerOpen = false;

  function formatNumber(num) {
    return Number(num || 0).toLocaleString("ko-KR");
  }

  function addStepsToSelectedStar(count) {
    if (count <= 0) return;
    syncAllSingerPeriods();

    const entry = getSingerEntry(state.selectedStarId);
    entry.today += count;
    entry.week += count;
    entry.month += count;
    entry.total += count;

    saveState();
    renderAll();
  }

  function getRankedSingers() {
    syncAllSingerPeriods();
    const list = TROT_SINGERS.map((s) => {
      const githubSteps = Number(s.githubBaseSteps || 0);
      const myEntry = getSingerEntry(s.id);
      const totalSteps = githubSteps + myEntry.total;
      return {
        ...s,
        githubSteps,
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

    TROT_SINGERS.forEach((s) => {
      const githubSteps = Number(s.githubBaseSteps || 0);
      const myEntry = getSingerEntry(s.id);
      today += myEntry.today;
      week += myEntry.week;
      month += myEntry.month;
      total += githubSteps + myEntry.total;
    });

    return { today, week, month, total };
  }

  function renderPickerOptions() {
    starPickerListEl.innerHTML = "";
    TROT_SINGERS.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `picker-opt-btn ${s.id === state.selectedStarId ? "active" : ""}`;
      btn.textContent = s.name;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        selectStar(s.id);
        setPickerOpen(false);
      });
      starPickerListEl.appendChild(btn);
    });
  }

  function setPickerOpen(nextOpen) {
    pickerOpen = Boolean(nextOpen);
    starPickerPopoverEl.classList.toggle("hidden", !pickerOpen);
    starPickerTriggerEl.setAttribute("aria-expanded", String(pickerOpen));
    if (pickerOpen) {
      renderPickerOptions();
    }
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

    leaderStarNameEl.textContent = hasAnySteps ? leader.name : "-";
    leaderStarStepsEl.textContent = formatNumber(hasAnySteps ? leader.totalSteps : 0);

    selectDisplayTextEl.textContent = currentStar.name;
    currentStarRankTextEl.textContent = `${currentRank}위`;
    currentStarNameEl.textContent = currentStar.name;
    starTotalStepsEl.textContent = formatNumber(currentStar.totalSteps);

    myTodayStepsEl.textContent = formatNumber(selectedMyEntry.today);
    myWeekStepsEl.textContent = formatNumber(selectedMyEntry.week);
    myMonthStepsEl.textContent = formatNumber(selectedMyEntry.month);
    myTotalStepsEl.textContent = formatNumber(selectedMyEntry.total);

    fandomTodayStepsEl.textContent = formatNumber(fandom.today);
    fandomWeekStepsEl.textContent = formatNumber(fandom.week);
    fandomMonthStepsEl.textContent = formatNumber(fandom.month);
    fandomTotalStepsEl.textContent = formatNumber(fandom.total);
    allFandomStepsEl.textContent = `팬덤 총 ${formatNumber(fandom.total)}보`;

    if (pickerOpen) {
      renderPickerOptions();
    }

    rankingListEl.innerHTML = "";
    ranked.slice(0, 10).forEach((star, idx) => {
      const displayRank = hasAnySteps ? idx + 1 : 0;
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
      rankingListEl.appendChild(cell);
    });
  }

  function selectStar(starId) {
    if (!TROT_SINGERS.some((s) => s.id === starId)) return;
    state.selectedStarId = starId;
    saveState();
    renderAll();
    const star = TROT_SINGERS.find((s) => s.id === starId);
    const entry = getSingerEntry(starId);
    if (star) {
      showToast(`${star.name} · 내 걸음 ${formatNumber(entry.today)}보`);
    }
  }

  function handleDeviceMotion(event) {
    if (!isWalking) return;
    const acc = event.accelerationIncludingGravity || event.acceleration;
    if (!acc) return;

    const x = acc.x || 0;
    const y = acc.y || 0;
    const z = acc.z || 0;
    if (x !== 0 || y !== 0 || z !== 0) {
      sensorDetected = true;
    }
    const mag = Math.sqrt(x * x + y * y + z * z);

    if (prevMag !== null) {
      const delta = Math.abs(mag - prevMag);
      const now = Date.now();
      if (delta > 2.2 && now - lastStepTimestamp > 300) {
        lastStepTimestamp = now;
        addStepsToSelectedStar(1);
      }
    }
    prevMag = mag;
  }

  function stopSimulationTimer() {
    if (simTimerId) {
      clearInterval(simTimerId);
      simTimerId = null;
    }
  }

  function startPedometerSession() {
    isWalking = true;
    prevMag = null;
    sensorDetected = false;
    toggleSensorBtn.classList.add("active-walking");
    sensorBtnTextEl.textContent = "측정 중 (정지)";
    sensorStatusMsgEl.textContent = "측정 중";
    showToast("만보기 측정 시작");

    window.addEventListener("devicemotion", handleDeviceMotion);

    stopSimulationTimer();
    simTimerId = setInterval(() => {
      if (!isWalking) return;
      if (!sensorDetected) {
        addStepsToSelectedStar(2);
      }
    }, 1000);
  }

  function stopPedometerSession() {
    isWalking = false;
    window.removeEventListener("devicemotion", handleDeviceMotion);
    stopSimulationTimer();
    toggleSensorBtn.classList.remove("active-walking");
    sensorBtnTextEl.textContent = "만보기 시작";
    sensorStatusMsgEl.textContent = "일시정지";
    showToast("만보기 측정 정지");
  }

  function togglePedometer() {
    if (isWalking) {
      stopPedometerSession();
      return;
    }

    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      DeviceMotionEvent.requestPermission()
        .then(() => startPedometerSession())
        .catch(() => startPedometerSession());
      return;
    }

    startPedometerSession();
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 2000);
  }

  starPickerTriggerEl.addEventListener("click", (e) => {
    e.stopPropagation();
    setPickerOpen(!pickerOpen);
  });

  closePickerBtnEl.addEventListener("click", (e) => {
    e.stopPropagation();
    setPickerOpen(false);
  });

  document.addEventListener("click", (e) => {
    if (!pickerOpen) return;
    if (!starPickerPopoverEl.contains(e.target) && !starPickerTriggerEl.contains(e.target)) {
      setPickerOpen(false);
    }
  });

  toggleSensorBtn.addEventListener("click", (e) => {
    e.preventDefault();
    togglePedometer();
  });

  shareWalkBtn.addEventListener("click", async () => {
    const ranked = getRankedSingers();
    const fandom = getFandomTotals();
    const idx = ranked.findIndex((s) => s.id === state.selectedStarId);
    const star = idx >= 0 ? ranked[idx] : ranked[0];
    const rank = fandom.total > 0 && idx >= 0 ? idx + 1 : 0;
    const myEntry = getSingerEntry(state.selectedStarId);

    const text = [
      `TROTWORK · ${star.name} (${rank}위 · 스타 총 ${formatNumber(star.totalSteps)}보)`,
      `${star.name} 내 걸음 - 오늘 ${formatNumber(myEntry.today)} · 이번주 ${formatNumber(myEntry.week)} · 이번달 ${formatNumber(myEntry.month)} · 누적 ${formatNumber(myEntry.total)}`,
      window.location.href
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      showToast("기록이 복사되었습니다");
    } catch (_) {
      showToast("복사 미지원 환경");
    }
  });

  syncGithubBtn.addEventListener("click", async () => {
    const ranked = getRankedSingers();
    const byId = new Map(ranked.map((r) => [r.id, r.totalSteps]));
    const lines = TROT_SINGERS.map((s) => {
      const updatedTotal = Number(byId.get(s.id) || 0);
      return `  { id: "${s.id}", name: "${s.name}", githubBaseSteps: ${updatedTotal} }`;
    });
    const nextSingersFile = `const TROT_SINGERS = [
${lines.join(",
")}
];
`;

    try {
      await navigator.clipboard.writeText(nextSingersFile);
      showToast("깃허브용 singers.js 복사됨");
    } catch (_) {
      showToast("복사 미지원 환경");
    }
  });

  resetDemoBtn.addEventListener("click", () => {
    const keys = getDateKeys();
    TROT_SINGERS.forEach((s) => {
      state.byStar[s.id] = createEmptySingerEntry(keys);
    });
    saveState();
    renderAll();
    showToast("가수별 내 캐시 걸음 0 초기화");
  });

  renderAll();
})();
