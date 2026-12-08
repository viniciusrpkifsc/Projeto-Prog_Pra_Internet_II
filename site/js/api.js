'use strict';

/* =========================================================================
   1. COMUNICAÇÃO COM A API REST
   =========================================================================
   Este helper é compartilhado pelo site público, login e painel. O Express
   serve o site e a API na mesma origem, por isso o prefixo é relativo.
======================================================================= */

/**
 * Envia requisições HTTP, converte objetos em JSON e devolve a resposta.
 * Quando necessário, envia o JWT da sessão. FormData é enviado diretamente,
 * pois o navegador precisa gerar o Content-Type com o boundary do multipart.
 */
async function api(path, { method = 'GET', data, authenticated = false } = {}) {
    const headers = {};

    if (authenticated) {
        headers.Authorization = `Bearer ${sessionStorage.getItem('powerfitToken') || ''}`;
    }

    let body = data;

    if (data !== undefined && !(data instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(data);
    }

    const response = await fetch('/api' + path, {
        method,
        headers,
        body,
        cache: 'no-store'
    });

    const result = await response.json().catch(() => null);

    // fetch só rejeita falhas de rede; erros HTTP precisam ser tratados aqui.
    if (!response.ok) {
        throw Object.assign(
            new Error(result?.error || `Falha na requisição (${response.status}).`),
            { status: response.status }
        );
    }

    // A API atual sempre retorna JSON; não deixe uma página HTML ou resposta
    // inválida chegar às funções que esperam listas e objetos.
    if (result === null) {
        throw new Error('Resposta inválida do servidor.');
    }

    return result;
}

/* =========================================================================
   2. FUNÇÕES AUXILIARES DE INTERFACE
======================================================================= */

// textContent insere dados como texto, sem interpretá-los como HTML.
function element(tag, text = '', className = '') {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = className;
    return el;
}

/**
 * Aceita somente os avatares locais ou os caminhos de upload do projeto.
 * A validação no navegador não substitui a validação do backend.
 */
function photoPath(url) {
    const allowed = /^\/(img\/avatar-[123]\.svg|uploads\/instrutores\/[a-f0-9-]{36}\.(jpg|png|webp))$/;
    return typeof url === 'string' && allowed.test(url) ? url : '/img/avatar-1.svg';
}

// Exibe o avatar padrão se um arquivo permitido estiver ausente no servidor.
function setPhoto(img, url) {
    img.onerror = () => {
        img.onerror = null;
        img.src = '/img/avatar-1.svg';
    };
    img.src = photoPath(url);
}

// DATEONLY do Sequelize retorna AAAA-MM-DD; aqui mostramos DD/MM/AAAA.
function formatDate(date) {
    return String(date).split('-').reverse().join('/');
}
