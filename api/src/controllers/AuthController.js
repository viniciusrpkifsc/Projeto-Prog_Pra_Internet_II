const { User } = require('../models');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { secret } = require('../middlewares/auth');
// Confere o hash da senha; nunca devolve a senha ao navegador.
exports.login = async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        return res.status(400).json({ error: 'Informe e-mail e senha.' });
    }
    const user = await User.findOne({ where: { email: email.trim().toLowerCase() } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }
    // O token expira em 1 dia; a resposta omite o hash da senha.
    res.json({
        user: { id: user.id, name: user.name, email: user.email },
        token: jwt.sign({ id: user.id }, secret(), { algorithm: 'HS256', expiresIn: '1d' })
    });
};
