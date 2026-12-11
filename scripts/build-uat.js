const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '..', '.env.uat');
const env = { ...process.env, NODE_ENV: 'production' };

for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) {
    continue;
  }
  const separator = trimmed.indexOf('=');
  if (separator === -1) {
    continue;
  }
  const key = trimmed.slice(0, separator).trim();
  let value = trimmed.slice(separator + 1).trim();
  if (
    (value.startsWith('"') && value.endsWith('"'))
    || (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  env[key] = value;
}

const child = spawn('npx', ['react-scripts', 'build'], {
  stdio: 'inherit',
  env,
  shell: true,
  cwd: path.join(__dirname, '..')
});

child.on('exit', (code) => process.exit(code == null ? 1 : code));
