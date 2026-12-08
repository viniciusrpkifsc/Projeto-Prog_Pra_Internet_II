const multer = require('multer');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const dir = path.join(__dirname, '../../public/uploads/instrutores');
const prefix = '/uploads/instrutores/';
// Mantém a imagem em memória até que os dados tenham sido validados.
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 10,
        fieldSize: 4096
    }
});
// Valida a assinatura básica e escolhe a extensão sem confiar no nome do arquivo.
// Isso não equivale a decodificar a imagem inteira ou verificar malware.
async function savePhoto(file) {
    if (!file) {
        return null;
    }
    const b = file.buffer;
    // Verifica assinatura do conteúdo e tipo informado; não aceita HTML ou SVG enviados.
    const formats = {
        'image/jpeg': [b.length >= 3 && b.subarray(0, 3).equals(Buffer.from([255, 216, 255])), 'jpg'],
        'image/png': [b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'png'],
        'image/webp': [b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP', 'webp']
    };
    const f = formats[file.mimetype];
    if (!f || !f[0]) {
        throw Object.assign(new Error('Envie uma imagem JPEG, PNG ou WebP válida.'), { status: 400 });
    }
    // UUID evita colisões; wx impede sobrescrever um arquivo existente.
    const name = `${randomUUID()}.${f[1]}`;
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), b, { flag: 'wx' });
    return prefix + name;
}
// Só remove arquivos gerados pelo upload, nunca avatares ou caminhos arbitrários.
async function removePhoto(url) {
    if (typeof url !== 'string' || !url.startsWith(prefix)) {
        return;
    }
    const name = url.slice(prefix.length);
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(name)) {
        return;
    }
    try {
        await fs.unlink(path.join(dir, name));
    } catch (err) {
        if (err.code !== 'ENOENT') {
            console.error('Falha ao remover imagem:', err.message);
        }
    }
}
module.exports = { upload, savePhoto, removePhoto };
