const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

const mockDevToolsPath = path.resolve(__dirname, 'src/mocks/ReactDevToolsSettingsManager.web.js');

const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && moduleName.includes('ReactDevToolsSettingsManager')) {
    return {
      type: 'sourceFile',
      filePath: mockDevToolsPath,
    };
  }

  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
