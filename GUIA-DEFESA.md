# PowerFit — Guia de demonstração e defesa técnica

## Requisitos solicitados

| Requisito | Implementação | Onde mostrar |
|---|---|---|
| Mínimo 3 tabelas relacionadas | Modalidades, instrutores e aulas (mais usuários) | `api/src/models/` |
| Chaves primárias e estrangeiras | IDs incrementais e duas FKs de aulas | `Aula.js`, `models/index.js` |
| ORM e dados de teste | Sequelize e seed com exemplos | `database.js`, `seed.js` |
| Node.js/JS e separação de camadas | Express, routes, controllers, models | `api/src/` |
| CRUD completo | POST, GET lista, GET ID, PUT, DELETE para 3 entidades | `routes/`, painel |
| HTTP 200, 201, 400, 404, 500 | Controller comum e middleware de erros | `controllers/crud.js`, `middlewares/errors.js` |
| Consumo assíncrono com fetch | Função compartilhada com async/await | `site/js/api.js` |
| Pelo menos 3 componentes dinâmicos | Cards de modalidades/instrutores, agenda, tabelas e selects | `script.js`, `dashboard.js` |
| Organização visual e execução sem erros | Layout responsivo, tratamento de falhas e interações exercitados em DOM isolado; teste com MySQL real pendente | Site e DevTools |

## Roteiro da apresentação

1. Abra o site e mostre os três blocos, filtro de aulas, tema e menu responsivo.
2. Faça login no painel. Mostre que as três tabelas são preenchidas automaticamente.
3. Cadastre uma modalidade (ex.: Pilates), um instrutor e uma aula vinculada aos dois. Edite o nome da modalidade, a especialidade do instrutor e o número de vagas da aula.
4. Atualize o site e mostre os novos dados. Reinicie a API e confirme que permanecem no MySQL.
5. Tente excluir uma modalidade ou instrutor usado pela aula: a API deve bloquear a operação. Exclua a aula e depois os registros relacionados.
6. Abra DevTools > Network: mostre as requisições POST (201), GET (200), PUT (200) e DELETE (200), e um erro 400 ou 404. Confira o console.
7. Mostre os modelos e associações no código, a separação em camadas e a função fetch.

## Perguntas que podem aparecer

**Por que as três tabelas são relacionadas?** A aula precisa de uma modalidade e um instrutor existentes. Cada modalidade/instrutor pode participar de várias aulas. As FKs garantem integridade dos dados.

**O que o ORM faz?** O Sequelize converte operações com objetos JavaScript em comandos SQL, mapeia modelos para tabelas e permite consultar associações.

**Qual a diferença entre route, controller e model?** A rota define método e endereço; o controller valida entradas e coordena a operação; o model representa a tabela e executa operações no banco.

**Como funciona o fetch?** O navegador faz uma requisição assíncrona, aguarda a resposta, confere `response.ok`, transforma o JSON em objetos e constrói os elementos do DOM com `textContent`.

**Como o sistema impede gravações não autorizadas?** O login compara a senha com o hash bcrypt e devolve um JWT. O middleware valida a assinatura e a expiração do token antes de cada escrita.

**Qual a diferença entre 200 e 201?** 200 indica sucesso de consulta/edição/exclusão; 201 indica criação bem-sucedida. 400 indica dados inválidos; 404 indica recurso ausente; 500 indica falha inesperada.

**Por que não usar DELETE em uma modalidade vinculada?** A restrição de chave estrangeira impede aulas órfãs. Primeiro exclua ou altere a aula.

**O que foi reaproveitado do CodeSchool?** Organização `api/site`, camadas, MySQL/Sequelize, JWT, upload, layout responsivo, carrossel, tema e painel. O domínio de negócio, tabelas, rotas, campos, conteúdo, identidade visual e consumo HTTP foram adaptados. O formulário de contato meramente ilustrativo foi substituído por uma apresentação honesta da academia fictícia; não há cadastro de alunos ou reservas porque não são necessários para os três CRUDs.
