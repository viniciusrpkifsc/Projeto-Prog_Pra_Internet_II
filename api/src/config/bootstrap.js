const env = require('./env');
const sequelize = require('./database');
const { User } = require('../models');
const bcrypt = require('bcrypt');
const { secret } = require('../middlewares/auth');
// Inicialização não destrutiva; usuário inicial criado apenas se não existir.
module.exports = async function bootstrap() {
    secret();
    if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 8) {
        throw new Error('Configure ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 8 caracteres).');
    }
    // sync sem force/alter cria tabelas ausentes sem recriar as já existentes.
    await sequelize.authenticate();
    await sequelize.sync();
    // Alterar ADMIN_PASSWORD no .env não redefine automaticamente uma senha existente.
    const email = env.ADMIN_EMAIL.trim().toLowerCase();
    if (!(await User.findOne({ where: { email } }))) {
        await User.create({
            name: 'Administrador PowerFit',
            email,
            password: await bcrypt.hash(env.ADMIN_PASSWORD, 10)
        });
    }
};
