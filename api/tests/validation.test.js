const test = require('node:test');
const assert = require('node:assert/strict');
const v = require('../src/controllers/validation');
const errors = require('../src/middlewares/errors');
const bad = fn => assert.throws(fn, { status: 400 });
test('textos são aparados e campos inválidos são rejeitados', () => {
    assert.equal(v.text({ nome: ' Yoga ' }, 'nome', 10), 'Yoga');
    for (const nome of ['', '  ', null, 123, 'abcdef']) {
        bad(() => v.text({ nome }, 'nome', 5));
    }
});
test('IDs e vagas aceitam somente inteiros positivos dentro do limite', () => {
    assert.equal(v.integer('12', 'Vagas', 200), 12);
    for (const val of [0, -1, 201, '1.5', '1e2', true, null, [], {}, '']) {
        bad(() => v.integer(val, 'Vagas', 200));
    }
});
test('datas são validadas inclusive ano bissexto', () => {
    assert.equal(v.date('2028-02-29'), '2028-02-29');
    for (const val of ['2026-02-29', '2026-04-31', '2026-13-01', '01/01/2026', '0001-01-01', null]) {
        bad(() => v.date(val));
    }
});
test('horário normalizado e validado', () => {
    assert.equal(v.time('09:30'), '09:30:00');
    assert.equal(v.time('23:59:59'), '23:59:59');
    for (const val of ['24:00', '12:60', '9:00', null]) {
        bad(() => v.time(val));
    }
});
test('middleware diferencia 400, 413 e 500 sem vazar detalhes', () => {
    function check(error, code) {
        let status, body;
        const res = {
            status(n) {
                status = n;
                return this;
            },
            json(v) {
                body = v;
            }
        };
        errors(error, {}, res, () => assert.fail('next inesperado'));
        assert.equal(status, code);
        return body;
    }
    check({ name: 'SequelizeForeignKeyConstraintError' }, 400);
    check({ name: 'SequelizeUniqueConstraintError' }, 400);
    check({ name: 'MulterError', message: 'Tamanho' }, 400);
    check({ type: 'entity.parse.failed' }, 400);
    check({ status: 413 }, 413);
    const log = console.error;
    console.error = () => {
    };
    try {
        assert.deepEqual(check(new Error('segredo'), 500), { error: 'Erro interno do servidor.' });
    } finally {
        console.error = log;
    }
});
