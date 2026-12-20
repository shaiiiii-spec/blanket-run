/* ==========================================================================
   Blanket Run — Application Logic
   Plain vanilla JavaScript with localStorage persistence.
   ========================================================================== */

// Edit this URL later to point to your AI planner app
const PARTYROCK_URL = 'https://partyrock.aws/';

(() => {
  'use strict';

  // -------------------------------------------------------------------------
  // Constants & Configuration
  // -------------------------------------------------------------------------

  const STORAGE_KEYS = {
    theme: 'blanketRun.theme',
    people: 'blanketRun.people',
    groups: 'blanketRun.groups',
    session: 'blanketRun.session',
    // Operational data keys
    stock: 'blanketRun.stock',
    attendees: 'blanketRun.attendees',
    handouts: 'blanketRun.handouts',
    partners: 'blanketRun.partners',
    activity: 'blanketRun.activityLog',
    demoLoaded: 'blanketRun.demoLoaded',
  };

  // Items tracked by the Stock and Rewards groups
  const STOCK_ITEMS = [
    {
      id: 'blankets',
      label: 'Blankets',
      singular: 'blanket',
      labels: { en: 'blankets', kn: 'ಕಂಬಳಿಗಳು', hi: 'कंबल' },
    },
    {
      id: 'jackets',
      label: 'Jackets',
      singular: 'jacket',
      labels: { en: 'jackets', kn: 'ಜಾಕೆಟ್‌ಗಳು', hi: 'जैकेट' },
    },
    {
      id: 'sweaters',
      label: 'Sweaters',
      singular: 'sweater',
      labels: { en: 'sweaters', kn: 'ಸ್ವೆಟರ್‌ಗಳು', hi: 'स्वेटर' },
    },
  ];

  // WhatsApp request templates (English, Kannada, Hindi) — strictly uses app data
  const WHATSAPP_TEMPLATES = {
    en: ({ greeting, item, current, pointClause, etaClause, qty }) =>
      `${greeting}, we are running low on ${item} (${current} left${pointClause}${etaClause}). If possible, could you spare around ${qty} ${item}? Thank you.`,
    kn: ({ greeting, item, current, pointClause, etaClause, qty }) =>
      `${greeting}, ನಮ್ಮ ಬಳಿ ${item} ಕಡಿಮೆಯಾಗುತ್ತಿವೆ (${current} ಮಾತ್ರ ಉಳಿದಿವೆ${pointClause}${etaClause}). ಸಾಧ್ಯವಾದರೆ ದಯವಿಟ್ಟು ಸುಮಾರು ${qty} ${item} ನೀಡಬಹುದೇ? ಧನ್ಯವಾದಗಳು.`,
    hi: ({ greeting, item, current, pointClause, etaClause, qty }) =>
      `${greeting}, हमारे पास ${item} कम हो रहे हैं (केवल ${current} बचे हैं${pointClause}${etaClause})। यदि संभव हो, तो क्या आप लगभग ${qty} ${item} उपलब्ध करा सकते हैं? धन्यवाद।`,
  };

  // The four Blanket Run operational groups
  const GROUPS = [
    {
      id: 'stock',
      name: 'Stock',
      description: 'Blanket inventory, packing, and supplies.',
      colorVar: 'var(--group-stock)',
      icon: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>`,
    },
    {
      id: 'checkin',
      name: 'Check-in',
      description: 'Participant arrival, registration desk, and wristbands.',
      colorVar: 'var(--group-checkin)',
      icon: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><polyline points="17 11 19 13 23 9"></polyline></svg>`,
    },
    {
      id: 'verification',
      name: 'Verification',
      description: 'Checkpoints, confirmations, and run validation.',
      colorVar: 'var(--group-verification)',
      icon: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><polyline points="9 12 11 14 15 10"></polyline></svg>`,
    },
    {
      id: 'rewards',
      name: 'Rewards',
      description: 'Finish-line perks, certificates, and thank-you packs.',
      colorVar: 'var(--group-rewards)',
      icon: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"></circle><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"></path></svg>`,
    },
  ];

  const SUN_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
  const MOON_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

  // -------------------------------------------------------------------------
  // Application State
  // -------------------------------------------------------------------------

  let state = {
    theme: 'dark',
    people: [],
    groupPins: {},         // { stock: '4821', checkin: '7390', ... }
    currentUserCode: null, // Active signed-in personal code (e.g. 'BR-4821')
    activeView: 'register',
    groupFilter: 'dashboard', // 'dashboard' | 'cards' | 'stock' | 'checkin' | 'verification' | 'rewards'
    lastRegisteredCode: null,

    // Operational data (persisted in localStorage)
    stock: {
      points: {},          // { 'Point A': { blankets: 0, jackets: 0, sweaters: 0 } }
      limits: {},          // { blankets: 10, jackets: 10, sweaters: 10 }
    },
    attendees: [],         // [{ id, name, createdAt, checkedInAt, verifiedAt, verifiedBy }]
    handouts: [],          // [{ id, attendeeId, attendeeName, itemId, point, volunteerCode, volunteerName, timestamp }]
    partners: [],          // [{ id, name, gives: ['blankets'], note, phone }]
    activityLog: [],       // [{ id, text, actorCode, actorName, timestamp }]
    demoLoaded: false,

    // Transient UI filter/composer state
    checkinFilter: 'all',
    verifyFilter: 'pending',
    rewardSearch: '',
    rewardSelectedAttendeeId: '',
    rewardItemId: 'blankets',
    rewardPoint: '',
    rewardFeedback: null,  // { type: 'error' | 'success', text: string }
    whatsapp: {
      itemId: 'blankets',
      partnerId: '',
      language: 'en',
      qty: '',
    },
    resetArmedUntil: 0,
  };

  let toastTimer = null;
  let resetConfirmTimer = null;

  // -------------------------------------------------------------------------
  // DOM References
  // -------------------------------------------------------------------------

  const els = {
    html: document.documentElement,
    navTabs: document.querySelectorAll('.nav-tab'),
    views: {
      register: document.getElementById('view-register'),
      access: document.getElementById('view-access'),
      groups: document.getElementById('view-groups'),
    },
    themeToggle: document.getElementById('themeToggle'),
    themeIcon: document.getElementById('themeIcon'),
    themeLabel: document.getElementById('themeLabel'),
    sessionChip: document.getElementById('sessionChip'),
    sessionText: document.getElementById('sessionText'),
    sessionRoleBadge: document.getElementById('sessionRoleBadge'),
    signOutBtn: document.getElementById('signOutBtn'),
    toast: document.getElementById('toast'),

    // Register view
    totalCount: document.getElementById('totalCount'),
    registerSampleBtn: document.getElementById('registerSampleBtn'),
    registerResetBtn: document.getElementById('registerResetBtn'),
    registerPlannerBtn: document.getElementById('registerPlannerBtn'),
    registerForm: document.getElementById('registerForm'),
    regName: document.getElementById('regName'),
    regPhone: document.getElementById('regPhone'),
    regRole: document.getElementById('regRole'),
    regGroup: document.getElementById('regGroup'),
    groupRequiredMark: document.getElementById('groupRequiredMark'),
    groupHint: document.getElementById('groupHint'),
    replaceLeaderBox: document.getElementById('replaceLeaderBox'),
    replaceLeaderCheck: document.getElementById('replaceLeaderCheck'),
    replaceLeaderText: document.getElementById('replaceLeaderText'),
    regError: document.getElementById('regError'),
    regSuccess: document.getElementById('regSuccess'),
    successName: document.getElementById('successName'),
    successRole: document.getElementById('successRole'),
    successCode: document.getElementById('successCode'),
    copySuccessCode: document.getElementById('copySuccessCode'),
    openWithNewCode: document.getElementById('openWithNewCode'),
    searchPeople: document.getElementById('searchPeople'),
    filterGroup: document.getElementById('filterGroup'),
    peopleList: document.getElementById('peopleList'),

    // Access view
    accessForm: document.getElementById('accessForm'),
    accessCodeInput: document.getElementById('accessCodeInput'),
    accessError: document.getElementById('accessError'),
    demoCodesAccessMount: document.getElementById('demoCodesAccessMount'),

    // Groups view
    groupsSubtitle: document.getElementById('groupsSubtitle'),
    accessScopeBadge: document.getElementById('accessScopeBadge'),
    groupsPlannerBtn: document.getElementById('groupsPlannerBtn'),
    groupsSampleBtn: document.getElementById('groupsSampleBtn'),
    groupsResetBtn: document.getElementById('groupsResetBtn'),
    groupFilterPills: document.getElementById('groupFilterPills'),
    lowStockAlertMount: document.getElementById('lowStockAlertMount'),
    dashboardMount: document.getElementById('dashboardMount'),
    demoCodesGroupsMount: document.getElementById('demoCodesGroupsMount'),
    workScreenMount: document.getElementById('workScreenMount'),
    groupsGrid: document.getElementById('groupsGrid'),
  };

  // -------------------------------------------------------------------------
  // Storage & Utility Helpers
  // -------------------------------------------------------------------------

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      showToast('Could not save to localStorage.');
    }
  }

  // Generate a random 4-digit string (1000–9999)
  function randomFourDigits() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  // Generate a unique personal code like BR-4821
  function generateUniqueCode() {
    const existing = new Set(state.people.map((p) => p.code));
    let code = '';
    do {
      code = `BR-${randomFourDigits()}`;
    } while (existing.has(code));
    return code;
  }

  // Ensure every group has a persisted 4-digit PIN
  function ensureGroupPins() {
    const saved = readStorage(STORAGE_KEYS.groups, {});
    let changed = false;

    for (const group of GROUPS) {
      if (!saved[group.id] || !/^\d{4}$/.test(saved[group.id])) {
        saved[group.id] = randomFourDigits();
        changed = true;
      }
    }

    state.groupPins = saved;
    if (changed) {
      writeStorage(STORAGE_KEYS.groups, state.groupPins);
    }
  }

  function getGroupById(groupId) {
    return GROUPS.find((g) => g.id === groupId) || null;
  }

  function getLeaderForGroup(groupId) {
    return state.people.find((p) => p.role === 'Group Leader' && p.group === groupId) || null;
  }

  function getCurrentUser() {
    if (!state.currentUserCode) return null;
    return state.people.find((p) => p.code === state.currentUserCode) || null;
  }

  function isOrganiser(person) {
    return Boolean(person && person.role === 'Organiser');
  }

  function isGroupLeader(person) {
    return Boolean(person && person.role === 'Group Leader');
  }

  function canSeeAllGroups(person) {
    return isOrganiser(person);
  }

  function canManageGroupMembers(person, groupId) {
    return isOrganiser(person) || (isGroupLeader(person) && person.group === groupId);
  }

  function canResetGroupPin(person, groupId) {
    return isOrganiser(person) || (isGroupLeader(person) && person.group === groupId);
  }

  function addActivity(text, actor) {
    const user = actor || getCurrentUser();
    state.activityLog.unshift({
      id: makeId('act'),
      text,
      actorCode: user ? user.code : '',
      actorName: user ? user.name : '',
      timestamp: new Date().toISOString(),
    });
    if (state.activityLog.length > 100) {
      state.activityLog = state.activityLog.slice(0, 100);
    }
    writeStorage(STORAGE_KEYS.activity, state.activityLog);
  }

  function normalizeCode(input) {
    return input.trim().toUpperCase().replace(/\s+/g, '');
  }

  // Escape user-provided strings before inserting into HTML
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, 2400);
  }

  async function copyText(text, label, customToast) {
    const message = customToast || `Copied ${label}: ${text}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast(message);
    } catch {
      // Fallback for file:// or older browsers where Clipboard API is restricted
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.setAttribute('readonly', '');
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
      showToast(message);
    }
  }

  // -------------------------------------------------------------------------
  // Theme Management (dark by default, persisted)
  // -------------------------------------------------------------------------

  function applyTheme(theme) {
    const resolved = theme === 'light' ? 'light' : 'dark';
    state.theme = resolved;
    els.html.setAttribute('data-theme', resolved);
    localStorage.setItem(STORAGE_KEYS.theme, resolved);

    const isLight = resolved === 'light';
    els.themeIcon.innerHTML = isLight ? MOON_ICON : SUN_ICON;
    els.themeLabel.textContent = isLight ? 'Dark' : 'Light';
    els.themeToggle.setAttribute('aria-pressed', String(isLight));
    els.themeToggle.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
  }

  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  }

  // -------------------------------------------------------------------------
  // Navigation & Session
  // -------------------------------------------------------------------------

  function setActiveView(viewName) {
    const user = getCurrentUser();
    // Gate the Groups screen behind personal code sign-in
    if (viewName === 'groups' && !user) {
      viewName = 'access';
      showToast('Enter your personal code to view groups.');
    }
    // Group Leaders and Volunteers cannot access event-wide Registration
    if (viewName === 'register' && user && !isOrganiser(user)) {
      viewName = 'groups';
      showToast('Only an Organiser can open event-wide registration.');
    }

    state.activeView = viewName;

    Object.entries(els.views).forEach(([name, section]) => {
      section.classList.toggle('hidden', name !== viewName);
    });

    els.navTabs.forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.view === viewName);
    });

    if (viewName === 'groups') {
      renderGroupsView();
    } else if (viewName === 'register') {
      renderRegisterView();
    } else if (viewName === 'access') {
      els.accessError.classList.add('hidden');
      renderDemoCodesTables();
      els.accessCodeInput.focus();
    }
  }

  function updateSessionChip() {
    const user = getCurrentUser();
    const canSeeAdminControls = !user || isOrganiser(user);

    // Hide event-wide Registration tab & buttons when signed in as Leader or Volunteer
    if (els.registerSampleBtn) els.registerSampleBtn.classList.toggle('hidden', !canSeeAdminControls);
    if (els.registerResetBtn) els.registerResetBtn.classList.toggle('hidden', !canSeeAdminControls);
    if (els.registerPlannerBtn) els.registerPlannerBtn.classList.toggle('hidden', !canSeeAdminControls);
    els.navTabs.forEach((tab) => {
      if (tab.dataset.view === 'register') {
        tab.classList.toggle('hidden', !canSeeAdminControls);
      }
    });

    if (!user) {
      els.sessionChip.classList.add('hidden');
      return;
    }

    els.sessionChip.classList.remove('hidden');
    els.sessionText.textContent = user.name;
    els.sessionRoleBadge.textContent = user.role;
    els.sessionRoleBadge.className = `badge ${roleBadgeClass(user.role)}`;
  }

  function signInWithCode(rawCode) {
    const code = normalizeCode(rawCode);
    const person = state.people.find((p) => p.code === code);
    if (!person) {
      return null;
    }

    state.currentUserCode = person.code;
    state.rewardFeedback = null;
    state.rewardSearch = '';
    state.rewardSelectedAttendeeId = '';
    state.groupFilter = isOrganiser(person) ? 'dashboard' : person.group;
    localStorage.setItem(STORAGE_KEYS.session, person.code);
    updateSessionChip();
    return person;
  }

  function signOut() {
    state.currentUserCode = null;
    state.rewardFeedback = null;
    state.groupFilter = 'dashboard';
    localStorage.removeItem(STORAGE_KEYS.session);
    updateSessionChip();
    setActiveView('access');
    showToast('Signed out.');
  }

  // -------------------------------------------------------------------------
  // Registration View
  // -------------------------------------------------------------------------

  function populateGroupSelects() {
    // Registration group dropdown
    const currentRegGroup = els.regGroup.value;
    els.regGroup.innerHTML = '';

    for (const group of GROUPS) {
      const leader = getLeaderForGroup(group.id);
      const opt = document.createElement('option');
      opt.value = group.id;
      opt.textContent = leader ? `${group.name} (leader: ${leader.name})` : group.name;
      els.regGroup.appendChild(opt);
    }

    if (currentRegGroup && getGroupById(currentRegGroup)) {
      els.regGroup.value = currentRegGroup;
    }

    // Filter dropdown in the registered people list
    const currentFilter = els.filterGroup.value || 'all';
    els.filterGroup.innerHTML = '<option value="all">All groups</option>';
    for (const group of GROUPS) {
      const opt = document.createElement('option');
      opt.value = group.id;
      opt.textContent = group.name;
      els.filterGroup.appendChild(opt);
    }
    const orgOpt = document.createElement('option');
    orgOpt.value = 'organiser';
    orgOpt.textContent = 'Organisers (All groups)';
    els.filterGroup.appendChild(orgOpt);
    els.filterGroup.value = currentFilter;
  }

  function syncRoleAndLeaderUI() {
    const role = els.regRole.value;
    const isOrganiser = role === 'Organiser';
    const isLeader = role === 'Group Leader';

    els.regGroup.disabled = isOrganiser;
    els.regGroup.required = !isOrganiser;
    els.groupRequiredMark.classList.toggle('hidden', isOrganiser);

    if (isOrganiser) {
      els.groupHint.textContent = 'Organisers oversee all four groups.';
      els.groupHint.classList.remove('hidden');
      els.replaceLeaderBox.classList.add('hidden');
      els.replaceLeaderCheck.checked = false;
      return;
    }

    els.groupHint.classList.add('hidden');

    // Warn if registering a second Group Leader for a group that already has one
    if (isLeader) {
      const existingLeader = getLeaderForGroup(els.regGroup.value);
      if (existingLeader) {
        const group = getGroupById(els.regGroup.value);
        els.replaceLeaderText.textContent =
          `${group.name} already has a leader (${existingLeader.name}). Check to replace them and move them to Volunteer.`;
        els.replaceLeaderBox.classList.remove('hidden');
        return;
      }
    }

    els.replaceLeaderBox.classList.add('hidden');
    els.replaceLeaderCheck.checked = false;
  }

  function handleRegisterSubmit(event) {
    event.preventDefault();
    els.regError.classList.add('hidden');

    const name = els.regName.value.trim();
    const phone = els.regPhone.value.trim();
    const role = els.regRole.value;
    const group = role === 'Organiser' ? null : els.regGroup.value;

    if (!name) {
      showFormError(els.regError, 'Please enter a full name.');
      els.regName.focus();
      return;
    }

    if (role !== 'Organiser' && !getGroupById(group)) {
      showFormError(els.regError, 'Please select a valid group.');
      return;
    }

    // Enforce one leader per group rule
    if (role === 'Group Leader') {
      const existingLeader = getLeaderForGroup(group);
      if (existingLeader) {
        if (!els.replaceLeaderCheck.checked) {
          showFormError(
            els.regError,
            `Please confirm replacing ${existingLeader.name} as the ${getGroupById(group).name} leader.`
          );
          return;
        }
        existingLeader.role = 'Volunteer';
      }
    }

    const newPerson = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      code: generateUniqueCode(),
      name,
      phone,
      role,
      group,
      createdAt: new Date().toISOString(),
    };

    state.people.unshift(newPerson);
    state.lastRegisteredCode = newPerson.code;
    writeStorage(STORAGE_KEYS.people, state.people);

    // Show confirmation card with generated personal code
    const groupLabel = role === 'Organiser' ? 'All groups' : getGroupById(group).name;
    els.successName.textContent = newPerson.name;
    els.successRole.textContent = `${newPerson.role} · ${groupLabel}`;
    els.successCode.textContent = newPerson.code;
    els.regSuccess.classList.remove('hidden');

    // Reset form fields while keeping role/group selections smooth
    els.regName.value = '';
    els.regPhone.value = '';
    els.replaceLeaderCheck.checked = false;

    renderRegisterView();
    updateSessionChip();
    showToast(`Registered ${newPerson.name} (${newPerson.code})`);
  }

  function removePerson(personId) {
    const target = state.people.find((p) => p.id === personId);
    if (!target) return;

    state.people = state.people.filter((p) => p.id !== personId);
    writeStorage(STORAGE_KEYS.people, state.people);

    // Sign out if the deleted person is the active user
    if (state.currentUserCode === target.code) {
      state.currentUserCode = null;
      localStorage.removeItem(STORAGE_KEYS.session);
      updateSessionChip();
    }

    renderRegisterView();
    showToast(`Removed ${target.name}.`);
  }

  function roleBadgeClass(role) {
    if (role === 'Organiser') return 'badge-organiser';
    if (role === 'Group Leader') return 'badge-leader';
    return 'badge-volunteer';
  }

  function renderPeopleList() {
    const query = els.searchPeople.value.trim().toLowerCase();
    const filter = els.filterGroup.value;

    const filtered = state.people.filter((person) => {
      const matchesGroup =
        filter === 'all' ||
        (filter === 'organiser' ? person.role === 'Organiser' : person.group === filter);

      const matchesQuery =
        !query ||
        person.name.toLowerCase().includes(query) ||
        person.code.toLowerCase().includes(query) ||
        person.role.toLowerCase().includes(query) ||
        (person.phone && person.phone.toLowerCase().includes(query));

      return matchesGroup && matchesQuery;
    });

    if (state.people.length === 0) {
      els.peopleList.innerHTML = `
        <div class="empty-state">
          <p>No one is registered yet.</p>
          <p>Use the form on the left to add organisers, leaders, and volunteers.</p>
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      els.peopleList.innerHTML = `
        <div class="empty-state">
          <p>No matches for your search or filter.</p>
        </div>
      `;
      return;
    }

    els.peopleList.innerHTML = filtered.map((person) => {
      const groupObj = person.group ? getGroupById(person.group) : null;
      const groupHtml = groupObj
        ? `<span><span class="group-dot" style="background:${groupObj.colorVar}"></span>${escapeHtml(groupObj.name)}</span>`
        : '<span>All groups</span>';
      const phoneHtml = person.phone ? `<span>${escapeHtml(person.phone)}</span>` : '';

      return `
        <div class="person-row">
          <div class="person-main">
            <div class="person-name-row">
              <span class="person-name">${escapeHtml(person.name)}</span>
              <span class="badge ${roleBadgeClass(person.role)}">${escapeHtml(person.role)}</span>
            </div>
            <div class="person-meta">
              ${groupHtml}
              ${phoneHtml}
            </div>
          </div>

          <div class="person-actions">
            <span class="code-pill">${escapeHtml(person.code)}</span>
            <button type="button" class="btn-secondary btn-sm" data-action="copy-code" data-code="${escapeHtml(person.code)}" title="Copy code">Copy</button>
            <button type="button" class="btn-secondary btn-sm" data-action="use-code" data-code="${escapeHtml(person.code)}" title="Sign in with this code">Enter</button>
            <button type="button" class="btn-danger-ghost" data-action="remove" data-id="${escapeHtml(person.id)}" aria-label="Remove ${escapeHtml(person.name)}">Remove</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderRegisterView() {
    els.totalCount.textContent = String(state.people.length);
    populateGroupSelects();
    syncRoleAndLeaderUI();
    renderPeopleList();
  }

  // -------------------------------------------------------------------------
  // Access View
  // -------------------------------------------------------------------------

  function showFormError(el, message) {
    el.textContent = message;
    el.classList.remove('hidden');
  }

  function handleAccessSubmit(event) {
    event.preventDefault();
    els.accessError.classList.add('hidden');

    const raw = els.accessCodeInput.value;
    if (!raw.trim()) {
      showFormError(els.accessError, 'Please enter your personal code (for example, BR-4821).');
      return;
    }

    const user = signInWithCode(raw);
    if (!user) {
      showFormError(els.accessError, 'Code not found. Check your code or register first.');
      return;
    }

    els.accessCodeInput.value = '';
    setActiveView('groups');
  }

  // -------------------------------------------------------------------------
  // Data Defaults, Persistence & Calculations
  // -------------------------------------------------------------------------

  function createDefaultStock() {
    return {
      points: {
        'Point A': { blankets: 0, jackets: 0, sweaters: 0 },
        'Point B': { blankets: 0, jackets: 0, sweaters: 0 },
      },
      limits: {
        blankets: 10,
        jackets: 10,
        sweaters: 10,
      },
    };
  }

  function normalizeStock(raw) {
    const fallback = createDefaultStock();
    if (!raw || typeof raw !== 'object') return fallback;

    const points = {};
    const rawPoints = raw.points && typeof raw.points === 'object' ? raw.points : {};
    for (const [pointName, items] of Object.entries(rawPoints)) {
      const cleanName = pointName.trim();
      if (!cleanName) continue;
      points[cleanName] = {};
      for (const item of STOCK_ITEMS) {
        const val = Number(items && items[item.id]);
        points[cleanName][item.id] = Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
      }
    }

    if (Object.keys(points).length === 0) {
      points['Point A'] = { blankets: 0, jackets: 0, sweaters: 0 };
      points['Point B'] = { blankets: 0, jackets: 0, sweaters: 0 };
    }

    const limits = {};
    const rawLimits = raw.limits && typeof raw.limits === 'object' ? raw.limits : {};
    for (const item of STOCK_ITEMS) {
      const val = Number(rawLimits[item.id]);
      limits[item.id] = Number.isFinite(val) && val >= 0 ? Math.floor(val) : 10;
    }

    return { points, limits };
  }

  function saveStock() {
    writeStorage(STORAGE_KEYS.stock, state.stock);
  }

  function saveAttendees() {
    writeStorage(STORAGE_KEYS.attendees, state.attendees);
  }

  function saveHandouts() {
    writeStorage(STORAGE_KEYS.handouts, state.handouts);
  }

  function savePartners() {
    writeStorage(STORAGE_KEYS.partners, state.partners);
  }

  function getStockItem(itemId) {
    return STOCK_ITEMS.find((i) => i.id === itemId) || STOCK_ITEMS[0];
  }

  function getPointNames() {
    return Object.keys(state.stock.points);
  }

  function getItemTotal(itemId) {
    return getPointNames().reduce((sum, pt) => sum + (state.stock.points[pt][itemId] || 0), 0);
  }

  function getTotalStockAll() {
    return STOCK_ITEMS.reduce((sum, item) => sum + getItemTotal(item.id), 0);
  }

  function getAttendeeHandouts(attendeeId) {
    return state.handouts.filter((h) => h.attendeeId === attendeeId);
  }

  function formatTimeShort(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  function makeId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
  }

  // Estimate how long current stock of an item will last from handout history
  function estimateStockDuration(itemId, currentTotal) {
    if (currentTotal <= 0) {
      return {
        label: 'Out of stock',
        shortLabel: '0 left (out of stock)',
        detail: 'Current stock is 0.',
        critical: true,
        minutes: 0,
      };
    }

    const now = Date.now();
    const recentWindowMs = 3 * 60 * 60 * 1000; // Prefer last 3 hours for pace
    const allItemHandouts = state.handouts
      .filter((h) => h.itemId === itemId)
      .map((h) => ({ ...h, ts: new Date(h.timestamp).getTime() }))
      .filter((h) => Number.isFinite(h.ts))
      .sort((a, b) => a.ts - b.ts);

    const recent = allItemHandouts.filter((h) => now - h.ts <= recentWindowMs);
    const sample = recent.length >= 2 ? recent : allItemHandouts;

    if (sample.length < 2) {
      return {
        label: 'Not enough handout history yet',
        shortLabel: '',
        detail: sample.length === 1
          ? '1 handout recorded so far. Need at least 2 to estimate pace.'
          : 'No handouts recorded yet for this item.',
        critical: false,
        minutes: null,
      };
    }

    const firstTs = sample[0].ts;
    const lastTs = sample[sample.length - 1].ts;
    const spanMinutes = Math.max(1, (Math.max(lastTs, now) - firstTs) / 60000);
    const ratePerMin = sample.length / spanMinutes;

    if (!Number.isFinite(ratePerMin) || ratePerMin <= 0) {
      return {
        label: 'Not enough handout history yet',
        shortLabel: '',
        detail: 'Could not calculate handout pace.',
        critical: false,
        minutes: null,
      };
    }

    const rawMinutes = currentTotal / ratePerMin;
    let label = '';
    if (rawMinutes < 1) {
      label = 'Less than 1 minute left';
    } else if (rawMinutes < 15) {
      const m = Math.round(rawMinutes);
      label = `About ${m} ${m === 1 ? 'minute' : 'minutes'} left`;
    } else if (rawMinutes < 90) {
      const m = Math.round(rawMinutes / 5) * 5;
      label = `About ${m} minutes left`;
    } else {
      const hrs = Math.round((rawMinutes / 60) * 10) / 10;
      label = `About ${hrs} ${hrs === 1 ? 'hour' : 'hours'} left`;
    }

    const spanRounded = Math.round(spanMinutes);
    return {
      label,
      shortLabel: label.toLowerCase(),
      detail: `Based on ${sample.length} handed out over ~${spanRounded} min`,
      critical: rawMinutes <= 45,
      minutes: Math.round(rawMinutes),
    };
  }

  // Analyze every tracked item for low-stock conditions and transfer suggestions
  function getLowStockAlerts() {
    const pointNames = getPointNames();
    const alerts = [];

    for (const item of STOCK_ITEMS) {
      const limit = Number(state.stock.limits[item.id] ?? 10);
      const total = getItemTotal(item.id);
      const lowPoints = [];
      const sparePoints = [];

      for (const name of pointNames) {
        const qty = state.stock.points[name][item.id] || 0;
        if (qty <= limit) {
          lowPoints.push({ name, qty });
        } else {
          sparePoints.push({ name, qty, spare: qty - limit });
        }
      }

      const isTotalLow = total <= limit;
      if (!isTotalLow && lowPoints.length === 0) continue;

      // Sort spare points descending by spare amount
      sparePoints.sort((a, b) => b.spare - a.spare);

      // Build concrete transfer suggestions from points that have spare stock
      const transfers = [];
      const remainingSpare = sparePoints.map((sp) => ({ ...sp }));
      for (const lp of lowPoints) {
        const needed = Math.max(1, limit + 1 - lp.qty);
        let leftToFill = needed;
        for (const sp of remainingSpare) {
          if (leftToFill <= 0) break;
          if (sp.spare <= 0) continue;
          const moveQty = Math.min(leftToFill, sp.spare);
          transfers.push({
            itemId: item.id,
            itemLabel: item.label.toLowerCase(),
            from: sp.name,
            fromQty: sp.qty,
            to: lp.name,
            toQty: lp.qty,
            moveQty,
          });
          sp.spare -= moveQty;
          leftToFill -= moveQty;
        }
      }

      alerts.push({
        item,
        total,
        limit,
        isTotalLow,
        lowPoints,
        sparePoints,
        transfers,
        eta: estimateStockDuration(item.id, total),
      });
    }

    return alerts;
  }

  function buildWhatsAppMessage(alerts) {
    const itemId = state.whatsapp.itemId;
    const itemObj = getStockItem(itemId);
    const lang = WHATSAPP_TEMPLATES[state.whatsapp.language] ? state.whatsapp.language : 'en';
    const current = getItemTotal(itemId);
    const limit = Number(state.stock.limits[itemId] ?? 10);
    const alert = alerts.find((a) => a.item.id === itemId) || null;
    const partner = state.partners.find((p) => p.id === state.whatsapp.partnerId) || null;

    const defaultQty = Math.max(10, limit * 2 - current);
    const parsedQty = parseInt(state.whatsapp.qty, 10);
    const qty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : defaultQty;

    const greeting = lang === 'kn'
      ? (partner ? `ನಮಸ್ಕಾರ ${partner.name}` : 'ನಮಸ್ಕಾರ')
      : lang === 'hi'
        ? (partner ? `नमस्ते ${partner.name}` : 'नमस्ते')
        : (partner ? `Hello ${partner.name}` : 'Hello');

    const pointClause = alert && alert.lowPoints.length > 0
      ? (lang === 'kn'
        ? `, ${alert.lowPoints.map((p) => `${p.name}: ${p.qty}`).join(', ')}`
        : lang === 'hi'
          ? `, ${alert.lowPoints.map((p) => `${p.name}: ${p.qty}`).join(', ')}`
          : ` — low at ${alert.lowPoints.map((p) => `${p.name} (${p.qty})`).join(', ')}`)
      : '';

    const etaClause = alert && alert.eta && alert.eta.minutes !== null && alert.eta.minutes > 0
      ? (lang === 'kn'
        ? `, ಸುಮಾರು ${alert.eta.minutes} ನಿಮಿಷ ಉಳಿದಿವೆ`
        : lang === 'hi'
          ? `, लगभग ${alert.eta.minutes} मिनट शेष`
          : `, ${alert.eta.shortLabel}`)
      : '';

    const message = WHATSAPP_TEMPLATES[lang]({
      greeting,
      item: itemObj.labels[lang],
      current,
      pointClause,
      etaClause,
      qty,
    });

    const phoneDigits = partner && partner.phone ? partner.phone.replace(/\D/g, '') : '';
    const encoded = encodeURIComponent(message);
    const waUrl = phoneDigits
      ? `https://wa.me/${phoneDigits}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;

    return { message, waUrl, qty };
  }

  function transferStock(itemId, fromPoint, toPoint, rawQty) {
    if (!fromPoint || !toPoint || fromPoint === toPoint) {
      showToast('Pick two different collection points.');
      return false;
    }
    const qty = Math.floor(Number(rawQty));
    if (!Number.isFinite(qty) || qty <= 0) {
      showToast('Enter a valid quantity to move.');
      return false;
    }
    const available = state.stock.points[fromPoint]?.[itemId] ?? 0;
    if (qty > available) {
      showToast(`Only ${available} ${getStockItem(itemId).label.toLowerCase()} available at ${fromPoint}.`);
      return false;
    }

    state.stock.points[fromPoint][itemId] = available - qty;
    state.stock.points[toPoint][itemId] = (state.stock.points[toPoint][itemId] || 0) + qty;
    saveStock();
    renderGroupsView();
    showToast(`Moved ${qty} ${getStockItem(itemId).label.toLowerCase()} from ${fromPoint} to ${toPoint}.`);
    return true;
  }

  function adjustStock(pointName, itemId, nextValue) {
    if (!state.stock.points[pointName]) return;
    const clamped = Math.max(0, Math.floor(Number(nextValue) || 0));
    state.stock.points[pointName][itemId] = clamped;
    saveStock();
    renderGroupsView();
  }

  function openAiPlanner() {
    window.open(PARTYROCK_URL, '_blank', 'noopener,noreferrer');
  }

  // -------------------------------------------------------------------------
  // Demo Controls: Load Sample Data & Reset All Data
  // -------------------------------------------------------------------------

  // Build a plain-text summary report to paste into the AI planner
  function buildAiPlannerReport() {
    const pointNames = getPointNames();
    const alerts = getLowStockAlerts();
    const lines = ['Blanket Run — Stock & Handout Report', ''];

    lines.push('Stock by collection point:');
    for (const pt of pointNames) {
      const itemsText = STOCK_ITEMS.map((item) =>
        `${item.label}: ${state.stock.points[pt][item.id] || 0}`
      ).join(', ');
      lines.push(`- ${pt}: ${itemsText}`);
    }
    lines.push('');

    lines.push('Totals and low-stock limits:');
    for (const item of STOCK_ITEMS) {
      const total = getItemTotal(item.id);
      const limit = Number(state.stock.limits[item.id] ?? 10);
      lines.push(`- ${item.label}: ${total} total (limit: ${limit})`);
    }
    lines.push('');

    lines.push('Low-stock status:');
    if (alerts.length === 0) {
      lines.push('- None. All items and collection points are above their limits.');
    } else {
      for (const a of alerts) {
        if (a.isTotalLow) {
          lines.push(`- ${a.item.label}: LOW total (${a.total} left, limit ${a.limit})`);
        } else {
          const pts = a.lowPoints.map((p) => `${p.name} (${p.qty})`).join(', ');
          const noun = a.lowPoints.length === 1 ? 'point' : 'points';
          lines.push(`- ${a.item.label}: ${a.lowPoints.length} ${noun} low — ${pts} (total ${a.total}, limit ${a.limit})`);
        }
      }
    }
    lines.push('');

    lines.push(`Handouts so far: ${state.handouts.length}`);
    for (const item of STOCK_ITEMS) {
      const count = state.handouts.filter((h) => h.itemId === item.id).length;
      lines.push(`- ${item.label}: ${count} handed out`);
    }
    if (state.handouts.length > 0) {
      const recent = state.handouts.slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      lines.push('Handout log:');
      for (const h of recent) {
        const timeStr = formatTimeShort(h.timestamp);
        lines.push(`  * ${h.attendeeName} — ${getStockItem(h.itemId).label} from ${h.point} (${timeStr}, by ${h.volunteerCode})`);
      }
    }

    return lines.join('\n');
  }

  function loadSampleData() {
    const now = Date.now();
    const min = 60 * 1000;

    // Made-up demo team (one leader + one volunteer for every group, no real phone numbers)
    state.people = [
      { id: 'demo-org-1', code: 'BR-1001', name: 'Ananya Rao', phone: '', role: 'Organiser', group: null, createdAt: new Date(now - 120 * min).toISOString() },
      { id: 'demo-lead-st', code: 'BR-2001', name: 'Rohan Kulkarni', phone: '', role: 'Group Leader', group: 'stock', createdAt: new Date(now - 115 * min).toISOString() },
      { id: 'demo-vol-st', code: 'BR-2002', name: 'Meera Nair', phone: '', role: 'Volunteer', group: 'stock', createdAt: new Date(now - 110 * min).toISOString() },
      { id: 'demo-lead-ci', code: 'BR-3001', name: 'Kabir Shetty', phone: '', role: 'Group Leader', group: 'checkin', createdAt: new Date(now - 105 * min).toISOString() },
      { id: 'demo-vol-ci', code: 'BR-3002', name: 'Priya Menon', phone: '', role: 'Volunteer', group: 'checkin', createdAt: new Date(now - 100 * min).toISOString() },
      { id: 'demo-lead-vf', code: 'BR-4001', name: 'Siddharth Joshi', phone: '', role: 'Group Leader', group: 'verification', createdAt: new Date(now - 95 * min).toISOString() },
      { id: 'demo-vol-vf', code: 'BR-4002', name: 'Neha Verma', phone: '', role: 'Volunteer', group: 'verification', createdAt: new Date(now - 92 * min).toISOString() },
      { id: 'demo-lead-rw', code: 'BR-5001', name: 'Vikram Desai', phone: '', role: 'Group Leader', group: 'rewards', createdAt: new Date(now - 90 * min).toISOString() },
      { id: 'demo-vol-rw', code: 'BR-5002', name: 'Divya Iyer', phone: '', role: 'Volunteer', group: 'rewards', createdAt: new Date(now - 85 * min).toISOString() },
    ];

    // Stock across 3 collection points:
    // - Blankets: College NSS desk (2) is low vs limit 5; Temple collection box (8) & Shop counter (6) have spare (total 16 > 5 => "1 point low")
    // - Jackets: total 5 <= limit 6 => shows LOW badge on Total row
    // - Sweaters: healthy across all points => OK
    state.stock = {
      points: {
        'College NSS desk': { blankets: 2, jackets: 2, sweaters: 10 },
        'Temple collection box': { blankets: 8, jackets: 2, sweaters: 9 },
        'Shop counter': { blankets: 6, jackets: 1, sweaters: 8 },
      },
      limits: { blankets: 5, jackets: 6, sweaters: 5 },
    };

    state.attendees = [
      { id: 'att-1', name: 'Asha Devi', createdAt: new Date(now - 55 * min).toISOString(), checkedInAt: new Date(now - 50 * min).toISOString(), verifiedAt: new Date(now - 45 * min).toISOString(), verifiedBy: 'BR-4001' },
      { id: 'att-2', name: 'Ramesh Gowda', createdAt: new Date(now - 48 * min).toISOString(), checkedInAt: new Date(now - 44 * min).toISOString(), verifiedAt: new Date(now - 40 * min).toISOString(), verifiedBy: 'BR-4001' },
      { id: 'att-3', name: 'Farida Begum', createdAt: new Date(now - 36 * min).toISOString(), checkedInAt: new Date(now - 32 * min).toISOString(), verifiedAt: new Date(now - 28 * min).toISOString(), verifiedBy: 'BR-4002' },
      { id: 'att-4', name: 'Suresh Babu', createdAt: new Date(now - 25 * min).toISOString(), checkedInAt: new Date(now - 22 * min).toISOString(), verifiedAt: new Date(now - 18 * min).toISOString(), verifiedBy: 'BR-4001' },
      { id: 'att-5', name: 'Lakshmi Narayan', createdAt: new Date(now - 15 * min).toISOString(), checkedInAt: new Date(now - 12 * min).toISOString(), verifiedAt: new Date(now - 8 * min).toISOString(), verifiedBy: 'BR-4002' },
      { id: 'att-6', name: 'Imran Khan', createdAt: new Date(now - 10 * min).toISOString(), checkedInAt: new Date(now - 7 * min).toISOString(), verifiedAt: null, verifiedBy: null },
      { id: 'att-7', name: 'Kavitha Murthy', createdAt: new Date(now - 4 * min).toISOString(), checkedInAt: null, verifiedAt: null, verifiedBy: null },
    ];

    // 6 blanket handouts over the past ~15 minutes => pace ~0.4/min => 16 left ≈ 40 minutes left
    state.handouts = [
      { id: 'ho-1', attendeeId: 'att-1', attendeeName: 'Asha Devi', itemId: 'blankets', point: 'College NSS desk', volunteerCode: 'BR-5002', volunteerName: 'Divya Iyer', timestamp: new Date(now - 15 * min).toISOString() },
      { id: 'ho-2', attendeeId: 'att-2', attendeeName: 'Ramesh Gowda', itemId: 'blankets', point: 'College NSS desk', volunteerCode: 'BR-5002', volunteerName: 'Divya Iyer', timestamp: new Date(now - 12 * min).toISOString() },
      { id: 'ho-3', attendeeId: 'att-3', attendeeName: 'Farida Begum', itemId: 'blankets', point: 'Temple collection box', volunteerCode: 'BR-5001', volunteerName: 'Vikram Desai', timestamp: new Date(now - 9 * min).toISOString() },
      { id: 'ho-4', attendeeId: 'att-4', attendeeName: 'Suresh Babu', itemId: 'blankets', point: 'Shop counter', volunteerCode: 'BR-5002', volunteerName: 'Divya Iyer', timestamp: new Date(now - 6 * min).toISOString() },
      { id: 'ho-5', attendeeId: 'att-1', attendeeName: 'Asha Devi', itemId: 'blankets', point: 'College NSS desk', volunteerCode: 'BR-5002', volunteerName: 'Divya Iyer', timestamp: new Date(now - 3 * min).toISOString() },
      { id: 'ho-6', attendeeId: 'att-2', attendeeName: 'Ramesh Gowda', itemId: 'blankets', point: 'Temple collection box', volunteerCode: 'BR-5001', volunteerName: 'Vikram Desai', timestamp: new Date(now - 1 * min).toISOString() },
      { id: 'ho-7', attendeeId: 'att-3', attendeeName: 'Farida Begum', itemId: 'jackets', point: 'College NSS desk', volunteerCode: 'BR-5002', volunteerName: 'Divya Iyer', timestamp: new Date(now - 14 * min).toISOString() },
      { id: 'ho-8', attendeeId: 'att-4', attendeeName: 'Suresh Babu', itemId: 'jackets', point: 'Shop counter', volunteerCode: 'BR-5001', volunteerName: 'Vikram Desai', timestamp: new Date(now - 4 * min).toISOString() },
    ];

    // Example partner contacts (no real phone numbers)
    state.partners = [
      { id: 'ptn-1', name: 'College NSS unit', gives: ['blankets', 'jackets'], note: 'Example contact — add phone number if needed', phone: '' },
      { id: 'ptn-2', name: 'Temple trust', gives: ['blankets', 'sweaters'], note: 'Example contact — add phone number if needed', phone: '' },
    ];

    state.whatsapp.itemId = 'blankets';
    state.whatsapp.partnerId = 'ptn-1';
    state.whatsapp.qty = '';
    state.rewardFeedback = null;
    state.rewardSelectedAttendeeId = '';
    state.rewardSearch = '';
    state.rewardItemId = 'blankets';
    state.rewardPoint = 'College NSS desk';

    state.activityLog = [
      { id: 'act-1', text: 'Handed out 1 blanket to Ramesh Gowda (Temple collection box)', actorCode: 'BR-5001', actorName: 'Vikram Desai', timestamp: new Date(now - 1 * min).toISOString() },
      { id: 'act-2', text: 'Handed out 1 blanket to Asha Devi (College NSS desk)', actorCode: 'BR-5002', actorName: 'Divya Iyer', timestamp: new Date(now - 3 * min).toISOString() },
      { id: 'act-3', text: 'Handed out 1 jacket to Suresh Babu (Shop counter)', actorCode: 'BR-5001', actorName: 'Vikram Desai', timestamp: new Date(now - 4 * min).toISOString() },
      { id: 'act-4', text: 'Verified Lakshmi Narayan', actorCode: 'BR-4002', actorName: 'Neha Verma', timestamp: new Date(now - 8 * min).toISOString() },
      { id: 'act-5', text: 'Checked in Imran Khan', actorCode: 'BR-3002', actorName: 'Priya Menon', timestamp: new Date(now - 7 * min).toISOString() },
      { id: 'act-6', text: 'Sample data loaded (Organiser + 4 groups)', actorCode: 'BR-1001', actorName: 'Ananya Rao', timestamp: new Date(now).toISOString() },
    ];
    state.demoLoaded = true;

    writeStorage(STORAGE_KEYS.people, state.people);
    saveStock();
    saveAttendees();
    saveHandouts();
    savePartners();
    writeStorage(STORAGE_KEYS.activity, state.activityLog);
    localStorage.setItem(STORAGE_KEYS.demoLoaded, 'true');
    ensureGroupPins();

    // Sign in as Organiser automatically if nobody is signed in (or previous user no longer exists)
    if (!getCurrentUser()) {
      state.currentUserCode = 'BR-1001';
      state.groupFilter = 'dashboard';
      localStorage.setItem(STORAGE_KEYS.session, 'BR-1001');
    }

    updateSessionChip();
    renderDemoCodesTables();
    renderRegisterView();
    if (state.activeView === 'groups') {
      renderGroupsView();
    } else {
      setActiveView('groups');
    }
    showToast('Sample data loaded. Demo codes shown on Dashboard & Access.');
  }

  function renderDemoCodesTableHtml() {
    if (!state.demoLoaded || state.people.length === 0) return '';
    const rows = state.people.map((person) => {
      const grp = person.group ? getGroupById(person.group)?.name : 'All groups';
      return `
        <tr>
          <td><strong>${escapeHtml(person.name)}</strong></td>
          <td><span class="badge ${roleBadgeClass(person.role)}">${escapeHtml(person.role)}</span></td>
          <td>${escapeHtml(grp || 'All groups')}</td>
          <td><span class="code-pill">${escapeHtml(person.code)}</span></td>
          <td>
            <div class="work-row-actions">
              <button type="button" class="btn-secondary btn-sm" data-action="copy-code" data-code="${escapeHtml(person.code)}">Copy</button>
              <button type="button" class="btn-secondary btn-sm" data-action="use-code" data-code="${escapeHtml(person.code)}">Use</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <div class="card demo-codes-card">
        <div class="card-header-row">
          <div>
            <h3 class="card-title">Demo Team Codes</h3>
            <p class="muted" style="font-size:0.82rem">Copy any code to test Organiser, Group Leader, or Volunteer access.</p>
          </div>
        </div>
        <div class="stock-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Group</th>
                <th>Code</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderDemoCodesTables() {
    const html = renderDemoCodesTableHtml();
    const user = getCurrentUser();
    const showAccessTable = Boolean(html && (!user || isOrganiser(user)));
    if (els.demoCodesAccessMount) {
      els.demoCodesAccessMount.innerHTML = showAccessTable ? html : '';
      els.demoCodesAccessMount.classList.toggle('hidden', !showAccessTable);
    }
  }

  function handleResetAll(buttonEl) {
    const user = getCurrentUser();
    if (user && !isOrganiser(user)) {
      showToast('Only an Organiser can reset all data.');
      return;
    }

    const now = Date.now();
    // Two-click confirmation directly on the button (no browser alert/confirm popups)
    if (now > state.resetArmedUntil) {
      state.resetArmedUntil = now + 4500;
      document.querySelectorAll('button[data-action="reset-all"]').forEach((btn) => {
        btn.classList.add('confirming');
        btn.textContent = 'Click again to confirm';
      });
      clearTimeout(resetConfirmTimer);
      resetConfirmTimer = setTimeout(() => {
        state.resetArmedUntil = 0;
        document.querySelectorAll('button[data-action="reset-all"]').forEach((btn) => {
          btn.classList.remove('confirming');
          btn.textContent = 'Reset all data';
        });
      }, 4500);
      return;
    }

    // Confirmed — clear all app data except theme preference
    state.resetArmedUntil = 0;
    clearTimeout(resetConfirmTimer);
    document.querySelectorAll('button[data-action="reset-all"]').forEach((btn) => {
      btn.classList.remove('confirming');
      btn.textContent = 'Reset all data';
    });

    Object.entries(STORAGE_KEYS).forEach(([key, storageKey]) => {
      if (key !== 'theme') localStorage.removeItem(storageKey);
    });

    state.people = [];
    state.stock = createDefaultStock();
    state.attendees = [];
    state.handouts = [];
    state.partners = [];
    state.activityLog = [];
    state.demoLoaded = false;
    state.currentUserCode = null;
    state.lastRegisteredCode = null;
    state.groupFilter = 'dashboard';
    state.rewardFeedback = null;
    state.rewardSelectedAttendeeId = '';
    state.rewardSearch = '';
    state.whatsapp = { itemId: 'blankets', partnerId: '', language: 'en', qty: '' };
    ensureGroupPins();

    els.regSuccess.classList.add('hidden');
    updateSessionChip();
    renderDemoCodesTables();
    renderRegisterView();
    setActiveView('register');
    showToast('All data reset.');
  }

  // -------------------------------------------------------------------------
  // Low-Stock Alert Panel Renderer (shared by Dashboard & Stock screen)
  // -------------------------------------------------------------------------

  function renderLowStockAlert(alerts) {
    if (alerts.length === 0) {
      els.lowStockAlertMount.innerHTML = '';
      return;
    }

    // Keep WhatsApp item selector pointing to an active low item if possible
    if (!alerts.some((a) => a.item.id === state.whatsapp.itemId)) {
      state.whatsapp.itemId = alerts[0].item.id;
    }

    const summaryText = alerts.map((a) => {
      if (a.isTotalLow && a.lowPoints.length > 0) {
        return `${a.item.label}: ${a.total} total (limit ${a.limit})`;
      }
      const pts = a.lowPoints.map((p) => `${p.name}: ${p.qty}`).join(', ');
      return `${a.item.label} low at ${pts} (limit ${a.limit})`;
    }).join(' · ');

    // 1) Transfer suggestions
    const allTransfers = alerts.flatMap((a) => a.transfers);
    const noSpareItems = alerts.filter((a) => a.transfers.length === 0 && a.lowPoints.length > 0);
    let transferHtml = '';

    if (allTransfers.length > 0) {
      transferHtml += allTransfers.map((t) => `
        <li class="suggestion-item">
          <span>Move <strong>${t.moveQty} ${escapeHtml(t.itemLabel)}</strong> from <strong>${escapeHtml(t.from)}</strong> (${t.fromQty} in stock) to <strong>${escapeHtml(t.to)}</strong> (${t.toQty} in stock).</span>
          <button
            type="button"
            class="btn-secondary btn-sm"
            data-action="quick-transfer"
            data-item="${escapeHtml(t.itemId)}"
            data-from="${escapeHtml(t.from)}"
            data-to="${escapeHtml(t.to)}"
            data-qty="${t.moveQty}"
          >Move ${t.moveQty}</button>
        </li>
      `).join('');
    }
    if (noSpareItems.length > 0) {
      transferHtml += noSpareItems.map((a) => `
        <li class="suggestion-item">
          <span>No other collection point has spare <strong>${escapeHtml(a.item.label.toLowerCase())}</strong> above the limit (${a.limit}).</span>
        </li>
      `).join('');
    }
    if (!transferHtml) {
      transferHtml = '<li class="suggestion-item"><span class="muted">No transfers available.</span></li>';
    }

    // 2) Partner contacts suggestion
    const lowItemIds = new Set(alerts.map((a) => a.item.id));
    const matchingPartners = state.partners.filter((p) => p.gives.some((g) => lowItemIds.has(g)));
    let partnerSuggestHtml = '';

    if (state.partners.length === 0) {
      partnerSuggestHtml = `<p class="muted">No partner contacts entered yet. Add contacts in the Dashboard to get suggestions here.</p>`;
    } else if (matchingPartners.length === 0) {
      partnerSuggestHtml = `<p class="muted">None of your saved partner contacts are tagged for the low item(s). Check the Partner contacts list on the Dashboard.</p>`;
    } else {
      partnerSuggestHtml = `<ul class="suggestion-list">${matchingPartners.map((p) => {
        const matchedLabels = p.gives.filter((g) => lowItemIds.has(g)).map((g) => getStockItem(g).label).join(', ');
        return `
          <li class="suggestion-item">
            <div>
              <strong>${escapeHtml(p.name)}</strong>
              <div class="muted" style="font-size:0.78rem">Gives: ${escapeHtml(matchedLabels)}${p.note ? ` · ${escapeHtml(p.note)}` : ''}</div>
            </div>
            <button type="button" class="btn-secondary btn-sm" data-action="pick-partner-msg" data-partner="${escapeHtml(p.id)}">Draft msg</button>
          </li>
        `;
      }).join('')}</ul>`;
    }

    // 3) Burn-rate duration estimates
    const etaHtml = alerts.map((a) => `
      <li class="suggestion-item">
        <div>
          <strong>${escapeHtml(a.item.label)}</strong> (${a.total} left)
          <div class="muted" style="font-size:0.78rem">${escapeHtml(a.eta.detail)}</div>
        </div>
        <span class="eta-pill ${a.eta.critical ? 'critical' : ''}">${escapeHtml(a.eta.label)}</span>
      </li>
    `).join('');

    // 4) WhatsApp message composer (EN / KN / HI)
    const wa = buildWhatsAppMessage(alerts);
    const itemOptions = STOCK_ITEMS.map((item) =>
      `<option value="${item.id}" ${state.whatsapp.itemId === item.id ? 'selected' : ''}>${escapeHtml(item.label)}</option>`
    ).join('');
    const partnerOptions = `<option value="">General greeting (no contact selected)</option>` +
      state.partners.map((p) =>
        `<option value="${escapeHtml(p.id)}" ${state.whatsapp.partnerId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}${p.phone ? ` (${escapeHtml(p.phone)})` : ''}</option>`
      ).join('');

    els.lowStockAlertMount.innerHTML = `
      <section class="low-stock-panel" role="alert">
        <div class="alert-head">
          <div>
            <div class="alert-title">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              Low-stock alert (${alerts.length} ${alerts.length === 1 ? 'item' : 'items'})
            </div>
            <p class="alert-subtitle">${escapeHtml(summaryText)}</p>
          </div>
          <span class="status-badge status-low">Action needed</span>
        </div>

        <div class="alert-grid">
          <div class="alert-subcard">
            <h4>1. Move spare stock</h4>
            <ul class="suggestion-list">${transferHtml}</ul>
          </div>

          <div class="alert-subcard">
            <h4>2. Suggested partner contacts</h4>
            ${partnerSuggestHtml}
          </div>

          <div class="alert-subcard full-span">
            <h4>3. Estimated time left (from handout pace)</h4>
            <ul class="suggestion-list">${etaHtml}</ul>
          </div>

          <div class="alert-subcard full-span">
            <h4>4. WhatsApp request message</h4>
            <div class="whatsapp-controls">
              <div class="field">
                <label for="waItemSelect">Item</label>
                <select id="waItemSelect" class="input-sm">${itemOptions}</select>
              </div>
              <div class="field">
                <label for="waPartnerSelect">Partner contact</label>
                <select id="waPartnerSelect" class="input-sm">${partnerOptions}</select>
              </div>
              <div class="field">
                <label for="waQtyInput">Quantity requested</label>
                <input id="waQtyInput" type="number" min="1" class="input-sm" value="${escapeHtml(state.whatsapp.qty || wa.qty)}">
              </div>
              <div class="field">
                <label for="waLangSelect">Language</label>
                <select id="waLangSelect" class="input-sm">
                  <option value="en" ${state.whatsapp.language === 'en' ? 'selected' : ''}>English</option>
                  <option value="kn" ${state.whatsapp.language === 'kn' ? 'selected' : ''}>Kannada (ಕನ್ನಡ)</option>
                  <option value="hi" ${state.whatsapp.language === 'hi' ? 'selected' : ''}>Hindi (हिन्दी)</option>
                </select>
              </div>
            </div>
            <textarea id="waMessagePreview" class="whatsapp-preview" readonly aria-label="WhatsApp message preview">${escapeHtml(wa.message)}</textarea>
            <div class="whatsapp-actions">
              <button type="button" class="btn-secondary btn-sm" data-action="copy-wa">Copy message</button>
              <a class="btn-whatsapp" href="${escapeHtml(wa.waUrl)}" target="_blank" rel="noopener noreferrer">Open in WhatsApp</a>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // -------------------------------------------------------------------------
  // Dashboard Renderer (Organisers & Group Leaders)
  // -------------------------------------------------------------------------

  function renderDashboard(user, alerts) {
    const totalStock = getTotalStockAll();
    const stockBreakdown = STOCK_ITEMS.map((i) => `${i.label}: ${getItemTotal(i.id)}`).join(' · ');
    const checkedInCount = state.attendees.filter((a) => Boolean(a.checkedInAt)).length;
    const verifiedCount = state.attendees.filter((a) => Boolean(a.verifiedAt)).length;
    const handedOutCount = state.handouts.length;
    const handoutBreakdown = STOCK_ITEMS.map((i) => {
      const n = state.handouts.filter((h) => h.itemId === i.id).length;
      return `${i.label}: ${n}`;
    }).join(' · ');

    const lowItemIds = new Set(alerts.map((a) => a.item.id));
    const isOrganiser = user.role === 'Organiser';

    // Quick stock summary table (show LOW only when total <= limit)
    const pointNames = getPointNames();
    const summaryRows = STOCK_ITEMS.map((item) => {
      const total = getItemTotal(item.id);
      const limit = Number(state.stock.limits[item.id] ?? 10);
      const isTotalLow = total <= limit;
      const lowPointCount = pointNames.filter((p) => (state.stock.points[p][item.id] || 0) <= limit).length;
      const eta = estimateStockDuration(item.id, total);

      let statusHtml = '<span class="status-badge status-ok">OK</span>';
      if (isTotalLow) {
        statusHtml = '<span class="status-badge status-low">LOW</span>';
      } else if (lowPointCount > 0) {
        statusHtml = `<span class="status-note">${lowPointCount} ${lowPointCount === 1 ? 'point' : 'points'} low</span>`;
      }

      return `
        <tr>
          <td><strong>${escapeHtml(item.label)}</strong></td>
          <td class="mono-code">${total}</td>
          <td class="mono-code">${limit}</td>
          <td>${statusHtml}</td>
          <td class="muted">${escapeHtml(eta.label)}</td>
        </tr>
      `;
    }).join('');

    // Partner contacts list & add form
    const partnersListHtml = state.partners.length === 0
      ? `<p class="muted">No partner contacts added yet.${isOrganiser ? ' Use the form above to add one.' : ' Organisers can add contacts here.'}</p>`
      : `<div class="work-list">${state.partners.map((p) => {
          const isMatch = p.gives.some((g) => lowItemIds.has(g));
          const tags = p.gives.map((g) => `<span class="badge badge-volunteer">${escapeHtml(getStockItem(g).label)}</span>`).join('');
          return `
            <div class="partner-row ${isMatch ? 'match' : ''}">
              <div>
                <strong>${escapeHtml(p.name)}</strong>
                ${isMatch ? '<span class="status-badge status-low" style="margin-left:6px">Matches low item</span>' : ''}
                <div class="partner-tags">${tags}</div>
                <div class="work-row-meta" style="margin-top:4px">
                  ${p.note ? `<span>${escapeHtml(p.note)}</span>` : ''}
                  ${p.phone ? `<span class="mono-code">${escapeHtml(p.phone)}</span>` : ''}
                </div>
              </div>
              <div class="work-row-actions">
                ${alerts.length > 0 ? `<button type="button" class="btn-secondary btn-sm" data-action="pick-partner-msg" data-partner="${escapeHtml(p.id)}">Draft msg</button>` : ''}
                ${isOrganiser ? `<button type="button" class="btn-danger-ghost" data-action="remove-partner" data-id="${escapeHtml(p.id)}">Remove</button>` : ''}
              </div>
            </div>
          `;
        }).join('')}</div>`;

    const partnerFormHtml = isOrganiser ? `
      <form id="partnerForm" class="form" style="margin-bottom:14px" novalidate>
        <div class="inline-form-row">
          <div class="field">
            <label for="partnerName">Partner name</label>
            <input id="partnerName" type="text" class="input-sm" placeholder="Enter contact name" required>
          </div>
          <div class="field">
            <label for="partnerPhone">WhatsApp / phone <span class="optional">(optional)</span></label>
            <input id="partnerPhone" type="tel" class="input-sm" placeholder="Optional phone number">
          </div>
        </div>
        <div class="field">
          <label>Usually gives</label>
          <div class="checkbox-group">
            ${STOCK_ITEMS.map((item) => `
              <label class="checkbox-pill">
                <input type="checkbox" name="partnerGives" value="${item.id}">
                <span>${escapeHtml(item.label)}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <div class="inline-form-row">
          <div class="field">
            <label for="partnerNote">Note <span class="optional">(optional)</span></label>
            <input id="partnerNote" type="text" class="input-sm" placeholder="e.g. extra details or availability">
          </div>
          <button type="submit" class="btn-primary btn-sm">Add contact</button>
        </div>
      </form>
    ` : '<p class="muted" style="margin-bottom:12px">Only organisers can add or remove partner contacts.</p>';

    // Recent handouts preview
    const recentHandouts = state.handouts.slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 6);
    const recentHtml = recentHandouts.length === 0
      ? '<p class="muted">No items handed out yet.</p>'
      : `<div class="work-list">${recentHandouts.map((h) => `
          <div class="work-row">
            <div class="work-row-main">
              <div class="work-row-title">
                <span>${escapeHtml(h.attendeeName)}</span>
                <span class="badge badge-organiser">${escapeHtml(getStockItem(h.itemId).label)}</span>
              </div>
              <div class="work-row-meta">
                <span>From ${escapeHtml(h.point)}</span>
                <span>${escapeHtml(formatTimeShort(h.timestamp))}</span>
              </div>
            </div>
            <span class="code-pill" title="Volunteer code">${escapeHtml(h.volunteerCode)}</span>
          </div>
        `).join('')}</div>`;

    // Activity log (Organiser only)
    const activityHtml = state.activityLog.length === 0
      ? '<p class="muted">No activity recorded yet.</p>'
      : `<div class="activity-log-list">${state.activityLog.slice(0, 40).map((entry) => `
          <div class="activity-row">
            <div class="activity-text">
              <span>${escapeHtml(entry.text)}</span>
            </div>
            <div class="activity-meta">
              ${entry.actorCode ? `<span class="code-pill">${escapeHtml(entry.actorCode)}</span>` : ''}
              <span>${escapeHtml(formatTimeShort(entry.timestamp))}</span>
            </div>
          </div>
        `).join('')}</div>`;

    els.dashboardMount.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card stock">
          <span class="kpi-label">Total Stock</span>
          <span class="kpi-value">${totalStock}</span>
          <span class="kpi-sub">${escapeHtml(stockBreakdown)}</span>
        </div>
        <div class="kpi-card checkin">
          <span class="kpi-label">Checked In</span>
          <span class="kpi-value">${checkedInCount}</span>
          <span class="kpi-sub">of ${state.attendees.length} registered attendees</span>
        </div>
        <div class="kpi-card verification">
          <span class="kpi-label">Verified</span>
          <span class="kpi-value">${verifiedCount}</span>
          <span class="kpi-sub">${Math.max(0, checkedInCount - verifiedCount)} awaiting verification</span>
        </div>
        <div class="kpi-card rewards">
          <span class="kpi-label">Handed Out</span>
          <span class="kpi-value">${handedOutCount}</span>
          <span class="kpi-sub">${escapeHtml(handoutBreakdown)}</span>
        </div>
      </div>

      ${renderDemoCodesTableHtml()}

      <div class="dashboard-two-col">
        <div class="card">
          <div class="card-header-row">
            <h3 class="card-title">Stock Overview</h3>
            <button type="button" class="btn-secondary btn-sm" data-action="copy-report">Copy report for AI planner</button>
          </div>
          <div class="stock-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Total</th>
                  <th>Limit</th>
                  <th>Status</th>
                  <th>Time left</th>
                </tr>
              </thead>
              <tbody>${summaryRows}</tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <h3 class="card-title">Recent Handouts</h3>
          ${recentHtml}
        </div>
      </div>

      <div class="dashboard-two-col">
        <div class="card">
          <h3 class="card-title">Partner Contacts</h3>
          ${partnerFormHtml}
          ${partnersListHtml}
        </div>

        <div class="card">
          <div class="card-header-row">
            <h3 class="card-title">Full Activity Log</h3>
            <span class="stat-pill">${state.activityLog.length} events</span>
          </div>
          ${activityHtml}
        </div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // Group Work Screens (Stock, Check-in, Verification, Rewards)
  // -------------------------------------------------------------------------

  function renderStockWorkScreen(user) {
    const canEditLimits = canSeeAllGroups(user);
    const pointNames = getPointNames();

    const bodyRows = pointNames.map((pointName) => {
      const cells = STOCK_ITEMS.map((item) => {
        const qty = state.stock.points[pointName][item.id] || 0;
        const limit = Number(state.stock.limits[item.id] ?? 10);
        const isLow = qty <= limit;
        return `
          <td>
            <div class="qty-control">
              <button type="button" class="qty-btn" data-action="step-stock" data-point="${escapeHtml(pointName)}" data-item="${item.id}" data-delta="-1" aria-label="Decrease ${escapeHtml(item.label)} at ${escapeHtml(pointName)}">−</button>
              <input
                type="number"
                min="0"
                class="qty-input ${isLow ? 'low-val' : ''}"
                value="${qty}"
                data-action="set-stock"
                data-point="${escapeHtml(pointName)}"
                data-item="${item.id}"
                aria-label="${escapeHtml(item.label)} quantity at ${escapeHtml(pointName)}"
              >
              <button type="button" class="qty-btn" data-action="step-stock" data-point="${escapeHtml(pointName)}" data-item="${item.id}" data-delta="1" aria-label="Increase ${escapeHtml(item.label)} at ${escapeHtml(pointName)}">+</button>
              <button type="button" class="qty-btn wide" data-action="step-stock" data-point="${escapeHtml(pointName)}" data-item="${item.id}" data-delta="5">+5</button>
            </div>
          </td>
        `;
      }).join('');

      const rowTotal = STOCK_ITEMS.reduce((sum, item) => sum + (state.stock.points[pointName][item.id] || 0), 0);
      const canRemove = canEditLimits && pointNames.length > 1 && rowTotal === 0;

      return `
        <tr>
          <td>
            <strong>${escapeHtml(pointName)}</strong>
            ${canRemove ? `<div><button type="button" class="btn-danger-ghost" style="padding:2px 0;font-size:0.74rem" data-action="remove-point" data-point="${escapeHtml(pointName)}">Remove empty point</button></div>` : ''}
          </td>
          ${cells}
        </tr>
      `;
    }).join('');

    const totalCells = STOCK_ITEMS.map((item) => {
      const total = getItemTotal(item.id);
      const limit = Number(state.stock.limits[item.id] ?? 10);
      const isTotalLow = total <= limit;
      const lowPointCount = pointNames.filter((p) => (state.stock.points[p][item.id] || 0) <= limit).length;

      let statusHtml = '<span class="status-badge status-ok" style="margin-left:6px">OK</span>';
      if (isTotalLow) {
        statusHtml = '<span class="status-badge status-low" style="margin-left:6px">LOW</span>';
      } else if (lowPointCount > 0) {
        statusHtml = `<span class="status-note">${lowPointCount} ${lowPointCount === 1 ? 'point' : 'points'} low</span>`;
      }

      return `
        <td>
          <span class="mono-code">${total}</span>
          ${statusHtml}
        </td>
      `;
    }).join('');

    const limitCells = STOCK_ITEMS.map((item) => {
      const limit = Number(state.stock.limits[item.id] ?? 10);
      if (!canEditLimits) {
        return `<span class="mono-code">${limit}</span>`;
      }
      return `
        <div class="limit-cell">
          <input
            type="number"
            min="0"
            class="qty-input"
            id="limit-${item.id}"
            value="${limit}"
            aria-label="Low-stock limit for ${escapeHtml(item.label)}"
          >
          <button type="button" class="btn-secondary btn-sm" data-action="save-limit" data-item="${item.id}">Save</button>
        </div>
      `;
    });

    const pointOptions = pointNames.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
    const pointOptionsTo = pointNames.map((name, idx) =>
      `<option value="${escapeHtml(name)}" ${idx === (pointNames.length > 1 ? 1 : 0) ? 'selected' : ''}>${escapeHtml(name)}</option>`
    ).join('');
    const itemOptions = STOCK_ITEMS.map((i) => `<option value="${i.id}">${escapeHtml(i.label)}</option>`).join('');

    return `
      <div class="work-section">
        <div class="card">
          <div class="card-header-row">
            <div>
              <h3 class="card-title">Stock Inventory by Collection Point</h3>
              <p class="muted" style="font-size:0.84rem">Track blankets, jackets, and sweaters. Low-stock alerts trigger whenever a point or total reaches the item limit.</p>
            </div>
            <span class="stat-pill">${getTotalStockAll()} total items</span>
          </div>

          <div class="stock-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Collection Point</th>
                  ${STOCK_ITEMS.map((i) => `<th>${escapeHtml(i.label)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>${bodyRows}</tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  ${totalCells}
                </tr>
                <tr>
                  <td>Low-stock limit ${canEditLimits ? '' : '<div class="muted" style="font-weight:400;font-size:0.74rem">Set by organiser</div>'}</td>
                  ${limitCells.map((html) => `<td>${html}</td>`).join('')}
                </tr>
              </tfoot>
            </table>
          </div>

          <div class="section-divider ${canEditLimits ? 'dashboard-two-col' : ''}" style="margin-bottom:0">
            ${canEditLimits ? `
            <form id="addPointForm" class="inline-form-row" novalidate>
              <div class="field">
                <label for="newPointName">Add collection point</label>
                <input id="newPointName" type="text" class="input-sm" placeholder="e.g. Point C" required>
              </div>
              <button type="submit" class="btn-secondary btn-sm">Add point</button>
            </form>` : ''}

            <form id="moveStockForm" class="inline-form-row" novalidate>
              <div class="field compact">
                <label for="moveItem">Item</label>
                <select id="moveItem" class="input-sm">${itemOptions}</select>
              </div>
              <div class="field">
                <label for="moveFrom">From</label>
                <select id="moveFrom" class="input-sm">${pointOptions}</select>
              </div>
              <div class="field">
                <label for="moveTo">To</label>
                <select id="moveTo" class="input-sm">${pointOptionsTo}</select>
              </div>
              <div class="field compact">
                <label for="moveQty">Qty</label>
                <input id="moveQty" type="number" min="1" value="1" class="input-sm">
              </div>
              <button type="submit" class="btn-primary btn-sm">Move</button>
            </form>
          </div>
        </div>
      </div>
    `;
  }

  function renderCheckinWorkScreen() {
    const checkedInCount = state.attendees.filter((a) => Boolean(a.checkedInAt)).length;
    const waitingCount = state.attendees.length - checkedInCount;

    const filtered = state.attendees.filter((a) => {
      if (state.checkinFilter === 'waiting') return !a.checkedInAt;
      if (state.checkinFilter === 'checkedin') return Boolean(a.checkedInAt);
      if (state.checkinFilter === 'verified') return Boolean(a.verifiedAt);
      return true;
    });

    const listHtml = state.attendees.length === 0
      ? '<div class="empty-state"><p>No attendees registered yet.</p><p>Add someone above to check them in.</p></div>'
      : filtered.length === 0
        ? '<div class="empty-state"><p>No attendees match this filter.</p></div>'
        : `<div class="work-list">${filtered.map((a) => {
            const handouts = getAttendeeHandouts(a.id);
            const badges = [];
            if (handouts.length > 0) {
              badges.push(`<span class="status-badge status-rewarded">Received (${handouts.length})</span>`);
            } else if (a.verifiedAt) {
              badges.push(`<span class="status-badge status-verified">Verified</span>`);
            } else if (a.checkedInAt) {
              badges.push(`<span class="status-badge status-checkedin">Checked in</span>`);
            } else {
              badges.push(`<span class="status-badge status-waiting">Waiting</span>`);
            }

            const actionHtml = !a.checkedInAt
              ? `<button type="button" class="btn-success" data-action="mark-checkin" data-id="${escapeHtml(a.id)}">Mark checked in</button>`
              : !a.verifiedAt
                ? `<button type="button" class="btn-secondary btn-sm" data-action="undo-checkin" data-id="${escapeHtml(a.id)}">Undo</button>`
                : '';

            return `
              <div class="work-row">
                <div class="work-row-main">
                  <div class="work-row-title">
                    <span>${escapeHtml(a.name)}</span>
                    ${badges.join('')}
                  </div>
                  <div class="work-row-meta">
                    <span>Added ${escapeHtml(formatTimeShort(a.createdAt))}</span>
                    ${a.checkedInAt ? `<span>Checked in ${escapeHtml(formatTimeShort(a.checkedInAt))}</span>` : ''}
                  </div>
                </div>
                <div class="work-row-actions">
                  ${actionHtml}
                </div>
              </div>
            `;
          }).join('')}</div>`;

    return `
      <div class="work-section">
        <div class="card">
          <div class="card-header-row">
            <div>
              <h3 class="card-title">Check-in Desk</h3>
              <p class="muted" style="font-size:0.84rem">Register attendees by name and mark each person checked in.</p>
            </div>
            <span class="stat-pill">${checkedInCount} checked in · ${waitingCount} waiting</span>
          </div>

          <form id="checkinForm" class="inline-form-row" style="margin-bottom:18px" novalidate>
            <div class="field">
              <label for="attendeeNameInput">Attendee name</label>
              <input id="attendeeNameInput" type="text" class="input-sm" placeholder="Enter attendee name" required>
            </div>
            <button type="submit" class="btn-secondary btn-sm" data-mode="add">Add attendee</button>
            <button type="submit" class="btn-primary btn-sm" data-mode="checkin">Add &amp; check in</button>
          </form>

          <div class="pill-row" style="margin-bottom:14px">
            <button type="button" class="filter-pill ${state.checkinFilter === 'all' ? 'active' : ''}" data-action="checkin-filter" data-filter="all">All (${state.attendees.length})</button>
            <button type="button" class="filter-pill ${state.checkinFilter === 'waiting' ? 'active' : ''}" data-action="checkin-filter" data-filter="waiting">Waiting (${waitingCount})</button>
            <button type="button" class="filter-pill ${state.checkinFilter === 'checkedin' ? 'active' : ''}" data-action="checkin-filter" data-filter="checkedin">Checked in (${checkedInCount})</button>
            <button type="button" class="filter-pill ${state.checkinFilter === 'verified' ? 'active' : ''}" data-action="checkin-filter" data-filter="verified">Verified</button>
          </div>

          ${listHtml}
        </div>
      </div>
    `;
  }

  function renderVerificationWorkScreen() {
    const checkedIn = state.attendees.filter((a) => Boolean(a.checkedInAt));
    const verifiedCount = checkedIn.filter((a) => Boolean(a.verifiedAt)).length;
    const pendingCount = checkedIn.length - verifiedCount;

    const filtered = checkedIn.filter((a) => {
      if (state.verifyFilter === 'pending') return !a.verifiedAt;
      if (state.verifyFilter === 'verified') return Boolean(a.verifiedAt);
      return true;
    });

    const listHtml = checkedIn.length === 0
      ? '<div class="empty-state"><p>No checked-in attendees yet.</p><p>Once the Check-in group marks someone checked in, they will appear here.</p></div>'
      : filtered.length === 0
        ? '<div class="empty-state"><p>No attendees match this filter.</p></div>'
        : `<div class="work-list">${filtered.map((a) => `
            <div class="work-row">
              <div class="work-row-main">
                <div class="work-row-title">
                  <span>${escapeHtml(a.name)}</span>
                  <span class="status-badge ${a.verifiedAt ? 'status-verified' : 'status-checkedin'}">${a.verifiedAt ? 'Verified' : 'Checked in'}</span>
                </div>
                <div class="work-row-meta">
                  <span>Checked in ${escapeHtml(formatTimeShort(a.checkedInAt))}</span>
                  ${a.verifiedAt ? `<span>Verified ${escapeHtml(formatTimeShort(a.verifiedAt))} by ${escapeHtml(a.verifiedBy || '')}</span>` : ''}
                </div>
              </div>
              <div class="work-row-actions">
                ${a.verifiedAt
                  ? '<span class="muted" style="font-size:0.82rem;font-weight:600">Ready for Rewards</span>'
                  : `<button type="button" class="btn-success" data-action="mark-verified" data-id="${escapeHtml(a.id)}">Mark verified</button>`}
              </div>
            </div>
          `).join('')}</div>`;

    return `
      <div class="work-section">
        <div class="card">
          <div class="card-header-row">
            <div>
              <h3 class="card-title">Verification Queue</h3>
              <p class="muted" style="font-size:0.84rem">Only checked-in people appear here. Mark each one verified so they can receive an item at Rewards.</p>
            </div>
            <span class="stat-pill">${pendingCount} pending · ${verifiedCount} verified</span>
          </div>

          <div class="pill-row" style="margin-bottom:14px">
            <button type="button" class="filter-pill ${state.verifyFilter === 'pending' ? 'active' : ''}" data-action="verify-filter" data-filter="pending">Needs verification (${pendingCount})</button>
            <button type="button" class="filter-pill ${state.verifyFilter === 'verified' ? 'active' : ''}" data-action="verify-filter" data-filter="verified">Verified (${verifiedCount})</button>
            <button type="button" class="filter-pill ${state.verifyFilter === 'all' ? 'active' : ''}" data-action="verify-filter" data-filter="all">All checked in (${checkedIn.length})</button>
          </div>

          ${listHtml}
        </div>
      </div>
    `;
  }

  function renderRewardsAttendeeListHtml(checkedIn) {
    const query = state.rewardSearch.trim().toLowerCase();
    const matches = checkedIn.filter((a) => !query || a.name.toLowerCase().includes(query));

    if (matches.length === 0) {
      return '<div class="empty-state" style="padding:18px"><p>No checked-in attendee matches your search.</p></div>';
    }

    return matches.map((a) => {
      const isVerified = Boolean(a.verifiedAt);
      const isSelected = state.rewardSelectedAttendeeId === a.id;
      const count = getAttendeeHandouts(a.id).length;
      return `
        <button
          type="button"
          class="reward-attendee-option ${isSelected ? 'selected' : ''} ${isVerified ? '' : 'unverified'}"
          data-action="select-reward-attendee"
          data-id="${escapeHtml(a.id)}"
        >
          <span>
            <strong>${escapeHtml(a.name)}</strong>
            ${count > 0 ? `<span class="muted" style="font-size:0.78rem"> · ${count} received</span>` : ''}
          </span>
          <span class="reward-attendee-meta">
            <span>Checked in ${escapeHtml(formatTimeShort(a.checkedInAt))}</span>
            <span class="status-badge ${isVerified ? 'status-verified' : 'status-low'}">${isVerified ? 'Verified' : 'Not verified'}</span>
          </span>
        </button>
      `;
    }).join('');
  }

  function renderRewardsWorkScreen(user) {
    // Show ALL checked-in attendees (including unverified ones) so the volunteer
    // can search/pick any checked-in person and get a clear block if unverified.
    const checkedIn = state.attendees.filter((a) => Boolean(a.checkedInAt));
    const pointNames = getPointNames();

    if (!state.rewardPoint || !pointNames.includes(state.rewardPoint)) {
      state.rewardPoint = pointNames[0] || '';
    }

    const selectedPerson = checkedIn.find((a) => a.id === state.rewardSelectedAttendeeId) || null;
    if (!selectedPerson && state.rewardSelectedAttendeeId) {
      state.rewardSelectedAttendeeId = '';
    }

    const itemOptions = STOCK_ITEMS.map((item) =>
      `<option value="${item.id}" ${state.rewardItemId === item.id ? 'selected' : ''}>${escapeHtml(item.label)} (${getItemTotal(item.id)} total left)</option>`
    ).join('');

    const pointOptions = pointNames.map((pt) => {
      const qty = state.stock.points[pt]?.[state.rewardItemId] ?? 0;
      return `<option value="${escapeHtml(pt)}" ${state.rewardPoint === pt ? 'selected' : ''}>${escapeHtml(pt)} (${qty} left)</option>`;
    }).join('');

    const feedbackHtml = state.rewardFeedback
      ? `<p id="rewardFeedback" class="${state.rewardFeedback.type === 'success' ? 'form-success' : 'form-error'}" style="margin-top:12px" role="alert">${escapeHtml(state.rewardFeedback.text)}</p>`
      : '';

    const handoutFormHtml = checkedIn.length === 0
      ? '<div class="empty-state"><p>No checked-in attendees yet.</p><p>Check someone in first. Only verified attendees can receive items.</p></div>'
      : `
        <div class="reward-picker">
          <div class="field">
            <label for="rewardSearchInput">Search or pick a checked-in person</label>
            <input
              id="rewardSearchInput"
              type="search"
              class="input-sm"
              placeholder="Type attendee name…"
              value="${escapeHtml(state.rewardSearch)}"
              autocomplete="off"
            >
          </div>
          <div id="rewardAttendeeList" class="reward-attendee-list">${renderRewardsAttendeeListHtml(checkedIn)}</div>
        </div>

        <form id="handoutForm" class="inline-form-row" novalidate>
          <div class="field">
            <label for="rewardSelectedDisplay">Selected person</label>
            <input
              id="rewardSelectedDisplay"
              type="text"
              class="input-sm"
              value="${escapeHtml(selectedPerson ? selectedPerson.name : '')}"
              placeholder="Pick someone from the list above"
              readonly
            >
          </div>
          <div class="field compact">
            <label for="rewardItem">Item</label>
            <select id="rewardItem" class="input-sm">${itemOptions}</select>
          </div>
          <div class="field">
            <label for="rewardPoint">Collection point</label>
            <select id="rewardPoint" class="input-sm">${pointOptions}</select>
          </div>
          <button type="submit" class="btn-primary btn-sm">Hand out item</button>
        </form>
        ${feedbackHtml}
        <p class="muted" style="font-size:0.8rem;margin-top:10px">Saved with your volunteer code: <span class="mono-code">${escapeHtml(user.code)}</span></p>
      `;

    const sortedHandouts = state.handouts.slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    const logHtml = sortedHandouts.length === 0
      ? '<div class="empty-state"><p>No items handed out yet.</p></div>'
      : `<div class="work-list">${sortedHandouts.map((h) => `
          <div class="work-row">
            <div class="work-row-main">
              <div class="work-row-title">
                <span>${escapeHtml(h.attendeeName)}</span>
                <span class="status-badge status-rewarded">${escapeHtml(getStockItem(h.itemId).singular)}</span>
              </div>
              <div class="work-row-meta">
                <span>${escapeHtml(formatTimeShort(h.timestamp))}</span>
                <span>From ${escapeHtml(h.point)}</span>
                <span>By ${escapeHtml(h.volunteerName || h.volunteerCode)}</span>
              </div>
            </div>
            <span class="code-pill" title="Volunteer code">${escapeHtml(h.volunteerCode)}</span>
          </div>
        `).join('')}</div>`;

    return `
      <div class="work-section">
        <div class="card">
          <div class="card-header-row">
            <div>
              <h3 class="card-title">Hand Out Rewards</h3>
              <p class="muted" style="font-size:0.84rem">Items can only be handed out to attendees who are checked in and verified. Unverified people are blocked.</p>
            </div>
            <span class="stat-pill">${state.handouts.length} handed out</span>
          </div>
          ${handoutFormHtml}
        </div>

        <div class="card">
          <h3 class="card-title">Handout Log</h3>
          ${logHtml}
        </div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // Groups View & QR Code Rendering
  // -------------------------------------------------------------------------

  function regenerateGroupPin(groupId) {
    const user = getCurrentUser();
    if (!canResetGroupPin(user, groupId)) {
      showToast('You do not have permission to reset this group PIN.');
      return;
    }

    let nextPin = randomFourDigits();
    // Avoid generating the exact same PIN back-to-back
    while (nextPin === state.groupPins[groupId]) {
      nextPin = randomFourDigits();
    }
    state.groupPins[groupId] = nextPin;
    writeStorage(STORAGE_KEYS.groups, state.groupPins);
    addActivity(`Reset ${getGroupById(groupId).name} PIN`, user);
    renderGroupsView();
    showToast(`Updated ${getGroupById(groupId).name} PIN.`);
  }

  function renderQrCode(container, pinText) {
    container.innerHTML = '';

    // QRCode constructor is provided by qrcode.min.js loaded from cdnjs
    if (typeof window.QRCode !== 'function') {
      container.innerHTML =
        `<div class="qr-fallback">QR unavailable offline.<br>PIN: <strong>${escapeHtml(pinText)}</strong></div>`;
      return;
    }

    new window.QRCode(container, {
      text: pinText,
      width: 124,
      height: 124,
      colorDark: '#000000',
      colorLight: '#ffffff',
      correctLevel: window.QRCode.CorrectLevel.M,
    });
  }

  function renderGroupFilterPills(visible, alertCount) {
    els.groupFilterPills.classList.toggle('hidden', !visible);
    if (!visible) return;

    const options = [
      { id: 'dashboard', label: alertCount > 0 ? `Dashboard (${alertCount} low)` : 'Dashboard' },
      { id: 'cards', label: 'Group Cards (PIN & QR)' },
      ...GROUPS.map((g) => ({ id: g.id, label: g.name })),
    ];

    els.groupFilterPills.innerHTML = options.map((opt) => `
      <button
        type="button"
        class="filter-pill ${state.groupFilter === opt.id ? 'active' : ''}"
        role="tab"
        aria-selected="${state.groupFilter === opt.id}"
        data-filter="${opt.id}"
      >
        ${escapeHtml(opt.label)}
      </button>
    `).join('');
  }

  function renderGroupsView() {
    const user = getCurrentUser();
    if (!user) {
      setActiveView('access');
      return;
    }

    const organiserAccess = isOrganiser(user);
    const leaderAccess = isGroupLeader(user);
    const alerts = getLowStockAlerts();

    // Ensure valid workspace selection strictly by role
    if (organiserAccess) {
      const valid = new Set(['dashboard', 'cards', ...GROUPS.map((g) => g.id)]);
      if (!valid.has(state.groupFilter)) state.groupFilter = 'dashboard';
    } else {
      // Group Leaders and Volunteers can ONLY access their own group
      state.groupFilter = user.group;
    }

    // Header & access scope indicator
    if (organiserAccess) {
      els.groupsSubtitle.textContent = `Signed in as ${user.name} — access to dashboard and all four groups.`;
      els.accessScopeBadge.textContent = 'Access: All 4 groups';
      els.accessScopeBadge.className = 'scope-badge full';
    } else {
      const ownGroup = getGroupById(user.group);
      els.groupsSubtitle.textContent = leaderAccess
        ? `Signed in as ${user.name} — managing ${ownGroup ? ownGroup.name : 'your group'}.`
        : `Signed in as ${user.name} — assigned to ${ownGroup ? ownGroup.name : 'your group'}.`;
      els.accessScopeBadge.textContent = `Access: ${ownGroup ? ownGroup.name : 'Assigned group'} only`;
      els.accessScopeBadge.className = 'scope-badge restricted';
    }

    // Show event-wide utility buttons strictly for Organisers
    els.groupsPlannerBtn.classList.toggle('hidden', !organiserAccess);
    els.groupsSampleBtn.classList.toggle('hidden', !organiserAccess);
    els.groupsResetBtn.classList.toggle('hidden', !organiserAccess);

    renderGroupFilterPills(organiserAccess, alerts.length);

    const activeTab = state.groupFilter;

    // Show low-stock alert panel only on Organiser Dashboard and Stock work screen
    const showLowStock = (organiserAccess && activeTab === 'dashboard') || activeTab === 'stock';
    if (showLowStock) {
      renderLowStockAlert(alerts);
    } else {
      els.lowStockAlertMount.innerHTML = '';
    }

    // Dashboard (Organisers only)
    if (organiserAccess && activeTab === 'dashboard') {
      els.dashboardMount.classList.remove('hidden');
      renderDashboard(user, alerts);
    } else {
      els.dashboardMount.classList.add('hidden');
      els.dashboardMount.innerHTML = '';
    }

    // Demo codes table on Group Cards tab (Organisers only)
    if (organiserAccess && activeTab === 'cards' && state.demoLoaded) {
      els.demoCodesGroupsMount.innerHTML = renderDemoCodesTableHtml();
      els.demoCodesGroupsMount.classList.remove('hidden');
    } else {
      els.demoCodesGroupsMount.innerHTML = '';
      els.demoCodesGroupsMount.classList.add('hidden');
    }

    // Real group work screen
    const isGroupWork = GROUPS.some((g) => g.id === activeTab);
    if (isGroupWork) {
      els.workScreenMount.classList.remove('hidden');
      if (activeTab === 'stock') {
        els.workScreenMount.innerHTML = renderStockWorkScreen(user);
      } else if (activeTab === 'checkin') {
        els.workScreenMount.innerHTML = renderCheckinWorkScreen();
      } else if (activeTab === 'verification') {
        els.workScreenMount.innerHTML = renderVerificationWorkScreen();
      } else if (activeTab === 'rewards') {
        els.workScreenMount.innerHTML = renderRewardsWorkScreen(user);
      }
    } else {
      els.workScreenMount.classList.add('hidden');
      els.workScreenMount.innerHTML = '';
    }

    // Group Cards:
    // - Organiser: all 4 on "Group Cards" tab, or the focused group below its work screen
    // - Group Leader: their own group card below their work screen (with add/remove volunteer + PIN reset)
    // - Volunteer: focused purely on their own group's work screen (PIN & QR tucked into a collapsed read-only toggle)
    const groupsToShow = activeTab === 'dashboard'
      ? []
      : activeTab === 'cards'
        ? (organiserAccess ? GROUPS : [])
        : GROUPS.filter((g) => g.id === activeTab);

    els.groupsGrid.classList.toggle('hidden', groupsToShow.length === 0);
    els.groupsGrid.classList.toggle('single-view', groupsToShow.length === 1);

    const isVolunteerOnly = !organiserAccess && !leaderAccess;

    els.groupsGrid.innerHTML = groupsToShow.map((group) => {
      const leader = getLeaderForGroup(group.id);
      const members = state.people.filter((p) => p.group === group.id);
      const volunteers = members.filter((p) => p.role !== 'Group Leader');
      const pin = state.groupPins[group.id];
      const canManage = canManageGroupMembers(user, group.id);
      const canResetPin = canResetGroupPin(user, group.id);

      const leaderHtml = leader
        ? `<div>
             <div class="leader-label">Group Leader</div>
             <div class="leader-name">${escapeHtml(leader.name)}</div>
           </div>
           <span class="code-pill">${escapeHtml(leader.code)}</span>`
        : `<div>
             <div class="leader-label">Group Leader</div>
             <div class="leader-name unassigned">Not assigned yet</div>
           </div>`;

      // Organiser can appoint or change any group's leader directly from the card
      const appointLeaderHtml = organiserAccess ? `
        <form class="leader-assign-form" data-action="appoint-leader" data-group="${group.id}">
          <select class="input-sm" name="leaderId" aria-label="Appoint leader for ${escapeHtml(group.name)}">
            <option value="">Choose person as leader…</option>
            ${state.people.filter((p) => p.role !== 'Organiser').map((p) => {
              const pGroup = p.group ? getGroupById(p.group)?.name : '';
              const selected = leader && leader.id === p.id ? 'selected' : '';
              return `<option value="${escapeHtml(p.id)}" ${selected}>${escapeHtml(p.name)} (${escapeHtml(p.role)}${pGroup ? ` · ${escapeHtml(pGroup)}` : ''})</option>`;
            }).join('')}
          </select>
          <button type="submit" class="btn-secondary btn-sm">Set leader</button>
        </form>
      ` : '';

      const membersHtml = canManage
        ? `
          <div class="member-manage-list">
            ${volunteers.length > 0
              ? volunteers.map((m) => `
                  <div class="member-manage-row">
                    <div class="member-manage-info">
                      <strong>${escapeHtml(m.name)}</strong>
                      <span class="code-pill">${escapeHtml(m.code)}</span>
                    </div>
                    <button type="button" class="btn-danger-ghost" data-action="remove-group-volunteer" data-id="${escapeHtml(m.id)}" data-group="${group.id}">Remove</button>
                  </div>
                `).join('')
              : '<span class="members-empty">No volunteers assigned yet.</span>'}
          </div>
          <form class="add-volunteer-form" data-action="add-group-volunteer" data-group="${group.id}">
            <input type="text" name="volunteerName" class="input-sm" placeholder="New volunteer name" required>
            <button type="submit" class="btn-secondary btn-sm">Add volunteer</button>
          </form>
        `
        : `<div class="member-chips">${volunteers.length > 0
            ? volunteers.map((m) => `
                <span class="member-chip">
                  <span>${escapeHtml(m.name)}</span>
                  <span class="mono-code">${escapeHtml(m.code)}</span>
                </span>
              `).join('')
            : '<span class="members-empty">No volunteers assigned yet.</span>'}</div>`;

      const regenBtnHtml = canResetPin
        ? `<button type="button" class="btn-secondary btn-sm" data-action="regen-pin" data-group="${group.id}">New PIN</button>`
        : '';

      const cardMarkup = `
        <article class="card group-card" data-group="${group.id}">
          <div class="group-card-head">
            <div class="group-title-wrap">
              <div class="group-icon" aria-hidden="true">${group.icon}</div>
              <div>
                <h3 class="group-name">${escapeHtml(group.name)}</h3>
                <p class="group-desc">${escapeHtml(group.description)}</p>
              </div>
            </div>
            <span class="member-count-pill">${members.length} ${members.length === 1 ? 'member' : 'members'}</span>
          </div>

          <div class="group-leader-box" style="display:block">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
              ${leaderHtml}
            </div>
            ${appointLeaderHtml}
          </div>

          <div class="pin-qr-grid">
            <div class="pin-section">
              <span class="pin-label">4-digit Group PIN</span>
              <div class="pin-value">${escapeHtml(pin)}</div>
              <div class="pin-actions">
                <button type="button" class="btn-secondary btn-sm" data-action="copy-pin" data-group="${group.id}">Copy PIN</button>
                ${regenBtnHtml}
              </div>
            </div>

            <div class="qr-wrap">
              <div class="qr-box" id="qr-${group.id}" aria-label="QR code containing PIN ${escapeHtml(pin)} for ${escapeHtml(group.name)}"></div>
              <span class="qr-caption">QR contains PIN</span>
            </div>
          </div>

          <div class="members-section">
            <span class="members-label">Volunteers (${volunteers.length})</span>
            ${membersHtml}
          </div>
        </article>
      `;

      return isVolunteerOnly
        ? `<details class="volunteer-pin-details"><summary>Show group PIN &amp; QR (read-only)</summary>${cardMarkup}</details>`
        : cardMarkup;
    }).join('');

    // Render each visible group's QR code containing its 4-digit PIN
    for (const group of groupsToShow) {
      const qrEl = document.getElementById(`qr-${group.id}`);
      if (qrEl) {
        renderQrCode(qrEl, state.groupPins[group.id]);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Event Wiring
  // -------------------------------------------------------------------------

  function bindEvents() {
    els.themeToggle.addEventListener('click', toggleTheme);
    els.signOutBtn.addEventListener('click', signOut);

    // Top nav tabs
    els.navTabs.forEach((tab) => {
      tab.addEventListener('click', () => setActiveView(tab.dataset.view));
    });

    // Inline view-switch buttons (e.g. "Go to Registration")
    document.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => setActiveView(btn.dataset.goto));
    });

    // Registration form & live role/group checks
    els.registerForm.addEventListener('submit', handleRegisterSubmit);
    els.regRole.addEventListener('change', syncRoleAndLeaderUI);
    els.regGroup.addEventListener('change', syncRoleAndLeaderUI);

    els.copySuccessCode.addEventListener('click', () => {
      if (state.lastRegisteredCode) {
        copyText(state.lastRegisteredCode, 'personal code');
      }
    });

    els.openWithNewCode.addEventListener('click', () => {
      if (state.lastRegisteredCode && signInWithCode(state.lastRegisteredCode)) {
        setActiveView('groups');
      }
    });

    // Registered people search & filter
    els.searchPeople.addEventListener('input', renderPeopleList);
    els.filterGroup.addEventListener('change', renderPeopleList);

    // Delegated actions in registered people list
    els.peopleList.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;

      const action = btn.dataset.action;
      if (action === 'copy-code') {
        copyText(btn.dataset.code, 'code');
      } else if (action === 'use-code') {
        if (signInWithCode(btn.dataset.code)) {
          setActiveView('groups');
        }
      } else if (action === 'remove') {
        removePerson(btn.dataset.id);
      }
    });

    // Access form
    els.accessForm.addEventListener('submit', handleAccessSubmit);

    // Group filter pills (Leaders & Organisers)
    els.groupFilterPills.addEventListener('click', (event) => {
      const pill = event.target.closest('button[data-filter]');
      if (!pill) return;
      state.groupFilter = pill.dataset.filter;
      renderGroupsView();
    });

    // Delegated actions on group cards (PIN reset, appoint leader, add/remove volunteer)
    els.groupsGrid.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;

      const user = getCurrentUser();
      const groupId = btn.dataset.group;

      if (btn.dataset.action === 'copy-pin') {
        copyText(state.groupPins[groupId], `${getGroupById(groupId).name} PIN`);
      } else if (btn.dataset.action === 'regen-pin') {
        regenerateGroupPin(groupId);
      } else if (btn.dataset.action === 'remove-group-volunteer') {
        if (!canManageGroupMembers(user, groupId)) {
          showToast('You cannot remove volunteers from this group.');
          return;
        }
        const target = state.people.find((p) => p.id === btn.dataset.id && p.group === groupId && p.role === 'Volunteer');
        if (!target) return;
        state.people = state.people.filter((p) => p.id !== target.id);
        writeStorage(STORAGE_KEYS.people, state.people);
        addActivity(`Removed volunteer ${target.name} from ${getGroupById(groupId).name}`, user);
        renderRegisterView();
        renderGroupsView();
        showToast(`Removed ${target.name}.`);
      }
    });

    els.groupsGrid.addEventListener('submit', (event) => {
      const form = event.target;
      const user = getCurrentUser();
      const action = form.dataset.action;
      const groupId = form.dataset.group;

      if (action === 'add-group-volunteer') {
        event.preventDefault();
        if (!canManageGroupMembers(user, groupId)) {
          showToast('You cannot add volunteers to this group.');
          return;
        }
        const input = form.querySelector('input[name="volunteerName"]');
        const name = input ? input.value.trim() : '';
        if (!name) {
          showToast('Enter a volunteer name.');
          return;
        }
        const newVol = {
          id: makeId('person'),
          code: generateUniqueCode(),
          name,
          phone: '',
          role: 'Volunteer',
          group: groupId,
          createdAt: new Date().toISOString(),
        };
        state.people.unshift(newVol);
        writeStorage(STORAGE_KEYS.people, state.people);
        addActivity(`Added volunteer ${name} (${newVol.code}) to ${getGroupById(groupId).name}`, user);
        renderRegisterView();
        renderGroupsView();
        showToast(`Added ${name} (${newVol.code}).`);
      } else if (action === 'appoint-leader') {
        event.preventDefault();
        if (!isOrganiser(user)) {
          showToast('Only an Organiser can change group leaders.');
          return;
        }
        const select = form.querySelector('select[name="leaderId"]');
        const personId = select ? select.value : '';
        if (!personId) {
          showToast('Choose a person to appoint as leader.');
          return;
        }
        const nextLeader = state.people.find((p) => p.id === personId && p.role !== 'Organiser');
        if (!nextLeader) return;

        // Demote any existing leader of this group to Volunteer
        const previousLeader = getLeaderForGroup(groupId);
        if (previousLeader && previousLeader.id !== nextLeader.id) {
          previousLeader.role = 'Volunteer';
        }
        nextLeader.role = 'Group Leader';
        nextLeader.group = groupId;
        writeStorage(STORAGE_KEYS.people, state.people);
        addActivity(`Appointed ${nextLeader.name} (${nextLeader.code}) as ${getGroupById(groupId).name} leader`, user);
        renderRegisterView();
        renderGroupsView();
        showToast(`${nextLeader.name} is now ${getGroupById(groupId).name} leader.`);
      }
    });

    // Global demo, AI planner & copy-code actions
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;

      const action = btn.dataset.action;
      if (action === 'load-sample') {
        loadSampleData();
      } else if (action === 'reset-all') {
        handleResetAll(btn);
      } else if (action === 'open-planner') {
        openAiPlanner();
      } else if (action === 'copy-code' && btn.closest('#demoCodesAccessMount, #demoCodesGroupsMount, #dashboardMount')) {
        copyText(btn.dataset.code, 'code');
      } else if (action === 'use-code' && btn.closest('#demoCodesAccessMount, #demoCodesGroupsMount, #dashboardMount')) {
        if (signInWithCode(btn.dataset.code)) {
          setActiveView('groups');
        }
      }
    });

    // Low-stock alert panel actions (transfers, partner selection, WhatsApp copy)
    els.lowStockAlertMount.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;

      const action = btn.dataset.action;
      if (action === 'quick-transfer') {
        transferStock(btn.dataset.item, btn.dataset.from, btn.dataset.to, btn.dataset.qty);
      } else if (action === 'pick-partner-msg') {
        state.whatsapp.partnerId = btn.dataset.partner;
        renderGroupsView();
        document.getElementById('waMessagePreview')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (action === 'copy-wa') {
        const preview = document.getElementById('waMessagePreview');
        if (preview) copyText(preview.value, 'WhatsApp message', 'Copied WhatsApp message');
      }
    });

    els.lowStockAlertMount.addEventListener('change', (event) => {
      const target = event.target;
      if (target.id === 'waItemSelect') {
        state.whatsapp.itemId = target.value;
        state.whatsapp.qty = '';
        renderGroupsView();
      } else if (target.id === 'waPartnerSelect') {
        state.whatsapp.partnerId = target.value;
        renderGroupsView();
      } else if (target.id === 'waLangSelect') {
        state.whatsapp.language = target.value;
        renderGroupsView();
      }
    });

    els.lowStockAlertMount.addEventListener('input', (event) => {
      if (event.target.id === 'waQtyInput') {
        state.whatsapp.qty = event.target.value;
        const wa = buildWhatsAppMessage(getLowStockAlerts());
        const preview = document.getElementById('waMessagePreview');
        const waLink = els.lowStockAlertMount.querySelector('.btn-whatsapp');
        if (preview) preview.value = wa.message;
        if (waLink) waLink.href = wa.waUrl;
      }
    });

    // Dashboard actions (partner contacts & draft message shortcut — Organiser only edits)
    els.dashboardMount.addEventListener('submit', (event) => {
      if (event.target.id !== 'partnerForm') return;
      event.preventDefault();
      const user = getCurrentUser();
      if (!isOrganiser(user)) {
        showToast('Only an Organiser can edit partner contacts.');
        return;
      }

      const name = document.getElementById('partnerName').value.trim();
      const phone = document.getElementById('partnerPhone').value.trim();
      const note = document.getElementById('partnerNote').value.trim();
      const gives = [...event.target.querySelectorAll('input[name="partnerGives"]:checked')].map((el) => el.value);

      if (!name) {
        showToast('Enter a partner contact name.');
        return;
      }
      if (gives.length === 0) {
        showToast('Select at least one item this contact usually gives.');
        return;
      }

      state.partners.push({ id: makeId('ptn'), name, gives, note, phone });
      savePartners();
      addActivity(`Added partner contact: ${name}`, user);
      renderGroupsView();
      showToast(`Added partner contact: ${name}`);
    });

    els.dashboardMount.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;
      const user = getCurrentUser();

      if (btn.dataset.action === 'remove-partner') {
        if (!isOrganiser(user)) {
          showToast('Only an Organiser can remove partner contacts.');
          return;
        }
        const target = state.partners.find((p) => p.id === btn.dataset.id);
        state.partners = state.partners.filter((p) => p.id !== btn.dataset.id);
        if (state.whatsapp.partnerId === btn.dataset.id) state.whatsapp.partnerId = '';
        savePartners();
        if (target) addActivity(`Removed partner contact: ${target.name}`, user);
        renderGroupsView();
        showToast('Removed partner contact.');
      } else if (btn.dataset.action === 'pick-partner-msg') {
        state.whatsapp.partnerId = btn.dataset.partner;
        renderGroupsView();
        document.getElementById('waMessagePreview')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (btn.dataset.action === 'copy-report') {
        if (!isOrganiser(user)) return;
        const report = buildAiPlannerReport();
        copyText(report, 'AI planner report', 'Copied');
        const original = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => {
          if (btn.isConnected) btn.textContent = original;
        }, 1800);
      }
    });

    // Group work screens: clicks, numeric inputs, and forms
    els.workScreenMount.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;

      const user = getCurrentUser();
      const action = btn.dataset.action;

      if (action === 'step-stock') {
        const pt = btn.dataset.point;
        const item = btn.dataset.item;
        const delta = Number(btn.dataset.delta);
        const current = state.stock.points[pt]?.[item] || 0;
        adjustStock(pt, item, current + delta);
      } else if (action === 'save-limit') {
        if (!isOrganiser(user)) {
          showToast('Only an Organiser can change low-stock limits.');
          return;
        }
        const item = btn.dataset.item;
        const input = document.getElementById(`limit-${item}`);
        const val = Math.max(0, Math.floor(Number(input?.value) || 0));
        state.stock.limits[item] = val;
        saveStock();
        addActivity(`Set ${getStockItem(item).label} low-stock limit to ${val}`, user);
        renderGroupsView();
        showToast(`Set ${getStockItem(item).label} low-stock limit to ${val}.`);
      } else if (action === 'remove-point') {
        if (!isOrganiser(user)) {
          showToast('Only an Organiser can remove collection points.');
          return;
        }
        const pt = btn.dataset.point;
        if (getPointNames().length <= 1) return;
        delete state.stock.points[pt];
        saveStock();
        addActivity(`Removed empty collection point: ${pt}`, user);
        renderGroupsView();
        showToast(`Removed ${pt}.`);
      } else if (action === 'checkin-filter') {
        state.checkinFilter = btn.dataset.filter;
        renderGroupsView();
      } else if (action === 'mark-checkin') {
        const att = state.attendees.find((a) => a.id === btn.dataset.id);
        if (att) {
          att.checkedInAt = new Date().toISOString();
          saveAttendees();
          addActivity(`Checked in ${att.name}`, user);
          renderGroupsView();
          showToast(`${att.name} checked in.`);
        }
      } else if (action === 'undo-checkin') {
        const att = state.attendees.find((a) => a.id === btn.dataset.id);
        if (att && !att.verifiedAt) {
          att.checkedInAt = null;
          saveAttendees();
          renderGroupsView();
        }
      } else if (action === 'verify-filter') {
        state.verifyFilter = btn.dataset.filter;
        renderGroupsView();
      } else if (action === 'mark-verified') {
        const att = state.attendees.find((a) => a.id === btn.dataset.id);
        if (att && att.checkedInAt) {
          att.verifiedAt = new Date().toISOString();
          att.verifiedBy = user ? user.code : '';
          saveAttendees();
          addActivity(`Verified ${att.name}`, user);
          renderGroupsView();
          showToast(`${att.name} verified.`);
        }
      } else if (action === 'select-reward-attendee') {
        state.rewardSelectedAttendeeId = btn.dataset.id;
        state.rewardFeedback = null;
        renderGroupsView();
      }
    });

    els.workScreenMount.addEventListener('input', (event) => {
      if (event.target.id === 'rewardSearchInput') {
        state.rewardSearch = event.target.value;
        const checkedIn = state.attendees.filter((a) => Boolean(a.checkedInAt));
        const listEl = document.getElementById('rewardAttendeeList');
        if (listEl) listEl.innerHTML = renderRewardsAttendeeListHtml(checkedIn);
      }
    });

    els.workScreenMount.addEventListener('change', (event) => {
      const target = event.target;
      if (target.dataset.action === 'set-stock') {
        adjustStock(target.dataset.point, target.dataset.item, target.value);
      } else if (target.id === 'rewardItem') {
        state.rewardItemId = target.value;
        state.rewardFeedback = null;
        renderGroupsView();
      } else if (target.id === 'rewardPoint') {
        state.rewardPoint = target.value;
        state.rewardFeedback = null;
      }
    });

    els.workScreenMount.addEventListener('submit', (event) => {
      const form = event.target;
      const user = getCurrentUser();

      if (form.id === 'addPointForm') {
        event.preventDefault();
        if (!isOrganiser(user)) {
          showToast('Only an Organiser can add collection points.');
          return;
        }
        const input = document.getElementById('newPointName');
        const name = input.value.trim();
        if (!name) {
          showToast('Enter a collection point name.');
          return;
        }
        if (state.stock.points[name]) {
          showToast(`"${name}" already exists.`);
          return;
        }
        state.stock.points[name] = { blankets: 0, jackets: 0, sweaters: 0 };
        saveStock();
        addActivity(`Added collection point: ${name}`, user);
        renderGroupsView();
        showToast(`Added collection point: ${name}`);
      } else if (form.id === 'moveStockForm') {
        event.preventDefault();
        const itemId = document.getElementById('moveItem').value;
        const fromPt = document.getElementById('moveFrom').value;
        const toPt = document.getElementById('moveTo').value;
        const qty = document.getElementById('moveQty').value;
        if (transferStock(itemId, fromPt, toPt, qty)) {
          addActivity(`Moved ${qty} ${getStockItem(itemId).label.toLowerCase()} from ${fromPt} to ${toPt}`, user);
        }
      } else if (form.id === 'checkinForm') {
        event.preventDefault();
        const input = document.getElementById('attendeeNameInput');
        const name = input.value.trim();
        if (!name) {
          showToast('Enter an attendee name.');
          input.focus();
          return;
        }
        const checkInNow = event.submitter && event.submitter.dataset.mode === 'checkin';
        const nowIso = new Date().toISOString();
        state.attendees.unshift({
          id: makeId('att'),
          name,
          createdAt: nowIso,
          checkedInAt: checkInNow ? nowIso : null,
          verifiedAt: null,
          verifiedBy: null,
        });
        saveAttendees();
        addActivity(checkInNow ? `Added & checked in ${name}` : `Registered attendee ${name}`, user);
        renderGroupsView();
        showToast(checkInNow ? `Added & checked in ${name}.` : `Added ${name}.`);
      } else if (form.id === 'handoutForm') {
        event.preventDefault();
        if (!user) return;

        // Resolve attendee by selection, or exact name match if user typed in search
        let attendee = state.attendees.find((a) => a.id === state.rewardSelectedAttendeeId) || null;
        if (!attendee && state.rewardSearch.trim()) {
          const q = state.rewardSearch.trim().toLowerCase();
          attendee = state.attendees.find((a) => a.checkedInAt && a.name.toLowerCase() === q) || null;
        }

        if (!attendee) {
          state.rewardFeedback = { type: 'error', text: 'Pick a checked-in person from the list first.' };
          renderGroupsView();
          return;
        }

        // Strict rule: attendee MUST be both checked in AND verified
        if (!attendee.checkedInAt || !attendee.verifiedAt) {
          state.rewardFeedback = { type: 'error', text: 'Not verified. Send them to the Verification desk.' };
          addActivity(`Blocked handout for ${attendee.name} (not verified)`, user);
          renderGroupsView();
          return;
        }

        const itemSelect = document.getElementById('rewardItem');
        const pointSelect = document.getElementById('rewardPoint');
        const itemId = itemSelect ? itemSelect.value : state.rewardItemId;
        const point = pointSelect ? pointSelect.value : state.rewardPoint;
        state.rewardItemId = itemId;
        state.rewardPoint = point;

        const itemObj = getStockItem(itemId);
        const available = state.stock.points[point]?.[itemId] || 0;
        if (available <= 0) {
          state.rewardFeedback = { type: 'error', text: 'Out of stock' };
          renderGroupsView();
          return;
        }

        state.stock.points[point][itemId] = available - 1;
        state.handouts.push({
          id: makeId('ho'),
          attendeeId: attendee.id,
          attendeeName: attendee.name,
          itemId,
          point,
          volunteerCode: user.code,
          volunteerName: user.name,
          timestamp: new Date().toISOString(),
        });

        const msg = `Handed out 1 ${itemObj.singular} to ${attendee.name}`;
        state.rewardFeedback = { type: 'success', text: msg };
        saveStock();
        saveHandouts();
        addActivity(`${msg} (${point})`, user);
        renderGroupsView();
        showToast(msg);
      }
    });
  }

  // -------------------------------------------------------------------------
  // Initialization
  // -------------------------------------------------------------------------

  function init() {
    // 1. Restore saved theme (dark by default)
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    applyTheme(savedTheme === 'light' ? 'light' : 'dark');

    // 2. Load saved data from localStorage
    const savedPeople = readStorage(STORAGE_KEYS.people, []);
    state.people = Array.isArray(savedPeople) ? savedPeople : [];
    ensureGroupPins();

    state.stock = normalizeStock(readStorage(STORAGE_KEYS.stock, null));
    saveStock();

    const savedAttendees = readStorage(STORAGE_KEYS.attendees, []);
    state.attendees = Array.isArray(savedAttendees) ? savedAttendees : [];

    const savedHandouts = readStorage(STORAGE_KEYS.handouts, []);
    state.handouts = Array.isArray(savedHandouts) ? savedHandouts : [];

    const savedPartners = readStorage(STORAGE_KEYS.partners, []);
    state.partners = Array.isArray(savedPartners) ? savedPartners : [];

    const savedActivity = readStorage(STORAGE_KEYS.activity, []);
    state.activityLog = Array.isArray(savedActivity) ? savedActivity : [];

    state.demoLoaded = localStorage.getItem(STORAGE_KEYS.demoLoaded) === 'true';

    // 3. Restore signed-in session if the person still exists
    const savedSession = localStorage.getItem(STORAGE_KEYS.session);
    const matchedUser = savedSession ? state.people.find((p) => p.code === savedSession) : null;
    if (matchedUser) {
      state.currentUserCode = matchedUser.code;
      state.groupFilter = isOrganiser(matchedUser) ? 'dashboard' : matchedUser.group;
    } else {
      localStorage.removeItem(STORAGE_KEYS.session);
    }

    bindEvents();
    updateSessionChip();
    renderDemoCodesTables();
    renderRegisterView();

    // Choose sensible starting view
    if (state.currentUserCode) {
      setActiveView('groups');
    } else if (state.people.length > 0) {
      setActiveView('access');
    } else {
      setActiveView('register');
    }
  }

  init();
})();
