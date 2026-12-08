const express = require('express');
const path = require('node:path');
const app = express();
// O mesmo servidor entrega o frontend e a API: não precisa de Live Server nem CORS.
app.disable('x-powered-by');
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
});
app.use(express.json({ limit: '100kb' }));
app.use('/api', require('./src/routes/authRoutes'));
app.use('/api', require('./src/routes/modalidadeRoutes'));
app.use('/api', require('./src/routes/instrutorRoutes'));
app.use('/api', require('./src/routes/aulaRoutes'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint não encontrado.' }));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use(express.static(path.join(__dirname, '../site')));
app.use(require('./src/middlewares/errors'));
module.exports = app;
