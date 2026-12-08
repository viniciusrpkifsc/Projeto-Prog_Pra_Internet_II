const test = require('node:test');
const assert = require('node:assert/strict');
const env = require('../src/config/env');
// Execute com a API ativa. Cria registros identificados e os remove no final.
const base = env.TEST_API_URL || `http://127.0.0.1:${env.PORT || 3000}/api`;
test('integração real HTTP + MySQL: três CRUDs, autenticação e integridade relacional', async () => {
    let token;
    const records = [];
    const suffix = Date.now();
    async function request(method, path, data, auth = true) {
        const headers = {};
        if (auth && token) {
            headers.Authorization = 'Bearer ' + token;
        }
        let body = data;
        if (data !== undefined && !(data instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
            body = JSON.stringify(data);
        }
        const response = await fetch(base + path, { method, headers, body });
        return { status: response.status, data: await response.json() };
    }
    async function expect(method, path, data, status, auth = true) {
        const r = await request(method, path, data, auth);
        assert.equal(r.status, status, `${method} ${path}: ${JSON.stringify(r.data)}`);
        return r.data;
    }
    async function create(path, data) {
        const r = await expect('POST', path, data, 201);
        records.push([path, r.id]);
        return r;
    }
    const mod = {
        nome: 'Teste ' + suffix,
        descricao: 'Descrição de teste',
        nivel: 'Todos'
    };
    const ins = {
        nome: 'Instrutor ' + suffix,
        especialidade: 'Força',
        bio: 'Bio de teste'
    };
    try {
        await expect('POST', '/modalidades', mod, 401, false);
        token = (await expect('POST', '/login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }, 200, false)).token;
        await expect('POST', '/modalidades', {}, 400);
        const m = await create('/modalidades', mod);
        const i = await create('/instrutores', ins);
        const aula = {
            titulo: 'Aula ' + suffix,
            modalidade_id: m.id,
            instrutor_id: i.id,
            data: '2030-01-02',
            horario: '09:00',
            local: 'Sala A',
            vagas: 10
        };
        await expect('POST', '/aulas', { ...aula, modalidade_id: 2147483647 }, 400);
        const a = await create('/aulas', aula);
        assert.equal(a.modalidade.nome, mod.nome);
        assert.equal(a.instrutor.nome, ins.nome);
        for (const [p, id] of records) {
            assert.ok((await expect('GET', p, undefined, 200, false)).some(x => x.id === id));
            assert.equal((await expect('GET', p + '/' + id, undefined, 200, false)).id, id);
        }
        await expect('DELETE', '/modalidades/' + m.id, undefined, 400);
        await expect('DELETE', '/instrutores/' + i.id, undefined, 400);
        assert.equal((await expect('PUT', '/modalidades/' + m.id, { ...mod, nome: 'Editado ' + suffix }, 200)).nome, 'Editado ' + suffix);
        // Multipart também é usado no painel; testa envio de uma imagem PNG mínima.
        const form = new FormData();
        Object.entries({ ...ins, nome: 'Editado ' + suffix }).forEach(([k, v]) => form.set(k, v));
        form.set('foto', new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aKZsAAAAASUVORK5CYII=', 'base64')], { type: 'image/png' }), 'foto.png');
        const updated = await expect('PUT', '/instrutores/' + i.id, form, 200);
        assert.match(updated.foto, /^\/uploads\/instrutores\//);
        assert.equal((await expect('PUT', '/aulas/' + a.id, { ...aula, vagas: 15 }, 200)).vagas, 15);
        assert.equal((await expect('GET', '/aulas/' + a.id, undefined, 200, false)).modalidade.nome, 'Editado ' + suffix);
        for (const [p, id] of [...records].reverse()) {
            await expect('DELETE', p + '/' + id, undefined, 200);
            await expect('GET', p + '/' + id, undefined, 404, false);
        }
    } finally {
        for (const [p, id] of records.reverse()) {
            await request('DELETE', p + '/' + id).catch(() => {
            });
        }
    }
});
