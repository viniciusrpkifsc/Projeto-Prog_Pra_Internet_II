'use strict';
// Interações do layout original: tema, menu mobile e carrossel.
const theme = document.querySelector('#theme-toggle');
function setTheme(dark) {
    document.body.classList.toggle('dark-mode', dark);
    theme.setAttribute('aria-pressed', String(dark));
    localStorage.setItem('powerfitTheme', dark ? 'dark' : 'light');
}
setTheme(localStorage.getItem('powerfitTheme') === 'dark');
theme.addEventListener('click', () => setTheme(!document.body.classList.contains('dark-mode')));
const menu = document.querySelector('#menu-btn'), nav = document.querySelector('#nav');
function toggleMenu(open) {
    nav.classList.toggle('active', open);
    menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('active')));
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggleMenu(false)));
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        toggleMenu(false);
    }
});
const slides = [...document.querySelectorAll('.carousel-slide')];
let current = 0, timer;
function slide(offset) {
    current = (current + offset + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('active', i === current));
}
function startCarousel() {
    clearInterval(timer);
    timer = setInterval(() => slide(1), 6500);
}
const pause = document.querySelector('#btn-pause');
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
function updatePause() {
    clearInterval(timer);
    if (!paused) {
        startCarousel();
    }
    pause.textContent = paused ? '▶' : 'Ⅱ';
    pause.setAttribute('aria-label', paused ? 'Reproduzir carrossel' : 'Pausar carrossel');
}
updatePause();
pause.addEventListener('click', () => {
    paused = !paused;
    updatePause();
});
for (const [id, offset] of [['btn-prev', -1], ['btn-next', 1]]) {
    document.getElementById(id).addEventListener('click', () => {
        slide(offset);
        if (!paused) {
            startCarousel();
        }
    });
}
// As três consultas são independentes: a falha de uma seção não bloqueia as outras.
const filtro = document.querySelector('#filtro-modalidade');
let aulas = [];
function empty(container, message) {
    container.replaceChildren(element('p', message, 'empty-state'));
}
async function loadSection(path, containerId, render) {
    const target = document.getElementById(containerId);
    try {
        const data = await api(path);
        render(target, data);
        document.getElementById('total-' + path.slice(1)).textContent = data.length;
    } catch (err) {
        empty(target, 'Não foi possível carregar. ' + err.message);
        const retry = element('button', 'Tentar novamente', 'btn btn-outline');
        retry.addEventListener('click', () => loadSection(path, containerId, render));
        target.append(retry);
    }
}
function renderModalidades(target, data) {
    target.replaceChildren();
    filtro.replaceChildren(new Option('Todas', ''));
    data.forEach((m, i) => {
        const card = element('article', '', 'card modality-card');
        card.append(element('span', String(i + 1).padStart(2, '0'), 'card-icon-wrapper'), element('h3', m.nome), element('p', m.descricao), element('span', m.nivel, 'level'));
        target.append(card);
        filtro.add(new Option(m.nome, m.id));
    });
    if (!data.length) {
        empty(target, 'Nenhuma modalidade cadastrada.');
    }
    renderAulas();
}
function renderInstrutores(target, data) {
    target.replaceChildren();
    data.forEach(i => {
        const card = element('article', '', 'card trainer-card');
        const img = element('img', '', 'trainer-photo');
        img.src = photoPath(i.foto);
        img.alt = 'Ilustração ou foto de ' + i.nome;
        img.addEventListener('error', () => {
            if (!img.src.endsWith('/img/avatar-1.svg')) {
                img.src = '/img/avatar-1.svg';
            }
        });
        card.append(img, element('h3', i.nome), element('span', i.especialidade, 'level'), element('p', i.bio));
        target.append(card);
    });
    if (!data.length) {
        empty(target, 'Nenhum instrutor cadastrado.');
    }
}
let aulasReady = false;
function renderAulas() {
    if (!aulasReady) {
        return;
    }
    const target = document.querySelector('#aulas-container');
    target.replaceChildren();
    const rows = aulas.filter(a => !filtro.value || String(a.modalidade_id) === filtro.value);
    rows.forEach(a => {
        const card = element('article', '', 'event-item');
        const day = element('div', '', 'event-calendar');
        day.append(element('span', a.data.slice(8, 10), 'day'), element('span', a.data.slice(5, 7) + '/' + a.data.slice(0, 4), 'month'));
        const info = element('div', '', 'event-text');
        info.append(element('h4', a.titulo), element('p', `${a.modalidade?.nome || '–'} · ${a.instrutor?.nome || '–'}`), element('p', `${String(a.horario).slice(0, 5)} · ${a.local} · ${a.vagas} vagas previstas`, 'event-meta'));
        card.append(day, info);
        target.append(card);
    });
    if (!rows.length) {
        empty(target, 'Nenhuma aula encontrada.');
    }
}
filtro.addEventListener('change', renderAulas);
loadSection('/modalidades', 'modalidades-container', renderModalidades);
loadSection('/instrutores', 'instrutores-container', renderInstrutores);
loadSection('/aulas', 'aulas-container', (_, data) => {
    aulas = data;
    aulasReady = true;
    renderAulas();
});
