const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
// Foto opcional; o arquivo fica no servidor e o caminho no banco.
module.exports = sequelize.define('Instrutor', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nome: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 100] }
    },
    especialidade: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 150] }
    },
    bio: {
        type: DataTypes.STRING(500),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 500] }
    },
    foto: { type: DataTypes.STRING(255), allowNull: true }
}, { tableName: 'instrutores' });
