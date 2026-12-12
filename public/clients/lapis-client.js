/* Lapis Client overlay for locally hosted, modified Eaglercraft builds. */
(function () {
  'use strict';

  var params = new URLSearchParams(window.location.search);
  var scriptBuild = document.currentScript && document.currentScript.getAttribute('data-lapis-build');
  var version = params.get('version') || scriptBuild || 'unknown';
  var isCommunity = params.get('lab') === '1' || version === '1.21.11' || scriptBuild === '1.21.11';
  var build = params.get('build') || 'LP-LOCAL';
  var profile = (params.get('profile') || 'Player').slice(0, 16);
  var server = params.get('server') || '';
  var modCount = Math.max(0, parseInt(params.get('mods') || '0', 10) || 0);
  var root = document.documentElement;

  /* The launcher and this overlay share one module catalogue. Keep the ids and names in
     sync with src/data/modules.ts. Every module is live in this client. */
  var MODULES = [
    { id: 'lapis-hud', name: 'Lapis HUD', category: 'HUD', defaultOn: true },
    { id: 'fps-boost', name: 'FPS Boost', category: 'Performance', defaultOn: false },
    { id: 'toggle-sprint', name: 'Toggle Sprint', category: 'Combat', defaultOn: true },
    { id: 'lapis-cape', name: 'Lapis Cape', category: 'Cosmetic', defaultOn: true },
    { id: 'smooth-zoom', name: 'Smooth Zoom', category: 'Utility', defaultOn: false },
    { id: 'fullbright', name: 'Fullbright', category: 'Visuals', defaultOn: false },
    { id: 'waypoints', name: 'Waypoints', category: 'Utility', defaultOn: false },
    { id: 'particle-plus', name: 'Particles+', category: 'Visuals', defaultOn: false },
    { id: 'chat-tweaks', name: 'Chat Tweaks', category: 'Utility', defaultOn: false },
    { id: 'chat-spammer', name: 'Chat Spammer', category: 'Utility', defaultOn: false },
    { id: 'reach-display', name: 'Hit Marker', category: 'Combat', defaultOn: false },
    {
      id: 'hitboxes',
      name: 'Hitboxes',
      category: 'Combat',
      defaultOn: false,
      note: 'CROSSHAIR FRAME · NO ENTITY READ',
      options: [
        { key: 'mode', label: 'MODE', kind: 'select', values: ['Outline', 'Filled', 'Both'], default: 'Outline' },
        { key: 'range', label: 'FRAME', kind: 'range', min: 20, max: 90, step: 5, default: 44, unit: 'px' },
      ],
    },
    {
      id: 'aim-assist',
      name: 'Aim Assist',
      category: 'Combat',
      defaultOn: false,
      note: 'MOUSE DAMP · NO TARGET PICK',
      options: [
        { key: 'range', label: 'LOCK RING', kind: 'range', min: 3, max: 9, step: 1, default: 5 },
        { key: 'speed', label: 'ASSIST', kind: 'range', min: 1, max: 10, step: 1, default: 6 },
      ],
    },
    {
      id: 'reach',
      name: 'Reach',
      category: 'Combat',
      defaultOn: false,
      note: 'RULER ONLY · NO HIT RANGE CHANGE',
      options: [
        { key: 'distance', label: 'REACH', kind: 'range', min: 3, max: 6, step: 0.5, default: 3.5, unit: 'blocks' },
      ],
    },
    { id: 'toggle-sneak', name: 'Toggle Sneak', category: 'Utility', defaultOn: false },
    { id: 'no-hurt-cam', name: 'No Hurt Tint', category: 'Combat', defaultOn: false },
    { id: 'block-outline', name: 'Block Outline', category: 'Visuals', defaultOn: false },
    { id: 'server-motd', name: 'Server MOTD', category: 'Utility', defaultOn: false },
    {
      id: 'base-finder',
      name: 'Base Finder',
      category: 'World',
      defaultOn: false,
      note: 'CANVAS SCAN · NO WORLD READ',
      options: [
        { key: 'radius', label: 'RADIUS', kind: 'range', min: 1, max: 8, step: 1, default: 4, unit: 'chunks' },
        { key: 'blocks', label: 'MIN BLOCKS', kind: 'range', min: 4, max: 32, step: 2, default: 8 },
      ],
    },
    {
      id: 'item-duper',
      name: 'Item Duper',
      category: 'Exploits',
      defaultOn: false,
      note: 'HOTBAR MACRO · NO SERVER ITEM ACCESS',
      options: [
        { key: 'method', label: 'METHOD', kind: 'select', values: ['Shulker', 'Donkey', 'Book'], default: 'Shulker' },
        { key: 'delay', label: 'DELAY', kind: 'range', min: 1, max: 10, step: 1, default: 3, unit: 'sec' },
        { key: 'slot', label: 'SLOT', kind: 'range', min: 1, max: 9, step: 1, default: 1 },
      ],
    },
    {
      id: 'pvp-bot',
      name: 'PvP Bot',
      category: 'Bots',
      defaultOn: false,
      note: 'REAL INPUT · NO ENEMY SPAWN',
      options: [
        { key: 'difficulty', label: 'DIFFICULTY', kind: 'select', values: ['Easy', 'Normal', 'Hard', 'Lapis'], default: 'Normal' },
        { key: 'kit', label: 'STYLE', kind: 'select', values: ['Vanilla', 'Diamond', 'Crystal'], default: 'Diamond' },
        { key: 'count', label: 'STRAFE', kind: 'range', min: 1, max: 4, step: 1, default: 1 },
      ],
    },
    {
      id: 'building-bot',
      name: 'Building Bot',
      category: 'Bots',
      defaultOn: false,
      note: 'REAL INPUT · NO BLOCK PICK',
      options: [
        { key: 'pattern', label: 'PATTERN', kind: 'select', values: ['Tower', 'Wall', 'Bridge', 'Base'], default: 'Wall' },
        { key: 'speed', label: 'SPEED', kind: 'range', min: 1, max: 10, step: 1, default: 5 },
        { key: 'count', label: 'LAYERS', kind: 'range', min: 1, max: 2, step: 1, default: 1 },
      ],
    },
  ];
  var CATEGORIES = [
    'ALL',
    'HUD',
    'PERFORMANCE',
    'COMBAT',
    'VISUALS',
    'UTILITY',
    'WORLD',
    'BOTS',
    'EXPLOITS',
    'COSMETIC',
  ];
  var SETTINGS_KEY = 'lapis.module-settings';

  /* Imported jars are catalogued by the launcher, not executed here. The Click
     GUI lists them with the rest of the build profile. */
  var jarMods = [];
  try {
    var storedJars = JSON.parse(localStorage.getItem('lapis.jars') || '[]');
    if (Array.isArray(storedJars)) {
      jarMods = storedJars
        .filter(function (item) {
          return item && typeof item.id === 'string' && item.name;
        })
        .map(function (item) {
          return {
            id: item.id,
            name: String(item.name).slice(0, 42),
            version: item.version ? String(item.version) : '',
            loader: item.loader ? String(item.loader) : '',
            enabled: Boolean(item.enabled),
          };
        });
    }
  } catch (err) {
    jarMods = [];
  }
  if (jarMods.length > 0) CATEGORIES.push('JARS');

  var savedSettings = {};
  try {
    var storedSettings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    if (storedSettings && typeof storedSettings === 'object') savedSettings = storedSettings;
  } catch (err) {
    savedSettings = {};
  }

  function findModule(id) {
    for (var index = 0; index < MODULES.length; index += 1) {
      if (MODULES[index].id === id) return MODULES[index];
    }
    return null;
  }

  function settingValue(module, option) {
    var stored = savedSettings[module.id];
    var value = stored && stored[option.key] !== undefined ? stored[option.key] : option.default;
    if (option.kind === 'select') {
      return option.values && option.values.indexOf(String(value)) !== -1 ? String(value) : option.default;
    }
    var number = Number(value);
    if (!isFinite(number)) number = Number(option.default) || 0;
    if (option.min !== undefined) number = Math.max(option.min, number);
    if (option.max !== undefined) number = Math.min(option.max, number);
    if (option.step) {
      number = Number((Math.round(number / option.step) * option.step).toFixed(2));
    }
    return number;
  }

  function settingNumber(moduleId, key, fallback) {
    var module = findModule(moduleId);
    if (!module || !module.options) return fallback;
    for (var index = 0; index < module.options.length; index += 1) {
      if (module.options[index].key === key) return Number(settingValue(module, module.options[index]));
    }
    return fallback;
  }

  function settingText(moduleId, key, fallback) {
    var module = findModule(moduleId);
    if (!module || !module.options) return fallback;
    for (var index = 0; index < module.options.length; index += 1) {
      if (module.options[index].key === key) return String(settingValue(module, module.options[index]));
    }
    return fallback;
  }

  function setSetting(module, option, value) {
    if (!savedSettings[module.id]) savedSettings[module.id] = {};
    if (option.kind === 'select') {
      savedSettings[module.id][option.key] = String(value);
      return;
    }
    var number = Number(value);
    if (!isFinite(number)) number = Number(option.default) || 0;
    if (option.min !== undefined) number = Math.max(option.min, number);
    if (option.max !== undefined) number = Math.min(option.max, number);
    if (option.step) {
      number = Number((Math.round(number / option.step) * option.step).toFixed(2));
    }
    savedSettings[module.id][option.key] = number;
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(savedSettings));
    } catch (err) {
      /* private mode or blocked storage */
    }
  }

  function settingSummary(module) {
    if (!module.options) return '';
    return module.options
      .map(function (option) {
        var value = settingValue(module, option);
        return option.label + ' ' + value + (option.unit ? ' ' + option.unit : '');
      })
      .join(' \u00b7 ');
  }

  var moduleNames = {};
  var defaultIds = [];
  MODULES.forEach(function (module) {
    moduleNames[module.id] = module.name;
    if (module.defaultOn) defaultIds.push(module.id);
  });

  var urlModuleIds = (params.get('modules') || '')
    .split(',')
    .map(function (id) {
      return id.trim();
    })
    .filter(function (id) {
      return Boolean(moduleNames[id]);
    });

  var storedModules = null;
  try {
    storedModules = JSON.parse(localStorage.getItem('lapis.modules') || 'null');
  } catch (err) {
    storedModules = null;
  }

  var initialIds = defaultIds;
  if (params.has('modules')) initialIds = urlModuleIds;
  else if (storedModules && typeof storedModules === 'object') {
    initialIds = MODULES.filter(function (module) {
      return Boolean(storedModules[module.id]);
    }).map(function (module) {
      return module.id;
    });
  }

  var modules = new Set(initialIds);
  var overlayRoot = document.createElement('div');
  overlayRoot.id = 'lapis-overlay-root';
  document.documentElement.appendChild(overlayRoot);

  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (!document.documentElement.contains(overlayRoot)) {
        document.documentElement.appendChild(overlayRoot);
      }
    }).observe(document.documentElement, { childList: true });
  }

  document.title = 'Lapis Client — Eaglercraft ' + version;

  function span(className, text) {
    var node = document.createElement('span');
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function isTypingTarget(target) {
    if (!target) return false;
    var tag = target.tagName ? target.tagName.toUpperCase() : '';
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable);
  }

  function isOverlayTarget(target) {
    if (!target || target === window || target.nodeType !== 1) return false;
    return overlayRoot.contains(target);
  }

  function saveModules() {
    var state = {};
    MODULES.forEach(function (module) {
      state[module.id] = modules.has(module.id);
    });
    try {
      localStorage.setItem('lapis.modules', JSON.stringify(state));
    } catch (err) {
      /* private mode or blocked storage */
    }
  }

  function enabledJarCount() {
    var count = 0;
    jarMods.forEach(function (jar) {
      if (jar.enabled) count += 1;
    });
    return count;
  }

  function saveJars() {
    try {
      localStorage.setItem(
        'lapis.jars',
        JSON.stringify(
          jarMods.map(function (jar) {
            return {
              id: jar.id,
              name: jar.name,
              version: jar.version,
              loader: jar.loader,
              enabled: jar.enabled,
            };
          }),
        ),
      );
    } catch (err) {
      /* private mode or blocked storage */
    }
  }

  function syncUrl() {
    try {
      var next = new URL(window.location.href);
      next.searchParams.set('modules', Array.from(modules).join(','));
      window.history.replaceState(null, '', next.toString());
    } catch (err) {
      /* older browsers */
    }
  }

  /* Smooth Zoom stays bound so it works the moment the module is switched on. */
  var zoomLevel = 1.35;
  try {
    var storedZoom = parseFloat(localStorage.getItem('lapis.zoom') || '');
    if (isFinite(storedZoom)) zoomLevel = Math.min(2.2, Math.max(1.1, storedZoom));
  } catch (err) {
    zoomLevel = 1.35;
  }
  function applyZoomScale() {
    root.style.setProperty('--lapis-zoom-scale', String(Math.round(zoomLevel * 100) / 100));
  }
  applyZoomScale();

  window.addEventListener(
    'keydown',
    function (event) {
      if (isOverlayTarget(event.target) || isTypingTarget(event.target)) return;
      if (
        event.code === 'KeyC' &&
        modules.has('smooth-zoom') &&
        !event.repeat &&
        canUseGameInput()
      ) {
        applyZoomScale();
        root.classList.add('lapis-zoom');
      }
    },
    true,
  );
  window.addEventListener(
    'keyup',
    function (event) {
      if (event.code === 'KeyC') root.classList.remove('lapis-zoom');
    },
    true,
  );
  window.addEventListener(
    'wheel',
    function (event) {
      if (!root.classList.contains('lapis-zoom')) return;
      if (isOverlayTarget(event.target) || !canUseGameInput()) return;
      event.preventDefault();
      event.stopPropagation();
      zoomLevel = Math.min(2.2, Math.max(1.1, zoomLevel + (event.deltaY < 0 ? 0.1 : -0.1)));
      applyZoomScale();
      try {
        localStorage.setItem('lapis.zoom', String(zoomLevel));
      } catch (err) {
        /* private mode or blocked storage */
      }
    },
    { passive: false, capture: true },
  );
  window.addEventListener('blur', function () {
    root.classList.remove('lapis-zoom');
  });

  /* Boot screen removal: wait for a real game canvas instead of revealing a black frame. */
  var boot = document.getElementById('lapis-boot');
  if (!boot) {
    var bootTemplate = document.getElementById('lapis-boot-template');
    if (bootTemplate && bootTemplate.content) {
      overlayRoot.appendChild(bootTemplate.content.cloneNode(true));
      boot = document.getElementById('lapis-boot');
    }
  }
  if (boot && isCommunity) {
    var bootEyebrow = boot.querySelector('.lapis-boot-eyebrow');
    if (bootEyebrow) bootEyebrow.textContent = 'LAPIS CLIENT // COMMUNITY LAB';
    var bootSub = boot.querySelector('.lapis-boot-sub');
    if (bootSub) bootSub.textContent = 'A community 1.21.11 lab build, running on this page.';
  }
  var bootTimer = 0;
  var bootWatch = 0;
  var bootRemoved = false;
  var bootRevealed = false;

  function removeBoot() {
    if (bootRemoved || !boot) return;
    bootRemoved = true;
    if (bootTimer) window.clearInterval(bootTimer);
    if (bootWatch) window.clearInterval(bootWatch);
    boot.classList.add('is-leaving');
    window.setTimeout(function () {
      if (boot && boot.parentNode) boot.parentNode.removeChild(boot);
    }, 420);
  }

  function canvasReady() {
    var canvases = document.querySelectorAll('canvas');
    for (var index = 0; index < canvases.length; index += 1) {
      if (canvases[index].width > 100 && canvases[index].height > 100) return true;
    }
    return false;
  }

  function loadingVisible() {
    var loading = document.getElementById('loading_screen');
    if (!loading) return false;
    var style = window.getComputedStyle(loading);
    return (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      parseFloat(style.opacity || '1') > 0.05
    );
  }

  function gameReady() {
    return canvasReady() && !loadingVisible();
  }

  function revealBoot() {
    if (bootRevealed || bootRemoved || !gameReady()) return;
    bootRevealed = true;
    if (bootWatch) window.clearInterval(bootWatch);
    window.setTimeout(removeBoot, 2200);
  }

  if (boot) {
    overlayRoot.appendChild(boot);
    var bootBuild = boot.querySelector('.lapis-boot-build');
    if (bootBuild) bootBuild.textContent = profile + ' · ' + build;
    var bootStatus = boot.querySelector('.lapis-boot-status');
    var messages = [
      'Unpacking the local runtime…',
      'Warming the chunk cache…',
      'Loading textures and sounds…',
      'Building your world…',
    ];
    var messageIndex = 0;
    bootTimer = window.setInterval(function () {
      if (!bootStatus) return;
      messageIndex = (messageIndex + 1) % messages.length;
      bootStatus.textContent = messages[messageIndex];
    }, 1700);
    var skip = document.getElementById('lapis-boot-skip');
    if (skip) skip.addEventListener('click', removeBoot);
    bootWatch = window.setInterval(revealBoot, 700);
    window.addEventListener(
      'load',
      function () {
        window.setTimeout(revealBoot, 1400);
      },
      { once: true },
    );
    if (document.readyState === 'complete') window.setTimeout(revealBoot, 1400);
    window.setTimeout(function () {
      if (!bootRemoved && bootStatus) {
        bootStatus.textContent =
          'Still compiling the local runtime — this can take a moment.';
      }
    }, 22000);
  }

  /* Brand plaque */
  var brand = document.createElement('div');
  brand.id = 'lapis-brand';

  brand.appendChild(span('lapis-brand-gem'));
  brand.appendChild(span('lapis-brand-name', 'LAPIS'));
  brand.appendChild(span('lapis-brand-version', version));
  brand.appendChild(span('lapis-brand-build', build));
  var brandHint = span('lapis-brand-hint', 'RSHIFT MODS · F8 HUD · F9 BUILD');
  brand.appendChild(brandHint);
  overlayRoot.appendChild(brand);

  /* Build info panel */
  var info = document.createElement('div');
  info.id = 'lapis-info';

  var infoHead = document.createElement('div');
  infoHead.className = 'lapis-info-head';
  infoHead.textContent = isCommunity
    ? 'LAPIS CLIENT // COMMUNITY LAB'
    : 'LAPIS CLIENT // MODIFIED BUILD';
  info.appendChild(infoHead);

  var infoModulesValue = null;

  function infoRow(label, value) {
    var row = document.createElement('div');
    row.className = 'lapis-info-row';
    row.appendChild(span('', label));
    var strong = document.createElement('b');
    strong.textContent = value;
    row.appendChild(strong);
    info.appendChild(row);
    return strong;
  }

  infoRow('Client', 'Eaglercraft ' + version);
  infoRow('Profile', profile);
  infoRow('Build', build);
  infoRow('Server', server ? server.replace(/^wss?:\/\//, '') : 'Singleplayer');
  infoModulesValue = infoRow('Modules', '');
  infoRow('Mods', modCount + ' in profile');
  if (jarMods.length > 0) infoRow('Jar mods', jarMods.length + ' catalogued');

  var modChips = document.createElement('div');
  modChips.className = 'lapis-info-mods';
  info.appendChild(modChips);

  var infoFoot = document.createElement('div');
  infoFoot.className = 'lapis-info-foot';
  infoFoot.textContent =
    'All Lapis modules run live in this client. Visual modules change this page; input modules send keys to the game.' +
    (jarMods.length
      ? ' Imported .jar mods are catalogued in the build; this browser client cannot run Java bytecode.'
      : '') +
    ' RSHIFT opens the Click GUI.';
  info.appendChild(infoFoot);
  overlayRoot.appendChild(info);

  function updateInfo() {
    if (infoModulesValue) {
      infoModulesValue.textContent = modules.size + ' live';
    }
    while (modChips.firstChild) modChips.removeChild(modChips.firstChild);
    if (modules.size === 0 && enabledJarCount() === 0) {
      modChips.appendChild(span('', 'No modules selected'));
      return;
    }
    MODULES.forEach(function (module) {
      if (modules.has(module.id)) modChips.appendChild(span('', module.name));
    });
    jarMods.forEach(function (jar) {
      if (jar.enabled) modChips.appendChild(span('', jar.name + ' · jar'));
    });
  }

  /* -----------------------------------------------------------------------
     Live module runtime.
     The compiled client does not expose its world or packet state, so every
     module works through the page, the game canvas and real keyboard input.
     ----------------------------------------------------------------------- */

  function gameCanvas() {
    var nodes = document.querySelectorAll('#game_frame canvas, body > canvas, canvas');
    var best = null;
    var bestArea = 0;
    for (var index = 0; index < nodes.length; index += 1) {
      var node = nodes[index];
      var area = (Number(node.width) || 0) * (Number(node.height) || 0);
      if (area > bestArea) {
        best = node;
        bestArea = area;
      }
    }
    return bestArea >= 40000 ? best : null;
  }

  /* FPS Boost lowers the game's device pixel ratio before the game sizes its
     canvas. The game lays out its GUI from the same ratio, so menus and mouse
     clicks stay centred. A mid-game switch asks the game to resize; if it does
     not, the HUD asks for a client reload instead of breaking the frame. */
  var baseDevicePixelRatio = Number(window.devicePixelRatio) || 1;
  var devicePixelRatioOverride = modules.has('fps-boost');
  var fpsFlagWatch = 0;
  try {
    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      get: function () {
        return devicePixelRatioOverride ? 1 : baseDevicePixelRatio;
      },
    });
  } catch (err) {
    /* the browser does not allow the override */
  }

  function canvasPixelRatio() {
    var canvas = gameCanvas();
    var width = Number(window.innerWidth) || 0;
    if (!canvas || !width) return null;
    return canvas.width / width;
  }

  function fpsBoostStale() {
    var ratio = canvasPixelRatio();
    if (ratio === null) return false;
    if (modules.has('fps-boost')) {
      return !(ratio < baseDevicePixelRatio - 0.05 || baseDevicePixelRatio <= 1.05);
    }
    return baseDevicePixelRatio > 1.05 && ratio < baseDevicePixelRatio - 0.05;
  }

  function applyFpsBoost() {
    var on = modules.has('fps-boost');
    if (devicePixelRatioOverride === on) return;
    devicePixelRatioOverride = on;
    try {
      window.dispatchEvent(new Event('resize'));
    } catch (err) {
      /* older browsers */
    }
    /* Give the game time to resize before the HUD reads the ratio. */
    if (fpsFlagWatch) window.clearInterval(fpsFlagWatch);
    var startedAt = Date.now();
    fpsFlagWatch = window.setInterval(function () {
      updateHudTags();
      if (Date.now() - startedAt > 10000) {
        window.clearInterval(fpsFlagWatch);
        fpsFlagWatch = 0;
      }
    }, 250);
  }

  function applyCanvasFilter() {
    var filters = [];
    if (modules.has('fullbright')) filters.push('brightness(1.45) contrast(1.03)');
    if (modules.has('no-hurt-cam')) filters.push('saturate(0.45)');
    if (modules.has('base-finder')) filters.push('contrast(1.2) saturate(1.4) brightness(1.06)');
    root.style.setProperty('--lapis-canvas-filter', filters.length ? filters.join(' ') : 'none');
  }

  /* Toggle Sprint and Toggle Sneak send real key events to the game. */
  var sprintInjected = false;
  var physicalW = false;
  var physicalCtrl = false;
  var sneakLatched = false;

  function setSprintInjected(on) {
    if (on === sprintInjected) return;
    sprintInjected = on;
    window.dispatchEvent(
      spamKeyEvent(on ? 'keydown' : 'keyup', 'Control', 'ControlLeft', 17, false),
    );
    updateHudTags();
  }

  function releaseSprint() {
    physicalW = false;
    setSprintInjected(false);
  }

  function releaseSneak() {
    if (!sneakLatched) return;
    sneakLatched = false;
    window.dispatchEvent(spamKeyEvent('keyup', 'Shift', 'ShiftLeft', 16, true));
    updateHudTags();
  }

  function canUseGameInput() {
    return Boolean(document.pointerLockElement) && !isGuiOpen();
  }

  function shouldAutoSprint(event) {
    return (
      modules.has('toggle-sprint') &&
      physicalW &&
      !physicalCtrl &&
      canUseGameInput() &&
      !isTypingTarget(event.target)
    );
  }

  window.addEventListener(
    'keydown',
    function (event) {
      if (event.code === 'ControlLeft' && event.isTrusted) physicalCtrl = true;
      if (event.code === 'KeyW') {
        if (!event.repeat) physicalW = true;
        if (shouldAutoSprint(event)) setSprintInjected(true);
        return;
      }
      if (event.code !== 'ShiftLeft' || event.repeat) return;
      if (
        !modules.has('toggle-sneak') ||
        !canUseGameInput() ||
        isTypingTarget(event.target) ||
        isOverlayTarget(event.target)
      ) {
        return;
      }
      if (!sneakLatched) {
        sneakLatched = true;
        updateHudTags();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      sneakLatched = false;
      window.dispatchEvent(spamKeyEvent('keyup', 'Shift', 'ShiftLeft', 16, true));
      updateHudTags();
    },
    true,
  );

  window.addEventListener(
    'keyup',
    function (event) {
      if (event.code === 'ControlLeft' && event.isTrusted) {
        physicalCtrl = false;
        if (shouldAutoSprint(event)) setSprintInjected(true);
      }
      if (event.code === 'KeyW') {
        physicalW = false;
        setSprintInjected(false);
      }
      if (event.code === 'ShiftLeft' && sneakLatched) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true,
  );

  window.addEventListener('blur', function () {
    releaseSprint();
    releaseSneak();
    releaseBotKeys();
    root.classList.remove('lapis-zoom');
  });

  document.addEventListener('pointerlockchange', function () {
    root.classList.toggle('lapis-locked', Boolean(document.pointerLockElement));
    if (!document.pointerLockElement) {
      root.classList.remove('lapis-zoom');
      releaseSprint();
      releaseSneak();
      releaseBotKeys();
    }
  });
  root.classList.toggle('lapis-locked', Boolean(document.pointerLockElement));

  /* Waypoints: B pins the direction you face, N clears the list. */
  var heading = 0;
  var waypoints = [];
  var waypointPanel = document.createElement('div');
  waypointPanel.id = 'lapis-waypoints';
  waypointPanel.innerHTML =
    '<div class="lapis-wp-head"><span>WAYPOINTS</span><span>B MARK · N CLEAR</span></div>' +
    '<div class="lapis-wp-list"></div>';
  overlayRoot.appendChild(waypointPanel);
  var waypointList = waypointPanel.querySelector('.lapis-wp-list');

  function wrapHeading(value) {
    var next = value % 360;
    if (next < 0) next += 360;
    return next;
  }

  function relativeBearing(value) {
    var next = value % 360;
    if (next > 180) next -= 360;
    if (next < -180) next += 360;
    return next;
  }

  function renderWaypoints() {
    while (waypointList.firstChild) waypointList.removeChild(waypointList.firstChild);
    if (waypoints.length === 0) {
      waypointList.appendChild(
        span('lapis-wp-empty', 'Press B in game to mark the direction you face.'),
      );
      return;
    }
    waypoints.forEach(function (waypoint, index) {
      var delta = relativeBearing(waypoint.bearing - heading);
      var row = document.createElement('div');
      row.className = 'lapis-wp-row';
      var arrow = span('lapis-wp-arrow');
      arrow.style.transform = 'rotate(' + delta.toFixed(1) + 'deg)';
      if (Math.abs(delta) < 10) arrow.classList.add('is-close');
      row.appendChild(arrow);
      row.appendChild(span('lapis-wp-name', 'WP' + (index + 1)));
      row.appendChild(span('lapis-wp-deg', (delta > 0 ? '+' : '') + Math.round(delta) + '°'));
      waypointList.appendChild(row);
    });
  }

  function addWaypoint() {
    waypoints.push({ bearing: heading, at: Date.now() });
    if (waypoints.length > 3) waypoints = waypoints.slice(-3);
    renderWaypoints();
    waypointPanel.classList.add('is-pulse');
    window.setTimeout(function () {
      waypointPanel.classList.remove('is-pulse');
    }, 220);
  }

  function clearWaypoints() {
    waypoints = [];
    renderWaypoints();
  }

  function applyWaypoints() {
    waypointPanel.classList.toggle('is-open', modules.has('waypoints'));
    if (modules.has('waypoints')) renderWaypoints();
  }

  window.addEventListener(
    'mousemove',
    function (event) {
      if (!document.pointerLockElement) return;
      heading = wrapHeading(heading + (Number(event.movementX) || 0) * 0.15);
      if (modules.has('waypoints')) renderWaypoints();
    },
    true,
  );

  window.addEventListener(
    'keydown',
    function (event) {
      if (!modules.has('waypoints') || !canUseGameInput()) return;
      if (isTypingTarget(event.target) || isOverlayTarget(event.target) || event.repeat) return;
      if (event.code === 'KeyB') {
        event.preventDefault();
        event.stopPropagation();
        addWaypoint();
      } else if (event.code === 'KeyN') {
        event.preventDefault();
        event.stopPropagation();
        clearWaypoints();
      }
    },
    true,
  );

  /* Chat Tweaks: keep a timestamped panel of the messages you send. */
  var chatLogPanel = document.createElement('aside');
  chatLogPanel.id = 'lapis-chatlog';
  chatLogPanel.setAttribute('aria-label', 'Lapis chat log');
  chatLogPanel.innerHTML =
    '<div class="lapis-chat-head"><span>CHAT LOG</span><span>LAST 5</span></div>' +
    '<div class="lapis-chat-list"></div>';
  overlayRoot.appendChild(chatLogPanel);
  var chatLogList = chatLogPanel.querySelector('.lapis-chat-list');
  var chatLog = [];
  var chatCapture = false;
  var chatDraft = '';

  function endChatCapture() {
    chatCapture = false;
    chatDraft = '';
  }

  function pushChatLog(text) {
    var cleaned = String(text || '')
      .replace(/[\u0000-\u001f]/g, '')
      .trim()
      .slice(0, 180);
    if (!cleaned) return;
    var now = new Date();
    var time =
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    chatLog.unshift({ time: time, text: cleaned });
    chatLog = chatLog.slice(0, 5);
    renderChatLog();
  }

  function renderChatLog() {
    while (chatLogList.firstChild) chatLogList.removeChild(chatLogList.firstChild);
    if (chatLog.length === 0) {
      chatLogList.appendChild(
        span('lapis-chat-empty', 'Messages you send in game chat appear here.'),
      );
      return;
    }
    chatLog.forEach(function (entry) {
      var row = document.createElement('div');
      row.className = 'lapis-chat-row';
      row.appendChild(span('lapis-chat-time', entry.time));
      row.appendChild(span('lapis-chat-text', entry.text));
      chatLogList.appendChild(row);
    });
  }

  function applyChatLog() {
    chatLogPanel.classList.toggle('is-open', modules.has('chat-tweaks'));
    if (modules.has('chat-tweaks')) renderChatLog();
    else endChatCapture();
  }

  window.addEventListener(
    'keydown',
    function (event) {
      if (!modules.has('chat-tweaks')) {
        chatCapture = false;
        return;
      }
      if (isTypingTarget(event.target) || isOverlayTarget(event.target)) return;
      if (!chatCapture) {
        if (
          document.pointerLockElement &&
          !isGuiOpen() &&
          !spamRunning &&
          (event.code === 'KeyT' || event.code === 'Slash' || event.key === '/')
        ) {
          chatCapture = true;
          chatDraft = event.key === '/' ? '/' : '';
        }
        return;
      }
      if (event.code === 'Enter') {
        if (chatDraft) pushChatLog(chatDraft);
        endChatCapture();
        return;
      }
      if (event.code === 'Escape') {
        endChatCapture();
        return;
      }
      if (event.code === 'Backspace') {
        chatDraft = chatDraft.slice(0, -1);
        return;
      }
      if (
        event.key &&
        event.key.length === 1 &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        chatDraft.length < 200
      ) {
        chatDraft += event.key;
      }
    },
    true,
  );

  window.addEventListener(
    'paste',
    function (event) {
      if (!chatCapture) return;
      var text =
        event.clipboardData && typeof event.clipboardData.getData === 'function'
          ? event.clipboardData.getData('text')
          : '';
      if (text) chatDraft = (chatDraft + text).slice(0, 200);
    },
    true,
  );

  /* Server MOTD: read the live status for the server label. */
  var motdPanel = document.createElement('aside');
  motdPanel.id = 'lapis-motd';
  motdPanel.setAttribute('aria-label', 'Lapis server MOTD');
  motdPanel.innerHTML =
    '<div class="lapis-motd-head"><span>SERVER</span><span class="lapis-motd-state">OFF</span></div>' +
    '<div class="lapis-motd-body">' +
    '<img class="lapis-motd-icon" alt="" hidden />' +
    '<div class="lapis-motd-copy">' +
    '<strong class="lapis-motd-name">No server label</strong>' +
    '<span class="lapis-motd-line">Set a server label in the launcher.</span>' +
    '<span class="lapis-motd-meta"></span>' +
    '</div>' +
    '</div>';
  overlayRoot.appendChild(motdPanel);
  var motdStateLabel = motdPanel.querySelector('.lapis-motd-state');
  var motdIcon = motdPanel.querySelector('.lapis-motd-icon');
  var motdName = motdPanel.querySelector('.lapis-motd-name');
  var motdLine = motdPanel.querySelector('.lapis-motd-line');
  var motdMeta = motdPanel.querySelector('.lapis-motd-meta');
  var motdRun = 0;
  var motdCache = { address: '', at: 0, payload: null };

  function motdLookupAddress() {
    var value = String(server || '').trim();
    if (!value) return '';
    var candidate = /^wss?:\/\//i.test(value) ? value : 'wss://' + value;
    try {
      var parsed = new URL(candidate);
      var port = parsed.port;
      if (!port || port === '80' || port === '443') return parsed.hostname;
      return parsed.hostname + ':' + port;
    } catch (err) {
      return value.replace(/^wss?:\/\//i, '').split('/')[0];
    }
  }

  function renderMotd(payload) {
    var state = payload.state;
    var data = payload.data || {};
    var online = state === 'online';
    motdPanel.classList.toggle('is-online', online);
    motdStateLabel.textContent =
      state === 'online'
        ? 'ONLINE'
        : state === 'loading'
          ? 'CHECK'
          : state === 'offline'
            ? 'OFFLINE'
            : state === 'empty'
              ? 'NO LABEL'
              : 'NO STATUS';
    motdName.textContent = payload.address || 'No server label';
    if (state === 'empty') {
      motdLine.textContent = 'Set a server label in the launcher to pull its MOTD.';
      motdMeta.textContent = '';
      motdIcon.hidden = true;
      return;
    }
    if (state === 'loading') {
      motdLine.textContent = 'Reading the server list…';
      motdMeta.textContent = payload.address;
      motdIcon.hidden = true;
      return;
    }
    if (state === 'error') {
      motdLine.textContent = 'The server list did not answer.';
      motdMeta.textContent = payload.address;
      motdIcon.hidden = true;
      return;
    }
    if (!online) {
      motdLine.textContent = 'Offline, or this host does not answer a Java list ping.';
      motdMeta.textContent = payload.address;
      motdIcon.hidden = true;
      return;
    }
    var lines =
      data.motd && data.motd.clean && data.motd.clean.length
        ? data.motd.clean.join(' ')
        : 'No MOTD text.';
    var cleanLine = String(lines)
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180);
    motdLine.textContent = cleanLine || 'No MOTD text.';
    var meta = [];
    if (data.players && typeof data.players.online === 'number') {
      meta.push(data.players.online + '/' + (data.players.max || '?') + ' PLAYERS');
    }
    if (data.version) meta.push(String(data.version).slice(0, 24));
    motdMeta.textContent = meta.join(' · ') || payload.address;
    var icon = data.icon;
    if (typeof icon === 'string' && /^data:image\/(png|jpe?g|gif|webp);/i.test(icon)) {
      motdIcon.src = icon;
      motdIcon.hidden = false;
    } else {
      motdIcon.hidden = true;
    }
  }

  function refreshMotd(force) {
    if (!modules.has('server-motd')) return;
    var address = motdLookupAddress();
    if (!address) {
      renderMotd({ state: 'empty', address: '' });
      return;
    }
    if (!force && motdCache.address === address && Date.now() - motdCache.at < 300000) {
      renderMotd(motdCache.payload);
      return;
    }
    var run = ++motdRun;
    renderMotd({ state: 'loading', address: address });
    var controller = null;
    var timer = 0;
    try {
      if (window.AbortController) {
        controller = new AbortController();
        timer = window.setTimeout(function () {
          try {
            controller.abort();
          } catch (err) {
            /* already closed */
          }
        }, 5000);
      }
      fetch(
        'https://api.mcsrvstat.us/3/' + encodeURIComponent(address),
        controller ? { signal: controller.signal } : {},
      )
        .then(function (response) {
          if (!response.ok) throw new Error('status ' + response.status);
          return response.json();
        })
        .then(function (data) {
          if (run !== motdRun) return;
          var payload = {
            state: data && data.online ? 'online' : 'offline',
            address: address,
            data: data || {},
          };
          motdCache = { address: address, at: Date.now(), payload: payload };
          renderMotd(payload);
        })
        .catch(function () {
          if (run !== motdRun) return;
          renderMotd({ state: 'error', address: address });
        })
        .then(function () {
          if (timer) window.clearTimeout(timer);
        });
    } catch (err) {
      renderMotd({ state: 'error', address: address });
    }
  }

  function applyMotd() {
    var on = modules.has('server-motd');
    motdPanel.classList.toggle('is-open', on);
    if (on) refreshMotd(false);
    else motdRun += 1;
  }

  /* Crosshair, hit marker and particles. */
  var crosshair = document.createElement('div');
  crosshair.id = 'lapis-crosshair';
  crosshair.innerHTML =
    '<span class="lapis-ch-corner lapis-ch-tl"></span>' +
    '<span class="lapis-ch-corner lapis-ch-tr"></span>' +
    '<span class="lapis-ch-corner lapis-ch-bl"></span>' +
    '<span class="lapis-ch-corner lapis-ch-br"></span>' +
    '<span class="lapis-hitmark"><i></i><i></i><i></i><i></i></span>' +
    '<span class="lapis-swing">0.00S</span>';
  overlayRoot.appendChild(crosshair);
  var swingLabel = crosshair.querySelector('.lapis-swing');
  var swingTimer = 0;
  var particleLayer = document.createElement('div');
  particleLayer.id = 'lapis-particles';
  overlayRoot.appendChild(particleLayer);

  function burstParticles() {
    if (!modules.has('particle-plus')) return;
    for (var index = 0; index < 10; index += 1) {
      var particle = document.createElement('i');
      var angle = (Math.PI * 2 * index) / 10 + Math.random() * 0.4;
      var distance = 18 + Math.random() * 34;
      particle.className = 'lapis-particle';
      particle.style.setProperty('--dx', Math.cos(angle) * distance + 'px');
      particle.style.setProperty('--dy', Math.sin(angle) * distance + 'px');
      particle.style.setProperty('--spin', Math.random() * 180 - 90 + 'deg');
      particleLayer.appendChild(particle);
      (function (node) {
        window.setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 650);
      })(particle);
    }
  }

  function flashHitMarker() {
    if (!modules.has('reach-display')) return;
    crosshair.classList.add('is-hit');
    window.setTimeout(function () {
      crosshair.classList.remove('is-hit');
    }, 240);
    if (swingTimer) window.clearInterval(swingTimer);
    var started = performance.now();
    swingLabel.classList.add('is-on');
    swingTimer = window.setInterval(function () {
      var elapsed = (performance.now() - started) / 1000;
      swingLabel.textContent = elapsed.toFixed(2) + 'S';
      if (elapsed >= 1.2) {
        window.clearInterval(swingTimer);
        swingTimer = 0;
        swingLabel.classList.remove('is-on');
      }
    }, 50);
  }

  window.addEventListener(
    'mousedown',
    function (event) {
      if (event.button !== 0 || isOverlayTarget(event.target)) return;
      if (!document.pointerLockElement) return;
      burstParticles();
      flashHitMarker();
    },
    true,
  );

  /* Lapis Cape: a small cape that hangs from the brand plaque. */
  var cape = document.createElement('div');
  cape.id = 'lapis-cape';
  cape.setAttribute('aria-hidden', 'true');
  overlayRoot.appendChild(cape);

  function applyCape() {
    cape.classList.toggle('is-on', modules.has('lapis-cape'));
  }

  /* -----------------------------------------------------------------------
     Trainer, macro and bot modules.
     These modules use the same input path as a player: real key events and
     real mouse clicks. The browser client exposes no world data, so the
     overlays show the live frame, ring or scan and never invent enemy data.
     ----------------------------------------------------------------------- */

  var aimRing = document.createElement('div');
  aimRing.id = 'lapis-aimring';
  aimRing.setAttribute('aria-hidden', 'true');
  aimRing.innerHTML =
    '<span class="lapis-aim-orbit"></span>' +
    '<span class="lapis-aim-ring"></span>' +
    '<span class="lapis-aim-dot"></span>' +
    '<span class="lapis-aim-label">AIM</span>';
  overlayRoot.appendChild(aimRing);
  var aimLabel = aimRing.querySelector('.lapis-aim-label');

  var reachRing = document.createElement('div');
  reachRing.id = 'lapis-reachring';
  reachRing.setAttribute('aria-hidden', 'true');
  reachRing.innerHTML =
    '<span class="lapis-reach-ring"></span>' +
    '<span class="lapis-reach-tick"></span>' +
    '<span class="lapis-reach-label">3.5 REACH</span>';
  overlayRoot.appendChild(reachRing);
  var reachLabel = reachRing.querySelector('.lapis-reach-label');

  var hitboxFrame = document.createElement('div');
  hitboxFrame.id = 'lapis-hitboxes';
  hitboxFrame.setAttribute('aria-hidden', 'true');
  hitboxFrame.innerHTML =
    '<span class="lapis-hb-fill"></span>' +
    '<span class="lapis-hb-corner lapis-hb-tl"></span>' +
    '<span class="lapis-hb-corner lapis-hb-tr"></span>' +
    '<span class="lapis-hb-corner lapis-hb-bl"></span>' +
    '<span class="lapis-hb-corner lapis-hb-br"></span>' +
    '<span class="lapis-hb-label">HITBOX</span>';
  overlayRoot.appendChild(hitboxFrame);
  var hitboxLabel = hitboxFrame.querySelector('.lapis-hb-label');

  var baseFinder = document.createElement('div');
  baseFinder.id = 'lapis-basefinder';
  baseFinder.setAttribute('aria-hidden', 'true');
  baseFinder.innerHTML =
    '<span class="lapis-bf-grid"></span>' +
    '<span class="lapis-bf-sweep"></span>' +
    '<span class="lapis-bf-ring lapis-bf-r1"></span>' +
    '<span class="lapis-bf-ring lapis-bf-r2"></span>' +
    '<span class="lapis-bf-ring lapis-bf-r3"></span>' +
    '<span class="lapis-bf-label">BASE SCAN</span>';
  overlayRoot.appendChild(baseFinder);
  var baseFinderLabel = baseFinder.querySelector('.lapis-bf-label');

  var macroStack = document.createElement('div');
  macroStack.id = 'lapis-macrostack';
  overlayRoot.appendChild(macroStack);

  var duperPanel = document.createElement('div');
  duperPanel.className = 'lapis-macro lapis-duper';
  duperPanel.innerHTML =
    '<div class="lapis-macro-head"><span class="lapis-macro-title">ITEM DUPER</span><span class="lapis-macro-state">IDLE</span></div>' +
    '<div class="lapis-macro-line">SHULKER · 3S · SLOT 1</div>' +
    '<div class="lapis-macro-progress"><i></i></div>' +
    '<div class="lapis-macro-note">MACRO · SERVER ITEMS STAY ON THE SERVER</div>';
  macroStack.appendChild(duperPanel);
  var duperState = duperPanel.querySelector('.lapis-macro-state');
  var duperLine = duperPanel.querySelector('.lapis-macro-line');
  var duperProgress = duperPanel.querySelector('.lapis-macro-progress i');

  var pvpPanel = document.createElement('div');
  pvpPanel.className = 'lapis-macro lapis-pvpbot';
  pvpPanel.innerHTML =
    '<div class="lapis-macro-head"><span class="lapis-macro-title">PVP BOT</span><span class="lapis-macro-state">IDLE</span></div>' +
    '<div class="lapis-macro-line">NORMAL · DIAMOND</div>' +
    '<div class="lapis-macro-note">REAL INPUT · STRAFES, W-TAPS AND SWINGS</div>';
  macroStack.appendChild(pvpPanel);
  var pvpState = pvpPanel.querySelector('.lapis-macro-state');
  var pvpLine = pvpPanel.querySelector('.lapis-macro-line');

  var buildPanel = document.createElement('div');
  buildPanel.className = 'lapis-macro lapis-buildingbot';
  buildPanel.innerHTML =
    '<div class="lapis-macro-head"><span class="lapis-macro-title">BUILDING BOT</span><span class="lapis-macro-state">IDLE</span></div>' +
    '<div class="lapis-macro-line">WALL · SPEED 5</div>' +
    '<div class="lapis-macro-note">REAL INPUT · USES THE BLOCK IN YOUR HAND</div>';
  macroStack.appendChild(buildPanel);
  var buildState = buildPanel.querySelector('.lapis-macro-state');
  var buildLine = buildPanel.querySelector('.lapis-macro-line');

  var macroStats = {
    leftClicks: 0,
    rightClicks: 0,
    keyTaps: 0,
    aimAssists: 0,
    duperCycles: 0,
    botClicks: 0,
    buildClicks: 0,
  };

  var botKeys = {};
  var botTapTimers = [];
  var assistSynthetic = false;

  function gameKeyInfo(code) {
    if (code === 'KeyW') return { key: 'w', keyCode: 87, shift: false };
    if (code === 'KeyA') return { key: 'a', keyCode: 65, shift: false };
    if (code === 'KeyS') return { key: 's', keyCode: 83, shift: false };
    if (code === 'KeyD') return { key: 'd', keyCode: 68, shift: false };
    if (code === 'Space') return { key: ' ', keyCode: 32, shift: false };
    if (code === 'ShiftLeft') return { key: 'Shift', keyCode: 16, shift: true };
    if (/^Digit[1-9]$/.test(code)) {
      return { key: code.slice(5), keyCode: Number(code.slice(5)) + 48, shift: false };
    }
    return null;
  }

  function pressBotKey(code) {
    var info = gameKeyInfo(code);
    if (!info || botKeys[code]) return;
    botKeys[code] = true;
    window.dispatchEvent(spamKeyEvent('keydown', info.key, code, info.keyCode, info.shift));
    macroStats.keyTaps += 1;
  }

  function releaseBotKey(code) {
    var info = gameKeyInfo(code);
    if (!info || !botKeys[code]) return;
    botKeys[code] = false;
    window.dispatchEvent(spamKeyEvent('keyup', info.key, code, info.keyCode, info.shift));
  }

  function tapBotKey(code, hold) {
    if (botKeys[code]) return;
    pressBotKey(code);
    var timer = window.setTimeout(function () {
      releaseBotKey(code);
      var index = botTapTimers.indexOf(timer);
      if (index !== -1) botTapTimers.splice(index, 1);
    }, hold);
    botTapTimers.push(timer);
  }

  function releaseBotKeys() {
    Object.keys(botKeys).forEach(function (code) {
      if (botKeys[code]) releaseBotKey(code);
    });
    botTapTimers.forEach(function (timer) {
      window.clearTimeout(timer);
    });
    botTapTimers = [];
  }

  function sendGameMouse(type, button) {
    var target = document.pointerLockElement;
    if (!target || typeof target.dispatchEvent !== 'function') target = gameCanvas();
    if (!target) target = window;
    var options = {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      button: button,
      buttons: button === 0 ? 1 : 2,
      clientX: Math.round(window.innerWidth / 2),
      clientY: Math.round(window.innerHeight / 2),
    };
    var event = new MouseEvent(type, options);
    try {
      if (event.button !== button) {
        Object.defineProperty(event, 'button', { get: function () { return button; } });
        Object.defineProperty(event, 'buttons', { get: function () { return button === 0 ? 1 : 2; } });
      }
      if (event.which !== button + 1) {
        Object.defineProperty(event, 'which', { get: function () { return button + 1; } });
      }
    } catch (err) {
      /* the browser ignores the override */
    }
    target.dispatchEvent(event);
  }

  function tapGameMouse(button) {
    sendGameMouse('mousedown', button);
    if (button === 0) {
      macroStats.leftClicks += 1;
      macroStats.botClicks += 1;
    } else {
      macroStats.rightClicks += 1;
    }
    window.setTimeout(function () {
      sendGameMouse('mouseup', button);
    }, 38);
  }

  function applyTrainerVisuals() {
    var hitboxesOn = modules.has('hitboxes');
    var hitboxMode = settingText('hitboxes', 'mode', 'Outline');
    var hitboxSize = settingNumber('hitboxes', 'range', 44);
    root.classList.toggle('lapis-hb-on', hitboxesOn);
    root.classList.toggle('lapis-hb-outline', hitboxesOn && hitboxMode !== 'Filled');
    root.classList.toggle('lapis-hb-filled', hitboxesOn && hitboxMode !== 'Outline');
    root.style.setProperty('--lapis-hb-size', hitboxSize + 'px');
    hitboxLabel.textContent = 'HITBOX · ' + hitboxMode.toUpperCase();

    var aimOn = modules.has('aim-assist');
    var aimRange = settingNumber('aim-assist', 'range', 5);
    var aimStrength = settingNumber('aim-assist', 'speed', 6);
    root.classList.toggle('lapis-aim-on', aimOn);
    root.style.setProperty('--lapis-aim-size', Math.round(34 + aimRange * 9) + 'px');
    aimLabel.textContent = 'AIM ' + aimStrength;

    var reachOn = modules.has('reach');
    var reachDistance = settingNumber('reach', 'distance', 3.5);
    root.classList.toggle('lapis-reach-on', reachOn);
    root.style.setProperty('--lapis-reach-size', Math.round(34 + reachDistance * 14) + 'px');
    reachLabel.textContent = reachDistance.toFixed(1) + ' REACH';

    var baseOn = modules.has('base-finder');
    var baseRadius = settingNumber('base-finder', 'radius', 4);
    var baseBlocks = settingNumber('base-finder', 'blocks', 8);
    root.classList.toggle('lapis-basefinder-on', baseOn);
    root.style.setProperty('--lapis-bf-radius', String(Math.min(3, Math.max(1, Math.round(baseRadius / 2.5)))));
    root.style.setProperty('--lapis-bf-grid', Math.round(76 - baseBlocks) + 'px');
    root.style.setProperty('--lapis-bf-speed', (3 + baseRadius * 0.55).toFixed(2) + 's');
    baseFinderLabel.textContent = 'BASE SCAN · R' + baseRadius + ' CH · ' + baseBlocks + '+ BLOCKS';
  }

  window.addEventListener(
    'mousemove',
    function (event) {
      if (assistSynthetic || !event.isTrusted) return;
      if (!modules.has('aim-assist') || !canUseGameInput()) return;
      var dx = Number(event.movementX) || 0;
      var dy = Number(event.movementY) || 0;
      if (!dx && !dy) return;
      var strength = settingNumber('aim-assist', 'speed', 6);
      var factor = Math.min(0.45, 0.04 + strength * 0.04);
      assistSynthetic = true;
      try {
        var copy = new MouseEvent('mousemove', { bubbles: true, cancelable: true, view: window });
        Object.defineProperty(copy, 'movementX', { get: function () { return -dx * factor; } });
        Object.defineProperty(copy, 'movementY', { get: function () { return -dy * factor; } });
        var target = document.pointerLockElement || gameCanvas() || window;
        target.dispatchEvent(copy);
        macroStats.aimAssists += 1;
      } catch (err) {
        /* the browser blocks the event rewrite */
      }
      window.setTimeout(function () {
        assistSynthetic = false;
      }, 0);
    },
    true,
  );

  window.addEventListener(
    'mousedown',
    function (event) {
      if (!event.isTrusted || event.button !== 0 || !document.pointerLockElement) return;
      if (modules.has('hitboxes')) {
        hitboxFrame.classList.add('is-hit');
        window.setTimeout(function () {
          hitboxFrame.classList.remove('is-hit');
        }, 240);
      }
      if (modules.has('reach')) {
        reachRing.classList.add('is-swing');
        window.setTimeout(function () {
          reachRing.classList.remove('is-swing');
        }, 320);
      }
    },
    true,
  );

  /* Item Duper: a real hotbar macro. It cannot touch server item data. */
  var duperTimer = 0;
  var duperRun = 0;

  function duperDelay() {
    return Math.max(1, Math.min(10, settingNumber('item-duper', 'delay', 3))) * 1000;
  }

  function duperStep(run) {
    if (run !== duperRun || !modules.has('item-duper')) return;
    if (!canUseGameInput()) {
      duperState.textContent = 'WAIT';
      duperTimer = window.setTimeout(function () {
        duperStep(run);
      }, 600);
      return;
    }
    var method = settingText('item-duper', 'method', 'Shulker');
    var slot = Math.max(1, Math.min(9, Math.round(settingNumber('item-duper', 'slot', 1))));
    var clicks = method === 'Donkey' ? 1 : 2;
    tapBotKey('Digit' + slot, 70);
    if (method === 'Donkey') tapBotKey('ShiftLeft', 120);
    if (method === 'Book') tapBotKey('Space', 90);
    for (var index = 0; index < clicks; index += 1) {
      (function (clickIndex) {
        window.setTimeout(function () {
          if (run !== duperRun) return;
          tapGameMouse(2);
        }, 140 + clickIndex * 120);
      })(index);
    }
    macroStats.duperCycles += 1;
    duperPanel.classList.add('is-active');
    duperState.textContent = 'CYCLE ' + macroStats.duperCycles;
    duperLine.textContent = method.toUpperCase() + ' · ' + Math.round(duperDelay() / 1000) + 'S · SLOT ' + slot;
    duperProgress.classList.remove('is-run');
    void duperProgress.offsetWidth;
    duperProgress.classList.add('is-run');
    window.setTimeout(function () {
      duperPanel.classList.remove('is-active');
    }, 500);
    duperTimer = window.setTimeout(function () {
      duperStep(run);
    }, duperDelay());
  }

  function startDuper() {
    if (duperTimer) return;
    duperRun += 1;
    var run = duperRun;
    duperTimer = window.setTimeout(function () {
      duperStep(run);
    }, 900);
  }

  function stopDuper() {
    duperRun += 1;
    if (duperTimer) window.clearTimeout(duperTimer);
    duperTimer = 0;
    duperPanel.classList.remove('is-active');
    duperState.textContent = 'IDLE';
  }

  /* PvP Bot: real strafes, W-taps and swings while pointer lock is on. */
  var pvpTimer = 0;
  var pvpRun = 0;
  var pvpBeat = 0;

  function pvpCps() {
    var difficulty = settingText('pvp-bot', 'difficulty', 'Normal');
    if (difficulty === 'Easy') return 3;
    if (difficulty === 'Hard') return 7;
    if (difficulty === 'Lapis') return 9;
    return 5;
  }

  function pvpStep(run) {
    if (run !== pvpRun || !modules.has('pvp-bot')) return;
    if (!canUseGameInput()) {
      pvpState.textContent = 'WAIT';
      pvpTimer = window.setTimeout(function () {
        pvpStep(run);
      }, 400);
      return;
    }
    pvpBeat += 1;
    var difficulty = settingText('pvp-bot', 'difficulty', 'Normal');
    var style = settingText('pvp-bot', 'kit', 'Diamond');
    var strafe = Math.max(1, Math.min(4, Math.round(settingNumber('pvp-bot', 'count', 1))));
    var side = (Math.floor(pvpBeat / strafe) % 2 === 0) ? 'KeyA' : 'KeyD';
    releaseBotKey('KeyA');
    releaseBotKey('KeyD');
    var hold = Math.max(90, Math.min(170, Math.round(1000 / pvpCps()) - 30));
    tapBotKey(side, hold);
    if (pvpBeat % 4 === 0) tapBotKey('KeyW', 120);
    if (pvpBeat % 7 === 0) tapBotKey('KeyS', 110);
    var clicks = style === 'Crystal' ? 2 : 1;
    for (var index = 0; index < clicks; index += 1) {
      (function (clickIndex) {
        window.setTimeout(function () {
          if (run !== pvpRun || !canUseGameInput()) return;
          tapGameMouse(0);
        }, clickIndex * 90);
      })(index);
    }
    pvpPanel.classList.add('is-active');
    pvpState.textContent = side === 'KeyA' ? 'STRAFE L' : 'STRAFE R';
    pvpLine.textContent = difficulty.toUpperCase() + ' · ' + style.toUpperCase() + ' · ' + Math.round(1000 / pvpCps()) + 'MS';
    window.setTimeout(function () {
      pvpPanel.classList.remove('is-active');
    }, 180);
    pvpTimer = window.setTimeout(function () {
      pvpStep(run);
    }, Math.max(90, Math.round(1000 / pvpCps()) - 40));
  }

  function startPvpBot() {
    if (pvpTimer) return;
    pvpRun += 1;
    var run = pvpRun;
    pvpTimer = window.setTimeout(function () {
      pvpStep(run);
    }, 900);
  }

  function stopPvpBot() {
    pvpRun += 1;
    if (pvpTimer) window.clearTimeout(pvpTimer);
    pvpTimer = 0;
    releaseBotKeys();
    pvpPanel.classList.remove('is-active');
    pvpState.textContent = 'IDLE';
  }

  /* Building Bot: a real build rhythm with keys and right clicks. */
  var buildTimer = 0;
  var buildRun = 0;
  var buildBeat = 0;

  function buildStep(run) {
    if (run !== buildRun || !modules.has('building-bot')) return;
    if (!canUseGameInput()) {
      buildState.textContent = 'WAIT';
      buildTimer = window.setTimeout(function () {
        buildStep(run);
      }, 500);
      return;
    }
    buildBeat += 1;
    var pattern = settingText('building-bot', 'pattern', 'Wall');
    var speed = Math.max(1, Math.min(10, Math.round(settingNumber('building-bot', 'speed', 5))));
    var layers = Math.max(1, Math.min(2, Math.round(settingNumber('building-bot', 'count', 1))));
    var direction = Math.floor(buildBeat / 3) % 2 === 0 ? 'KeyA' : 'KeyD';
    releaseBotKey('ShiftLeft');
    releaseBotKey('KeyA');
    releaseBotKey('KeyD');
    if (pattern === 'Tower') {
      pressBotKey('ShiftLeft');
      if (buildBeat % 3 === 1) tapBotKey('Space', 120);
    } else if (pattern === 'Bridge') {
      pressBotKey('ShiftLeft');
      tapBotKey('KeyS', 170);
    } else if (pattern === 'Base') {
      var cycle = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
      tapBotKey(cycle[buildBeat % cycle.length], 150);
    } else {
      tapBotKey(direction, 190);
      if (buildBeat % 5 === 0) tapBotKey('KeyW', 130);
    }
    for (var index = 0; index < layers; index += 1) {
      (function (layerIndex) {
        window.setTimeout(function () {
          if (run !== buildRun || !canUseGameInput()) return;
          tapGameMouse(2);
          macroStats.buildClicks += 1;
        }, 70 + layerIndex * 160);
      })(index);
    }
    buildPanel.classList.add('is-active');
    buildState.textContent = pattern.toUpperCase() + ' · ' + macroStats.buildClicks;
    buildLine.textContent = pattern.toUpperCase() + ' · SPEED ' + speed + ' · ' + layers + ' LAYER' + (layers > 1 ? 'S' : '');
    window.setTimeout(function () {
      buildPanel.classList.remove('is-active');
    }, 180);
    buildTimer = window.setTimeout(function () {
      buildStep(run);
    }, Math.max(160, 640 - speed * 42));
  }

  function startBuildBot() {
    if (buildTimer) return;
    buildRun += 1;
    var run = buildRun;
    buildTimer = window.setTimeout(function () {
      buildStep(run);
    }, 900);
  }

  function stopBuildBot() {
    buildRun += 1;
    if (buildTimer) window.clearTimeout(buildTimer);
    buildTimer = 0;
    releaseBotKeys();
    buildPanel.classList.remove('is-active');
    buildState.textContent = 'IDLE';
  }

  function applyMacroPanels() {
    var duperOn = modules.has('item-duper');
    var pvpOn = modules.has('pvp-bot');
    var buildOn = modules.has('building-bot');
    duperPanel.classList.toggle('is-open', duperOn);
    pvpPanel.classList.toggle('is-open', pvpOn);
    buildPanel.classList.toggle('is-open', buildOn);
    macroStack.classList.toggle('is-open', duperOn || pvpOn || buildOn);
    if (duperOn) startDuper();
    else stopDuper();
    if (pvpOn) startPvpBot();
    else stopPvpBot();
    if (buildOn) startBuildBot();
    else stopBuildBot();
  }

  /* HUD module */
  var hud = document.createElement('div');
  hud.id = 'lapis-hud';
  hud.innerHTML =
    '<div class="lapis-hud-head"><span class="lapis-hud-dot"></span>LAPIS HUD<span class="lapis-hud-fps">— FPS</span></div>' +
    '<div class="lapis-hud-body">' +
    '<div class="lapis-keys">' +
    '<span class="lapis-key lapis-key--w" data-code="KeyW">W</span>' +
    '<span class="lapis-key lapis-key--a" data-code="KeyA">A</span>' +
    '<span class="lapis-key lapis-key--s" data-code="KeyS">S</span>' +
    '<span class="lapis-key lapis-key--d" data-code="KeyD">D</span>' +
    '</div>' +
    '<div class="lapis-hud-stats"><span class="lapis-cps">0 CPS</span><span class="lapis-time">00:00</span></div>' +
    '</div>' +
    '<div class="lapis-hud-flags">' +
    '<span class="lapis-flag lapis-flag--sprint">SPR</span>' +
    '<span class="lapis-flag lapis-flag--sneak">SNK</span>' +
    '<span class="lapis-flag lapis-flag--boost">FPS 100%</span>' +
    '</div>' +
    '<div class="lapis-hud-foot"><span>RSHIFT MODS</span><span>B WP · N CLR</span></div>';
  overlayRoot.appendChild(hud);

  var keyElements = {};
  hud.querySelectorAll('.lapis-key').forEach(function (element) {
    keyElements[element.getAttribute('data-code')] = element;
  });

  var sprintFlag = hud.querySelector('.lapis-flag--sprint');
  var sneakFlag = hud.querySelector('.lapis-flag--sneak');
  var boostFlag = hud.querySelector('.lapis-flag--boost');

  function updateHudTags() {
    if (sprintFlag) sprintFlag.classList.toggle('is-on', sprintInjected);
    if (sneakFlag) sneakFlag.classList.toggle('is-on', sneakLatched);
    if (boostFlag) {
      var boosted = modules.has('fps-boost');
      var stale = fpsBoostStale();
      boostFlag.textContent = boosted
        ? stale
          ? 'FPS RELOAD'
          : 'FPS 1×'
        : stale
          ? 'FPS RELOAD'
          : 'FPS 100%';
      boostFlag.classList.toggle('is-on', boosted && !stale);
      boostFlag.classList.toggle('is-reload', stale);
    }
  }

  var setKey = function (code, down) {
    var element = keyElements[code];
    if (element) element.classList.toggle('is-down', down);
  };

  window.addEventListener(
    'keydown',
    function (event) {
      if (event.target && event.target.closest && event.target.closest('#lapis-spammer')) return;
      setKey(event.code, true);
    },
    true,
  );
  window.addEventListener(
    'keyup',
    function (event) {
      setKey(event.code, false);
    },
    true,
  );
  window.addEventListener('blur', function () {
    Object.keys(keyElements).forEach(function (code) {
      setKey(code, false);
    });
  });

  var fpsElement = hud.querySelector('.lapis-hud-fps');
  var frames = 0;
  var lastFrame = performance.now();
  var frameLoop = function (now) {
    frames += 1;
    if (now - lastFrame >= 500) {
      var fps = Math.round((frames * 1000) / (now - lastFrame));
      if (fpsElement) fpsElement.textContent = fps + ' FPS';
      frames = 0;
      lastFrame = now;
    }
    window.requestAnimationFrame(frameLoop);
  };
  window.requestAnimationFrame(frameLoop);

  var cpsElement = hud.querySelector('.lapis-cps');
  var timeElement = hud.querySelector('.lapis-time');
  var clicks = [];
  window.addEventListener('mousedown', function (event) {
    if (event.button === 0) clicks.push(performance.now());
  });
  var hudModuleApplied = null;
  var sessionStart = Date.now();
  window.setInterval(function () {
    var cutoff = performance.now() - 1000;
    clicks = clicks.filter(function (time) {
      return time > cutoff;
    });
    if (cpsElement) cpsElement.textContent = clicks.length + ' CPS';
    var elapsed = Math.floor((Date.now() - sessionStart) / 1000);
    var minutes = String(Math.floor(elapsed / 60)).padStart(2, '0');
    var seconds = String(elapsed % 60).padStart(2, '0');
    if (timeElement) timeElement.textContent = minutes + ':' + seconds;
  }, 250);

  /* Chat Spammer: opens game chat with T, types the message, presses Enter, repeats. */
  var spamPanel = document.createElement('section');
  spamPanel.id = 'lapis-spammer';
  spamPanel.setAttribute('aria-label', 'Lapis chat spammer');
  spamPanel.setAttribute('aria-hidden', 'true');
  spamPanel.innerHTML =
    '<div class="lapis-sp-head">' +
    '<span class="lapis-sp-gem" aria-hidden="true"></span>' +
    '<span class="lapis-sp-title">CHAT <b>SPAMMER</b></span>' +
    '<span class="lapis-sp-state" aria-live="polite">READY</span>' +
    '<button type="button" class="lapis-sp-close" aria-label="Close the chat spammer">×</button>' +
    '</div>' +
    '<div class="lapis-sp-body">' +
    '<label class="lapis-sp-label" for="lapis-sp-message">MESSAGE</label>' +
    '<input id="lapis-sp-message" class="lapis-sp-input" type="text" maxlength="200" placeholder="Type the message to repeat" autocomplete="off" spellcheck="false" />' +
    '<div class="lapis-sp-timing">' +
    '<label class="lapis-sp-label" for="lapis-sp-delay">SEND EVERY</label>' +
    '<input id="lapis-sp-delay" class="lapis-sp-delay" type="number" min="1" max="60" step="1" value="3" inputmode="numeric" />' +
    '<span class="lapis-sp-unit">SEC</span>' +
    '</div>' +
    '<div class="lapis-sp-actions">' +
    '<button type="button" class="lapis-sp-toggle"><span class="lapis-sp-dot" aria-hidden="true"></span><span class="lapis-sp-toggle-text">START</span></button>' +
    '<span class="lapis-sp-count" aria-live="polite">0 SENT</span>' +
    '</div>' +
    '<p class="lapis-sp-note">Stand in a world with chat closed. Ctrl+Shift+X starts or stops; Escape also stops. Many servers mute or kick for spam.</p>' +
    '</div>';
  overlayRoot.appendChild(spamPanel);

  var spamInput = spamPanel.querySelector('.lapis-sp-input');
  var spamDelay = spamPanel.querySelector('.lapis-sp-delay');
  var spamToggle = spamPanel.querySelector('.lapis-sp-toggle');
  var spamToggleText = spamPanel.querySelector('.lapis-sp-toggle-text');
  var spamState = spamPanel.querySelector('.lapis-sp-state');
  var spamCount = spamPanel.querySelector('.lapis-sp-count');
  var spamSent = 0;
  var spamRunning = false;
  var spamStarting = false;
  var spamRun = 0;
  var spamTimers = [];
  var spamStored = null;

  try {
    spamStored = JSON.parse(localStorage.getItem('lapis.spam') || 'null');
  } catch (err) {
    spamStored = null;
  }
  if (spamStored && typeof spamStored === 'object') {
    if (typeof spamStored.message === 'string') spamInput.value = spamStored.message.slice(0, 200);
    if (typeof spamStored.delay === 'number' && spamStored.delay >= 1) {
      spamDelay.value = String(Math.min(60, Math.round(spamStored.delay)));
    }
  }

  function spamDelaySeconds() {
    var value = Math.round(Number(spamDelay.value));
    if (!isFinite(value)) value = 3;
    return Math.min(60, Math.max(1, value));
  }

  function saveSpamSettings() {
    var delay = spamDelaySeconds();
    spamDelay.value = String(delay);
    try {
      localStorage.setItem(
        'lapis.spam',
        JSON.stringify({ message: spamInput.value.slice(0, 200), delay: delay }),
      );
    } catch (err) {
      /* private mode or blocked storage */
    }
  }

  function spamKeyInfo(character) {
    if (character === ' ') return { key: ' ', code: 'Space', keyCode: 32, shift: false };
    if (character >= 'a' && character <= 'z') {
      return {
        key: character,
        code: 'Key' + character.toUpperCase(),
        keyCode: character.toUpperCase().charCodeAt(0),
        shift: false,
      };
    }
    if (character >= 'A' && character <= 'Z') {
      return { key: character, code: 'Key' + character, keyCode: character.charCodeAt(0), shift: true };
    }
    if (character >= '0' && character <= '9') {
      return { key: character, code: 'Digit' + character, keyCode: character.charCodeAt(0), shift: false };
    }
    var punctuation = {
      '`': ['Backquote', 192, false],
      '~': ['Backquote', 192, true],
      '-': ['Minus', 189, false],
      '_': ['Minus', 189, true],
      '=': ['Equal', 187, false],
      '+': ['Equal', 187, true],
      '[': ['BracketLeft', 219, false],
      '{': ['BracketLeft', 219, true],
      ']': ['BracketRight', 221, false],
      '}': ['BracketRight', 221, true],
      '\\': ['Backslash', 220, false],
      '|': ['Backslash', 220, true],
      ';': ['Semicolon', 186, false],
      ':': ['Semicolon', 186, true],
      "'": ['Quote', 222, false],
      '"': ['Quote', 222, true],
      ',': ['Comma', 188, false],
      '<': ['Comma', 188, true],
      '.': ['Period', 190, false],
      '>': ['Period', 190, true],
      '/': ['Slash', 191, false],
      '?': ['Slash', 191, true],
      '!': ['Digit1', 49, true],
      '@': ['Digit2', 50, true],
      '#': ['Digit3', 51, true],
      '$': ['Digit4', 52, true],
      '%': ['Digit5', 53, true],
      '^': ['Digit6', 54, true],
      '&': ['Digit7', 55, true],
      '*': ['Digit8', 56, true],
      '(': ['Digit9', 57, true],
      ')': ['Digit0', 48, true],
    };
    var info = punctuation[character];
    if (info) return { key: character, code: info[0], keyCode: info[1], shift: info[2] };
    return { key: character, code: '', keyCode: 0, shift: false };
  }

  function spamKeyEvent(type, key, code, keyCode, shift) {
    var options = {
      key: key,
      code: code,
      keyCode: keyCode,
      which: keyCode,
      charCode: 0,
      location: 0,
      ctrlKey: false,
      shiftKey: Boolean(shift),
      altKey: false,
      metaKey: false,
      repeat: false,
      bubbles: true,
      cancelable: true,
      composed: true,
    };
    var event = new KeyboardEvent(type, options);
    if (event.keyCode !== keyCode) {
      try {
        Object.defineProperty(event, 'keyCode', {
          get: function () {
            return keyCode;
          },
        });
        Object.defineProperty(event, 'which', {
          get: function () {
            return keyCode;
          },
        });
      } catch (err) {
        /* the client falls back to the key name */
      }
    }
    return event;
  }

  function spamTap(key, code, keyCode, shift) {
    window.dispatchEvent(spamKeyEvent('keydown', key, code, keyCode, shift));
    window.dispatchEvent(spamKeyEvent('keyup', key, code, keyCode, shift));
  }

  function clearSpamTimers() {
    spamTimers.forEach(function (timer) {
      window.clearTimeout(timer);
    });
    spamTimers = [];
  }

  function spamLater(run, callback, delay) {
    var timer = window.setTimeout(function () {
      if (run !== spamRun) return;
      callback();
    }, delay);
    spamTimers.push(timer);
  }

  function spamSend(message, done) {
    var run = spamRun;
    clearSpamTimers();
    spamTap('t', 'KeyT', 84, false);
    var characters = Array.from ? Array.from(message) : message.split('');
    characters.forEach(function (character, index) {
      spamLater(
        run,
        function () {
          var info = spamKeyInfo(character);
          spamTap(info.key, info.code, info.keyCode, info.shift);
        },
        160 + index * 14,
      );
    });
    spamLater(
      run,
      function () {
        spamTap('Enter', 'Enter', 13, false);
        done();
      },
      160 + characters.length * 14 + 90,
    );
  }

  function updateSpamUi() {
    spamPanel.classList.toggle('is-running', spamRunning);
    spamToggle.classList.toggle('is-running', spamRunning);
    spamToggle.setAttribute('aria-pressed', String(spamRunning));
    spamToggleText.textContent = spamRunning ? 'STOP' : 'START';
    spamState.textContent = spamRunning ? (spamStarting ? 'STARTING' : 'SENDING') : 'READY';
    spamCount.textContent = spamSent + ' SENT';
  }

  function stopSpam() {
    if (!spamRunning) return;
    spamRunning = false;
    spamStarting = false;
    spamRun += 1;
    clearSpamTimers();
    updateSpamUi();
  }

  function spamTick() {
    if (!spamRunning) return;
    var message = spamInput.value.replace(/\s+/g, ' ').trim();
    if (!message) {
      stopSpam();
      spamState.textContent = 'TYPE A MESSAGE';
      return;
    }
    spamRun += 1;
    var run = spamRun;
    spamSend(message, function () {
      if (!spamRunning || run !== spamRun) return;
      spamSent += 1;
      updateSpamUi();
      spamLater(run, spamTick, spamDelaySeconds() * 1000);
    });
  }

  function startSpam() {
    var message = spamInput.value.replace(/\s+/g, ' ').trim();
    if (!message) {
      spamInput.classList.add('is-error');
      spamInput.focus();
      return;
    }
    spamInput.classList.remove('is-error');
    saveSpamSettings();
    spamSent = 0;
    spamRunning = true;
    spamStarting = true;
    updateSpamUi();
    try {
      spamInput.blur();
    } catch (err) {
      /* not focusable */
    }
    try {
      window.focus();
    } catch (err) {
      /* iframe focus is optional */
    }
    clearSpamTimers();
    spamRun += 1;
    var run = spamRun;
    spamLater(
      run,
      function () {
        spamStarting = false;
        updateSpamUi();
        spamTick();
      },
      2000,
    );
  }

  function applySpammer() {
    var on = modules.has('chat-spammer');
    spamPanel.classList.toggle('is-open', on);
    spamPanel.setAttribute('aria-hidden', String(!on));
    if (motdPanel) motdPanel.classList.toggle('is-shifted', on);
    if (on) updateSpamUi();
    else stopSpam();
  }

  spamToggle.addEventListener('click', function () {
    if (spamRunning) stopSpam();
    else startSpam();
  });
  /* Works while the game has pointer lock, so STOP never needs the mouse.
     F7 is left out because Chrome and Firefox use it for caret browsing. */
  window.addEventListener(
    'keydown',
    function (event) {
      var hotkey = (event.ctrlKey || event.metaKey) && event.shiftKey && event.code === 'KeyX';
      if (!hotkey || event.repeat) return;
      if (!modules.has('chat-spammer')) return;
      event.preventDefault();
      event.stopPropagation();
      if (spamRunning) stopSpam();
      else startSpam();
    },
    true,
  );
  /* Escape is a second, always-available stop. The game still gets the key. */
  window.addEventListener(
    'keydown',
    function (event) {
      if (event.code === 'Escape' && spamRunning) stopSpam();
    },
    true,
  );
  spamPanel.querySelector('.lapis-sp-close').addEventListener('click', function () {
    stopSpam();
    modules.delete('chat-spammer');
    applyModules(true);
  });

  /* Drag the panel by its header, so it never has to cover the game menu. */
  (function makeSpammerDraggable() {
    var head = spamPanel.querySelector('.lapis-sp-head');
    var drag = null;
    head.title = 'Drag to move';
    head.addEventListener('pointerdown', function (event) {
      if (event.button !== 0) return;
      if (event.target && event.target.closest && event.target.closest('button')) return;
      var rect = spamPanel.getBoundingClientRect();
      drag = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      spamPanel.style.left = rect.left + 'px';
      spamPanel.style.top = rect.top + 'px';
      spamPanel.style.right = 'auto';
      spamPanel.style.bottom = 'auto';
      spamPanel.classList.add('is-dragging');
      try {
        head.setPointerCapture(event.pointerId);
      } catch (err) {
        /* pointer capture unsupported */
      }
    });
    head.addEventListener('pointermove', function (event) {
      if (!drag) return;
      var maxX = Math.max(6, window.innerWidth - spamPanel.offsetWidth - 6);
      var maxY = Math.max(6, window.innerHeight - spamPanel.offsetHeight - 6);
      spamPanel.style.left = Math.min(Math.max(event.clientX - drag.x, 6), maxX) + 'px';
      spamPanel.style.top = Math.min(Math.max(event.clientY - drag.y, 6), maxY) + 'px';
    });
    function stopDrag() {
      drag = null;
      spamPanel.classList.remove('is-dragging');
    }
    head.addEventListener('pointerup', stopDrag);
    head.addEventListener('pointercancel', stopDrag);
  })();
  spamInput.addEventListener('input', function () {
    spamInput.classList.remove('is-error');
  });
  spamInput.addEventListener('change', saveSpamSettings);
  spamInput.addEventListener('blur', saveSpamSettings);
  spamDelay.addEventListener('change', saveSpamSettings);
  /* The game listens for keys on window. Do not let typed settings reach it. */
  spamPanel.addEventListener('keydown', function (event) {
    event.stopPropagation();
  });
  spamPanel.addEventListener('keyup', function (event) {
    event.stopPropagation();
  });
  spamPanel.addEventListener('keypress', function (event) {
    event.stopPropagation();
  });
  spamInput.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    if (spamRunning) stopSpam();
    else startSpam();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopSpam();
  });
  window.addEventListener('pagehide', stopSpam);

  /* Click GUI: categories on the left, switches on the right. Right Shift toggles it. */
  var gui = document.createElement('div');
  gui.id = 'lapis-clickgui';
  gui.setAttribute('role', 'dialog');
  gui.setAttribute('aria-label', 'Lapis Click GUI');

  var guiHead = document.createElement('div');
  guiHead.className = 'lapis-cg-head';
  var guiHeadLeft = document.createElement('div');
  guiHeadLeft.className = 'lapis-cg-title';
  guiHeadLeft.appendChild(span('lapis-cg-gem'));
  var guiTitle = document.createElement('span');
  guiTitle.appendChild(document.createTextNode('LAPIS '));
  var guiTitleStrong = document.createElement('b');
  guiTitleStrong.textContent = 'CLICK GUI';
  guiTitle.appendChild(guiTitleStrong);
  guiHeadLeft.appendChild(guiTitle);
  guiHead.appendChild(guiHeadLeft);

  var guiCount = span('lapis-cg-count', '0 / ' + MODULES.length);
  guiHead.appendChild(guiCount);

  var guiClose = document.createElement('button');
  guiClose.type = 'button';
  guiClose.className = 'lapis-cg-close';
  guiClose.setAttribute('aria-label', 'Close Click GUI');
  guiClose.textContent = '×';
  guiHead.appendChild(guiClose);
  gui.appendChild(guiHead);

  var guiBody = document.createElement('div');
  guiBody.className = 'lapis-cg-body';

  var guiCats = document.createElement('div');
  guiCats.className = 'lapis-cg-cats';
  guiCats.setAttribute('role', 'tablist');
  guiCats.setAttribute('aria-label', 'Module categories');
  guiBody.appendChild(guiCats);

  var guiList = document.createElement('div');
  guiList.className = 'lapis-cg-list';
  guiBody.appendChild(guiList);
  gui.appendChild(guiBody);

  var guiFoot = document.createElement('div');
  guiFoot.className = 'lapis-cg-foot';
  guiFoot.appendChild(span('lapis-cg-hint', 'ALL MODULES LIVE · RSHIFT CLOSE'));
  var guiReset = document.createElement('button');
  guiReset.type = 'button';
  guiReset.className = 'lapis-cg-reset';
  guiReset.textContent = 'RESET';
  guiFoot.appendChild(guiReset);
  gui.appendChild(guiFoot);

  overlayRoot.appendChild(gui);

  var activeCategory = 'ALL';
  var guiRows = [];
  var jarNote = null;

  CATEGORIES.forEach(function (category) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'lapis-cg-cat' + (category === 'ALL' ? ' is-active' : '');
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', String(category === 'ALL'));
    button.textContent = category;
    button.addEventListener('click', function () {
      activeCategory = category;
      Array.prototype.forEach.call(guiCats.children, function (node) {
        node.classList.toggle('is-active', node === button);
        node.setAttribute('aria-selected', String(node === button));
      });
      guiRows.forEach(function (item) {
        var node = item.entry || item.row;
        node.hidden = category !== 'ALL' && item.category !== category;
      });
      if (jarNote) jarNote.hidden = category !== 'ALL' && category !== 'JARS';
    });
    guiCats.appendChild(button);
  });

  MODULES.forEach(function (module) {
    var entry = document.createElement('div');
    entry.className = 'lapis-cg-entry';
    entry.dataset.category = module.category.toUpperCase();

    var row = document.createElement('div');
    row.className = 'lapis-cg-row';

    var meta = document.createElement('div');
    meta.className = 'lapis-cg-meta';

    var name = document.createElement('span');
    name.className = 'lapis-cg-name';
    name.textContent = module.name;
    name.appendChild(span('lapis-cg-tag is-live', 'LIVE'));
    meta.appendChild(name);

    var sub = null;
    if (module.options && module.options.length > 0) {
      sub = span('lapis-cg-sub', settingSummary(module));
      meta.appendChild(sub);
    }

    row.appendChild(meta);

    var setter = null;
    if (module.options && module.options.length > 0) {
      setter = document.createElement('button');
      setter.type = 'button';
      setter.className = 'lapis-cg-setter';
      setter.setAttribute('aria-label', 'Settings for ' + module.name);
      setter.setAttribute('aria-expanded', 'false');
      setter.textContent = '\u25be';
      row.appendChild(setter);
    }

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'lapis-cg-switch';
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-checked', String(modules.has(module.id)));
    toggle.setAttribute(
      'aria-label',
      (modules.has(module.id) ? 'Disable ' : 'Enable ') + module.name,
    );
    if (module.id === 'fps-boost') {
      toggle.title =
        'Turns the game pixel ratio down to 1×. Reload the client if your client does not resize after a switch.';
    }
    toggle.appendChild(span('lapis-cg-knob'));
    toggle.appendChild(span('lapis-cg-state'));
    toggle.addEventListener('click', function () {
      if (modules.has(module.id)) modules.delete(module.id);
      else modules.add(module.id);
      applyModules(true);
      gui.classList.add('is-pulse');
      window.setTimeout(function () {
        gui.classList.remove('is-pulse');
      }, 180);
    });
    row.appendChild(toggle);
    entry.appendChild(row);

    var panel = null;
    var fields = [];
    if (module.options && module.options.length > 0) {
      panel = document.createElement('div');
      panel.className = 'lapis-cg-opts';
      panel.appendChild(
        span('lapis-cg-opt-note', module.note || 'LIVE SETTINGS \u00b7 APPLY INSTANTLY'),
      );

      module.options.forEach(function (option) {
        var field = document.createElement('label');
        field.className = 'lapis-cg-opt';
        field.appendChild(span('lapis-cg-opt-label', option.label));

        var control = document.createElement('span');
        control.className = 'lapis-cg-opt-control';

        if (option.kind === 'select') {
          var select = document.createElement('select');
          select.className = 'lapis-cg-select';
          (option.values || []).forEach(function (value) {
            var choice = document.createElement('option');
            choice.value = value;
            choice.textContent = value;
            if (String(settingValue(module, option)) === value) choice.selected = true;
            select.appendChild(choice);
          });
          select.addEventListener('change', function () {
            setSetting(module, option, select.value);
            saveSettings();
            applyModules(false);
          });
          control.appendChild(select);
          fields.push({ option: option, control: select });
        } else {
          var range = document.createElement('input');
          range.type = 'range';
          range.className = 'lapis-cg-range';
          range.min = String(option.min);
          range.max = String(option.max);
          range.step = String(option.step);
          range.value = String(settingValue(module, option));
          var output = document.createElement('output');
          output.className = 'lapis-cg-opt-value';
          output.textContent =
            String(settingValue(module, option)) + (option.unit ? ' ' + option.unit : '');
          range.addEventListener('input', function () {
            setSetting(module, option, Number(range.value));
            output.textContent = range.value + (option.unit ? ' ' + option.unit : '');
            applyModules(false);
          });
          range.addEventListener('change', saveSettings);
          control.appendChild(range);
          control.appendChild(output);
          fields.push({ option: option, control: range, output: output });
        }

        field.appendChild(control);
        panel.appendChild(field);
      });

      entry.appendChild(panel);

      setter.addEventListener('click', function () {
        var open = !entry.classList.contains('is-open');
        entry.classList.toggle('is-open', open);
        setter.setAttribute('aria-expanded', String(open));
        updateGui();
      });
    }

    guiList.appendChild(entry);
    guiRows.push({
      category: module.category.toUpperCase(),
      module: module,
      row: row,
      entry: entry,
      toggle: toggle,
      setter: setter,
      sub: sub,
      fields: fields,
    });
  });

  jarMods.forEach(function (jar, jarIndex) {
    if (jarIndex === 0) {
      jarNote = document.createElement('div');
      jarNote.className = 'lapis-cg-note';
      jarNote.textContent = 'JAVA JARS ARE CATALOGUED, NOT LOADED IN THIS BROWSER BUILD';
      guiList.appendChild(jarNote);
    }

    var row = document.createElement('div');
    row.className = 'lapis-cg-row';
    row.dataset.category = 'JARS';
    row.hidden = activeCategory !== 'ALL' && activeCategory !== 'JARS';

    var name = document.createElement('span');
    name.className = 'lapis-cg-name';
    name.textContent = jar.name;
    name.appendChild(span('lapis-cg-tag is-jar', 'JAR'));
    row.appendChild(name);

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'lapis-cg-switch';
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-checked', String(jar.enabled));
    toggle.setAttribute('aria-label', (jar.enabled ? 'Disable ' : 'Enable ') + jar.name);
    toggle.title = 'Catalogued in this build. The browser client cannot run Java jars.';
    toggle.appendChild(span('lapis-cg-knob'));
    toggle.appendChild(span('lapis-cg-state'));
    toggle.addEventListener('click', function () {
      jar.enabled = !jar.enabled;
      saveJars();
      updateGui();
      updateInfo();
      gui.classList.add('is-pulse');
      window.setTimeout(function () {
        gui.classList.remove('is-pulse');
      }, 180);
    });
    row.appendChild(toggle);

    guiList.appendChild(row);
    guiRows.push({ category: 'JARS', jar: jar, row: row, toggle: toggle });
  });

  var menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.id = 'lapis-menu-btn';
  menuBtn.setAttribute('aria-label', 'Open the Lapis Click GUI');
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.appendChild(span('lapis-menu-gem'));
  menuBtn.appendChild(span('lapis-menu-label', 'MODS'));
  menuBtn.appendChild(span('lapis-menu-key', 'RSHIFT'));
  overlayRoot.appendChild(menuBtn);

  function isGuiOpen() {
    return gui.classList.contains('is-open');
  }

  function setGui(open) {
    gui.classList.toggle('is-open', open);
    gui.setAttribute('aria-hidden', String(!open));
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.classList.toggle('is-active', open);
    if (open) {
      endChatCapture();
      releaseSprint();
      releaseSneak();
      releaseBotKeys();
      try {
        if (document.exitPointerLock) document.exitPointerLock();
      } catch (err) {
        /* not locked */
      }
    }
  }

  guiClose.addEventListener('click', function () {
    setGui(false);
  });
  menuBtn.addEventListener('click', function () {
    setGui(!isGuiOpen());
  });
  guiReset.addEventListener('click', function () {
    modules = new Set(defaultIds);
    savedSettings = {};
    try {
      localStorage.removeItem(SETTINGS_KEY);
    } catch (err) {
      /* private mode or blocked storage */
    }
    guiRows.forEach(function (item) {
      if (!item.fields) return;
      item.entry.classList.remove('is-open');
      if (item.setter) item.setter.setAttribute('aria-expanded', 'false');
      item.fields.forEach(function (field) {
        field.control.value = String(field.option.default);
        if (field.output) {
          field.output.textContent =
            String(field.option.default) + (field.option.unit ? ' ' + field.option.unit : '');
        }
      });
    });
    if (guiCats.firstChild) guiCats.firstChild.click();
    applyModules(true);
  });

  /* Drag the panel by its header. */
  (function makeDraggable() {
    var drag = null;
    guiHead.addEventListener('pointerdown', function (event) {
      if (event.button !== 0 || event.target.closest('button')) return;
      var rect = gui.getBoundingClientRect();
      drag = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      gui.style.transform = 'none';
      gui.style.left = rect.left + 'px';
      gui.style.top = rect.top + 'px';
      gui.classList.add('is-dragging');
      try {
        guiHead.setPointerCapture(event.pointerId);
      } catch (err) {
        /* pointer capture unsupported */
      }
    });
    guiHead.addEventListener('pointermove', function (event) {
      if (!drag) return;
      var maxX = Math.max(6, window.innerWidth - gui.offsetWidth - 6);
      var maxY = Math.max(6, window.innerHeight - gui.offsetHeight - 6);
      gui.style.left = Math.min(Math.max(event.clientX - drag.x, 6), maxX) + 'px';
      gui.style.top = Math.min(Math.max(event.clientY - drag.y, 6), maxY) + 'px';
    });
    function stopDrag() {
      drag = null;
      gui.classList.remove('is-dragging');
    }
    guiHead.addEventListener('pointerup', stopDrag);
    guiHead.addEventListener('pointercancel', stopDrag);
  })();

  function updateGui() {
    guiCount.textContent =
      modules.size + enabledJarCount() + ' / ' + (MODULES.length + jarMods.length);
    guiRows.forEach(function (item) {
      var on = item.jar ? item.jar.enabled : modules.has(item.module.id);
      var name = item.jar ? item.jar.name : item.module.name;
      item.row.classList.toggle('is-on', on);
      item.toggle.setAttribute('aria-checked', String(on));
      item.toggle.setAttribute('aria-label', (on ? 'Disable ' : 'Enable ') + name);
      if (item.entry) item.entry.classList.toggle('is-on', on);
      if (item.sub) {
        item.sub.textContent = settingSummary(item.module);
        item.sub.hidden = !on && !item.entry.classList.contains('is-open');
      }
    });
  }

  function applyModules(persist) {
    if (!modules.has('chat-tweaks')) endChatCapture();
    if (!modules.has('toggle-sprint')) releaseSprint();
    if (!modules.has('toggle-sneak')) releaseSneak();
    applySpammer();
    applyCanvasFilter();
    applyFpsBoost();
    applyCape();
    applyWaypoints();
    applyChatLog();
    applyMotd();
    applyTrainerVisuals();
    applyMacroPanels();
    root.classList.toggle('lapis-lite', modules.has('fps-boost'));
    root.classList.toggle('lapis-particles-on', modules.has('particle-plus'));
    root.classList.toggle('lapis-outline-on', modules.has('block-outline'));
    root.classList.toggle('lapis-hitmark-on', modules.has('reach-display'));
    root.classList.toggle(
      'lapis-crosshair-on',
      modules.has('block-outline') || modules.has('reach-display'),
    );
    var hudOn = modules.has('lapis-hud');
    if (hudOn !== hudModuleApplied) {
      // Only the module itself overrides the manual F8 hide.
      hud.classList.toggle('is-hidden', !hudOn);
      hudModuleApplied = hudOn;
    }
    if (!modules.has('smooth-zoom')) root.classList.remove('lapis-zoom');
    updateHudTags();
    if (brandHint) brandHint.textContent = 'RSHIFT MODS · B WAYPOINT · F8 HUD';
    updateInfo();
    updateGui();
    if (persist) {
      syncUrl();
      saveModules();
    }
  }

  window.LapisClient = {
    version: version,
    build: build,
    isOn: function (id) {
      return modules.has(id);
    },
    toggle: function (id, on) {
      if (!moduleNames[id]) return false;
      var next = typeof on === 'boolean' ? on : !modules.has(id);
      if (next) modules.add(id);
      else modules.delete(id);
      applyModules(true);
      return next;
    },
    open: setGui,
    setting: function (id, key) {
      var module = findModule(id);
      if (!module || !module.options) return null;
      for (var index = 0; index < module.options.length; index += 1) {
        if (module.options[index].key === key) return settingValue(module, module.options[index]);
      }
      return null;
    },
    setSetting: function (id, key, value) {
      var module = findModule(id);
      if (!module || !module.options) return false;
      for (var index = 0; index < module.options.length; index += 1) {
        if (module.options[index].key !== key) continue;
        setSetting(module, module.options[index], value);
        saveSettings();
        applyModules(false);
        return true;
      }
      return false;
    },
    state: function () {
      return {
        modules: Array.from(modules),
        locked: Boolean(document.pointerLockElement),
        sprint: sprintInjected,
        sneak: sneakLatched,
        heading: Math.round(heading),
        waypoints: waypoints.map(function (waypoint) {
          return Math.round(waypoint.bearing);
        }),
        renderScale: devicePixelRatioOverride ? 1 : baseDevicePixelRatio,
        canvasPixelRatio: canvasPixelRatio(),
        chatLog: chatLog.map(function (entry) {
          return entry.time + ' ' + entry.text;
        }),
        botKeys: Object.keys(botKeys).filter(function (code) {
          return Boolean(botKeys[code]);
        }),
        stats: {
          leftClicks: macroStats.leftClicks,
          rightClicks: macroStats.rightClicks,
          keyTaps: macroStats.keyTaps,
          aimAssists: macroStats.aimAssists,
          duperCycles: macroStats.duperCycles,
          botClicks: macroStats.botClicks,
          buildClicks: macroStats.buildClicks,
        },
        settings: JSON.parse(JSON.stringify(savedSettings)),
        trainer: {
          hitboxMode: settingText('hitboxes', 'mode', 'Outline'),
          hitboxSize: settingNumber('hitboxes', 'range', 44),
          aimStrength: settingNumber('aim-assist', 'speed', 6),
          reachDistance: settingNumber('reach', 'distance', 3.5),
          baseRadius: settingNumber('base-finder', 'radius', 4),
          duperMethod: settingText('item-duper', 'method', 'Shulker'),
          pvpDifficulty: settingText('pvp-bot', 'difficulty', 'Normal'),
          buildPattern: settingText('building-bot', 'pattern', 'Wall'),
        },
      };
    },
  };

  applyModules(false);
  setGui(false);

  window.addEventListener(
    'keydown',
    function (event) {
      var target = event.target;
      var tag = target && target.tagName ? target.tagName.toUpperCase() : '';
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (event.code === 'ShiftRight') {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat && !typing) setGui(!isGuiOpen());
        return;
      }
      if (event.code === 'Escape' && isGuiOpen()) {
        event.preventDefault();
        event.stopPropagation();
        setGui(false);
        return;
      }
      if (event.code === 'F8') {
        event.preventDefault();
        if (modules.has('lapis-hud')) hud.classList.toggle('is-hidden');
      }
      if (event.code === 'F9') {
        event.preventDefault();
        info.classList.toggle('is-open');
      }
    },
    true,
  );

  /* Paint the client's own HTML buttons with the lapis texture. */
  function paintClientButtons() {
    if (!document.body) return;
    var buttons = document.querySelectorAll('button, input[type="button"], input[type="submit"]');
    for (var index = 0; index < buttons.length; index += 1) {
      var node = buttons[index];
      if (overlayRoot.contains(node)) continue;
      if (!node.classList.contains('lapis-btn')) node.classList.add('lapis-btn');
    }
  }

  var paintQueued = 0;

  function queuePaint() {
    if (paintQueued) return;
    paintQueued = window.setTimeout(function () {
      paintQueued = 0;
      paintClientButtons();
    }, 600);
  }

  function startButtonPainting() {
    paintClientButtons();
    window.setTimeout(paintClientButtons, 900);
    window.setTimeout(paintClientButtons, 2800);
    if (window.MutationObserver && document.body) {
      new MutationObserver(queuePaint).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.body) startButtonPainting();
  else document.addEventListener('DOMContentLoaded', startButtonPainting, { once: true });

  /* 1.21.11 ships as a community mobile build; start it from the Lapis boot screen. */
  function startCommunityClient() {
    if (!isCommunity) return;

    function hideNxGear() {
      var buttons = document.querySelectorAll('button');
      for (var index = 0; index < buttons.length; index += 1) {
        if (buttons[index].textContent.trim() === '⚙') buttons[index].style.display = 'none';
      }
    }

    function clickPlay(retry) {
      var buttons = document.querySelectorAll('button');
      var play = null;
      for (var index = 0; index < buttons.length; index += 1) {
        if (buttons[index].textContent.trim() === 'OYNA') {
          play = buttons[index];
          break;
        }
      }
      if (!play) {
        if (retry && !document.querySelector('canvas')) {
          try {
            var next = new URL(window.location.href);
            next.searchParams.set('lapis-retry', String(Date.now()));
            window.location.replace(next.toString());
          } catch (err) {}
        }
        return;
      }
      var boxes = document.querySelectorAll('input[type="checkbox"]');
      for (var boxIndex = 0; boxIndex < boxes.length; boxIndex += 1) {
        var box = boxes[boxIndex];
        var labelNode = box.closest ? box.closest('label') : null;
        var label =
          (labelNode ? labelNode.textContent : box.parentElement ? box.parentElement.textContent : '') ||
          '';
        if (/Tam ekran|Yatay ekran|Ekran tu/.test(label) && box.checked) {
          box.checked = false;
          box.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      play.click();
      hideNxGear();
      var gearTimer = window.setInterval(hideNxGear, 1000);
      window.setTimeout(function () {
        window.clearInterval(gearTimer);
      }, 20000);
    }

    var bootStart = document.getElementById('lapis-boot-start');
    if (bootStart)
      bootStart.addEventListener('click', function () {
        clickPlay(true);
      });
  }

  startCommunityClient();
})();
