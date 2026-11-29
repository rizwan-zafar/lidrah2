// Tells git to use the hooks kept in .githooks (the build check before every push).
// Runs automatically after "npm install". Does nothing on build servers or outside a git checkout.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');

if (!process.env.CI && fs.existsSync(path.join(root, '.git'))) {
  try {
    execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: root, stdio: 'ignore' });
    fs.chmodSync(path.join(root, '.githooks/pre-push'), 0o755); // needed on Mac and Linux
    console.log('Git hooks are on: the project is built before every push.');
  } catch (error) {
    console.warn(`Could not switch on git hooks: ${error.message}`);
  }
}
