const User = require('./User');
const Modalidade = require('./Modalidade');
const Instrutor = require('./Instrutor');
const Aula = require('./Aula');
// RESTRICT impede apagar um instrutor/modalidade que ainda possui aulas.
Modalidade.hasMany(Aula, {
    foreignKey: 'modalidade_id',
    as: 'aulas',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});
Aula.belongsTo(Modalidade, {
    foreignKey: 'modalidade_id',
    as: 'modalidade',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});
Instrutor.hasMany(Aula, {
    foreignKey: 'instrutor_id',
    as: 'aulas',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});
Aula.belongsTo(Instrutor, {
    foreignKey: 'instrutor_id',
    as: 'instrutor',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});
module.exports = { User, Modalidade, Instrutor, Aula };
