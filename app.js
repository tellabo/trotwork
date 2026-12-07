(() => {
  const STORAGE_KEY = "trotwork_v1_state";

  const starInitialEl = document.getElementById("star-initial");
  const currentStarRankBadgeEl = document.getElementById("current-star-rank-badge");
  const currentStarTitleEl = document.getElementById("current-star-title");
  const currentStarNameEl = document.getElementById("current-star-name");
  const starTotalStepsEl = document.getElementById("star-total-steps");
  const myTodayStepsEl = document.getElementById("my-today-steps");
  const myWalkMetricsEl = document.getElementById("my-walk-metrics");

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

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function loadState() {
    const today = getTodayKey();
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (raw && raw.selectedStarId) {
        return {
          selectedStarId: raw.selectedStarId,
          todayDate: raw.todayDate === today ? today : today,
          todayMySteps: raw.todayDate === today ? Number(raw.todayMySteps || 0) : 0,
          myStepsByStar: raw.myStepsByStar || {}
        };
      }
    } catch (_) {}
    return {
      selectedStarId: TROT_SINGERS[0].id,
      todayDate: today,
      todayMySteps: 0,
      myStepsByStar: {}
    };
  }

  let state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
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
      const myAdded = Number(state.myStepsByStar[s.id] || 0);
      const totalSteps = s.baseSteps + myAdded;
      return {
        ...s,
        myAdded,
        totalSteps
      };
    });

    list.sort((a, b) => b.totalSteps - a.totalSteps);
    return list;
  }

  function addSteps(count) {
    if (count <= 0) return;
    const today = getTodayKey();
    if (state.todayDate !== today) {
      state.todayDate = today;
      state.todayMySteps = 0;
    }

    const starId = state.selectedStarId;
    state.myStepsByStar[starId] = Number(state.myStepsByStar[starId] || 0) + count;
    state.todayMySteps += count;
    saveState();
    renderAll();
  }

  function renderAll() {
    const ranked = getRankedSingers();
    const maxSteps = ranked.length > 0 ? ranked[0].totalSteps : 1;
    let allFandomTotal = 0;
    ranked.forEach((r) => { allFandomTotal += r.totalSteps; });

    const currentIdx = ranked.findIndex((s) => s.id === state.selectedStarId);
    const currentStar = currentIdx >= 0 ? ranked[currentIdx] : ranked[0];
    const currentRank = currentIdx >= 0 ? currentIdx + 1 : 1;

    // 상단 주인공 전광판 갱신
    starInitialEl.textContent = currentStar.name.slice(-2);
    currentStarRankBadgeEl.textContent = currentRank === 1 ? "현재 1위 · 眞" : currentRank === 2 ? "현재 2위 · 善" : currentRank === 3 ? "현재 3위 · 美" : `현재 ${currentRank}위`;
    currentStarTitleEl.textContent = currentStar.titleBadge;
    currentStarNameEl.textContent = currentStar.name;
    starTotalStepsEl.textContent = formatNumber(currentStar.totalSteps);

    myTodayStepsEl.textContent = `${formatNumber(state.todayMySteps)} 걸음`;
    const kcal = Math.round(state.todayMySteps * 0.038);
    const km = (state.todayMySteps * 0.00072).toFixed(2);
    myWalkMetricsEl.textContent = `${formatNumber(kcal)} kcal · ${km} km`;

    allFandomStepsEl.textContent = `${formatNumber(allFandomTotal)}보`;

    // TOP 3 眞·善·美 포디움 렌더링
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

    // 전체 순위표 렌더링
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
      // 보행 진동 임계치 및 최소 보폭 간격(320ms) 필터
      if (delta > 2.4 && now - lastStepTimestamp > 320) {
        lastStepTimestamp = now;
        addSteps(1);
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

    // iOS 13+ 모션 센서 권한 요청 대응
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
      sensorStatusMsgEl.textContent = "폰을 주머니나 손에 쥐고 걸으시면 자동 측정됩니다.";
    } else {
      sensorStatusMsgEl.textContent = "PC/데스크톱 환경: 자동 걷기 시뮬레이션이 작동 중입니다.";
      simTimerId = setInterval(() => {
        if (isWalking) addSteps(2);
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
      addSteps(amount);
      const star = TROT_SINGERS.find((s) => s.id === state.selectedStarId);
      showToast(`${star ? star.name : "스타"}에게 +${formatNumber(amount)}보 적립!`);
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
      `👟 오늘 내가 보탠 걸음: ${formatNumber(state.todayMySteps)}걸음`,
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
    state.todayMySteps = 0;
    state.myStepsByStar = {};
    saveState();
    renderAll();
    showToast("내가 적립한 걸음수가 초기화되었습니다.");
  });

  renderAll();
})();
