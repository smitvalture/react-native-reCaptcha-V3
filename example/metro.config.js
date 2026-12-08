// Resolves the library straight from ../src so edits show up with fast refresh,
// while react / react-native / react-native-webview always come from this
// example's node_modules (one copy of React, matching the Expo SDK).
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const root = path.resolve(__dirname, '..');
const config = getDefaultConfig(__dirname);

const escape = (p) => p.replace(/[/\\^$*+?.()|[\]{}]/g, '\\$&');
const shared = ['react', 'react-native', 'react-native-webview'];

config.watchFolders = [root];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
// Never pick up the library's own dev copies of the shared packages.
config.resolver.blockList = shared.map(
  (name) =>
    new RegExp(`^${escape(path.join(root, 'node_modules', name))}[/\\\\].*$`)
);
config.resolver.extraNodeModules = {
  '@valture/react-native-recaptcha-v3': path.join(root, 'src'),
  ...Object.fromEntries(
    shared.map((name) => [name, path.resolve(__dirname, 'node_modules', name)])
  ),
};

module.exports = config;
