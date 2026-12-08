const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
// Cada modalidade pode ter várias aulas (1:N).
module.exports = sequelize.define('Modalidade', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nome: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        validate: { notEmpty: true, len: [1, 100] }
    },
    descricao: {
        type: DataTypes.STRING(500),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 500] }
    },
    nivel: {
        type: DataTypes.ENUM('Iniciante', 'Intermediário', 'Avançado', 'Todos'),
        allowNull: false
    }
}, { tableName: 'modalidades' });
