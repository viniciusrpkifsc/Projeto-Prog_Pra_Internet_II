const { integer } = require('./validation');
const { savePhoto, removePhoto } = require('../middlewares/uploadMiddleware');
// Cria os controllers: a lógica comum evita repetir as cinco ações por entidade.
// Cada entidade ainda possui seu próprio controller, validação e rotas.
module.exports = function crud(Model, validate, { include = [], order = [['id', 'ASC']], photo = false } = {}) {
    // include e order permitem reaproveitar o CRUD com associações e ordenação diferentes.
    const find = id => Model.findByPk(id, { include });
    const missing = res => res.status(404).json({ error: 'Registro não encontrado.' });
    return {
        async list(req, res) {
            res.json(await Model.findAll({ include, order }));
        },
        async get(req, res) {
            const row = await find(integer(req.params.id, 'ID'));
            if (!row) {
                return missing(res);
            }
            res.json(row);
        },
        // Valida antes de salvar a foto; remove o arquivo novo se o INSERT falhar.
        async create(req, res) {
            const data = await validate(req.body || {});
            if (photo && req.file) {
                data.foto = await savePhoto(req.file);
            }
            let row;
            try {
                row = await Model.create(data);
            } catch (err) {
                if (photo) {
                    await removePhoto(data.foto);
                }
                throw err;
            }
            res.status(201).json(await find(row.id));
        },
        // Mantém a foto anterior até o UPDATE terminar com sucesso.
        // Se o banco rejeitar a alteração, remove somente a nova imagem.
        async update(req, res) {
            const row = await Model.findByPk(integer(req.params.id, 'ID'));
            if (!row) {
                return missing(res);
            }
            const data = await validate(req.body || {});
            const old = photo ? row.foto : null;
            if (photo && req.file) {
                data.foto = await savePhoto(req.file);
            } else if (photo && req.body?.removerFoto === 'true') {
                data.foto = null;
            }
            try {
                await row.update(data);
            } catch (err) {
                if (photo && data.foto) {
                    await removePhoto(data.foto);
                }
                throw err;
            }
            if (photo && Object.hasOwn(data, 'foto')) {
                await removePhoto(old);
            }
            res.json(await find(row.id));
        },
        // Primeiro exclui o registro. Se houver FK, o banco impede a exclusão
        // e o arquivo permanece vinculado ao instrutor.
        async remove(req, res) {
            const row = await Model.findByPk(integer(req.params.id, 'ID'));
            if (!row) {
                return missing(res);
            }
            await row.destroy(); // O MySQL bloqueia exclusão de registros referenciados.
            if (photo) {
                await removePhoto(row.foto);
            }
            res.json({ message: 'Registro removido.' });
        }
    };
};
