(() => {
  const STORAGE_KEY = "trotwork_v2_state";

  const starInitialEl = document.getElementById("star-initial");
  const currentStarRankBadgeEl = document.getElementById("current-star-rank-badge");
  const currentStarTitleEl = document.getElementById("current-star-title");
  const currentStarNameEl = document.getElementById("current-star-name");

  const myTodayStepsEl = document.getElementById("my-today-steps");
  const myWeekStepsEl = document.getElementById("my-week-steps");
  const myMonthStepsEl = document.getElementById("my-month-steps");
  const myTotalStepsEl = document.getElementById("my-total-steps");
  const myWalkMetricsEl = document.getElementById("my-walk-metrics");

  const starTotalStepsEl = document.getElementById("star-total-steps");
  const starOthersStepsEl = document.getElementById("star-others-steps");
  const starMyContribEl = document.getElementById("star-my-contrib");

  const fandomTodayStepsEl = document.getElementById("fandom-today-steps");
  const fandomWeekStepsEl = document.getElementById("fandom-week-steps");
  const fandomMonthStepsEl = document.getElementById("fandom-month-steps");
  const fandomTotalStepsEl = document.getElementById("fandom-total-steps");

  const toggleSensorBtn = document.getElementById("toggle-sensor-btn");
  const sensorBtnIconEl = document.getElementById("sensor-btn-icon");
  const sensorBtnTextEl = document.getElementById("sensor-btn-text");
  const sensorStatusMsgEl = document.getElementById("sensor-status-msg");
  const stepAddBtns = document.querySelectorAll(".btn-step-add");

  const openStarPickerBtn = document.getElementById("open-star-picker-btn");
  const closeStarPickerBtn = document.getElementById("close-star-picker-btn");
  const starPickerPanelEl = document.getElementById("star-picker-panel");
  const starGridEl = document.getElementById("star-grid");

  const allFandomStepsEl = document.getElementById("all-fandom-steps");
  const podiumRowEl = document.getElementById("podium-row");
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

    // 월요일 시작 기준 주간 키 (ISO-like week start date)
    const dayOfWeek = now.getDay(); // 0(일) ~ 6(토)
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

  // 내 걸음과 다른 팬들의 걸음을 함께 계속 누적 적립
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

      // 선택한 스타를 포함한 주요 팬덤에 다른 유저 걸음 누적
      const targetOtherStar = Math.random() < 0.55
        ? starId
        : TROT_SINGERS[Math.floor(Math.random() * Math.min(8, TROT_SINGERS.length))].id;
      state.othersStepsByStar[targetOtherStar] = Number(state.othersStepsByStar[targetOtherStar] || 0) + othersCount;
    }

    saveState();
    renderAll();
  }

  function renderAll() {
    const ranked = getRankedSingers();
    const maxSteps = ranked.length > 0 ? ranked[0].totalSteps : 1;

    let baseFandomTotal = 0;
    ranked.forEach((r) => { baseFandomTotal += r.totalSteps; });

    const currentIdx = ranked.findIndex((s) => s.id === state.selectedStarId);
    const currentStar = currentIdx >= 0 ? ranked[currentIdx] : ranked[0];
    const currentRank = currentIdx >= 0 ? currentIdx + 1 : 1;

    // 스타 프로필 및 전광판
    starInitialEl.textContent = currentStar.name.slice(-2);
    currentStarRankBadgeEl.textContent = currentRank === 1 ? "현재 1위 · 眞" : currentRank === 2 ? "현재 2위 · 善" : currentRank === 3 ? "현재 3위 · 美" : `현재 ${currentRank}위`;
    currentStarTitleEl.textContent = currentStar.titleBadge;
    currentStarNameEl.textContent = currentStar.name;

    // 내 걸음 4단 카운터 (오늘 / 이번주 / 이번달 / 누적)
    myTodayStepsEl.textContent = formatNumber(state.myToday);
    myWeekStepsEl.textContent = formatNumber(state.myWeek);
    myMonthStepsEl.textContent = formatNumber(state.myMonth);
    myTotalStepsEl.textContent = formatNumber(state.myTotal);

    const kcal = Math.round(state.myToday * 0.038);
    const km = (state.myToday * 0.00072).toFixed(2);
    myWalkMetricsEl.textContent = `오늘 ${formatNumber(kcal)} kcal · ${km} km`;

    // 선택 스타 전체 누적 걸음
    starTotalStepsEl.textContent = formatNumber(currentStar.totalSteps);
    starOthersStepsEl.textContent = `${formatNumber(currentStar.othersSteps)} 보`;
    starMyContribEl.textContent = `+${formatNumber(currentStar.myAdded)} 보`;

    // 전체 팬덤 4단 카운터 (오늘 / 이번주 / 이번달 / 누적)
    // 누적은 각 스타의 기존 팬덤 누적치 + 이번 세션/기간 누적분이 계속 합산됨
    const fandomToday = state.myToday + state.othersToday;
    const fandomWeek = state.myWeek + state.othersWeek;
    const fandomMonth = state.myMonth + state.othersMonth;
    const fandomTotal = baseFandomTotal;

    fandomTodayStepsEl.textContent = formatNumber(fandomToday);
    fandomWeekStepsEl.textContent = formatNumber(fandomWeek);
    fandomMonthStepsEl.textContent = formatNumber(fandomMonth);
    fandomTotalStepsEl.textContent = formatNumber(fandomTotal);
    allFandomStepsEl.textContent = `${formatNumber(fandomTotal)}보`;

    // TOP 3 眞·善·美 포디움
    const titles = [
      { cls: "jin", label: "眞 1위" },
      { cls: "sun", label: "善 2위" },
      { cls: "mi",  label: "美 3위" }
    ];
    podiumRowEl.innerHTML = "";
    ranked.slice(0, 3).forEach((star, idx) => {
      const card = document.createElement("div");
      card.className = `podium-card ${titles[idx].cls}`;
      card.innerHTML = `
        <span class="podium-crown">${titles[idx].label}</span>
        <strong class="podium-name">${star.name}</strong>
        <span class="podium-steps">${formatNumber(star.totalSteps)}보</span>
      `;
      card.addEventListener("click", () => selectStar(star.id));
      podiumRowEl.appendChild(card);
    });

    // 전체 순위표
    rankingListEl.innerHTML = "";
    ranked.forEach((star, idx) => {
      const rank = idx + 1;
      const isSelected = star.id === state.selectedStarId;
      const pct = Math.max(8, Math.round((star.totalSteps / maxSteps) * 100));

      const row = document.createElement("div");
      row.className = `rank-item ${isSelected ? "my-star" : ""}`;
      row.innerHTML = `
        <div class="rank-num">${rank}</div>
        <div class="rank-meta">
          <div class="rank-name-row">
            <span class="rank-singer-name">${star.name}</span>
            ${isSelected ? '<span class="my-pick-tag">내 응원</span>' : ""}
          </div>
          <div class="rank-bar-bg">
            <div class="rank-bar-fill" style="width: ${pct}%"></div>
          </div>
        </div>
        <div class="rank-steps-col">
          <span class="rank-steps-val">${formatNumber(star.totalSteps)}보</span>
          <span class="rank-my-contrib">내 기여 +${formatNumber(star.myAdded)}보</span>
        </div>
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
      const added = Number(state.myStepsByStar[s.id] || 0);
      btn.innerHTML = `
        <strong>${s.name}</strong>
        <span>내 응원 +${formatNumber(added)}보</span>
      `;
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
      showToast(`'${star.name}' 스타에게 걸음수가 적립됩니다!`);
    }
  }

  // 스마트폰 가속도계 기반 실제 걸음 감지 로직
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
      sensorBtnIconEl.textContent = "👟";
      sensorBtnTextEl.textContent = "만보기 측정 시작하기";
      sensorStatusMsgEl.textContent = "측정이 일시정지되었습니다.";
      return;
    }

    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      try {
        const perm = await DeviceMotionEvent.requestPermission();
        if (perm !== "granted") {
          showToast("모션 센서 권한이 거부되어 시뮬레이션 모드로 동작합니다.");
        }
      } catch (_) {}
    }

    isWalking = true;
    prevMag = null;
    toggleSensorBtn.classList.add("active-walking");
    sensorBtnIconEl.textContent = "⏸️";
    sensorBtnTextEl.textContent = "측정 중... (누르면 정지)";

    if ("ondevicemotion" in window) {
      window.addEventListener("devicemotion", handleDeviceMotion);
      sensorStatusMsgEl.textContent = "폰을 들고 걸으시면 내 걸음과 팬덤 걸음이 함께 누적됩니다.";
    } else {
      sensorStatusMsgEl.textContent = "PC/데스크톱 환경: 내 걸음과 다른 팬들 걸음이 함께 누적됩니다.";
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
    }, 2500);
  }

  toggleSensorBtn.addEventListener("click", togglePedometer);

  stepAddBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const amount = Number(btn.dataset.add || 0);
      addSteps(amount, Math.round(amount * 1.5));
      const star = TROT_SINGERS.find((s) => s.id === state.selectedStarId);
      showToast(`${star ? star.name : "스타"}에게 내 걸음 +${formatNumber(amount)}보 적립!`);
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
      `[TROTWORK 트롯워크] 오늘도 내 스타와 함께 걸었어요!`,
      `👑 응원 스타: ${star.name} (현재 ${rank}위 · 총 ${formatNumber(star.totalSteps)}보)`,
      `👟 내 걸음: 오늘 ${formatNumber(state.myToday)}보 · 이번주 ${formatNumber(state.myWeek)}보 · 이번달 ${formatNumber(state.myMonth)}보 · 누적 ${formatNumber(state.myTotal)}보`,
      window.location.href
    ].join("
");

    try {
      await navigator.clipboard.writeText(text);
      showToast("응원 기록 문구가 복사되었습니다! 카톡에 붙여넣으세요.");
    } catch (_) {
      showToast("복사 기능을 지원하지 않는 브라우저입니다.");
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
    showToast("내 걸음 기록이 초기화되었습니다.");
  });

  renderAll();
})();
