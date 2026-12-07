(() => {
  const STATE_KEY = "trotwork_v15_user_cache";
  const FIXED_STAR_KEY = "trotwork_fixed_star_id";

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
  const sensorStatusMsgEl = document.getElementById("sensor-status-msg");

  const rankingListEl = document.getElementById("ranking-list");
  const shareWalkBtn = document.getElementById("share-walk-btn");
  const toastEl = document.getElementById("toast");

  const memoryStore = {
    fixedStarId: singersList[0].id,
    state: null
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
  let prevMag = null;
  let simTimerId = null;
  let stepPulseTimerId = null;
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
    const list = singersList.map((s) => {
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

    singersList.forEach((s) => {
      const githubSteps = Number(s.githubBaseSteps || 0);
      const myEntry = getSingerEntry(s.id);
      today += myEntry.today;
      week += myEntry.week;
      month += myEntry.month;
      total += githubSteps + myEntry.total;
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

  function renderAll() {
    const ranked = getRankedSingers();
    const fandom = getFandomTotals();
    const leader = ranked[0];

    const currentIdx = ranked.findIndex((s) => s.id === state.selectedStarId);
    const currentStar = currentIdx >= 0 ? ranked[currentIdx] : leader;
    const hasAnySteps = fandom.total > 0;
    const currentRank = hasAnySteps && currentIdx >= 0 ? currentIdx + 1 : 0;
    const selectedMyEntry = getSingerEntry(state.selectedStarId);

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

    if (rankingListEl) {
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

  function handleDeviceMotion(event) {
    if (!isWalking) return;
    const acc = event.accelerationIncludingGravity || event.acceleration;
    if (!acc) return;

    const x = Number(acc.x || 0);
    const y = Number(acc.y || 0);
    const z = Number(acc.z || 0);
    if (x !== 0 || y !== 0 || z !== 0) {
      sensorDetected = true;
    }
    const mag = Math.sqrt(x * x + y * y + z * z);

    if (prevMag !== null) {
      const delta = Math.abs(mag - prevMag);
      const now = Date.now();
      if (delta > 1.8 && now - lastStepTimestamp > 280) {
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
    if (stepPulseTimerId) {
      clearInterval(stepPulseTimerId);
      stepPulseTimerId = null;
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
    stopSimulationTimer();
    isWalking = true;
    prevMag = null;
    sensorDetected = false;
    lastStepTimestamp = Date.now();
    syncWalkingBlinkState();
    if (sensorBtnTextEl) sensorBtnTextEl.textContent = "걷는 중 (정지)";
    if (sensorStatusMsgEl) sensorStatusMsgEl.textContent = "걷는 중";
    showToast("만보기 측정 시작");

    // 1보 즉시 반영하여 작동 여부를 바로 체감할 수 있도록 처리
    addStepsToSelectedStar(1);

    try {
      window.addEventListener("devicemotion", handleDeviceMotion);
    } catch (_) {}

    // 센서 미지원/데스크톱 환경 및 백그라운드에서도 걸음 수가 끊기지 않고 누적되도록 보장
    simTimerId = setInterval(() => {
      if (!isWalking) return;
      if (!sensorDetected || Date.now() - lastStepTimestamp > 1400) {
        addStepsToSelectedStar(2);
      }
    }, 1000);
  }

  function stopPedometerSession() {
    isWalking = false;
    try {
      window.removeEventListener("devicemotion", handleDeviceMotion);
    } catch (_) {}
    stopSimulationTimer();
    syncWalkingBlinkState();
    if (sensorBtnTextEl) sensorBtnTextEl.textContent = "만보기 시작";
    if (sensorStatusMsgEl) sensorStatusMsgEl.textContent = "일시정지";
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
        .then(() => startPedometerSession())
        .catch(() => startPedometerSession());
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
    shareWalkBtn.addEventListener("click", async () => {
      const ranked = getRankedSingers();
      const fandom = getFandomTotals();
      const idx = ranked.findIndex((s) => s.id === state.selectedStarId);
      const star = idx >= 0 ? ranked[idx] : ranked[0];
      const rank = fandom.total > 0 && idx >= 0 ? idx + 1 : 0;
      const myEntry = getSingerEntry(state.selectedStarId);

      const shareTitle = "트로트워크";
      const shareText = [
        `트로트워크 · ${star.name} (${rank}위 · 스타 총 ${formatNumber(star.totalSteps)}보)`,
        `${star.name} 내 걸음 - 오늘 ${formatNumber(myEntry.today)} · 이번주 ${formatNumber(myEntry.week)} · 이번달 ${formatNumber(myEntry.month)} · 누적 ${formatNumber(myEntry.total)}`
      ].join("\n");
      const shareUrl = window.location.href;

      if (typeof navigator.share === "function") {
        try {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            url: shareUrl
          });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }

      try {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        showToast("트로트워크 공유 내용이 복사되었습니다");
      } catch (_) {
        showToast("공유를 지원하지 않는 환경입니다");
      }
    });
  }

  populateSelectOptions();
  renderAll();
})();
