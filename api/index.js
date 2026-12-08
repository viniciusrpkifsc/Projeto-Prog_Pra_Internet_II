const env = require('./src/config/env');
const app = require('./app');
const bootstrap = require('./src/config/bootstrap');
const sequelize = require('./src/config/database');
// Só inicia o servidor depois que a conexão e a sincronização estiverem prontas
async function main() {
    await bootstrap();
    const port = Number(env.PORT || 3000);
    const server = app.listen(port, env.HOST || '127.0.0.1', () => console.log(`PowerFit: http://localhost:${port}`));
    server.on('error', async (err) => {
        console.error(err.message);
        await sequelize.close();
        process.exitCode = 1;
    });
}
main().catch(async (err) => {
    console.error('Falha ao iniciar:', err.message);
    await sequelize.close();
    process.exitCode = 1;
});
