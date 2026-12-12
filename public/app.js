(() => {
  const BACKEND_URL = window.WHISPER_CONFIG.getBackendUrl();
  const ICE_SERVERS = window.WHISPER_CONFIG.ICE_SERVERS;

  const socket = io(BACKEND_URL, {
    transports: ['websocket', 'polling'],
  });

  const $ = (id) => document.getElementById(id);

  const PROFILE_KEY = 'whisper_atelier_profile_v3';
  const SAVED_VAULTS_KEY = 'whisper_atelier_vaults_v3';

  // Water & Boat Transition Overlay
  const waterTransition = $('waterTransition');
  const wtLabel = $('wtLabel');

  // Profile Modal
  const profileModal = $('profileModal');
  const profileHeading = $('profileHeading');
  const avatarGrid = $('avatarGrid');
  const profileNameInput = $('profileNameInput');
  const profileVibeSelect = $('profileVibeSelect');
  const saveProfileBtn = $('saveProfileBtn');

  // App Shell & Pages
  const appShell = $('appShell');
  const brandHomeBtn = $('brandHomeBtn');
  const topProfileBtn = $('topProfileBtn');
  const mobileProfileNav = $('mobileProfileNav');
  const topAvatar = $('topAvatar');
  const topName = $('topName');
  const dashUserName = $('dashUserName');
  const navVaultCount = $('navVaultCount');

  const pages = {
    dashboard: $('pageDashboard'),
    roomCouple: $('pageRoomCouple'),
    roomTimer: $('pageRoomTimer'),
    roomRandom: $('pageRoomRandom'),
    vaults: $('pageVaults'),
  };

  // Live Stats Elements
  const topOnlineCount = $('topOnlineCount');
  const kpiOnline = $('kpiOnline');
  const kpiRooms = $('kpiRooms');
  const kpiVaults = $('kpiVaults');
  const kpiQueue = $('kpiQueue');
  const liveCoupleCount = $('liveCoupleCount');
  const liveTimerCount = $('liveTimerCount');
  const liveRandomQueue = $('liveRandomQueue');
  const randomPageOnline = $('randomPageOnline');
  const randomPageQueue = $('randomPageQueue');
  const savedVaultsList = $('savedVaultsList');

  // Room Controls
  const createCoupleBtn = $('createCoupleBtn');
  const coupleJoinCode = $('coupleJoinCode');
  const joinCoupleBtn = $('joinCoupleBtn');

  const permTitleInput = $('permTitleInput');
  const permCreatePin = $('permCreatePin');
  const createPermBtn = $('createPermBtn');
  const permJoinCode = $('permJoinCode');
  const permJoinPin = $('permJoinPin');
  const joinPermBtn = $('joinPermBtn');

  const timerPresets = $('timerPresets');
  const timerCustomMin = $('timerCustomMin');
  const timerCreatePass = $('timerCreatePass');
  const timerNoSsToggle = $('timerNoSsToggle');
  const createTimerBtn = $('createTimerBtn');
  const timerJoinCode = $('timerJoinCode');
  const timerJoinPass = $('timerJoinPass');
  const joinTimerBtn = $('joinTimerBtn');

  const otCreatePass = $('otCreatePass');
  const createOneTimeBtn = $('createOneTimeBtn');
  const otJoinCode = $('otJoinCode');
  const otJoinPass = $('otJoinPass');
  const joinOneTimeBtn = $('joinOneTimeBtn');

  const findRandomBtn = $('findRandomBtn');
  const searchingOverlay = $('searchingOverlay');
  const cancelSearchBtn = $('cancelSearchBtn');

  // Chat View Elements
  const chatView = $('chatView');
  const noSsWatermark = $('noSsWatermark');
  const privacyCurtain = $('privacyCurtain');
  const resumeShieldBtn = $('resumeShieldBtn');
  const leaveChatBtn = $('leaveChatBtn');
  const partnerAvatar = $('partnerAvatar');
  const partnerNameEl = $('partnerName');
  const modeBadge = $('modeBadge');
  const roomCodeChip = $('roomCodeChip');
  const partnerStatusEl = $('partnerStatus');

  const timerCountdownWrap = $('timerCountdownWrap');
  const timerCountdownText = $('timerCountdownText');
  const extendTimerBtn = $('extendTimerBtn');

  const audioCallBtn = $('audioCallBtn');
  const videoCallBtn = $('videoCallBtn');
  const burnRoomBtn = $('burnRoomBtn');
  const exportChatBtn = $('exportChatBtn');
  const clearVaultBtn = $('clearVaultBtn');
  const nextRandomBtn = $('nextRandomBtn');

  const roomInfoBanner = $('roomInfoBanner');
  const bannerTitle = $('bannerTitle');
  const bannerSub = $('bannerSub');
  const bannerCode = $('bannerCode');
  const copyRoomInviteBtn = $('copyRoomInviteBtn');

  const messagesList = $('messagesList');
  const typingIndicator = $('typingIndicator');
  const messageInput = $('messageInput');
  const sendMsgBtn = $('sendMsgBtn');
  const imageInput = $('imageInput');
  const viewOnceBtn = $('viewOnceBtn');
  const normalImgBtn = $('normalImgBtn');
  const voiceRecordBtn = $('voiceRecordBtn');
  const recordingBar = $('recordingBar');
  const chatInputBar = $('chatInputBar');
  const recTimerEl = $('recTimer');
  const cancelRecBtn = $('cancelRecBtn');
  const sendRecBtn = $('sendRecBtn');

  const viewOnceModal = $('viewOnceModal');
  const viewOnceImg = $('viewOnceImg');
  const closeViewOnceBtn = $('closeViewOnceBtn');

  const incomingCallModal = $('incomingCallModal');
  const incomingCallerAvatar = $('incomingCallerAvatar');
  const incomingCallTitle = $('incomingCallTitle');
  const incomingCallerName = $('incomingCallerName');
  const acceptCallBtn = $('acceptCallBtn');
  const rejectCallBtn = $('rejectCallBtn');

  const activeCallOverlay = $('activeCallOverlay');
  const remoteVideo = $('remoteVideo');
  const localVideo = $('localVideo');
  const audioCallVisual = $('audioCallVisual');
  const audioCallAvatar = $('audioCallAvatar');
  const audioCallPartner = $('audioCallPartner');
  const callStatusText = $('callStatusText');
  const callTimerEl = $('callTimer');
  const toggleMicBtn = $('toggleMicBtn');
  const toggleCamBtn = $('toggleCamBtn');
  const endCallBtn = $('endCallBtn');

  // ==================== APP STATE ====================
  let myProfile = null;
  let selectedAvatar = '⛵';
  let activePageKey = 'dashboard';

  let currentRoomId = null;
  let currentRoomType = null; // 'couple' | 'permanent' | 'timer' | 'onetime' | 'random'
  let currentRoomTitle = '';
  let currentRoomPass = '';
  let currentNoSs = false;
  let partnerConnected = false;
  let partnerInfo = { name: 'Partner', avatar: '⛵' };

  // Timer Room State
  let roomExpiresAt = null;
  let roomTimerInterval = null;

  let pendingImageMode = 'view-once';
  let typingTimeout = null;
  let chatTranscript = [];
  const viewOnceStore = new Map();

  // Voice Note State
  let mediaRecorder = null;
  let audioChunks = [];
  let recInterval = null;
  let recSeconds = 0;

  // WebRTC Call State
  let peerConnection = null;
  let localStream = null;
  let currentCallType = null;
  let incomingCallType = null;
  let callTimerInterval = null;
  let callSeconds = 0;
  let isMicMuted = false;
  let isCamOff = false;
  let ringtoneInterval = null;

  let lastSsAlertTime = 0;

  // ==================== HELPERS ====================
  let toastTimer = null;
  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 3000);
  }

  function formatTime(ts) {
    return new Date(ts || Date.now()).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatDuration(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function scrollToBottom() {
    messagesList.scrollTop = messagesList.scrollHeight;
  }

  function addSystemMessage(text, isAlert = false) {
    const div = document.createElement('div');
    div.className = `sys-msg ${isAlert ? 'alert' : ''}`;
    div.textContent = text;
    messagesList.appendChild(div);
    scrollToBottom();
  }

  // ==================== WATER & BOAT PAGE TRANSITION ====================
  function navigateWithWaterTransition(pageKey, labelText = 'Gliding across the mist...') {
    if (!pages[pageKey]) return;
    wtLabel.textContent = labelText;
    waterTransition.classList.add('active');

    setTimeout(() => {
      activePageKey = pageKey;
      Object.entries(pages).forEach(([key, el]) => {
        el.classList.toggle('hidden', key !== pageKey);
      });

      // Update Desktop & Mobile Nav active states
      document.querySelectorAll('.d-nav-btn, .m-nav-item[data-page]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.page === pageKey);
      });

      if (pageKey === 'vaults') renderSavedVaults();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, 220);

    setTimeout(() => {
      waterTransition.classList.remove('active');
    }, 520);
  }

  // ==================== PROFILE ONBOARDING ====================
  function loadProfile() {
    try {
      const saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
      if (saved && saved.name) {
        myProfile = saved;
        return true;
      }
    } catch {}
    return false;
  }

  function syncProfileUI() {
    if (!myProfile) return;
    topAvatar.textContent = myProfile.avatar;
    topName.textContent = myProfile.name;
    dashUserName.textContent = myProfile.name;
    socket.emit('register-profile', myProfile);
  }

  function openProfileModal(isEdit = false) {
    profileHeading.textContent = isEdit ? 'Edit Your Profile' : 'Create Your Profile';
    saveProfileBtn.querySelector('span').textContent = isEdit ? 'Save Profile' : 'Enter Dashboard';
    if (myProfile) {
      profileNameInput.value = myProfile.name;
      profileVibeSelect.value = myProfile.vibe;
      selectedAvatar = myProfile.avatar;
    }
    document.querySelectorAll('.av-btn').forEach((b) => {
      b.classList.toggle('selected', b.dataset.avatar === selectedAvatar);
    });
    profileModal.classList.remove('hidden');
    setTimeout(() => profileNameInput.focus(), 60);
  }

  avatarGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.av-btn');
    if (!btn) return;
    selectedAvatar = btn.dataset.avatar;
    document.querySelectorAll('.av-btn').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
  });

  saveProfileBtn.addEventListener('click', () => {
    const name = profileNameInput.value.trim();
    if (name.length < 2) {
      showToast('Please enter a display name (at least 2 chars).');
      return;
    }
    myProfile = {
      name: name.slice(0, 24),
      avatar: selectedAvatar,
      vibe: profileVibeSelect.value,
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(myProfile));
    profileModal.classList.add('hidden');
    appShell.classList.remove('hidden');
    syncProfileUI();
    showToast(`Welcome aboard, ${myProfile.name} ⛵`);
    checkInviteUrlParams();
  });

  profileNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveProfileBtn.click();
  });

  topProfileBtn.addEventListener('click', () => openProfileModal(true));
  mobileProfileNav.addEventListener('click', () => openProfileModal(true));

  // ==================== NAVIGATION & CARD TAPS ====================
  const pageLabels = {
    dashboard: 'Returning to Dashboard...',
    roomCouple: 'Opening Couple & Vault Suite...',
    roomTimer: 'Opening Timer & No-SS Room...',
    roomRandom: 'Opening Random Match...',
    vaults: 'Loading Saved Vaults...',
  };

  document.querySelectorAll('.showcase-card[data-open-page]').forEach((card) => {
    const go = () => {
      const target = card.dataset.openPage;
      navigateWithWaterTransition(target, pageLabels[target]);
    };
    card.addEventListener('click', go);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go();
      }
    });
  });

  document.querySelectorAll('[data-back-dash]').forEach((btn) => {
    btn.addEventListener('click', () => navigateWithWaterTransition('dashboard', pageLabels.dashboard));
  });

  brandHomeBtn.addEventListener('click', () => {
    if (activePageKey !== 'dashboard') {
      navigateWithWaterTransition('dashboard', pageLabels.dashboard);
    }
  });

  document.querySelectorAll('.d-nav-btn[data-page], .m-nav-item[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.page;
      if (target !== activePageKey) {
        navigateWithWaterTransition(target, pageLabels[target]);
      }
    });
  });

  // Segmented Sub-Page Tabs
  document.querySelectorAll('.segment-tabs').forEach((group) => {
    const parent = group.parentElement;
    group.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        group.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const targetId = btn.dataset.tab;
        parent.querySelectorAll('.tab-panel').forEach((panel) => {
          panel.classList.toggle('hidden', panel.id !== targetId);
        });
      });
    });
  });

  // Timer Preset Chips
  timerPresets.addEventListener('click', (e) => {
    const chip = e.target.closest('.preset-chip');
    if (!chip) return;
    timerPresets.querySelectorAll('.preset-chip').forEach((c) => c.classList.remove('selected'));
    chip.classList.add('selected');
    timerCustomMin.value = chip.dataset.min;
  });

  timerCustomMin.addEventListener('input', () => {
    const val = timerCustomMin.value;
    timerPresets.querySelectorAll('.preset-chip').forEach((c) => {
      c.classList.toggle('selected', c.dataset.min === val);
    });
  });

  // ==================== SAVED VAULTS (LOCAL BOOKMARKS) ====================
  function getSavedVaults() {
    try {
      return JSON.parse(localStorage.getItem(SAVED_VAULTS_KEY)) || [];
    } catch {
      return [];
    }
  }

  function rememberVault(roomId, title, pin) {
    let list = getSavedVaults().filter((v) => v.roomId !== roomId);
    list.unshift({ roomId, title, pin, updatedAt: Date.now() });
    list = list.slice(0, 12);
    localStorage.setItem(SAVED_VAULTS_KEY, JSON.stringify(list));
    renderSavedVaults();
  }

  function removeSavedVault(roomId) {
    const list = getSavedVaults().filter((v) => v.roomId !== roomId);
    localStorage.setItem(SAVED_VAULTS_KEY, JSON.stringify(list));
    renderSavedVaults();
  }

  function renderSavedVaults() {
    const list = getSavedVaults();
    navVaultCount.textContent = list.length;
    savedVaultsList.innerHTML = '';

    if (list.length === 0) {
      savedVaultsList.innerHTML = `
        <div class="empty-vaults">
          <h3>No Saved Vaults Yet 💎</h3>
          <p>Create or unlock a Permanent Couple Vault and it will appear here for 1-tap access.</p>
        </div>
      `;
      return;
    }

    list.forEach((v) => {
      const card = document.createElement('div');
      card.className = 'vault-item-card';
      card.innerHTML = `
        <div class="vi-top">
          <span class="vi-code">${v.roomId}</span>
          <button class="vi-del" title="Remove bookmark">✕</button>
        </div>
        <h3>${v.title}</h3>
        <small class="muted-text">PIN saved on this device</small>
        <button class="btn btn-teal btn-full vi-open">Open Vault →</button>
      `;
      card.querySelector('.vi-del').addEventListener('click', () => removeSavedVault(v.roomId));
      card.querySelector('.vi-open').addEventListener('click', () => {
        socket.emit('join-permanent-room', { roomId: v.roomId, pin: v.pin, profile: myProfile });
      });
      savedVaultsList.appendChild(card);
    });
  }

  // ==================== ANTI-SCREENSHOT SHIELD ====================
  function buildWatermark() {
    noSsWatermark.innerHTML = '';
    const txt = `NO SS • ${(myProfile?.name || 'USER').toUpperCase()} • WHISPERSELLING.XYZ`;
    for (let i = 0; i < 16; i++) {
      const span = document.createElement('span');
      span.textContent = txt;
      noSsWatermark.appendChild(span);
    }
  }

  function triggerSsProtection(reason) {
    if (!currentNoSs || chatView.classList.contains('hidden')) return;
    privacyCurtain.classList.remove('hidden');

    const now = Date.now();
    if (partnerConnected && now - lastSsAlertTime > 4000) {
      lastSsAlertTime = now;
      socket.emit('ss-alert', { reason });
    }
  }

  function setNoSsActive(enable) {
    currentNoSs = Boolean(enable);
    chatView.classList.toggle('noss-active', currentNoSs);
    noSsWatermark.classList.toggle('hidden', !currentNoSs);
    privacyCurtain.classList.add('hidden');
    if (currentNoSs) buildWatermark();
  }

  window.addEventListener('keydown', (e) => {
    if (!currentNoSs || chatView.classList.contains('hidden')) return;
    const key = e.key.toLowerCase();
    const blocked =
      e.key === 'PrintScreen' ||
      (e.metaKey && e.shiftKey && ['3', '4', '5', 's'].includes(key)) ||
      (e.ctrlKey && e.shiftKey && key === 's') ||
      (e.ctrlKey && ['p', 's'].includes(key));
    if (blocked) {
      e.preventDefault();
      try {
        navigator.clipboard.writeText('Screenshots are protected on whisperselling.xyz');
      } catch {}
      triggerSsProtection('pressed a screenshot shortcut');
      showToast('🛡️ Anti-Screenshot Shield triggered!');
    }
  });

  window.addEventListener('keyup', (e) => {
    if (currentNoSs && e.key === 'PrintScreen') triggerSsProtection('pressed PrintScreen');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && currentNoSs && !chatView.classList.contains('hidden')) {
      triggerSsProtection('switched tabs or apps');
    }
  });

  window.addEventListener('blur', () => {
    if (currentNoSs && !chatView.classList.contains('hidden')) {
      triggerSsProtection('unfocused the chat window');
    }
  });

  chatView.addEventListener('contextmenu', (e) => {
    if (currentNoSs) {
      e.preventDefault();
      showToast('🛡️ Right-click disabled in No-SS mode.');
    }
  });

  resumeShieldBtn.addEventListener('click', () => privacyCurtain.classList.add('hidden'));

  // ==================== TIMER ROOM LIVE CLOCK ====================
  function stopRoomCountdown() {
    clearInterval(roomTimerInterval);
    roomTimerInterval = null;
    roomExpiresAt = null;
    timerCountdownWrap.classList.add('hidden');
    timerCountdownWrap.classList.remove('urgent');
  }

  function startRoomCountdown(expiresAt) {
    stopRoomCountdown();
    if (!expiresAt) return;
    roomExpiresAt = expiresAt;
    timerCountdownWrap.classList.remove('hidden');

    const tick = () => {
      const remainingMs = Math.max(0, roomExpiresAt - Date.now());
      const totalSec = Math.ceil(remainingMs / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      timerCountdownText.textContent = `⏳ ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      timerCountdownWrap.classList.toggle('urgent', totalSec <= 60);

      if (totalSec === 60) {
        showToast('⏳ 1 minute left before this Timer Room vanishes!');
      }
      if (remainingMs <= 0) {
        clearInterval(roomTimerInterval);
      }
    };

    tick();
    roomTimerInterval = setInterval(tick, 1000);
  }

  extendTimerBtn.addEventListener('click', () => {
    if (currentRoomType !== 'timer') return;
    socket.emit('extend-timer', { extraMinutes: 5 });
  });

  // ==================== CHAT ROOM LIFECYCLE ====================
  function setPartnerUI(connected, partner) {
    partnerConnected = connected;
    audioCallBtn.disabled = !connected;
    videoCallBtn.disabled = !connected;

    if (connected && partner) {
      partnerInfo = partner;
      partnerNameEl.textContent = partner.name || 'Partner';
      partnerAvatar.textContent = partner.avatar || '⛵';
      partnerStatusEl.textContent =
        currentRoomType === 'permanent'
          ? 'Online • Auto-Saving 💾'
          : currentRoomType === 'timer'
          ? `Online • Timer Active${currentNoSs ? ' + No-SS 🛡️' : ''}`
          : currentRoomType === 'onetime'
          ? 'Online • No-SS Vanish 🛡️'
          : 'Online • Connected';
      partnerStatusEl.style.color = '#059669';
      roomInfoBanner.classList.add('hidden');
    } else {
      partnerNameEl.textContent =
        currentRoomType === 'permanent'
          ? currentRoomTitle
          : currentRoomType === 'random'
          ? 'Stranger Disconnected'
          : 'Waiting for partner...';
      partnerAvatar.textContent =
        currentRoomType === 'permanent'
          ? '💎'
          : currentRoomType === 'timer'
          ? '⏳'
          : currentRoomType === 'onetime'
          ? '🛡️'
          : '💕';
      partnerStatusEl.textContent =
        currentRoomType === 'permanent'
          ? 'Partner offline • Leave saved messages anytime 💾'
          : currentRoomType === 'random'
          ? 'Tap Next to meet someone new'
          : 'Share invite code to connect';
      partnerStatusEl.style.color = '#64748b';
    }
  }

  function enterChatRoom({ roomId, type, title, passcode, noSs, expiresAt, partner, history }) {
    currentRoomId = roomId;
    currentRoomType = type;
    currentRoomTitle = title || 'Whisper Room';
    currentRoomPass = passcode || '';
    chatTranscript = [];
    messagesList.innerHTML = '';
    viewOnceStore.clear();
    typingIndicator.classList.add('hidden');

    appShell.classList.add('hidden');
    searchingOverlay.classList.add('hidden');
    chatView.classList.remove('hidden');

    modeBadge.className = `chat-mode-chip ${type}`;
    modeBadge.textContent =
      type === 'timer'
        ? '⏳ Timer'
        : type === 'onetime'
        ? '🛡️ 1-Time No-SS'
        : type === 'permanent'
        ? '💎 Forever Vault'
        : type === 'couple'
        ? '💕 Couple'
        : '⚡ Random';

    burnRoomBtn.classList.toggle('hidden', type !== 'onetime' && type !== 'timer');
    exportChatBtn.classList.toggle('hidden', type !== 'permanent');
    clearVaultBtn.classList.toggle('hidden', type !== 'permanent');
    nextRandomBtn.classList.toggle('hidden', type !== 'random');

    setNoSsActive(Boolean(noSs) || type === 'onetime');

    if (type === 'timer' && expiresAt) {
      startRoomCountdown(expiresAt);
    } else {
      stopRoomCountdown();
    }

    if (type !== 'random') {
      roomCodeChip.textContent = roomId;
      roomCodeChip.classList.remove('hidden');
      bannerCode.textContent = roomId;
    } else {
      roomCodeChip.classList.add('hidden');
      roomInfoBanner.classList.add('hidden');
    }

    if (!partner && type !== 'random') {
      if (type === 'timer') {
        bannerTitle.textContent = '⏳ Countdown Timer Room Live';
        bannerSub.textContent = currentRoomPass
          ? `Share Code + Passcode (${currentRoomPass}). Vanishes automatically at 00:00.`
          : 'Share invite link or code. Vanishes automatically at 00:00.';
      } else if (type === 'onetime') {
        bannerTitle.textContent = '🛡️ 1-Time No-SS Room Locked';
        bannerSub.textContent = `Share Code + Passcode (${currentRoomPass}). Self-destructs on exit.`;
      } else if (type === 'permanent') {
        bannerTitle.textContent = `💎 ${currentRoomTitle} — Saved Vault`;
        bannerSub.textContent = 'Share Vault Code + Secret PIN. Full history stays saved.';
      } else {
        bannerTitle.textContent = '💕 Private Couple Room Ready';
        bannerSub.textContent = 'Copy invite link or share the room code with your partner.';
      }
      roomInfoBanner.classList.remove('hidden');
    } else {
      roomInfoBanner.classList.add('hidden');
    }

    setPartnerUI(Boolean(partner), partner);

    if (type === 'permanent' && Array.isArray(history) && history.length > 0) {
      addSystemMessage(`💎 Loaded ${history.length} saved messages from your Forever Vault.`);
      history.forEach((m) => renderMessage(m, m.senderName === myProfile?.name));
    }
  }

  function exitToDashboard() {
    endCall(false);
    cancelRecording();
    stopRoomCountdown();
    setNoSsActive(false);
    currentRoomId = null;
    currentRoomType = null;
    partnerConnected = false;

    chatView.classList.add('hidden');
    searchingOverlay.classList.add('hidden');
    appShell.classList.remove('hidden');
    navigateWithWaterTransition('dashboard', 'Returning to Dashboard...');
    if (window.location.search.includes('room=')) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  function copyRoomInvite() {
    if (!currentRoomId) return;
    const base = `${window.location.origin}/?room=${currentRoomId}&mode=${currentRoomType}`;
    let text = base;
    if ((currentRoomType === 'onetime' || currentRoomType === 'timer') && currentRoomPass) {
      text = `Join my Whisper Room on whisperselling.xyz\nLink: ${base}\nCode: ${currentRoomId}\nPasscode: ${currentRoomPass}`;
    } else if (currentRoomType === 'permanent') {
      text = `Join our Permanent Couple Vault (${currentRoomTitle})!\nLink: ${base}\nVault Code: ${currentRoomId}`;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => showToast('Invite copied to clipboard! 📋'))
      .catch(() => showToast(`Room Code: ${currentRoomId}`));
  }

  copyRoomInviteBtn.addEventListener('click', copyRoomInvite);
  roomCodeChip.addEventListener('click', copyRoomInvite);

  // ==================== SOCKET LISTENERS ====================
  socket.on('connect', () => {
    if (myProfile) socket.emit('register-profile', myProfile);
  });

  socket.on('dashboard-stats', (stats) => {
    topOnlineCount.textContent = stats.online;
    kpiOnline.textContent = stats.online;
    kpiRooms.textContent = stats.activeRooms;
    kpiVaults.textContent = stats.totalSavedVaults;
    kpiQueue.textContent = stats.randomWaiting;
    liveCoupleCount.textContent = stats.coupleSuiteCount;
    liveTimerCount.textContent = stats.timerVanishCount;
    liveRandomQueue.textContent = stats.randomWaiting;
    randomPageOnline.textContent = stats.online;
    randomPageQueue.textContent = stats.randomWaiting;
  });

  socket.on('room-created', (data) => {
    if (data.type === 'permanent') {
      rememberVault(data.roomId, data.title, permCreatePin.value.trim());
    }
    enterChatRoom(data);
    if (data.type === 'timer') {
      addSystemMessage(`⏳ Timer Room started (${data.durationMin} min). Auto-vanishes at 00:00!`);
    } else if (data.type === 'onetime') {
      addSystemMessage('🛡️ One-Time No-SS Room active. Anti-SS Shield & watermark enabled.');
    } else if (data.type === 'permanent') {
      addSystemMessage('💎 Permanent Vault ready! Messages auto-save safely.');
    } else {
      addSystemMessage(`💕 Couple Room ${data.roomId} created. Waiting for your partner...`);
    }
  });

  socket.on('room-joined', (data) => {
    if (data.type === 'permanent') {
      const pinUsed = permJoinPin.value.trim() || (getSavedVaults().find((v) => v.roomId === data.roomId)?.pin || '');
      if (pinUsed) rememberVault(data.roomId, data.title, pinUsed);
    }
    enterChatRoom(data);
    if (data.type === 'timer') {
      addSystemMessage('⏳ Joined live Timer Room! Clock is ticking.');
    } else if (data.type === 'onetime') {
      addSystemMessage('🛡️ Joined 1-Time No-SS Room. Room is now locked & self-destructs on exit.');
    } else if (data.type === 'permanent') {
      addSystemMessage(data.partner ? `💎 Vault unlocked with ${data.partner.name}.` : '💎 Vault unlocked! History loaded.');
    } else {
      addSystemMessage(`💕 Connected with ${data.partner?.name || 'Partner'}!`);
    }
  });

  socket.on('partner-joined', ({ partner }) => {
    setPartnerUI(true, partner);
    addSystemMessage(`${partner.avatar || '⛵'} ${partner.name} joined the room!`);
    showToast(`${partner.name} joined!`);
  });

  socket.on('partner-left', ({ roomType }) => {
    endCall(false);
    setPartnerUI(false);
    typingIndicator.classList.add('hidden');
    if (roomType === 'permanent') {
      addSystemMessage('Partner went offline. Your saved Vault messages remain safe 💎');
    } else if (roomType === 'random') {
      addSystemMessage('Stranger disconnected. Tap "Next ⏭" to match again.');
    } else {
      roomInfoBanner.classList.remove('hidden');
      addSystemMessage('Partner left the room.');
    }
  });

  socket.on('timer-extended', ({ expiresAt, addedMinutes, by }) => {
    startRoomCountdown(expiresAt);
    addSystemMessage(`⏳ ${by} extended the Timer Room by +${addedMinutes} minutes!`);
    showToast(`⏳ +${addedMinutes} min added!`);
  });

  socket.on('timer-expired', ({ message }) => {
    showToast(message);
    exitToDashboard();
  });

  socket.on('room-burned', ({ message }) => {
    showToast(message);
    exitToDashboard();
  });

  socket.on('ss-alert', ({ user, reason }) => {
    addSystemMessage(`🚨 ANTI-SS ALERT: ${user} ${reason}!`, true);
    showToast(`🚨 ${user} ${reason}!`);
  });

  socket.on('permanent-history-cleared', ({ by }) => {
    messagesList.innerHTML = '';
    chatTranscript = [];
    addSystemMessage(`🗑️ Saved Vault history cleared by ${by}.`);
  });

  socket.on('room-error', ({ message }) => showToast(message));
  socket.on('waiting-random', () => searchingOverlay.classList.remove('hidden'));

  socket.on('random-matched', (data) => {
    enterChatRoom(data);
    addSystemMessage(`⚡ Matched with ${data.partner.avatar || '⛵'} ${data.partner.name}!`);
    showToast(`Matched with ${data.partner.name}!`);
  });

  socket.on('chat-message', (msg) => renderMessage(msg, false));

  socket.on('view-once-opened', ({ msgId }) => {
    const card = document.querySelector(`[data-vo-id="${msgId}"]`);
    if (card) {
      card.classList.add('opened');
      card.querySelector('.vo-meta strong').textContent = 'Opened';
      card.querySelector('.vo-meta small').textContent = 'Photo vanished';
    }
  });

  socket.on('typing', ({ isTyping }) => typingIndicator.classList.toggle('hidden', !isTyping));

  // ==================== ROOM ACTION HANDLERS ====================
  createCoupleBtn.addEventListener('click', () => socket.emit('create-couple-room', { profile: myProfile }));
  joinCoupleBtn.addEventListener('click', () => {
    const code = coupleJoinCode.value.trim().toUpperCase();
    if (!code) return showToast('Enter Couple Room code.');
    socket.emit('join-couple-room', { roomId: code, profile: myProfile });
  });

  createPermBtn.addEventListener('click', () => {
    const title = permTitleInput.value.trim() || 'Our Forever Vault';
    const pin = permCreatePin.value.trim();
    if (pin.length < 4) return showToast('Secret PIN must be at least 4 characters.');
    socket.emit('create-permanent-room', { title, pin, profile: myProfile });
  });
  joinPermBtn.addEventListener('click', () => {
    const roomId = permJoinCode.value.trim().toUpperCase();
    const pin = permJoinPin.value.trim();
    if (!roomId || !pin) return showToast('Enter both Vault Code and PIN.');
    socket.emit('join-permanent-room', { roomId, pin, profile: myProfile });
  });

  createTimerBtn.addEventListener('click', () => {
    const minutes = parseInt(timerCustomMin.value, 10) || 15;
    const passcode = timerCreatePass.value.trim();
    const noSs = timerNoSsToggle.checked;
    socket.emit('create-timer-room', { minutes, passcode, noSs, profile: myProfile });
  });
  joinTimerBtn.addEventListener('click', () => {
    const roomId = timerJoinCode.value.trim().toUpperCase();
    const passcode = timerJoinPass.value.trim();
    if (!roomId) return showToast('Enter Timer Room code.');
    socket.emit('join-timer-room', { roomId, passcode, profile: myProfile });
  });

  createOneTimeBtn.addEventListener('click', () => {
    const passcode = otCreatePass.value.trim();
    if (passcode.length < 3) return showToast('Set a secret passcode (min 3 chars).');
    socket.emit('create-onetime-room', { passcode, profile: myProfile });
  });
  joinOneTimeBtn.addEventListener('click', () => {
    const roomId = otJoinCode.value.trim().toUpperCase();
    const passcode = otJoinPass.value.trim();
    if (!roomId || !passcode) return showToast('Enter both Room Code and Passcode.');
    socket.emit('join-onetime-room', { roomId, passcode, profile: myProfile });
  });

  findRandomBtn.addEventListener('click', () => socket.emit('find-random', { profile: myProfile }));
  cancelSearchBtn.addEventListener('click', () => {
    socket.emit('cancel-random');
    searchingOverlay.classList.add('hidden');
  });

  leaveChatBtn.addEventListener('click', () => {
    socket.emit('leave-room');
    exitToDashboard();
  });

  burnRoomBtn.addEventListener('click', () => {
    socket.emit('burn-room');
    showToast('🔥 Room burned permanently.');
    exitToDashboard();
  });

  clearVaultBtn.addEventListener('click', () => {
    if (confirm('Clear all saved chat messages in this Permanent Vault?')) {
      socket.emit('clear-permanent-history');
    }
  });

  exportChatBtn.addEventListener('click', () => {
    if (chatTranscript.length === 0) return showToast('No text messages to export yet.');
    const content = [
      `Whisper Atelier — Permanent Couple Vault Backup`,
      `Vault: ${currentRoomTitle} (${currentRoomId})`,
      `Exported: ${new Date().toLocaleString()}`,
      `--------------------------------------------------`,
      ...chatTranscript,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `whisper-vault-${currentRoomId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('💾 Chat backup downloaded!');
  });

  nextRandomBtn.addEventListener('click', () => {
    endCall(true);
    socket.emit('leave-room');
    socket.emit('find-random', { profile: myProfile });
  });

  // ==================== MESSAGING & MEDIA ====================
  function renderMessage(msg, isMe) {
    if (msg.type === 'text') {
      chatTranscript.push(`[${formatTime(msg.timestamp)}] ${isMe ? myProfile.name : (msg.senderName || partnerInfo.name)}: ${msg.text}`);
    }

    const row = document.createElement('div');
    row.className = `msg-row ${isMe ? 'me' : 'them'}`;

    if (!isMe && msg.senderName) {
      const s = document.createElement('span');
      s.className = 'msg-sender';
      s.textContent = `${msg.senderAvatar || ''} ${msg.senderName}`;
      row.appendChild(s);
    }

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    if (msg.type === 'text') {
      bubble.textContent = msg.text;
    } else if (msg.type === 'image') {
      bubble.style.padding = '5px';
      const img = document.createElement('img');
      img.src = msg.media;
      img.className = 'chat-img';
      img.alt = 'Photo';
      img.draggable = false;
      bubble.appendChild(img);
    } else if (msg.type === 'view-once') {
      bubble.style.padding = '0';
      bubble.style.background = 'transparent';
      bubble.style.border = 'none';
      bubble.style.boxShadow = 'none';
      const card = document.createElement('div');
      card.className = 'vo-card';
      card.dataset.voId = msg.id;

      if (isMe) {
        card.innerHTML = `<div class="vo-ico">1</div><div class="vo-meta"><strong>View-Once Photo</strong><small>Sent • Waiting to open</small></div>`;
      } else {
        viewOnceStore.set(msg.id, msg.media);
        card.innerHTML = `<div class="vo-ico">🔥</div><div class="vo-meta"><strong>View-Once Photo</strong><small>Tap to view once</small></div>`;
        card.addEventListener('click', () => openViewOnce(msg.id, card));
      }
      bubble.appendChild(card);
    } else if (msg.type === 'voice') {
      const wrap = document.createElement('div');
      wrap.className = 'voice-wrap';
      const audio = document.createElement('audio');
      audio.controls = true;
      audio.src = msg.media;
      wrap.appendChild(audio);
      if (msg.duration) {
        const d = document.createElement('small');
        d.textContent = msg.duration;
        wrap.appendChild(d);
      }
      bubble.appendChild(wrap);
    }

    const time = document.createElement('span');
    time.className = 'msg-time';
    time.textContent = formatTime(msg.timestamp);

    row.appendChild(bubble);
    row.appendChild(time);
    messagesList.appendChild(row);
    scrollToBottom();
  }

  function canSend() {
    if (currentRoomType === 'permanent') return true;
    if (!partnerConnected) {
      showToast('Wait for your partner to connect first.');
      return false;
    }
    return true;
  }

  function sendText() {
    const text = messageInput.value.trim();
    if (!text || !canSend()) return;
    const msg = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'text',
      text,
      senderName: myProfile.name,
      senderAvatar: myProfile.avatar,
      timestamp: Date.now(),
    };
    socket.emit('chat-message', msg);
    socket.emit('typing', { isTyping: false });
    renderMessage(msg, true);
    messageInput.value = '';
  }

  sendMsgBtn.addEventListener('click', sendText);
  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendText();
  });

  messageInput.addEventListener('input', () => {
    if (!partnerConnected) return;
    socket.emit('typing', { isTyping: true });
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => socket.emit('typing', { isTyping: false }), 1200);
  });

  viewOnceBtn.addEventListener('click', () => {
    if (!partnerConnected) return showToast('Partner must be online for 1x View-Once photos.');
    pendingImageMode = 'view-once';
    imageInput.value = '';
    imageInput.click();
  });

  normalImgBtn.addEventListener('click', () => {
    if (!canSend()) return;
    pendingImageMode = 'image';
    imageInput.value = '';
    imageInput.click();
  });

  function compressImage(file, maxDim = 1280, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  imageInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await compressImage(file);
      const msg = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: pendingImageMode,
        media: dataUrl,
        senderName: myProfile.name,
        senderAvatar: myProfile.avatar,
        timestamp: Date.now(),
      };
      socket.emit('chat-message', msg);
      renderMessage(msg, true);
      if (pendingImageMode === 'view-once') showToast('🔥 View-Once photo sent!');
    } catch {
      showToast('Failed to process image.');
    }
  });

  function openViewOnce(msgId, cardEl) {
    const media = viewOnceStore.get(msgId);
    if (!media) return;
    viewOnceImg.src = media;
    viewOnceModal.classList.remove('hidden');
    viewOnceStore.delete(msgId);
    cardEl.classList.add('opened');
    cardEl.querySelector('.vo-ico').textContent = '👁️';
    cardEl.querySelector('.vo-meta strong').textContent = 'Opened';
    cardEl.querySelector('.vo-meta small').textContent = 'Photo vanished';
    socket.emit('view-once-opened', { msgId });
  }

  function closeViewOnce() {
    viewOnceModal.classList.add('hidden');
    viewOnceImg.src = '';
  }

  closeViewOnceBtn.addEventListener('click', closeViewOnce);
  viewOnceModal.addEventListener('click', (e) => {
    if (e.target === viewOnceModal) closeViewOnce();
  });

  // ==================== VOICE NOTES ====================
  voiceRecordBtn.addEventListener('click', async () => {
    if (!canSend()) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      mediaRecorder = new MediaRecorder(stream, { mimeType });
      audioChunks = [];
      recSeconds = 0;
      recTimerEl.textContent = '0:00';

      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunks.push(ev.data);
      };
      mediaRecorder.start();

      chatInputBar.classList.add('hidden');
      recordingBar.classList.remove('hidden');

      recInterval = setInterval(() => {
        recSeconds++;
        recTimerEl.textContent = formatDuration(recSeconds);
        if (recSeconds >= 120) sendRecBtn.click();
      }, 1000);
    } catch {
      showToast('Microphone permission denied.');
    }
  });

  function stopRecStream() {
    clearInterval(recInterval);
    if (mediaRecorder && mediaRecorder.stream) {
      mediaRecorder.stream.getTracks().forEach((t) => t.stop());
    }
    recordingBar.classList.add('hidden');
    chatInputBar.classList.remove('hidden');
  }

  function cancelRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.onstop = null;
      mediaRecorder.stop();
    }
    stopRecStream();
    audioChunks = [];
  }

  cancelRecBtn.addEventListener('click', cancelRecording);

  sendRecBtn.addEventListener('click', () => {
    if (!mediaRecorder || mediaRecorder.state === 'inactive') return;
    const durationStr = formatDuration(recSeconds);
    mediaRecorder.onstop = () => {
      const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType });
      const reader = new FileReader();
      reader.onloadend = () => {
        const msg = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: 'voice',
          media: reader.result,
          duration: durationStr,
          senderName: myProfile.name,
          senderAvatar: myProfile.avatar,
          timestamp: Date.now(),
        };
        socket.emit('chat-message', msg);
        renderMessage(msg, true);
      };
      reader.readAsDataURL(blob);
      stopRecStream();
    };
    mediaRecorder.stop();
  });

  // ==================== WEBRTC VOICE & VIDEO CALLS ====================
  function playRingtone() {
    stopRingtone();
    const beep = () => {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        setTimeout(() => {
          osc.stop();
          ctx.close();
        }, 300);
      } catch {}
    };
    beep();
    ringtoneInterval = setInterval(beep, 1400);
  }

  function stopRingtone() {
    clearInterval(ringtoneInterval);
    ringtoneInterval = null;
  }

  function startCallTimer() {
    clearInterval(callTimerInterval);
    callSeconds = 0;
    callTimerEl.textContent = '00:00';
    callTimerInterval = setInterval(() => {
      callSeconds++;
      const m = String(Math.floor(callSeconds / 60)).padStart(2, '0');
      const s = String(callSeconds % 60).padStart(2, '0');
      callTimerEl.textContent = `${m}:${s}`;
    }, 1000);
  }

  async function initLocalMedia(callType) {
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: callType === 'video' ? { facingMode: 'user' } : false,
    });
    localVideo.srcObject = localStream;
    localVideo.classList.toggle('hidden', callType !== 'video');
    audioCallVisual.classList.toggle('hidden', callType === 'video');
    toggleCamBtn.classList.toggle('hidden', callType !== 'video');
    audioCallAvatar.textContent = partnerInfo.avatar || '📞';
    audioCallPartner.textContent = partnerInfo.name || 'Partner';
  }

  function createPeerConnection() {
    peerConnection = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    localStream.getTracks().forEach((track) => peerConnection.addTrack(track, localStream));

    peerConnection.ontrack = (event) => {
      remoteVideo.srcObject = event.streams[0];
      callStatusText.textContent = 'Connected';
      startCallTimer();
    };
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) socket.emit('webrtc-ice-candidate', { candidate: event.candidate });
    };
    peerConnection.onconnectionstatechange = () => {
      if (peerConnection && ['disconnected', 'failed', 'closed'].includes(peerConnection.connectionState)) {
        endCall(false);
      }
    };
  }

  async function startOutgoingCall(callType) {
    if (!partnerConnected) return showToast('Partner must be online to start a call.');
    try {
      currentCallType = callType;
      isMicMuted = false;
      isCamOff = false;
      toggleMicBtn.classList.remove('muted');
      toggleCamBtn.classList.remove('muted');
      await initLocalMedia(callType);
      activeCallOverlay.classList.remove('hidden');
      callStatusText.textContent = 'Calling...';
      callTimerEl.textContent = 'Calling...';
      socket.emit('call-request', { callType });
    } catch {
      showToast('Camera / Microphone permission denied.');
      endCall(false);
    }
  }

  audioCallBtn.addEventListener('click', () => startOutgoingCall('audio'));
  videoCallBtn.addEventListener('click', () => startOutgoingCall('video'));

  socket.on('call-incoming', ({ callType, callerName, callerAvatar }) => {
    incomingCallType = callType;
    incomingCallerAvatar.textContent = callerAvatar || '📞';
    incomingCallTitle.textContent = callType === 'video' ? 'Incoming Video Call' : 'Incoming Voice Call';
    incomingCallerName.textContent = `${callerName || partnerInfo.name} is calling...`;
    incomingCallModal.classList.remove('hidden');
    playRingtone();
  });

  acceptCallBtn.addEventListener('click', async () => {
    stopRingtone();
    incomingCallModal.classList.add('hidden');
    try {
      currentCallType = incomingCallType;
      isMicMuted = false;
      isCamOff = false;
      toggleMicBtn.classList.remove('muted');
      toggleCamBtn.classList.remove('muted');
      await initLocalMedia(currentCallType);
      createPeerConnection();
      activeCallOverlay.classList.remove('hidden');
      callStatusText.textContent = 'Connecting...';
      socket.emit('call-accept', { callType: currentCallType });
    } catch {
      showToast('Permission denied.');
      socket.emit('call-reject');
      endCall(false);
    }
  });

  rejectCallBtn.addEventListener('click', () => {
    stopRingtone();
    incomingCallModal.classList.add('hidden');
    socket.emit('call-reject');
  });

  socket.on('call-accepted', async () => {
    createPeerConnection();
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    socket.emit('webrtc-offer', { offer });
  });

  socket.on('call-rejected', () => {
    showToast('Call declined.');
    endCall(false);
  });

  socket.on('call-ended', () => {
    showToast('Call ended.');
    endCall(false);
  });

  socket.on('webrtc-offer', async ({ offer }) => {
    if (!peerConnection) createPeerConnection();
    await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    socket.emit('webrtc-answer', { answer });
  });

  socket.on('webrtc-answer', async ({ answer }) => {
    if (peerConnection) await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
  });

  socket.on('webrtc-ice-candidate', async ({ candidate }) => {
    if (peerConnection && candidate) {
      try {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {}
    }
  });

  toggleMicBtn.addEventListener('click', () => {
    if (!localStream) return;
    isMicMuted = !isMicMuted;
    localStream.getAudioTracks().forEach((t) => (t.enabled = !isMicMuted));
    toggleMicBtn.classList.toggle('muted', isMicMuted);
    toggleMicBtn.textContent = isMicMuted ? '🔇' : '🎙️';
  });

  toggleCamBtn.addEventListener('click', () => {
    if (!localStream) return;
    isCamOff = !isCamOff;
    localStream.getVideoTracks().forEach((t) => (t.enabled = !isCamOff));
    toggleCamBtn.classList.toggle('muted', isCamOff);
    toggleCamBtn.textContent = isCamOff ? '🚫' : '📹';
  });

  function endCall(emitSignal = true) {
    stopRingtone();
    clearInterval(callTimerInterval);
    incomingCallModal.classList.add('hidden');
    activeCallOverlay.classList.add('hidden');

    if (emitSignal) socket.emit('call-end');
    if (peerConnection) {
      peerConnection.close();
      peerConnection = null;
    }
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
      localStream = null;
    }
    remoteVideo.srcObject = null;
    localVideo.srcObject = null;
    toggleMicBtn.textContent = '🎙️';
    toggleCamBtn.textContent = '📹';
  }

  endCallBtn.addEventListener('click', () => endCall(true));

  // ==================== INVITE URL AUTO-ROUTING ====================
  function checkInviteUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    const mode = params.get('mode') || 'couple';
    if (!room || currentRoomId) return;

    const code = room.toUpperCase();
    if (mode === 'couple') {
      coupleJoinCode.value = code;
      socket.emit('join-couple-room', { roomId: code, profile: myProfile });
    } else if (mode === 'timer') {
      navigateWithWaterTransition('roomTimer', 'Opening Timer Room...');
      timerJoinCode.value = code;
      setTimeout(() => timerJoinPass.focus(), 550);
      showToast(`Enter Timer Room ${code} (add passcode if required).`);
    } else if (mode === 'onetime') {
      navigateWithWaterTransition('roomTimer', 'Opening 1-Time No-SS Room...');
      document.querySelector('[data-tab="tabOneTimeNoSs"]').click();
      otJoinCode.value = code;
      setTimeout(() => otJoinPass.focus(), 550);
      showToast(`Enter passcode to unlock 1-Time Room ${code}.`);
    } else if (mode === 'permanent') {
      navigateWithWaterTransition('roomCouple', 'Opening Forever Vault...');
      document.querySelector('[data-tab="tabCouplePermanent"]').click();
      permJoinCode.value = code;
      setTimeout(() => permJoinPin.focus(), 550);
      showToast(`Enter PIN to unlock Permanent Vault ${code}.`);
    }
  }

  // ==================== BOOT ====================
  renderSavedVaults();
  if (loadProfile()) {
    appShell.classList.remove('hidden');
    syncProfileUI();
    setTimeout(checkInviteUrlParams, 350);
  } else {
    openProfileModal(false);
  }
})();
