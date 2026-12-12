(function () {
  'use strict';

  var foot = document.querySelector('.lapis-cg-foot');
  if (!foot) return;

  function addButton(disabled) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'lapis-cg-ms';
    button.textContent = 'MICROSOFT';
    if (disabled) {
      button.title = 'Wispcraft did not load. Reload the page.';
      button.disabled = true;
    } else {
      button.title = 'Sign in with Microsoft or change the Wisp relay';
    }
    foot.insertBefore(button, foot.querySelector('.lapis-cg-reset'));
    return button;
  }

  if (!window.wispcraft || typeof window.wispcraft.showSettingsUI !== 'function') {
    addButton(true);
    return;
  }

  var settingsUi = null;
  var settingsObserver = null;

  function syncOverlay() {
    var ui = document.querySelector('.settings-ui');
    var open = Boolean(ui && !ui.classList.contains('hidden'));
    document.documentElement.classList.toggle('lapis-ms-open', open);
  }

  function watchSettings() {
    var ui = document.querySelector('.settings-ui');
    if (!ui || ui === settingsUi) return;
    if (settingsObserver) settingsObserver.disconnect();
    settingsUi = ui;
    if (typeof MutationObserver === 'function') {
      settingsObserver = new MutationObserver(syncOverlay);
      settingsObserver.observe(ui, { attributes: true, attributeFilter: ['class'] });
    }
    syncOverlay();
  }

  var showSettings = window.wispcraft.showSettingsUI;
  window.wispcraft.showSettingsUI = function () {
    document.documentElement.classList.add('lapis-ms-open');
    try {
      return showSettings.apply(window.wispcraft, arguments);
    } finally {
      watchSettings();
      syncOverlay();
    }
  };

  function openSettings() {
    if (window.LapisClient && typeof window.LapisClient.open === 'function') {
      window.LapisClient.open(false);
    }
    window.wispcraft.showSettingsUI();
  }

  addButton(false).addEventListener('click', openSettings);
  watchSettings();
})();
