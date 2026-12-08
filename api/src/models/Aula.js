const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
// As duas chaves estrangeiras representam a modalidade e o responsável pela aula.
module.exports = sequelize.define('Aula', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    titulo: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 100] }
    },
    modalidade_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'modalidades', key: 'id' }
    },
    instrutor_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'instrutores', key: 'id' }
    },
    data: { type: DataTypes.DATEONLY, allowNull: false },
    horario: { type: DataTypes.TIME, allowNull: false },
    local: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 100] }
    },
    vagas: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 1, max: 200 }
    }
}, { tableName: 'aulas' });
