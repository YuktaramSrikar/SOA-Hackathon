const { spawn } = require('node:child_process');
const path = require('node:path');

const serviceFiles = [
  'services/menu-service.js',
  'services/staff-service.js',
  'services/kitchen-service.js',
  'services/admin-service.js',
  'gateway.js'
];
let stopping = false;
const children = [];

function stopAll(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
  process.exitCode = exitCode;
}

for (const file of serviceFiles) {
  const child = spawn(process.execPath, [path.join(__dirname, file)], {
    stdio: 'inherit', env: process.env
  });
  children.push(child);
  child.on('error', (error) => {
    console.error(`Could not start ${file}:`, error.message);
    stopAll(1);
  });
  child.on('exit', (code, signal) => {
    if (!stopping) {
      console.error(`${file} exited unexpectedly (${signal || code})`);
      stopAll(code || 1);
    }
  });
}

process.once('SIGINT', () => stopAll());
process.once('SIGTERM', () => stopAll());
