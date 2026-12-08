const { Aula, Modalidade, Instrutor } = require('../models');
const crud = require('./crud');
const { text, integer, date, time, bad } = require('./validation');
module.exports = crud(Aula, async (body) => {
    const data = {
        titulo: text(body, 'titulo', 100),
        modalidade_id: integer(body.modalidade_id, 'Modalidade'),
        instrutor_id: integer(body.instrutor_id, 'Instrutor'),
        data: date(body.data),
        horario: time(body.horario),
        local: text(body, 'local', 100),
        vagas: integer(body.vagas, 'Vagas', 200)
    };
    // Valida as referências antes de gravar; a FK protege também contra concorrência.
    if (!(await Modalidade.findByPk(data.modalidade_id))) {
        bad('Modalidade não cadastrada.');
    }
    if (!(await Instrutor.findByPk(data.instrutor_id))) {
        bad('Instrutor não cadastrado.');
    }
    return data;
}, {
    include: [
        {
            model: Modalidade,
            as: 'modalidade',
            attributes: ['id', 'nome']
        },
        { model: Instrutor, as: 'instrutor', attributes: ['id', 'nome'] }
    ],
    order: [['data', 'ASC'], ['horario', 'ASC'], ['id', 'ASC']]
});
