(function () {
  'use strict';

  var foot = document.querySelector('.lapis-cg-foot');
  if (!foot) return;

  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'lapis-cg-ms';
  button.textContent = 'MICROSOFT';
  button.title = 'Sign in with Microsoft or change the Wisp relay';
  foot.insertBefore(button, foot.querySelector('.lapis-cg-reset'));

  var loading = false;
  var settingsUi = null;
  var settingsObserver = null;
  var rootObserver = null;

  function setButton(label, title, disabled) {
    button.textContent = label;
    if (title) button.title = title;
    button.disabled = Boolean(disabled);
  }

  function syncOverlay() {
    var ui = document.querySelector('.settings-ui');
    var open = Boolean(ui && !ui.classList.contains('hidden'));
    document.documentElement.classList.toggle('lapis-ms-open', open);
  }

  function watchSettings() {
    var ui = document.querySelector('.settings-ui');
    if (ui !== settingsUi) {
      if (settingsObserver) settingsObserver.disconnect();
      settingsUi = ui;
      if (ui && typeof MutationObserver === 'function') {
        settingsObserver = new MutationObserver(syncOverlay);
        settingsObserver.observe(ui, { attributes: true, attributeFilter: ['class'] });
      }
    }
    syncOverlay();
  }

  /* Wispcraft may create its panel after this script runs; watch for it so the
     Lapis overlay hides for the auto-opened sign-in panel too. */
  function watchRoot() {
    if (rootObserver || !window.MutationObserver || !document.documentElement) return;
    rootObserver = new MutationObserver(watchSettings);
    rootObserver.observe(document.documentElement, { childList: true, subtree: true });
  }

  function wrapSettings() {
    if (!window.wispcraft || typeof window.wispcraft.showSettingsUI !== 'function') return false;
    if (!window.__lapisWispWrapped) {
      var showSettings = window.wispcraft.showSettingsUI;
      window.wispcraft.showSettingsUI = function () {
        document.documentElement.classList.add('lapis-ms-open');
        try {
          return showSettings.apply(window.wispcraft, arguments);
        } finally {
          watchSettings();
        }
      };
      window.__lapisWispWrapped = true;
    }
    return true;
  }

  function startSettings() {
    loading = false;
    if (!wrapSettings()) {
      setButton(
        'WISP FAILED',
        'The add-on loaded without its settings panel. Reload the page and try again.',
        false,
      );
      return;
    }
    setButton('MICROSOFT', 'Sign in with Microsoft or change the Wisp relay', false);
    if (window.LapisClient && typeof window.LapisClient.open === 'function') {
      window.LapisClient.open(false);
    }
    window.wispcraft.showSettingsUI();
    watchRoot();
    watchSettings();
  }

  /* Load Wispcraft only when it is needed. The game boots without it, so a
     broken add-on cannot crash or slow the 26.3 client at startup. */
  function openWispcraft() {
    if (loading) return;
    if (window.wispcraft && typeof window.wispcraft.showSettingsUI === 'function') {
      startSettings();
      return;
    }

    loading = true;
    setButton('LOADING', 'Loading the Microsoft add-on…', true);
    try {
      if (!localStorage.getItem('wispcraft_wispurl')) {
        localStorage.setItem('wispcraft_wispurl', 'wss://anura.pro/');
      }
    } catch (err) {
      /* private mode or blocked storage */
    }

    var script = document.createElement('script');
    script.src = 'wispcraft.js';
    script.async = true;
    script.onload = startSettings;
    script.onerror = function () {
      loading = false;
      setButton(
        'WISP FAILED',
        'Could not load wispcraft.js. Check your connection, then reload the page.',
        false,
      );
    };
    document.head.appendChild(script);
  }

  button.addEventListener('click', openWispcraft);
  watchRoot();
  watchSettings();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', watchSettings, { once: true });
  }
})();
