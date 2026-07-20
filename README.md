# Radar Tech Jobs

Dashboard estático para acompanhar, semanalmente, vagas de Tecnologia da Informação obtidas de
fontes autorizadas. O coletor roda no GitHub Actions, normaliza e deduplica as vagas, grava o
histórico no Cloud Firestore e publica a interface React no GitHub Pages.

> O repositório nasce pronto para demonstração, mas **não está em produção** até que Firebase,
> Google Cloud, variáveis do GitHub e GitHub Pages sejam configurados pelo responsável.

## Arquitetura

```mermaid
flowchart LR
  A["GitHub Actions · semanal/manual"] --> B["Adaptadores Remotive, Adzuna e Jooble"]
  B --> C["Normalização + classificação por regras"]
  C --> D["Deduplicação exata + similaridade"]
  D --> E{"IA habilitada?"}
  E -- "opcional" --> F["OpenAI Responses API"]
  E -- "não" --> G["Dados determinísticos"]
  F --> G
  G --> H["Firebase Admin SDK"]
  H --> I[("Cloud Firestore")]
  I -- "leitura pública de snapshots" --> J["React + Firebase Web SDK"]
  J --> K["GitHub Pages"]
```

O navegador nunca escreve. O Admin SDK usa IAM e não depende das regras de cliente do
Firestore. A interface lê somente `weekly_snapshots`; vagas individuais e dados operacionais
permanecem privados.

## Tecnologias

- Node.js 22 LTS, TypeScript estrito, React, Vite e Recharts;
- Firebase Web SDK no dashboard e Firebase Admin SDK no coletor;
- OpenAI SDK + Responses API com Structured Outputs (opcional);
- Vitest, Testing Library, ESLint e Prettier;
- GitHub Actions, Workload Identity Federation e GitHub Pages.

## Estrutura

```text
.github/workflows/    CI, coleta e publicação
collector/            fontes, normalização, classificação, agregação e Firestore
shared/               contratos compartilhados
src/                  dashboard React, dados demo e acesso ao Firebase
tests/                testes do coletor, frontend e regras
firestore.rules       leitura pública limitada e escrita negada
firestore.indexes.json
firebase.json
```

## Requisitos e instalação

- Node.js 22 ou superior;
- npm 10 ou superior;
- Java 21 ou superior somente para o Firebase Emulator;
- Firebase CLI apenas para regras/emulador (já incluído nas dependências de desenvolvimento).

```bash
npm ci
npm run dev
```

Abra a URL exibida pelo Vite. Sem variáveis `VITE_FIREBASE_*`, a aplicação usa exclusivamente
snapshots locais, fictícios e identificados pelo selo **Modo demonstração**. Dados demo nunca são
misturados com dados reais. `npm run build` também funciona sem credenciais.

## Variáveis de ambiente

Copie `.env.example` para `.env` apenas no desenvolvimento local. `.env` está ignorado pelo Git.

| Nome                                | Uso                      | Obrigatória | Secreta | Exemplo seguro                                                              |
| ----------------------------------- | ------------------------ | ----------: | ------: | --------------------------------------------------------------------------- |
| `VITE_FIREBASE_API_KEY`             | Firebase Web             | só produção |     não | `web-api-key-publica`                                                       |
| `VITE_FIREBASE_AUTH_DOMAIN`         | Firebase Web             | só produção |     não | `projeto.firebaseapp.com`                                                   |
| `VITE_FIREBASE_PROJECT_ID`          | Firebase Web             | só produção |     não | `meu-projeto`                                                               |
| `VITE_FIREBASE_STORAGE_BUCKET`      | Firebase Web             |         não |     não | `meu-projeto.firebasestorage.app`                                           |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase Web             |         não |     não | `123456789`                                                                 |
| `VITE_FIREBASE_APP_ID`              | Firebase Web             | só produção |     não | `1:123:web:abc`                                                             |
| `VITE_BASE_PATH`                    | Vite/Pages               |    no Pages |     não | `/radar-tech-jobs/`                                                         |
| `FIREBASE_PROJECT_ID`               | Admin SDK                | coleta real |     não | `meu-projeto`                                                               |
| `ADZUNA_APP_ID`                     | Adzuna                   |         não |     sim | `defina-no-secret`                                                          |
| `ADZUNA_APP_KEY`                    | Adzuna                   |         não |     sim | `defina-no-secret`                                                          |
| `JOOBLE_API_KEY`                    | Jooble                   |         não |     sim | `defina-no-secret`                                                          |
| `OPENAI_API_KEY`                    | classificação IA         |         não |     sim | `defina-no-secret`                                                          |
| `AI_CLASSIFICATION_ENABLED`         | liga/desliga IA          |         não |     não | `false`                                                                     |
| `OPENAI_MODEL`                      | modelo configurável      |         não |     não | `gpt-5.6-luna`                                                              |
| `COLLECTOR_FIXTURES`                | fixtures fora do dry-run |         não |     não | `false`                                                                     |
| `GCP_WORKLOAD_IDENTITY_PROVIDER`    | OIDC no Actions          | coleta real |     não | `projects/123/locations/global/workloadIdentityPools/github/providers/repo` |
| `GCP_SERVICE_ACCOUNT`               | OIDC no Actions          | coleta real |     não | `radar-collector@meu-projeto.iam.gserviceaccount.com`                       |

A configuração Web do Firebase é pública por design e **não substitui regras de segurança**.
Credenciais administrativas jamais podem usar o prefixo `VITE_`, pois seriam incluídas no bundle.

## Firebase e Firestore

1. Crie ou selecione um projeto no [Firebase Console](https://console.firebase.google.com/).
2. Em **Build → Firestore Database**, crie o banco em modo produção e escolha a região.
3. Em **Project settings → Your apps**, registre um app Web e copie os campos públicos para as
   variables `VITE_FIREBASE_*` do GitHub.
4. Autentique a Firebase CLI localmente e publique regras/índices:

```bash
npx firebase login
npx firebase use --add SEU_PROJECT_ID
npx firebase deploy --only firestore:rules,firestore:indexes
```

As regras permitem leitura pública somente de `weekly_snapshots` e negam toda escrita do cliente.
O Admin SDK executado no Actions usa IAM e ignora essas regras. Para testar as regras:

```bash
npm run test:rules
```

## Modelo de dados

- `jobs/{jobId}`: vaga normalizada; ID/fingerprint determinístico, `firstSeenAt` preservado,
  `lastSeenAt` atualizado e todas as fontes correlatas em `relatedSources`.
- `weekly_snapshots/{YYYY-Www}`: totais, distribuições, tecnologias, erros por fonte e `runId`.
  `set` no ID ISO torna a repetição da mesma semana idempotente.
- `collection_runs/{runId}`: status, horários, volumes, duplicatas, erros resumidos e versão.

As escritas são divididas em lotes de até 400 operações, abaixo do limite do Firestore.

## APIs de vagas

- **Remotive:** adaptador público habilitado por padrão; falhas não interrompem outras fontes.
- **Adzuna:** exige `ADZUNA_APP_ID` e `ADZUNA_APP_KEY`.
- **Jooble:** exige `JOOBLE_API_KEY`.

Consulte e aceite os termos de cada fornecedor antes de ativá-lo. Os adaptadores têm timeout,
retry limitado com backoff, validação básica, paginação limitada e injeção de `fetch` para testes.
Uma fonte sem configuração é ignorada com aviso; nenhuma chave é registrada em logs.

Os termos de busca e o dicionário de tecnologias ficam em `collector/config.ts`. O projeto não faz
scraping de LinkedIn, Indeed, Gupy, Catho, InfoJobs ou qualquer fonte sem autorização expressa.

## Classificação opcional com IA

As regras determinísticas estão sempre disponíveis. Para enriquecer categoria, senioridade,
modalidade e tecnologias:

1. cadastre `OPENAI_API_KEY` como secret;
2. defina `AI_CLASSIFICATION_ENABLED=true` como variable;
3. opcionalmente altere `OPENAI_MODEL`.

O padrão é `gpt-5.6-luna`, adequado a processamento sensível a custo. A integração usa o SDK
oficial, a [Responses API](https://developers.openai.com/api/docs/guides/migrate-to-responses) e
Structured Outputs validados por Zod. Lotes são pequenos e sequenciais; só são enviados cargo,
local e trecho da descrição. Qualquer erro mantém a classificação por regras. Logs contêm apenas
métricas. Confirme disponibilidade e custos no
[catálogo oficial de modelos](https://developers.openai.com/api/docs/models).

## OIDC / Workload Identity Federation (recomendado)

Substitua os valores em maiúsculas. Estes comandos criam uma identidade restrita ao repositório:

```bash
gcloud iam workload-identity-pools create github \
  --project=PROJECT_ID --location=global --display-name="GitHub Actions"

gcloud iam workload-identity-pools providers create-oidc repo \
  --project=PROJECT_ID --location=global --workload-identity-pool=github \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository=='OWNER/REPOSITORY'"

gcloud iam service-accounts create radar-collector --project=PROJECT_ID
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:radar-collector@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/datastore.user"

gcloud iam service-accounts add-iam-policy-binding \
  radar-collector@PROJECT_ID.iam.gserviceaccount.com \
  --project=PROJECT_ID --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github/attribute.repository/OWNER/REPOSITORY"
```

Obtenha o nome completo do provider com `gcloud iam workload-identity-pools providers describe`.
Cadastre-o em `GCP_WORKLOAD_IDENTITY_PROVIDER` e o e-mail em `GCP_SERVICE_ACCOUNT`. Restrinja ainda
mais a condition por branch/environment se sua política exigir. `roles/datastore.user` é a
permissão mínima predefinida usada aqui para leitura/escrita de entidades; não conceda Owner.

### Alternativa temporária: JSON (não recomendada)

Se OIDC não estiver disponível, crie uma chave da conta de serviço e guarde o JSON inteiro em um
secret do GitHub, por exemplo `GCP_CREDENTIALS_JSON`. Altere temporariamente o step `auth` para
`credentials_json: ${{ secrets.GCP_CREDENTIALS_JSON }}`. **Nunca salve o JSON em arquivo
versionado, artefato ou log.** Revogue a chave assim que migrar para OIDC.

## Configuração no GitHub

Em **Settings → Secrets and variables → Actions** cadastre exatamente:

**Secrets opcionais de fonte/IA:** `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `JOOBLE_API_KEY`,
`OPENAI_API_KEY`. Na alternativa temporária, também `GCP_CREDENTIALS_JSON`.

**Variables da coleta:** `FIREBASE_PROJECT_ID`, `GCP_WORKLOAD_IDENTITY_PROVIDER`,
`GCP_SERVICE_ACCOUNT`, `AI_CLASSIFICATION_ENABLED` e `OPENAI_MODEL`.

**Variables públicas do frontend:** `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
`VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`,
`VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` e `VITE_BASE_PATH`.

## Coleta semanal e manual

`collect-jobs.yml` executa às segundas-feiras, 09:17 em `America/Sao_Paulo`, usando a sintaxe IANA
suportada pelo [GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onschedule).
O minuto 17 reduz a chance de atraso no pico da hora. Em **Actions → Coletar vagas → Run workflow**,
use `dry_run=true` para fixtures sem OIDC/Firestore ou `false` para persistir. Falhas isoladas são
registradas; o job só falha se não puder formar um snapshot válido.

Localmente:

```bash
npm run collect:dry
npm run collect # exige credenciais ADC e FIREBASE_PROJECT_ID
```

## GitHub Pages

1. Em **Settings → Pages → Build and deployment**, selecione **GitHub Actions**.
2. Cadastre as variables públicas listadas acima.
3. Para repositório de projeto, use `/nome-do-repositorio/` em `VITE_BASE_PATH` (com barras). Para
   `usuario.github.io`, use `/`.
4. Faça push em `main` ou execute manualmente **Publicar dashboard**.

O workflow valida e gera `dist`, envia o artefato oficial e publica no environment `github-pages`.
Nenhuma variável administrativa é incluída no deploy.

## Scripts

| Comando                           | Finalidade                      |
| --------------------------------- | ------------------------------- |
| `npm run dev`                     | servidor Vite local             |
| `npm run build`                   | typecheck por projetos + bundle |
| `npm run preview`                 | prévia do build                 |
| `npm run lint`                    | ESLint                          |
| `npm run format` / `format:check` | escrever/verificar Prettier     |
| `npm run typecheck`               | TypeScript estrito              |
| `npm test` / `test:watch`         | testes unitários                |
| `npm run test:rules`              | testes com Emulator             |
| `npm run collect:dry`             | coleta offline com fixtures     |
| `npm run collect`                 | coleta real                     |

## Custos, limites e privacidade

GitHub Actions e Pages têm cotas conforme o plano. Firestore cobra leituras, escritas e
armazenamento; cada nova coleta lê documentos existentes antes do upsert. Adzuna, Jooble e OpenAI
podem ter limites/custos próprios. Comece com IA desligada, monitore billing/quotas e configure
alertas no Google Cloud. O coletor guarda apenas informações publicadas pelas fontes e um trecho
limitado da descrição; não envie candidaturas nem dados pessoais. Respeite retenção e termos.

## Solução de problemas

- **Dashboard mostra demo:** uma das variáveis Firebase essenciais está ausente no build.
- **`permission-denied`:** publique `firestore.rules` e confira se a consulta é somente a snapshots.
- **Admin recebe `PERMISSION_DENIED`:** confira WIF, atributo do repositório e `roles/datastore.user`.
- **Fonte ignorada:** cadastre suas credenciais; o aviso é comportamento esperado.
- **Nenhum snapshot válido:** teste `npm run collect:dry`; depois verifique conectividade/termos das APIs.
- **Assets 404 no Pages:** corrija `VITE_BASE_PATH` e gere novo deploy.
- **Teste de regras não inicia:** instale Java 21 e confirme que a porta 8080 está livre.

## Roadmap

- pagina pública opcional de vagas com regras e projeção de campos dedicada;
- desativação segura de vagas não vistas após janela configurável;
- mais fontes autorizadas e observabilidade de qualidade por adaptador;
- alertas de defasagem e exportações agregadas acessíveis.

## Checklist de ativação

- [ ] Criar projeto Firebase e banco Firestore em modo produção.
- [ ] Registrar app Web e cadastrar variables `VITE_FIREBASE_*`.
- [ ] Publicar regras e índices e executar `npm run test:rules`.
- [ ] Criar service account com `roles/datastore.user`.
- [ ] Criar pool/provider WIF restrito a `OWNER/REPOSITORY`.
- [ ] Cadastrar `FIREBASE_PROJECT_ID`, provider e service account no GitHub.
- [ ] Cadastrar apenas as APIs que tenham termos aceitos.
- [ ] Executar manualmente a coleta com `dry_run=true` e depois `false`.
- [ ] Selecionar GitHub Actions em Pages e publicar o dashboard.
- [ ] Conferir Firestore, logs sem segredos, URL do Pages e selo demo ausente em produção.
