const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Testes HTTP locais sem banco: apenas operações do ORM são substituídas.
// As rotas, controllers, JWT, upload e servidor Express são os reais.
process.env.JWT_SECRET = 'powerfit-test-secret-only-not-for-production-1234';
const { User, Modalidade, Instrutor, Aula } = require('../src/models');
const app = require('../app');

const models = [Modalidade, Instrutor, Aula];
const tables = models.map(() => new Map());

function installMemoryModels() {
    models.forEach((Model, index) => {
        const rows = tables[index];
        let nextId = 1;

        // Imita a associação para que o controller de aulas receba os nomes.
        function withAssociations(row, options) {
            if (!row || index !== 2 || !options?.include?.length) {
                return row;
            }
            const modalidade = tables[0].get(row.modalidade_id);
            const instrutor = tables[1].get(row.instrutor_id);
            return {
                ...row,
                modalidade: modalidade && { id: modalidade.id, nome: modalidade.nome },
                instrutor: instrutor && { id: instrutor.id, nome: instrutor.nome }
            };
        }

        Model.findByPk = async (id, options) => withAssociations(rows.get(Number(id)), options) || null;
        Model.findAll = async options => [...rows.values()].map(row => withAssociations(row, options));
        Model.create = async data => {
            const row = {
                id: nextId++,
                ...data,
                async update(changes) {
                    Object.assign(this, changes);
                },
                async destroy() {
                    const field = index === 0 ? 'modalidade_id' : 'instrutor_id';
                    if (index !== 2 && [...tables[2].values()].some(aula => aula[field] === this.id)) {
                        throw Object.assign(new Error('Vínculo simulado'), {
                            name: 'SequelizeForeignKeyConstraintError'
                        });
                    }
                    rows.delete(this.id);
                }
            };
            rows.set(row.id, row);
            return row;
        };
    });
}

async function start() {
    installMemoryModels();
    const password = await bcrypt.hash('TestPowerFit123!', 4);
    User.findOne = async ({ where }) => where.email === 'test@powerfit.local'
        ? { id: 1, name: 'Teste', email: where.email, password }
        : null;
    return new Promise((resolve, reject) => {
        const server = app.listen(0, '127.0.0.1', () => resolve(server));
        server.once('error', reject);
    });
}

// Exporta a fixture para testes de navegador, sem acionar o teste ao importá-la.
module.exports = { start };

if (require.main === module) {
    test('HTTP local: arquivos estáticos, autenticação, CRUD, upload e erros (ORM simulado)', async t => {
        const server = await start();
        const base = `http://127.0.0.1:${server.address().port}`;
        t.after(() => new Promise(resolve => server.close(resolve)));
        let token;
        const uploaded = [];
        t.after(async () => {
            for (const name of uploaded) {
                await fs.rm(path.join(__dirname, '../public', name), { force: true });
            }
        });

        async function request(method, endpoint, expected, data, auth = true) {
            const headers = {};
            if (auth && token) {
                headers.Authorization = `Bearer ${token}`;
            }
            let body = data;
            if (data !== undefined && !(data instanceof FormData)) {
                headers['Content-Type'] = 'application/json';
                body = JSON.stringify(data);
            }
            const res = await fetch(base + '/api' + endpoint, { method, headers, body });
            const result = await res.json();
            assert.equal(res.status, expected, `${method} ${endpoint}: ${JSON.stringify(result)}`);
            return result;
        }

        for (const asset of ['/', '/admin/', '/admin/dashboard.html', '/js/api.js', '/js/script.js', '/css/style.css', '/img/avatar-1.svg']) {
            assert.equal((await fetch(base + asset)).status, 200);
        }
        await request('GET', '/inexistente', 404);
        await request('POST', '/login', 401, { email: 'test@powerfit.local', password: 'errada' }, false);
        const login = await request('POST', '/login', 200, { email: 'test@powerfit.local', password: 'TestPowerFit123!' }, false);
        token = login.token;
        assert.equal(login.user.password, undefined);
        assert.ok(token);
        const modalidade = { nome: 'Pilates', descricao: 'Exercícios de mobilidade', nivel: 'Todos' };
        const instrutor = { nome: 'Teste', especialidade: 'Pilates', bio: 'Instrutor de teste' };
        await request('POST', '/modalidades', 401, modalidade, false);
        const validToken = token;
        token = jwt.sign({ id: 1 }, process.env.JWT_SECRET, { expiresIn: -1 });
        await request('POST', '/modalidades', 401, modalidade);
        token = validToken;
        await request('POST', '/modalidades', 400, {});
        const m = await request('POST', '/modalidades', 201, modalidade);
        const i = await request('POST', '/instrutores', 201, instrutor);
        const aula = { titulo: 'Aula teste', modalidade_id: m.id, instrutor_id: i.id, data: '2030-01-02', horario: '09:00', local: 'Sala A', vagas: 50 };
        await request('POST', '/aulas', 400, { ...aula, modalidade_id: 999 });
        await request('POST', '/aulas', 400, { ...aula, vagas: 201 });
        const a = await request('POST', '/aulas', 201, aula);
        assert.equal(a.modalidade.nome, modalidade.nome);
        assert.equal(a.instrutor.nome, instrutor.nome);
        for (const [endpoint, id] of [['/modalidades', m.id], ['/instrutores', i.id], ['/aulas', a.id]]) {
            assert.ok((await request('GET', endpoint, 200, undefined, false)).some(row => row.id === id));
            assert.equal((await request('GET', `${endpoint}/${id}`, 200, undefined, false)).id, id);
        }
        await request('DELETE', `/modalidades/${m.id}`, 400);
        await request('DELETE', `/instrutores/${i.id}`, 400);
        assert.equal((await request('PUT', `/modalidades/${m.id}`, 200, { ...modalidade, nome: 'Yoga' })).nome, 'Yoga');
        assert.equal((await request('PUT', `/aulas/${a.id}`, 200, { ...aula, vagas: 200 })).vagas, 200);
        const form = new FormData();
        Object.entries(instrutor).forEach(([key, value]) => form.set(key, value));
        form.set('foto', new Blob(['<html>'], { type: 'image/png' }), 'bad.png');
        await request('PUT', `/instrutores/${i.id}`, 400, form);
        form.set('foto', new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aKZsAAAAASUVORK5CYII=', 'base64')], { type: 'image/png' }), 'test.png');
        const updated = await request('PUT', `/instrutores/${i.id}`, 200, form);
        uploaded.push(updated.foto);
        assert.equal((await fetch(base + updated.foto)).status, 200);
        const removed = await request('PUT', `/instrutores/${i.id}`, 200, { ...instrutor, removerFoto: 'true' });
        assert.equal(removed.foto, null);
        assert.equal((await fetch(base + updated.foto)).status, 404);
        for (const [endpoint, id] of [['/aulas', a.id], ['/instrutores', i.id], ['/modalidades', m.id]]) {
            await request('DELETE', `${endpoint}/${id}`, 200);
            await request('GET', `${endpoint}/${id}`, 404, undefined, false);
        }
    });
}
