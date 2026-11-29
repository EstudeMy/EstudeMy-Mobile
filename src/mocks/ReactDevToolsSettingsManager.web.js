/**
 * Mock para ReactDevToolsSettingsManager no ambiente Web.
 * Suporta tanto CommonJS (require) quanto ES Module (import).
 */
function setGlobalHookSettings(_settings) {}

function getGlobalHookSettings() {
  return null;
}

const manager = {
  setGlobalHookSettings,
  getGlobalHookSettings,
};

module.exports = manager;
module.exports.setGlobalHookSettings = setGlobalHookSettings;
module.exports.getGlobalHookSettings = getGlobalHookSettings;
module.exports.default = manager;
