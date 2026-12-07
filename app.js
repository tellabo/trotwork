(() => {
  const STORAGE_KEY = "trotwork_v3_state";

  const headerStarChipEl = document.getElementById("header-star-chip");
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
  const stepAddBtns = document.querySelectorAll(".chip-add");

  const openStarPickerBtn = document.getElementById("open-star-picker-btn");
  const closeStarPickerBtn = document.getElementById("close-star-picker-btn");
  const starPickerPanelEl = document.getElementById("star-picker-panel");
  const starGridEl = document.getElementById("star-grid");

  const allFandomStepsEl = document.getElementById("all-fandom-steps");
  const rankingListEl = document.getElementById("ranking-list");
  const shareWalkBtn = document.getElementById("share-walk-btn");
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

  function loadState() {
    const keys = getDateKeys();
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (raw && raw.selectedStarId) {
        const myToday = raw.dayKey === keys.dayKey ? Number(raw.myToday || 0) : 0;
        const myWeek = raw.weekKey === keys.weekKey ? Number(raw.myWeek || myToday) : myToday;
        const myMonth = raw.monthKey === keys.monthKey ? Number(raw.myMonth || myWeek) : myWeek;
        const myTotal = Math.max(Number(raw.myTotal || 0), myMonth);

        const othersToday = raw.dayKey === keys.dayKey ? Number(raw.othersToday || 0) : 0;
        const othersWeek = raw.weekKey === keys.weekKey ? Number(raw.othersWeek || othersToday) : othersToday;
        const othersMonth = raw.monthKey === keys.monthKey ? Number(raw.othersMonth || othersWeek) : othersWeek;
        const othersTotal = Math.max(Number(raw.othersTotal || 0), othersMonth);

        return {
          selectedStarId: raw.selectedStarId,
          dayKey: keys.dayKey,
          weekKey: keys.weekKey,
          monthKey: keys.monthKey,
          myToday,
          myWeek,
          myMonth,
          myTotal,
          othersToday,
          othersWeek,
          othersMonth,
          othersTotal,
          myStepsByStar: raw.myStepsByStar || {},
          othersStepsByStar: raw.othersStepsByStar || {}
        };
      }
    } catch (_) {}

    return {
      selectedStarId: TROT_SINGERS[0].id,
      dayKey: keys.dayKey,
      weekKey: keys.weekKey,
      monthKey: keys.monthKey,
      myToday: 0,
      myWeek: 0,
      myMonth: 0,
      myTotal: 0,
      othersToday: 0,
      othersWeek: 0,
      othersMonth: 0,
      othersTotal: 0,
      myStepsByStar: {},
      othersStepsByStar: {}
    };
  }

  let state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function syncPeriodBoundaries() {
    const keys = getDateKeys();
    if (state.dayKey !== keys.dayKey) {
      state.dayKey = keys.dayKey;
      state.myToday = 0;
      state.othersToday = 0;
    }
    if (state.weekKey !== keys.weekKey) {
      state.weekKey = keys.weekKey;
      state.myWeek = 0;
      state.othersWeek = 0;
    }
    if (state.monthKey !== keys.monthKey) {
      state.monthKey = keys.monthKey;
      state.myMonth = 0;
      state.othersMonth = 0;
    }
  }

  let isWalking = false;
  let lastStepTimestamp = 0;
  let prevMag = null;
  let simTimerId = null;

  function formatNumber(num) {
    return Number(num || 0).toLocaleString("ko-KR");
  }

  function getRankedSingers() {
    const list = TROT_SINGERS.map((s) => {
      const baseOthers = Number(s.othersTotalSteps || 0);
      const addedOthers = Number(state.othersStepsByStar[s.id] || 0);
      const othersSteps = baseOthers + addedOthers;
      const myAdded = Number(state.myStepsByStar[s.id] || 0);
      const totalSteps = othersSteps + myAdded;
      return {
        ...s,
        othersSteps,
        myAdded,
        totalSteps
      };
    });

    list.sort((a, b) => b.totalSteps - a.totalSteps);
    return list;
  }

  function addSteps(myCount, othersCount = 0) {
    if (myCount <= 0 && othersCount <= 0) return;
    syncPeriodBoundaries();

    const starId = state.selectedStarId;

    if (myCount > 0) {
      state.myToday += myCount;
      state.myWeek += myCount;
      state.myMonth += myCount;
      state.myTotal += myCount;
      state.myStepsByStar[starId] = Number(state.myStepsByStar[starId] || 0) + myCount;
    }

    if (othersCount > 0) {
      state.othersToday += othersCount;
      state.othersWeek += othersCount;
      state.othersMonth += othersCount;
      state.othersTotal += othersCount;

      const targetOtherStar = Math.random() < 0.5
        ? starId
        : TROT_SINGERS[Math.floor(Math.random() * Math.min(10, TROT_SINGERS.length))].id;
      state.othersStepsByStar[targetOtherStar] = Number(state.othersStepsByStar[targetOtherStar] || 0) + othersCount;
    }

    saveState();
    renderAll();
  }

  function renderAll() {
    const ranked = getRankedSingers();
    const leader = ranked[0];
    const maxSteps = leader ? leader.totalSteps : 1;

    let baseFandomTotal = 0;
    ranked.forEach((r) => { baseFandomTotal += r.totalSteps; });

    const currentIdx = ranked.findIndex((s) => s.id === state.selectedStarId);
    const currentStar = currentIdx >= 0 ? ranked[currentIdx] : leader;
    const currentRank = currentIdx >= 0 ? currentIdx + 1 : 1;

    // 현재 전체 1위 배너
    leaderStarNameEl.textContent = leader.name;
    leaderStarStepsEl.textContent = `${formatNumber(leader.totalSteps)} 보`;

    // 내 응원 스타
    headerStarChipEl.textContent = currentStar.name;
    currentStarRankTextEl.textContent = `${currentRank}위`;
    currentStarNameEl.textContent = currentStar.name;
    starTotalStepsEl.textContent = formatNumber(currentStar.totalSteps);

    // 내 걸음 4단 카운터
    myTodayStepsEl.textContent = formatNumber(state.myToday);
    myWeekStepsEl.textContent = formatNumber(state.myWeek);
    myMonthStepsEl.textContent = formatNumber(state.myMonth);
    myTotalStepsEl.textContent = formatNumber(state.myTotal);

    // 팬덤 합산 4단 카운터
    fandomTodayStepsEl.textContent = formatNumber(state.myToday + state.othersToday);
    fandomWeekStepsEl.textContent = formatNumber(state.myWeek + state.othersWeek);
    fandomMonthStepsEl.textContent = formatNumber(state.myMonth + state.othersMonth);
    fandomTotalStepsEl.textContent = formatNumber(baseFandomTotal);
    allFandomStepsEl.textContent = `전체 ${formatNumber(baseFandomTotal)}보`;

    // 1~10위 클린 리스트
    rankingListEl.innerHTML = "";
    ranked.slice(0, 10).forEach((star, idx) => {
      const rank = idx + 1;
      const isSelected = star.id === state.selectedStarId;
      const pct = Math.max(10, Math.round((star.totalSteps / maxSteps) * 100));

      const row = document.createElement("div");
      row.className = `rank-row top${rank} ${isSelected ? "my-star" : ""}`;
      row.innerHTML = `
        <div class="rank-idx">${String(rank).padStart(2, "0")}</div>
        <div class="rank-center">
          <div class="rank-name-line">
            <span class="rank-name">${star.name}</span>
            ${isSelected ? '<span class="pick-dot">MY</span>' : ""}
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
        </div>
        <div class="rank-score">${formatNumber(star.totalSteps)}</div>
      `;
      row.addEventListener("click", () => selectStar(star.id));
      rankingListEl.appendChild(row);
    });

    renderStarGrid();
  }

  function renderStarGrid() {
    starGridEl.innerHTML = "";
    TROT_SINGERS.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `star-pick-item ${s.id === state.selectedStarId ? "selected" : ""}`;
      btn.textContent = s.name;
      btn.addEventListener("click", () => {
        selectStar(s.id);
        starPickerPanelEl.classList.add("hidden");
      });
      starGridEl.appendChild(btn);
    });
  }

  function selectStar(starId) {
    state.selectedStarId = starId;
    saveState();
    renderAll();
    const star = TROT_SINGERS.find((s) => s.id === starId);
    if (star) {
      showToast(`${star.name} 선택 완료`);
    }
  }

  function handleDeviceMotion(event) {
    if (!isWalking) return;
    const acc = event.accelerationIncludingGravity || event.acceleration;
    if (!acc) return;

    const x = acc.x || 0;
    const y = acc.y || 0;
    const z = acc.z || 0;
    const mag = Math.sqrt(x * x + y * y + z * z);

    if (prevMag !== null) {
      const delta = Math.abs(mag - prevMag);
      const now = Date.now();
      if (delta > 2.4 && now - lastStepTimestamp > 320) {
        lastStepTimestamp = now;
        const otherDelta = Math.random() < 0.4 ? 3 : 0;
        addSteps(1, otherDelta);
      }
    }
    prevMag = mag;
  }

  async function togglePedometer() {
    if (isWalking) {
      isWalking = false;
      window.removeEventListener("devicemotion", handleDeviceMotion);
      if (simTimerId) {
        clearInterval(simTimerId);
        simTimerId = null;
      }
      toggleSensorBtn.classList.remove("active-walking");
      sensorBtnTextEl.textContent = "만보기 측정 시작";
      sensorStatusMsgEl.textContent = "측정이 일시정지되었습니다";
      return;
    }

    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      try {
        const perm = await DeviceMotionEvent.requestPermission();
        if (perm !== "granted") {
          showToast("모션 권한 거부로 시뮬레이션 모드로 작동합니다");
        }
      } catch (_) {}
    }

    isWalking = true;
    prevMag = null;
    toggleSensorBtn.classList.add("active-walking");
    sensorBtnTextEl.textContent = "측정 중 · 터치하여 정지";

    if ("ondevicemotion" in window) {
      window.addEventListener("devicemotion", handleDeviceMotion);
      sensorStatusMsgEl.textContent = "걸음수가 실시간으로 누적됩니다";
    } else {
      sensorStatusMsgEl.textContent = "시뮬레이션 측정 작동 중";
      simTimerId = setInterval(() => {
        if (isWalking) addSteps(2, 12);
      }, 1200);
    }
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 2200);
  }

  toggleSensorBtn.addEventListener("click", togglePedometer);

  stepAddBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const amount = Number(btn.dataset.add || 0);
      addSteps(amount, Math.round(amount * 1.5));
      showToast(`+${formatNumber(amount)}보 적립`);
    });
  });

  openStarPickerBtn.addEventListener("click", () => {
    starPickerPanelEl.classList.toggle("hidden");
  });

  closeStarPickerBtn.addEventListener("click", () => {
    starPickerPanelEl.classList.add("hidden");
  });

  shareWalkBtn.addEventListener("click", async () => {
    const ranked = getRankedSingers();
    const idx = ranked.findIndex((s) => s.id === state.selectedStarId);
    const star = idx >= 0 ? ranked[idx] : ranked[0];
    const rank = idx >= 0 ? idx + 1 : 1;

    const text = [
      `TROTWORK · ${star.name} (${rank}위 · ${formatNumber(star.totalSteps)}보)`,
      `오늘 ${formatNumber(state.myToday)} · 이번주 ${formatNumber(state.myWeek)} · 이번달 ${formatNumber(state.myMonth)} · 누적 ${formatNumber(state.myTotal)}`,
      window.location.href
    ].join("
");

    try {
      await navigator.clipboard.writeText(text);
      showToast("응원 기록이 복사되었습니다");
    } catch (_) {
      showToast("복사를 지원하지 않는 환경입니다");
    }
  });

  resetDemoBtn.addEventListener("click", () => {
    state.myToday = 0;
    state.myWeek = 0;
    state.myMonth = 0;
    state.myTotal = 0;
    state.myStepsByStar = {};
    saveState();
    renderAll();
    showToast("내 걸음이 초기화되었습니다");
  });

  renderAll();
})();
