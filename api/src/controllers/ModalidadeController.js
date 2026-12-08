const { Modalidade } = require('../models');
const crud = require('./crud');
const { text, bad } = require('./validation');
module.exports = crud(Modalidade, body => {
    const nivel = text(body, 'nivel', 20);
    if (!['Iniciante', 'Intermediário', 'Avançado', 'Todos'].includes(nivel)) {
        bad('Nível inválido.');
    }
    return {
        nome: text(body, 'nome', 100),
        descricao: text(body, 'descricao', 500),
        nivel
    };
});
