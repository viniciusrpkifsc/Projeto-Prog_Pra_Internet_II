'use strict';
/*=============================================================================
  POWERFIT — SCRIPT DO SITE PÚBLICO (script.js)
  =============================================================================
  Este arquivo controla as interações da interface e a exibição dos dados da API.

  Está organizado nas seguintes seções:

    1. Alternância de Tema Claro/Escuro (Dark Mode)
    2. Menu Hambúrguer (Navegação Mobile)
    3. Carousel / Slider do Topo
    4. Integração com a API (Carregamento e Tratamento de Erros)
    5. Exibição das Modalidades
    6. Exibição dos Instrutores
    7. Exibição e Filtragem das Aulas
    8. Inicialização das Consultas

  As funções api(), element() e photoPath() são fornecidas pelo arquivo api.js.
=============================================================================*/

/* =========================================================================
   1. ALTERNÂNCIA DE TEMA CLARO / ESCURO (Dark Mode)
   =========================================================================
   A classe CSS 'dark-mode' controla o tema da página.
   O localStorage guarda a preferência do usuário entre sessões.
======================================================================= */
const theme = document.querySelector('#theme-toggle');
/**
 * setTheme — aplica o tema, atualiza a acessibilidade e salva a preferência.
 */
function setTheme(dark) {
    document.body.classList.toggle('dark-mode', dark);
    theme.setAttribute('aria-pressed', String(dark));
    localStorage.setItem('powerfitTheme', dark ? 'dark' : 'light');
}
// Recupera a preferência salva ao carregar o script.
setTheme(localStorage.getItem('powerfitTheme') === 'dark');
// Alterna o tema quando o usuário clica no botão.
theme.addEventListener('click', () => setTheme(!document.body.classList.contains('dark-mode')));

/* =========================================================================
   2. MENU HAMBÚRGUER (Navegação Mobile)
   =========================================================================
   O menu abre e fecha pela classe 'active' e pode ser fechado ao selecionar
   um link ou pressionar a tecla Escape.
======================================================================= */
const menu = document.querySelector('#menu-btn');
const nav = document.querySelector('#nav');
function toggleMenu(open) {
    nav.classList.toggle('active', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('active')));
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggleMenu(false)));
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        toggleMenu(false);
    }
});

/* =========================================================================
   3. CAROUSEL / SLIDER DO TOPO
   =========================================================================
   O carrossel alterna os slides a cada 6,5 segundos e permite navegação
   manual e pausa. Respeita a preferência por movimentos reduzidos.
======================================================================= */
const slides = [...document.querySelectorAll('.carousel-slide')];
let current = 0;
let timer;
/**
 * slide — altera o índice atual de forma circular e ativa o slide escolhido.
 */
function slide(offset) {
    // Evita divisão por zero quando não houver slides.
    if (!slides.length) {
        return;
    }

    current = (current + offset + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('active', i === current));
}
function startCarousel() {
    clearInterval(timer);
    if (slides.length > 1) {
        timer = setInterval(() => slide(1), 6500);
    }
}
const pause = document.querySelector('#btn-pause');
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
/**
 * updatePause — atualiza o temporizador e o botão de reprodução/pausa.
 */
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
// Os botões anterior e próximo deslocam o índice em -1 e +1.
for (const [id, offset] of [['btn-prev', -1], ['btn-next', 1]]) {
    document.getElementById(id).addEventListener('click', () => {
        slide(offset);
        if (!paused) {
            startCarousel();
        }
    });
}

/* =========================================================================
   4. INTEGRAÇÃO COM A API (Carregamento e Tratamento de Erros)
   =========================================================================
   As três consultas são independentes: a falha de uma seção não bloqueia
   as outras. Cada seção possui um botão de nova tentativa em caso de erro.
======================================================================= */
const filtro = document.querySelector('#filtro-modalidade');
let aulas = [];
// Substitui o conteúdo da seção por uma mensagem informativa.
function empty(container, message) {
    container.replaceChildren(element('p', message, 'empty-state'));
}
/**
 * loadSection — consulta a API, exibe os dados e atualiza o contador da seção.
 * Em caso de erro, apresenta uma mensagem e permite tentar novamente.
 */
async function loadSection(path, containerId, render) {
    const target = document.getElementById(containerId);
    try {
        const data = await api(path);
        if (!Array.isArray(data)) {
            throw new Error('A API não retornou uma lista.');
        }
        render(target, data);
        document.getElementById('total-' + path.slice(1)).textContent = data.length;
    } catch (err) {
        empty(target, 'Não foi possível carregar. ' + err.message);
        const retry = element('button', 'Tentar novamente', 'btn btn-outline');
        retry.addEventListener('click', () => loadSection(path, containerId, render));
        target.append(retry);
    }
}

/* =========================================================================
   5. EXIBIÇÃO DAS MODALIDADES
   =========================================================================
   Cria um card para cada modalidade recebida e preenche o filtro de aulas.
======================================================================= */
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

/* =========================================================================
   6. EXIBIÇÃO DOS INSTRUTORES
   =========================================================================
   Cria os cards dos instrutores com foto, nome, especialidade e biografia.
   Se a foto não carregar, utiliza um avatar padrão.
======================================================================= */
function renderInstrutores(target, data) {
    target.replaceChildren();
    data.forEach(i => {
        const card = element('article', '', 'card trainer-card');
        const img = element('img', '', 'trainer-photo');
        setPhoto(img, i.foto);
        img.alt = 'Ilustração ou foto de ' + i.nome;
        card.append(img, element('h3', i.nome), element('span', i.especialidade, 'level'), element('p', i.bio));
        target.append(card);
    });
    if (!data.length) {
        empty(target, 'Nenhum instrutor cadastrado.');
    }
}

/* =========================================================================
   7. EXIBIÇÃO E FILTRAGEM DAS AULAS
   =========================================================================
   Exibe as aulas carregadas da API e permite filtrar pela modalidade.
   Cada aula apresenta data, título, instrutor, horário, local e vagas previstas.
======================================================================= */
let aulasReady = false;
function renderAulas() {
    // Aguarda o carregamento dos dados antes de renderizar.
    if (!aulasReady) {
        return;
    }
    const target = document.querySelector('#aulas-container');
    target.replaceChildren();
    // Sem modalidade selecionada, todas as aulas são exibidas.
    const rows = aulas.filter(a => !filtro.value || String(a.modalidade_id) === filtro.value);
    rows.forEach(a => {
        const card = element('article', '', 'event-item');
        const day = element('div', '', 'event-calendar');
        // Separa o dia e o mês/ano para montar o calendário do card.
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

/* =========================================================================
   8. INICIALIZAÇÃO DAS CONSULTAS
   =========================================================================
   Configura o filtro e inicia as três consultas ao servidor.
======================================================================= */
filtro.addEventListener('change', renderAulas);
loadSection('/modalidades', 'modalidades-container', renderModalidades);
loadSection('/instrutores', 'instrutores-container', renderInstrutores);
loadSection('/aulas', 'aulas-container', (_, data) => {
    aulas = data;
    aulasReady = true;
    renderAulas();
});
