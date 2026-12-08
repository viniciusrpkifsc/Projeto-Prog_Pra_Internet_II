// Node 22 carrega as variáveis locais sem dependência extra.
const fs = require('node:fs');
const path = require('node:path');
const envPath = path.join(__dirname, '../../.env');
if (fs.existsSync(envPath)) {
    process.loadEnvFile(envPath);
}
module.exports = process.env;
