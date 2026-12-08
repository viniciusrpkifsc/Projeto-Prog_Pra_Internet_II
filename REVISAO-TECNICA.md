# PowerFit — revisão técnica do projeto

## 1. Parecer

Projeto acadêmico bem dividido em frontend e API Express, com Sequelize/MySQL, três cadastros relacionados e autenticação administrativa. A estrutura original, identidade visual, nomes das rotas, modelos, tabelas e arquivos de imagens foram preservados. A implementação foi revisada para legibilidade e corrigida em pontos de robustez. Não foi necessária uma reescrita da arquitetura.

A versão revisada passou nos testes de sintaxe, nos sete testes unitários originais e em um teste HTTP adicional que utiliza a aplicação real com operações do ORM simuladas em memória. A interface também foi exercitada em Chromium com HTML/CSS/JS reais, DOM isolado, armazenamento do navegador simulado e ponte HTTP para o Express. A navegação HTTP direta pelo navegador estava bloqueada no ambiente de revisão. Não foi possível testar conexão, SQL, constraints reais, seed, persistência após reiniciar ou autenticação contra MySQL real, pois não havia servidor MySQL local. A funcionalidade completa depende desse último teste na sua máquina.

## 2. Alterações e motivos

| Arquivo / área | Alteração | Motivo |
|---|---|---|
| JavaScript da API e do site | Indentação de quatro espaços; espaçamento, chaves explícitas, expansão de funções e objetos compactos | Facilitar leitura, revisão e explicação durante a defesa |
| HTML (3 páginas) | Hierarquia dos elementos, uma linha por bloco/campo quando possível | Eliminar tags de formulários e botões amontoadas, preservando elementos e atributos |
| CSS (2 folhas) | Espaçamento de media queries e limpeza de espaços finais | Padronizar sem reorganizar a cascata ou mudar cores/layout |
| `.editorconfig` | Configuração de quatro espaços, UTF-8, LF e final de linha; JSON com dois espaços | Manter a formatação consistente em editores compatíveis |
| `site/js/api.js` | Detecta resposta de sucesso sem JSON; adiciona helper `setPhoto()` | Evitar que respostas malformadas cheguem à renderização; compartilhar fallback de imagem |
| `site/js/script.js` | Verifica lista recebida, protege carrossel sem slides e atualiza rótulo acessível do menu | Evitar estado inválido e melhorar feedback/acessibilidade |
| `site/admin/js/dashboard.js` | Inicialização condicionada à presença de token; trava para consultas de atualização; valida listas; fallback de fotos | Impedir consultas antes de redirecionar, reduzir corrida entre consultas e mutações e evitar imagem quebrada |
| `site/admin/dashboard.html` | Vagas de 1 a 200 e data mínima 1000-01-01 (antes 30 e 2010-01-01) | Usar os limites já existentes nas validações da API e no modelo de aula; nenhuma regra do servidor foi ampliada |
| `api/src/controllers/crud.js` | Acesso opcional a `req.body` no campo `removerFoto` | Proteger a leitura de propriedade quando o corpo estiver ausente |
| `docs/legado/oldscript.js` | Arquivo histórico movido de `site/js/` | Não era referenciado por nenhum HTML; preserva a versão antiga sem expô-la como script ativo |
| `README.md`, `GUIA-DEFESA.md` | Instruções de instalação em ordem, `npm ci`, exemplo de ambiente, limites dos testes | Corrigir passos inconsistentes e documentar como reproduzir a execução |
| `api/.env.example` | Exemplo de configuração sem senhas/segredos; `.env` original excluído da entrega | Não redistribuir credenciais. Se o ZIP original circulou, troque as credenciais/chave expostas |
| `api/tests/smoke.test.js` | Teste HTTP isolado, sem MySQL | Exercitar rotas reais, JWT, bcrypt, erros, CRUD, associações simuladas e upload sem risco para dados reais |

Não incluí `api/node_modules` no ZIP: são dependências de terceiros que devem ser reinstaladas com `npm ci`, inclusive módulos nativos adequados ao sistema operacional. Mantive `package.json` e `package-lock.json`. Também não alterei as fotos existentes, as relações de banco nem as configurações reais do seu computador.

## 3. Documentação do código

Comentários explicativos foram preservados e adicionados nos blocos complexos: requisições assíncronas e `FormData`, filtros, índice circular do carrossel, segurança de texto/URLs, estado dos formulários, `Promise.all`, trava contra requisições simultâneas, prévia de imagem, CRUD genérico, limpeza de fotos em falhas, JWT, validação de datas, relacionamentos Sequelize, bootstrap e transação da seed. Os comentários do upload deixam claro que a checagem dos bytes iniciais não equivale a decodificar completamente uma imagem ou fazer uma análise de malware.

## 4. Testes realizados

| Teste | Resultado |
|---|---|
| `node --check` em todos os 33 arquivos `.js`/`.cjs` próprios, incluindo legado e testes | Aprovado |
| `npm test` (Node.js 22.16.0) | 8 aprovados, 0 falhas |
| Estrutura/atributos dos 3 HTMLs comparados ao original, exceto limites alterados | Aprovado; sem IDs duplicados |
| Parser CSS PostCSS nas duas folhas | Aprovado |
| HTTP via Express real, modelos em memória | Aprovado: rotas estáticas, login correto/incorreto, JWT ausente/expirado, CRUD dos 3 recursos, campos inválidos, vínculo simulado, upload válido/inválido, remoção e 404 |
| Chromium — DOM isolado (não navegação HTTP direta) | Aprovado: tema, carrossel, menu em viewport de 390 px e Escape, cadastro de 3 entidades, edição de aula com 50/75 vagas, renderização pública, filtro, exclusão bloqueada e exclusão dos registros; zero exceções JavaScript no teste |
| MySQL real | Pendente: serviço não disponível no ambiente de revisão |

Os testes de interface isolados não comprovam navegação integral, login/redirecionamento no navegador real, aparência de todas as imagens, persistência do localStorage entre recarregamentos ou compatibilidade em todos os navegadores. O teste HTTP comprovou a resposta do endpoint de login e entrega dos arquivos estáticos. O bloqueio de exclusão foi testado contra um erro de chave estrangeira simulado, não um SQL real.

## 5. Como confirmar o funcionamento completo no seu computador

Siga o README. Com MySQL e Node.js 22+ instalados, configure `.env`, execute `npm ci`, `npm test` e `npm start` dentro de `api/`. Abra outro terminal dentro de `api/` e execute `npm run test:integration` com a API ativa e um banco de demonstração. O teste cria registros temporários e tenta apagá-los ao final. Use as credenciais do administrador existente. Abra o site e painel no navegador, teste upload, login/logout, edição e exclusão. Reinicie o servidor e confirme que os dados permanecem no MySQL.

## 6. Recomendações futuras (não implementadas)

- Para publicar na internet: HTTPS, limitação de tentativas de login, política de segurança de conteúdo, monitoramento e revisão de dependências; a versão é acadêmica/local.
- Validação de upload por decodificação real da imagem e, em produção, análise de conteúdo; a verificação atual é de assinatura básica, MIME e tamanho.
- Migrações versionadas para alterações futuras no schema: `sync()` cria tabelas faltantes, mas não migra um banco existente.
- Testes reais de navegador e MySQL automatizados em um ambiente de integração contínua.
- Separar módulos JS com import/export caso o projeto cresça. Atualmente, os scripts `defer` carregam o helper antes dos consumidores, e isso foi preservado.
