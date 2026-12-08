const test = require('node:test');
const assert = require('node:assert/strict');
// Substitui apenas o módulo de upload neste teste isolado. O controller real é executado.
const uploadPath = require.resolve('../src/middlewares/uploadMiddleware');
require.cache[uploadPath] = {
    id: uploadPath,
    filename: uploadPath,
    loaded: true,
    exports: {
        savePhoto: async () => null,
        removePhoto: async () => {
        }
    }
};
const crud = require('../src/controllers/crud');
const { text } = require('../src/controllers/validation');
function setup() {
    const rows = new Map();
    let next = 1;
    const Model = {
        findAll: async () => [...rows.values()],
        findByPk: async (id) => rows.get(id) || null,
        create: async (data) => {
            const row = {
                ...data,
                id: next++,
                async update(d) {
                    Object.assign(this, d);
                },
                async destroy() {
                    rows.delete(this.id);
                }
            };
            rows.set(row.id, row);
            return row;
        }
    };
    const c = crud(Model, b => ({ nome: text(b, 'nome', 100) }));
    async function call(method, id, body) {
        let code = 200, result;
        const res = {
            status(n) {
                code = n;
                return this;
            },
            json(data) {
                result = data;
                return this;
            }
        };
        await c[method]({ params: { id }, body }, res);
        return { code, result };
    }
    return call;
}
test('controller comum: criar, listar, buscar, editar, excluir e 404', async () => {
    const call = setup();
    const created = await call('create', null, { nome: 'Yoga' });
    assert.equal(created.code, 201);
    const id = created.result.id;
    assert.equal((await call('list')).result.length, 1);
    assert.equal((await call('get', id)).result.nome, 'Yoga');
    const updated = await call('update', id, { nome: 'Pilates' });
    assert.equal(updated.code, 200);
    assert.equal(updated.result.nome, 'Pilates');
    assert.equal((await call('remove', id)).code, 200);
    assert.equal((await call('list')).result.length, 0);
    for (const method of ['get', 'update', 'remove']) {
        assert.equal((await call(method, id, { nome: 'x' })).code, 404);
    }
});
test('controller comum: ID inválido e corpo inválido', async () => {
    const call = setup();
    await assert.rejects(() => call('get', 'abc'), { status: 400 });
    await assert.rejects(() => call('create', null, { nome: '' }), { status: 400 });
});
