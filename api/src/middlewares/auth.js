const jwt = require('jsonwebtoken');
const env = require('../config/env');
// O token é assinado com uma chave externa ao código-fonte.
function secret() {
    if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) {
        throw new Error('Configure JWT_SECRET com pelo menos 32 caracteres no .env.');
    }
    return env.JWT_SECRET;
}
// Extrai o Bearer, verifica a assinatura HS256 e a expiração antes de liberar a rota.
function auth(req, res, next) {
    const match = /^Bearer (\S+)$/.exec(req.headers.authorization || '');
    if (!match) {
        return res.status(401).json({ error: 'Faça login para continuar.' });
    }
    try {
        req.userId = jwt.verify(match[1], secret(), { algorithms: ['HS256'] }).id;
    } catch {
        return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    }
    next();
}
module.exports = { auth, secret };
