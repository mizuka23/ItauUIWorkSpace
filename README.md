# Portal Itaú IU Workplace

Arquivos de publicação do portal em https://itau-ui-workplace.web.app.

## Estrutura

- `public/index.html`: aplicação atual, com estilos, bibliotecas e geração de relatórios incorporados.
- `public/cloud.js`: autenticação e sincronização da base compartilhada.
- `public/firebase-config.js`: identificadores públicos do aplicativo Firebase. A chave do SDK Web não substitui autenticação nem regras de acesso.
- `public/portal-merge.mjs`: conciliação de alterações simultâneas.
- `public/assets/capa-itau.png`: imagem da capa do relatório semanal.
- `firebase.json` e `.firebaserc`: configuração de hospedagem e projeto de destino.
- `firestore.rules`: regras de acesso existentes, preservadas para referência e implantação controlada.
- `scripts/validate.mjs`: validação da estrutura, da sintaxe e da ausência de dados incorporados ao HTML público.

A versão é estática e já está pronta para publicação; não exige uma etapa de compilação. O antigo HTML solto da raiz foi substituído pela estrutura `public/`. O histórico do Git preserva as versões anteriores.

## Publicação no Firebase

Instale Node.js 22 ou superior com npm. Abra um terminal na raiz deste repositório e execute:

```powershell
npm run validate
npm run firebase:login
npm run deploy
```

Use uma conta Google com autorização para publicar no projeto `itau-ui-workplace`. O login de publicação é independente do login dos usuários do portal. Conclua a autorização no seu computador; não inclua códigos de autenticação, senhas ou tokens em commits.

`npm run deploy` valida os arquivos e publica somente o Hosting. O comando não envia a base de dados nem altera Authentication ou regras do Firestore.

## Dados da equipe

O HTML público contém `ps-data` vazio. O portal recupera os registros após autenticação e verificação de permissão, usando o Firestore. Os dados existentes são mantidos ao publicar uma nova versão do site.

Não inclua neste repositório o HTML offline com dados corporativos, `base-inicial.json`, arquivos de backup, a pasta `private/`, a sessão da ferramenta Firebase, chaves de serviço ou arquivos `.env`.

As regras em `firestore.rules` são as mesmas da versão recuperada do projeto. A publicação delas deve ser feita separadamente, após revisão; o procedimento padrão deste repositório publica apenas o site.

## Alterações

Edite os arquivos em `public/`, execute `npm run validate` e publique com `npm run deploy`. O botão de exportação do portal pode produzir uma cópia com dados; não substitua `public/index.html` por essa cópia.

## Publicação automática (GitHub Actions)

O workflow [.github/workflows/firebase-hosting-deploy.yml](.github/workflows/firebase-hosting-deploy.yml) executa automaticamente em todo `push` na branch `main` (e também pode ser acionado manualmente via *Actions → Run workflow*):

1. Valida a estrutura, sintaxe e ausência de dados em `ps-data` (`node scripts/validate.mjs`).
2. Executa os testes automatizados em `scripts/`.
3. Publica **somente o Firebase Hosting** (`channelId: live`, projeto `itau-ui-workplace`), sem alterar Firestore, regras ou Authentication.

### Credencial necessária no GitHub

Para que o workflow consiga publicar no Firebase, é necessário cadastrar o segredo abaixo em **Settings → Secrets and variables → Actions → New repository secret** no repositório GitHub:

- **Nome do secret**: `FIREBASE_SERVICE_ACCOUNT_ITAU_UI_WORKPLACE`
- **Valor**: conteúdo completo do arquivo JSON da conta de serviço do Google Cloud / Firebase com permissão **Administrador do Firebase Hosting** (`roles/firebasehosting.admin`), gerado no Console do Firebase (**Configurações do projeto → Contas de serviço → Gerar nova chave privada**) ou via `npx -y firebase-tools@latest init hosting:github --project itau-ui-workplace`.

> Nunca faça commit do arquivo JSON da chave privada no repositório (ele já está bloqueado pelo `.gitignore`).
