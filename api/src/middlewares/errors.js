// Express 5 encaminha automaticamente rejeições de funções async para cá.
module.exports = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }
    if (err.name === 'SequelizeForeignKeyConstraintError') {
        return res.status(400).json({ error: 'Registro vinculado a uma aula ou referência inválida. Remova os vínculos antes de excluir.' });
    }
    if (err.name === 'SequelizeUniqueConstraintError') {
        return res.status(400).json({ error: 'Já existe um registro com esse valor.' });
    }
    if (err.name === 'SequelizeValidationError' || err.name === 'MulterError') {
        return res.status(400).json({ error: err.message });
    }
    if (err.status === 400 || err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: err.type === 'entity.parse.failed' ? 'JSON inválido.' : err.message });
    }
    if (err.status === 413) {
        return res.status(413).json({ error: 'Requisição grande demais.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
};
