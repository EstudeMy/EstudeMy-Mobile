/**
 * Mock para ReactDevToolsSettingsManager no ambiente Web.
 * O React Native 0.88+ inclui apenas as variantes .android.js e .ios.js,
 * causando falha de resolução (Resolution Error) no empacotamento web do Metro.
 */
export function setGlobalHookSettings(_settings) {
  // No-op na web
}

export function getGlobalHookSettings() {
  return null;
}

export default {
  setGlobalHookSettings,
  getGlobalHookSettings,
};
