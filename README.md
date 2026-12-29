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

## Publicação automática (GitLab CI/CD e GitHub Actions)

### GitLab CI/CD (`.gitlab-ci.yml`)

A pipeline [.gitlab-ci.yml](.gitlab-ci.yml) executa automaticamente em todo `push` na branch `main` no GitLab (`https://gitlab.com/tt-group9923053/itau_ui_workspace`):

1. Valida a estrutura, sintaxe e ausência de dados em `ps-data` (`node scripts/validate.mjs`).
2. Executa todos os testes automatizados em `scripts/`.
3. Publica **somente o Firebase Hosting** (`itau-ui-workplace`), sem alterar Firestore, regras ou Authentication.

**Variável necessária no GitLab** (*Settings → CI/CD → Variables → Add variable*):
- **Type:** `File`
- **Visibility:** `Visible` (ou `Masked` se usar tipo `Variable` em linha única)
- **Flags:** marque **Protect variable** e desmarque *Expand variable reference*
- **Key:** `FIREBASE_SERVICE_ACCOUNT`
- **Value:** conteúdo completo do arquivo JSON da conta de serviço `github-hosting-deploy` (papel `roles/firebasehosting.admin`).

### GitHub Actions (`.github/workflows/firebase-hosting-deploy.yml`)

O repositório no GitLab mantém **Push Mirroring** para `https://github.com/mizuka23/ItauUIWorkSpace`. O workflow [.github/workflows/firebase-hosting-deploy.yml](.github/workflows/firebase-hosting-deploy.yml) está mantido apenas para execução manual (`workflow_dispatch`) para evitar deploys duplicados quando o Push Mirroring atualizar o GitHub (usando o secret `FIREBASE_SERVICE_ACCOUNT_ITAU_UI_WORKPLACE`).

> Nunca faça commit do arquivo JSON da chave privada no repositório (ele já está bloqueado pelo `.gitignore`).
