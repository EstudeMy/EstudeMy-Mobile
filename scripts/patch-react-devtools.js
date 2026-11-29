/**
 * scripts/patch-react-devtools.js
 * Garante a existência de ReactDevToolsSettingsManager.web.js e .js no react-native
 * para prevenir erro de resolução no Expo Web / Metro.
 */
const fs = require('fs');
const path = require('path');

const targetDir = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native',
  'src',
  'private',
  'devsupport',
  'rndevtools'
);

const mockContent = `/**
 * Web fallback for ReactDevToolsSettingsManager (Dual CommonJS + ES Module)
 */
function setGlobalHookSettings(_settings) {}

function getGlobalHookSettings() {
  return null;
}

var manager = {
  setGlobalHookSettings: setGlobalHookSettings,
  getGlobalHookSettings: getGlobalHookSettings,
};

module.exports = manager;
module.exports.setGlobalHookSettings = setGlobalHookSettings;
module.exports.getGlobalHookSettings = getGlobalHookSettings;
module.exports.default = manager;
`;

try {
  if (fs.existsSync(targetDir)) {
    const webFile = path.join(targetDir, 'ReactDevToolsSettingsManager.web.js');
    const defaultFile = path.join(targetDir, 'ReactDevToolsSettingsManager.js');

    fs.writeFileSync(webFile, mockContent, 'utf8');
    console.log('[Patch] Atualizado ReactDevToolsSettingsManager.web.js');

    fs.writeFileSync(defaultFile, mockContent, 'utf8');
    console.log('[Patch] Atualizado ReactDevToolsSettingsManager.js');
  }
} catch (e) {
  console.warn('[Patch] Aviso ao aplicar patch no react-native devtools:', e.message);
}
