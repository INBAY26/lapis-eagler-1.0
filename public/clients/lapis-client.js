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

  /* The launcher and this overlay share one module catalogue. Keep the ids in sync with
     src/data/modules.ts. Live modules are applied by the overlay; profile modules are
     stored for compatible ports. */
  var MODULES = [
    { id: 'lapis-hud', name: 'Lapis HUD', category: 'HUD', live: true, defaultOn: true },
    { id: 'fps-boost', name: 'FPS Boost', category: 'Performance', live: false, defaultOn: true },
    { id: 'toggle-sprint', name: 'Toggle Sprint', category: 'Combat', live: false, defaultOn: true },
    { id: 'lapis-cape', name: 'Lapis Cape', category: 'Cosmetic', live: false, defaultOn: true },
    { id: 'smooth-zoom', name: 'Smooth Zoom', category: 'Utility', live: true, defaultOn: false },
    { id: 'fullbright', name: 'Fullbright', category: 'Visuals', live: true, defaultOn: false },
    { id: 'waypoints', name: 'Waypoints', category: 'Utility', live: false, defaultOn: false },
    { id: 'particle-plus', name: 'Particles+', category: 'Visuals', live: false, defaultOn: false },
    { id: 'chat-tweaks', name: 'Chat Tweaks', category: 'Utility', live: false, defaultOn: false },
    { id: 'chat-spammer', name: 'Chat Spammer', category: 'Utility', live: true, defaultOn: false },
    { id: 'reach-display', name: 'Reach Display', category: 'Combat', live: false, defaultOn: false },
    { id: 'toggle-sneak', name: 'Toggle Sneak', category: 'Utility', live: false, defaultOn: false },
    { id: 'no-hurt-cam', name: 'No Hurt Cam', category: 'Combat', live: false, defaultOn: false },
    { id: 'block-outline', name: 'Block Outline', category: 'Visuals', live: false, defaultOn: false },
    { id: 'server-motd', name: 'Server MOTD', category: 'Utility', live: false, defaultOn: false },
  ];
  var CATEGORIES = ['ALL', 'HUD', 'PERFORMANCE', 'COMBAT', 'VISUALS', 'UTILITY', 'COSMETIC'];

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
    .filter(Boolean);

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

  function liveModuleCount() {
    var count = 0;
    modules.forEach(function (id) {
      var module = MODULES.filter(function (item) {
        return item.id === id;
      })[0];
      if (module && module.live) count += 1;
    });
    return count;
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
  window.addEventListener(
    'keydown',
    function (event) {
      if (event.target && event.target.closest && event.target.closest('#lapis-spammer')) return;
      if (event.code === 'KeyC' && modules.has('smooth-zoom') && !event.repeat) {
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
    'Locally hosted, modified Eaglercraft build. HUD, visual and chat modules are applied by Lapis; other modules stay in the build profile.' +
    (jarMods.length
      ? ' Imported .jar mods are catalogued in the build; this browser client cannot run Java bytecode.'
      : '') +
    ' RSHIFT opens the Click GUI.';
  info.appendChild(infoFoot);
  overlayRoot.appendChild(info);

  function updateInfo() {
    if (infoModulesValue) {
      var live = liveModuleCount();
      infoModulesValue.textContent = live + ' live · ' + (modules.size - live) + ' profile';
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
    '<div class="lapis-hud-foot"><span>RSHIFT MODS</span><span>F8 HIDE</span></div>';
  overlayRoot.appendChild(hud);

  var keyElements = {};
  hud.querySelectorAll('.lapis-key').forEach(function (element) {
    keyElements[element.getAttribute('data-code')] = element;
  });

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
  guiFoot.appendChild(span('lapis-cg-hint', 'RSHIFT CLOSE · DRAG HEADER'));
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
        item.row.hidden = category !== 'ALL' && item.category !== category;
      });
      if (jarNote) jarNote.hidden = category !== 'ALL' && category !== 'JARS';
    });
    guiCats.appendChild(button);
  });

  MODULES.forEach(function (module) {
    var row = document.createElement('div');
    row.className = 'lapis-cg-row';
    row.dataset.category = module.category.toUpperCase();

    var name = document.createElement('span');
    name.className = 'lapis-cg-name';
    name.textContent = module.name;
    name.appendChild(
      span('lapis-cg-tag' + (module.live ? ' is-live' : ''), module.live ? 'LIVE' : 'PROFILE'),
    );
    row.appendChild(name);

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'lapis-cg-switch';
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-checked', String(modules.has(module.id)));
    toggle.setAttribute(
      'aria-label',
      (modules.has(module.id) ? 'Disable ' : 'Enable ') + module.name,
    );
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

    guiList.appendChild(row);
    guiRows.push({ category: module.category.toUpperCase(), module: module, row: row, toggle: toggle });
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
    });
  }

  function applyModules(persist) {
    applySpammer();
    root.classList.toggle('lapis-fullbright', modules.has('fullbright'));
    var hudOn = modules.has('lapis-hud');
    if (hudOn !== hudModuleApplied) {
      // Only the module itself overrides the manual F8 hide.
      hud.classList.toggle('is-hidden', !hudOn);
      hudModuleApplied = hudOn;
    }
    if (!modules.has('smooth-zoom')) root.classList.remove('lapis-zoom');
    if (brandHint) brandHint.textContent = 'RSHIFT MODS · F8 HUD · F9 BUILD';
    updateInfo();
    updateGui();
    if (persist) {
      syncUrl();
      saveModules();
    }
  }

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
