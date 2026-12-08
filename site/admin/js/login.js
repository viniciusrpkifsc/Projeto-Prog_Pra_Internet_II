'use strict';
// O token fica apenas na sessão desta aba; o backend verifica todas as escritas.
const form = document.querySelector('#login-form');
const message = document.querySelector('#error-msg');

// Impede o envio tradicional do formulário e usa a API de autenticação.
// A senha não é armazenada no navegador; somente o JWT fica na sessão.
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Desabilita o botão enquanto o servidor processa o login.
    const button = form.querySelector('button');
    button.disabled = true;
    message.hidden = true;
    try {
        const result = await api('/login', {
            method: 'POST',
            data: {
                email: document.querySelector('#email').value,
                password: document.querySelector('#password').value
            }
        });
        sessionStorage.setItem('powerfitToken', result.token);
        location.replace('/admin/dashboard.html');
    } catch (err) {
        message.textContent = err.message;
        message.hidden = false;
    } finally {
        button.disabled = false;
    }
});
