'use strict';
/* =========================================================================
   POWERFIT — PAINEL ADMINISTRATIVO
   =========================================================================
   Reutiliza os formulários para POST/PUT e monta as tabelas com dados da API.
   O backend continua responsável por validar o JWT e as regras de negócio.
======================================================================= */

// Não inicializa o painel nem consulta dados antes do redirecionamento.
if (!sessionStorage.getItem('powerfitToken')) {
    location.replace('/admin/');
} else {
    initDashboard();
}

function initDashboard() {
    // Estado de cada cadastro: lista recebida e ID em edição.
    const modules = ['modalidades', 'instrutores', 'aulas'];
    const labels = {
        modalidades: 'Nova modalidade',
        instrutores: 'Novo instrutor',
        aulas: 'Nova aula'
    };
    const state = Object.fromEntries(modules.map(m => [m, { rows: [], id: null }]));
    const statusBox = document.querySelector('#status');
    const forms = Object.fromEntries(modules.map(m => [m, document.querySelector('#form-' + m)]));
    let active = 'modalidades';
    let previewUrl = null;
    let busy = false;

    /* ===== 1. SESSÃO E MENSAGENS ===== */

    function notice(text, error = false) {
        statusBox.textContent = text;
        statusBox.classList.toggle('error', error);
        statusBox.hidden = false;
    }
    function handle(err) {
        if (err.status === 401) {
            return logout();
        }
        notice(err.message, true);
    }
    function logout() {
        sessionStorage.removeItem('powerfitToken');
        location.replace('/admin/');
    }
    document.querySelector('#logout').addEventListener('click', logout);

    /* ===== 2. NAVEGAÇÃO ENTRE CADASTROS ===== */

    function showPanel(name) {
        active = name;
        modules.forEach(m => document.querySelector('#panel-' + m).hidden = m !== name);
        document.querySelectorAll('[data-panel]').forEach(b => b.classList.toggle('active', b.dataset.panel === name));
    }
    document.querySelectorAll('[data-panel]').forEach(b => b.addEventListener('click', () => showPanel(b.dataset.panel)));

    /* ===== 3. FORMULÁRIOS E PRÉVIA DA FOTO ===== */

    // Recria as opções de chaves estrangeiras, preservando a seleção quando possível.
    function setOptions(select, rows) {
        const old = select.value;
        select.replaceChildren(new Option('Selecione', ''));
        rows.forEach(r => select.add(new Option(r.nome, r.id)));
        if ([...select.options].some(o => o.value === old)) {
            select.value = old;
        }
    }
    function updateOptions() {
        setOptions(forms.aulas.elements.modalidade_id, state.modalidades.rows);
        setOptions(forms.aulas.elements.instrutor_id, state.instrutores.rows);
    }
    // Libera URLs temporárias para evitar acumular imagens na memória do navegador.
    function setPreview(src) {
        const img = document.querySelector('#preview');
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }
        if (src) {
            img.src = src;
            img.hidden = false;
        } else {
            img.removeAttribute('src');
            img.hidden = true;
        }
    }
    function reset(m) {
        const form = forms[m];
        state[m].id = null;
        form.reset();
        document.querySelector('#panel-' + m + ' [data-form-title]').textContent = labels[m];
        form.querySelector('[type=submit]').textContent = 'Cadastrar';
        form.querySelector('.cancel').hidden = true;
        if (m === 'instrutores') {
            setPreview(null);
            document.querySelector('#remove-photo-label').hidden = true;
        }
    }
    // Reutiliza o formulário: o ID em state define se o próximo envio será PUT.
    function edit(m, row) {
        reset(m);
        showPanel(m);
        state[m].id = row.id;
        const form = forms[m];
        for (const input of form.elements) {
            if (input.name && !['foto', 'removerFoto'].includes(input.name) && Object.hasOwn(row, input.name)) {
                input.value = input.name === 'horario' ? String(row[input.name]).slice(0, 5) : row[input.name];
            }
        }
        if (m === 'instrutores' && row.foto) {
            setPreview(photoPath(row.foto));
            document.querySelector('#remove-photo-label').hidden = false;
        }
        document.querySelector('#panel-' + m + ' [data-form-title]').textContent = 'Editando registro #' + row.id;
        form.querySelector('[type=submit]').textContent = 'Salvar alterações';
        form.querySelector('.cancel').hidden = false;
        form.scrollIntoView({ block: 'nearest' });
        form.querySelector('input').focus();
    }

    /* ===== 4. RENDERIZAÇÃO DAS TABELAS ===== */

    function td(tr, value) {
        tr.append(element('td', String(value ?? '–')));
    }
    // Monta cada linha de acordo com a entidade e associa os botões às operações CRUD.
    function render(m) {
        const tbody = document.querySelector('#tbody-' + m);
        tbody.replaceChildren();
        for (const row of state[m].rows) {
            const tr = document.createElement('tr');
            td(tr, row.id);
            if (m === 'modalidades') {
                td(tr, row.nome);
                td(tr, row.nivel);
                td(tr, row.descricao);
            }
            if (m === 'instrutores') {
                const cell = document.createElement('td'), img = element('img', '', 'table-photo');
                setPhoto(img, row.foto);
                img.alt = 'Foto ou avatar';
                cell.append(img);
                tr.append(cell);
                td(tr, row.nome);
                td(tr, row.especialidade);
            }
            if (m === 'aulas') {
                td(tr, row.titulo);
                td(tr, row.modalidade?.nome);
                td(tr, row.instrutor?.nome);
                td(tr, formatDate(row.data) + ' ' + String(row.horario).slice(0, 5));
                td(tr, `${row.local} / ${row.vagas}`);
            }
            const action = document.createElement('td'), wrap = element('div', '', 'actions');
            const editBtn = element('button', 'Editar', 'btn btn-outline'), del = element('button', 'Excluir', 'btn btn-outline danger');
            editBtn.type = del.type = 'button';
            editBtn.addEventListener('click', () => {
                if (!busy) {
                    edit(m, row);
                }
            });
            del.addEventListener('click', () => remove(m, row));
            wrap.append(editBtn, del);
            action.append(wrap);
            tr.append(action);
            tbody.append(tr);
        }
        if (!state[m].rows.length) {
            const tr = document.createElement('tr'), cell = element('td', 'Nenhum registro cadastrado.');
            cell.colSpan = m === 'aulas' ? 7 : 5;
            tr.append(cell);
            tbody.append(tr);
        }
    }

    /* ===== 5. CONSULTAS E EXCLUSÃO ===== */

    // Atualiza as três tabelas e os selects de chaves estrangeiras após qualquer alteração.
    async function refresh() {
        const results = await Promise.all(modules.map(m => api('/' + m)));
        if (!results.every(Array.isArray)) {
            throw new Error('A API não retornou listas válidas.');
        }
        modules.forEach((m, i) => {
            state[m].rows = results[i];
            render(m);
        });
        updateOptions();
    }
    // Exclui somente após confirmação. O backend protege os vínculos das aulas.
    async function remove(m, row) {
        if (busy || !confirm('Excluir o registro #' + row.id + '?')) {
            return;
        }
        busy = true;
        try {
            await api('/' + m + '/' + row.id, { method: 'DELETE', authenticated: true });
            if (state[m].id === row.id) {
                reset(m);
            }
            notice('Registro excluído.');
            try {
                await refresh();
            } catch (err) {
                handle(err);
            }
        } catch (err) {
            handle(err);
        } finally {
            busy = false;
        }
    }

    /* ===== 6. CADASTRO E EDIÇÃO ===== */

    // Um único evento por formulário trata criação e edição de cada entidade.
    for (const m of modules) {
        const form = forms[m];
        form.querySelector('.cancel').addEventListener('click', () => {
            if (!busy) {
                reset(m);
            }
        });
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (busy) {
                return;
            }
            busy = true;
            const button = form.querySelector('[type=submit]');
            button.disabled = true;
            const id = state[m].id;
            // Instrutores usam multipart para fotos; os demais cadastros enviam JSON.
            let data = new FormData(form);
            if (m === 'instrutores') {
                if (!data.get('foto')?.size) {
                    data.delete('foto');
                }
            } else {
                data = Object.fromEntries(data);
            }
            try {
                await api('/' + m + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', data, authenticated: true });
                reset(m);
                notice(id ? 'Registro atualizado.' : 'Registro cadastrado.');
                try {
                    await refresh();
                } catch (err) {
                    handle(err);
                }
            } catch (err) {
                handle(err);
            } finally {
                busy = false;
                button.disabled = false;
            }
        });
    }

    /* ===== 7. EVENTOS DA FOTO E INICIALIZAÇÃO ===== */

    forms.instrutores.elements.foto.addEventListener('change', e => {
        const file = e.target.files[0];
        if (file) {
            setPreview(null);
            previewUrl = URL.createObjectURL(file);
            const img = document.querySelector('#preview');
            img.src = previewUrl;
            img.hidden = false;
            forms.instrutores.elements.removerFoto.checked = false;
        } else {
            const storedPhoto = state.instrutores.rows.find(r => r.id === state.instrutores.id)?.foto;
            setPreview(storedPhoto ? photoPath(storedPhoto) : null);
        }
    });
    // A mesma trava protege a atualização manual, a inicialização e as mutações.
    // Assim uma consulta antiga não sobrescreve dados de um cadastro mais recente.
    async function refreshPanel(showMessage = false) {
        if (busy) {
            return;
        }
        busy = true;
        const refreshButton = document.querySelector('#refresh');
        refreshButton.disabled = true;
        try {
            await refresh();
            if (showMessage) {
                notice('Dados atualizados.');
            }
        } catch (err) {
            handle(err);
        } finally {
            busy = false;
            refreshButton.disabled = false;
        }
    }

    document.querySelector('#refresh').addEventListener('click', () => refreshPanel(true));
    showPanel(active);
    refreshPanel();
}
