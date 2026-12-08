const { Sequelize } = require('sequelize');
const env = require('./env');
// O banco deve existir antes de iniciar; sync cria apenas as tabelas faltantes.
module.exports = new Sequelize(env.DB_NAME || 'powerfit', env.DB_USER || 'root', env.DB_PASSWORD || '', {
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT || 3306),
    dialect: 'mysql',
    logging: false,
    timezone: '-03:00',
    define: { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' }
});
