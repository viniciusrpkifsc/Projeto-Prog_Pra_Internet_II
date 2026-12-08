# PowerFit — Academia

Projeto acadêmico adaptado do CodeSchool. Site público e painel administrativo para manter o catálogo de modalidades, instrutores e aulas de uma academia fictícia. Não realiza matrículas, reservas de vagas ou pagamentos reais.

## 1. Requisitos para executar

- Node.js 22 ou superior e npm.
- MySQL Server em execução (porta padrão 3306); MySQL Workbench é opcional.
- Acesso à internet na primeira instalação das dependências. O frontend não utiliza CDN.

## 2. Instalação (Windows / VS Code)

1. Extraia o ZIP e abra a pasta `Projeto Suco` no VS Code.
2. No MySQL Workbench, execute `database/setup.sql` para criar o banco `powerfit` (não apaga dados).
3. Abra o terminal do VS Code na pasta do projeto e execute:

```powershell
cd api
Copy-Item .env.example .env
npm ci
```

Se já tiver um `.env` configurado, não o sobrescreva; mantenha seu arquivo local e confira as variáveis. O ZIP revisado não contém credenciais reais nem `node_modules`. `npm ci` instala as versões do `package-lock.json`.

4. Edite `api/.env` e configure `DB_USER`, `DB_PASSWORD`, `DB_HOST` e `DB_PORT` conforme seu MySQL. Se a senha tiver caracteres como `#`, use aspas. Defina `ADMIN_EMAIL`, `ADMIN_PASSWORD` (mínimo 8 caracteres) e uma chave `JWT_SECRET` exclusiva (mínimo 32 caracteres). Gere uma chave localmente com:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Cole o valor gerado em `JWT_SECRET`. Use uma senha administrativa própria; nunca publique o `.env`.

5. Ainda na pasta `api`, execute (opcionalmente, para inserir dados fictícios em um banco sem cadastros):

```powershell
npm run seed
```

6. Inicie o servidor:

```powershell
npm start
```

7. Abra no navegador:

- Site: http://localhost:3000/
- Administração: http://localhost:3000/admin/

Entre com o e-mail e a senha definidos no `.env` quando o administrador foi criado. Alterar a senha no arquivo não altera o hash de um usuário que já existe no banco. Não é preciso usar Live Server: Express serve o site e a API na mesma porta. Mantenha o terminal da API aberto. O servidor escuta apenas na interface local por padrão.

**Atenção:** o ZIP não inclui um dump do MySQL. Se você já tinha cadastros, utilize o mesmo banco local; para transferir os registros para outro computador, exporte/importe o banco separadamente. As fotos existentes foram mantidas.

## 3. Estrutura de pastas

```text
Projeto Suco/
├── api/
│   ├── index.js                # Inicialização do servidor e banco
│   ├── app.js                  # Express, rotas, arquivos estáticos e erros
│   ├── seed.js                 # Dados iniciais fictícios
│   ├── .env.example            # Configuração local de exemplo
│   ├── src/
│   │   ├── config/             # Ambiente, conexão e bootstrap
│   │   ├── models/             # Modelos Sequelize e associações
│   │   ├── controllers/        # CRUD e regras de negócio
│   │   ├── routes/             # Endpoints separados por cadastro
│   │   └── middlewares/        # JWT, upload e tratamento de erros
│   ├── public/uploads/        # Fotos enviadas pelo administrador
│   └── tests/                  # Testes unitários e integração HTTP
├── database/setup.sql
├── site/
│   ├── index.html
│   ├── css/style.css
│   ├── js/api.js               # Função fetch compartilhada
│   ├── js/script.js            # Renderização e interações públicas
│   ├── img/                    # Ilustrações locais em SVG
│   └── admin/                  # Login e painel com formulários de edição
├── docs/legado/oldscript.js    # versão anterior, não carregada pelo site
├── REVISAO-TECNICA.md
├── GUIA-DEFESA.md
└── README.md
```

## 4. Banco e relacionamentos

```text
MODALIDADES (1) ───────< (N) AULAS (N) >─────── (1) INSTRUTORES
                              │
                  modalidade_id, instrutor_id

USERS: tabela independente de autenticação administrativa.
```

- `modalidades`: id (PK), nome (único), descrição, nível.
- `instrutores`: id (PK), nome, especialidade, biografia, foto opcional.
- `aulas`: id (PK), título, modalidade_id (FK), instrutor_id (FK), data, horário, local, vagas previstas.
- `Users`: id (PK), name, email (único), password (hash bcrypt).
- Sequelize acrescenta `createdAt` e `updatedAt`.
- As duas FKs obrigatórias bloqueiam a exclusão de modalidade ou instrutor vinculado a uma aula (`RESTRICT`). Para excluir, primeiro remova a aula ou altere seus vínculos.

## 5. API REST

Prefixo `/api`. Leituras públicas; escritas com `Authorization: Bearer <token>` recebido em `POST /api/login`.

| Método | Modalidades | Instrutores | Aulas | Status de sucesso |
|---|---|---|---|---|
| GET | /modalidades | /instrutores | /aulas | 200 |
| GET | /modalidades/:id | /instrutores/:id | /aulas/:id | 200 |
| POST | /modalidades | /instrutores | /aulas | 201 |
| PUT | /modalidades/:id | /instrutores/:id | /aulas/:id | 200 |
| DELETE | /modalidades/:id | /instrutores/:id | /aulas/:id | 200 |

POST e PUT esperam os campos obrigatórios da entidade. Instrutores aceitam JSON ou `multipart/form-data` (campo opcional `foto`: JPEG, PNG ou WebP, até 5 MB). PUT sem foto mantém a anterior; `removerFoto: "true"` remove o vínculo da foto quando não há novo arquivo. Aulas retornam também os objetos `modalidade` e `instrutor` com ID e nome.

Códigos de erro: 400 dados inválidos ou vínculo existente; 401 token ausente/inválido ou credenciais incorretas; 404 registro/endpoint não encontrado; 413 requisição grande; 500 falha inesperada.

Exemplo de corpo JSON para POST `/api/aulas` (substitua IDs pelos registros existentes):

```json
{"titulo":"Yoga em grupo","modalidade_id":1,"instrutor_id":1,"data":"2030-01-02","horario":"08:00","local":"Studio 1","vagas":15}
```

## 6. Testes

Na pasta `api`:

```bash
npm test
```

Executa sete testes unitários e um teste HTTP com ORM simulado, sem depender de MySQL. O teste HTTP usa o Express real, JWT, bcrypt, upload, validações e controllers reais; não valida SQL ou persistência. Para testar de ponta a ponta, mantenha a API ativa em outro terminal e execute:

```bash
npm run test:integration
```

O teste HTTP cria registros temporários, lista, busca, atualiza, testa FKs e exclusão, e tenta limpar os registros ao final. Utilize um banco de testes ou de demonstração, nunca de produção. As credenciais devem ser as mesmas do administrador efetivamente gravado no banco.


## 7. Solução de problemas

| Problema | O que verificar |
|---|---|
| `ECONNREFUSED` MySQL | Inicie o serviço do MySQL e confira host/porta. |
| `Access denied` | Ajuste o usuário e senha no `.env`. |
| `Unknown database` | Execute `database/setup.sql` primeiro. |
| Porta 3000 ocupada | Altere `PORT` no `.env` e acesse a nova porta. |
| Login inválido após mudar `.env` | O usuário existente conserva a senha anterior. Use a senha que já foi cadastrada ou recrie somente o banco de demonstração, se puder perder seus dados. |
| Site sem dados | Execute a seed em um banco vazio ou cadastre registros no painel; consulte o terminal da API. |
| Exclusão bloqueada | Altere ou exclua as aulas vinculadas antes. |

