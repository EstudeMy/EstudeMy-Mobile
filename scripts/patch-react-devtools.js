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
 * Web fallback for ReactDevToolsSettingsManager
 */
export function setGlobalHookSettings(settings) {}
export function getGlobalHookSettings() { return null; }
export default { setGlobalHookSettings, getGlobalHookSettings };
`;

try {
  if (fs.existsSync(targetDir)) {
    const webFile = path.join(targetDir, 'ReactDevToolsSettingsManager.web.js');
    const defaultFile = path.join(targetDir, 'ReactDevToolsSettingsManager.js');

    if (!fs.existsSync(webFile)) {
      fs.writeFileSync(webFile, mockContent, 'utf8');
      console.log('[Patch] Criado ReactDevToolsSettingsManager.web.js');
    }
    if (!fs.existsSync(defaultFile)) {
      fs.writeFileSync(defaultFile, mockContent, 'utf8');
      console.log('[Patch] Criado ReactDevToolsSettingsManager.js');
    }
  }
} catch (e) {
  console.warn('[Patch] Aviso ao aplicar patch no react-native devtools:', e.message);
}
