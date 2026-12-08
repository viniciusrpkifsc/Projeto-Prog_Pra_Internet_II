const bootstrap = require('./src/config/bootstrap');
const sequelize = require('./src/config/database');
const { Modalidade, Instrutor, Aula } = require('./src/models');
// Dados fictícios. Execute uma vez para preencher um banco vazio.
async function seed() {
    await bootstrap();
    // A transação garante que os três grupos sejam inseridos juntos ou revertidos.
    await sequelize.transaction(async (transaction) => {
        const opts = { transaction };
        if (await Modalidade.count(opts) || await Instrutor.count(opts) || await Aula.count(opts)) {
            console.log('Seed ignorada: já existem cadastros.');
            return;
        }
        await Modalidade.bulkCreate([
            {
                nome: 'Musculação',
                descricao: 'Treinamento de força com acompanhamento e progressão individual.',
                nivel: 'Todos'
            },
            {
                nome: 'Funcional',
                descricao: 'Circuitos dinâmicos para mobilidade, resistência e equilíbrio.',
                nivel: 'Intermediário'
            },
            {
                nome: 'Yoga',
                descricao: 'Movimento consciente, flexibilidade e respiração.',
                nivel: 'Iniciante'
            }
        ], opts);
        await Instrutor.bulkCreate([
            {
                nome: 'Marina Costa',
                especialidade: 'Treinamento de força',
                bio: 'Acompanha a evolução de cada aluno e a técnica dos exercícios.',
                foto: '/img/avatar-1.svg'
            },
            {
                nome: 'Rafael Lima',
                especialidade: 'Treinamento funcional',
                bio: 'Coordena circuitos e atividades coletivas adaptáveis.',
                foto: '/img/avatar-2.svg'
            },
            {
                nome: 'Beatriz Alves',
                especialidade: 'Yoga e mobilidade',
                bio: 'Conduz práticas de respiração, alongamento e equilíbrio.',
                foto: '/img/avatar-3.svg'
            }
        ], opts);
        // Consulta após inserir para garantir IDs corretos no MySQL, inclusive com sequências não padrão.
        const mods = await Modalidade.findAll(opts);
        const inst = await Instrutor.findAll(opts);
        const date = offset => {
            const d = new Date();
            d.setDate(d.getDate() + offset);
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        };
        await Aula.bulkCreate([
            {
                titulo: 'Força em grupo',
                modalidade_id: mods.find(m => m.nome === 'Musculação').id,
                instrutor_id: inst.find(i => i.nome === 'Marina Costa').id,
                data: date(1),
                horario: '07:00:00',
                local: 'Sala de musculação',
                vagas: 12
            },
            {
                titulo: 'Circuito funcional',
                modalidade_id: mods.find(m => m.nome === 'Funcional').id,
                instrutor_id: inst.find(i => i.nome === 'Rafael Lima').id,
                data: date(2),
                horario: '18:30:00',
                local: 'Studio 1',
                vagas: 20
            },
            {
                titulo: 'Yoga e equilíbrio',
                modalidade_id: mods.find(m => m.nome === 'Yoga').id,
                instrutor_id: inst.find(i => i.nome === 'Beatriz Alves').id,
                data: date(3),
                horario: '08:00:00',
                local: 'Studio 2',
                vagas: 15
            }
        ], opts);
        console.log('Dados de demonstração inseridos.');
    });
}
seed().catch(err => {
    console.error(err);
    process.exitCode = 1;
}).finally(() => sequelize.close());
