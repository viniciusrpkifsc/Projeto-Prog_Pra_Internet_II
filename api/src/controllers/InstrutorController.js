const { Instrutor } = require('../models');
const crud = require('./crud');
const { text } = require('./validation');
module.exports = crud(Instrutor, body => ({
    nome: text(body, 'nome', 100),
    especialidade: text(body, 'especialidade', 150),
    bio: text(body, 'bio', 500)
}), { photo: true });
