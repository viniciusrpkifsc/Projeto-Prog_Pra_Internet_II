// Validação centralizada: apenas campos previstos são aceitos pelos controllers.
function bad(message) {
    throw Object.assign(new Error(message), { status: 400 });
}
function text(body, field, max) {
    const value = body[field];
    if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
        bad(`${field}: informe um texto de 1 a ${max} caracteres.`);
    }
    return value.trim();
}
// A regex impede decimais, notação científica e coerções como true -> 1.
function integer(value, label, max = 2147483647) {
    if (
        !['string', 'number'].includes(typeof value) ||
        !/^\d+$/.test(String(value)) ||
        !Number.isSafeInteger(Number(value)) ||
        Number(value) < 1 ||
        Number(value) > max
    ) {
        bad(`${label}: número inteiro entre 1 e ${max}.`);
    }
    return Number(value);
}
function date(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1000-01-01') {
        bad('Data inválida.');
    }
    // A comparação com o ISO detecta datas que o JS normaliza (ex.: 31/04).
    const d = new Date(value + 'T00:00:00Z');
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
        bad('Data inválida.');
    }
    return value;
}
function time(value) {
    if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)) {
        bad('Horário inválido.');
    }
    return value.length === 5 ? value + ':00' : value;
}
module.exports = { bad, text, integer, date, time };
