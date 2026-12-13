const { resolve } = require('node:path');
const config = require('../../playwright.config.js');

module.exports = {
  ...config,
  testDir: resolve(__dirname, '../..', config.testDir),
  use: { ...config.use, launchOptions: { chromiumSandbox: true } },
};
