# AGENTS.md

Frontend do CIVITAS Map (Atlas): SPA React 19 + Vite 7 em TypeScript, com Tailwind, Mapbox GL,
react-router e pdfjs. Consome a API do `prefeitura-rio/atlas-civitas-api` direto do navegador.

## Comandos

Node 22 (o mesmo do `Dockerfile`). Rode na raiz, nesta ordem, antes de abrir ou atualizar um PR:

```bash
npm ci          # dependências exatas do package-lock.json
npm run lint    # ESLint; precisa sair com 0 erros (avisos não reprovam)
npx tsc -b      # checagem de tipos (tsconfig.app.json e tsconfig.node.json)
npm run build   # tsc -b && vite build, gera dist/
```

O workflow `.github/workflows/ci.yml` roda esses mesmos passos em todo PR para `staging`.
`npm run dev` sobe o servidor local (porta 3000) e precisa de um `.env` (veja `.env.example`).
O build não precisa de variáveis: sem `VITE_API_URL` a API cai em `http://localhost:8000`.

## Testes

Não há testes automatizados: os e2e do Playwright saíram do repositório em `5061126`.
A prova de uma mudança é o lint, os tipos e o build verdes, mais o fluxo exercitado no navegador.

## Branches e deploy

- PR sempre para `staging`. O push na `staging` publica a imagem `:staging`
  (`deploy-staging.yaml`), que o Argo CD aplica em `https://atlas.staging.civitas.rio`.
- `main` é produção (`deploy.yaml`, imagem `:prod`, `https://atlas.civitas.rio`): só recebe a
  promoção de `staging` por PR, feita por uma pessoa.

## Regras

- Não mude `.github/workflows/deploy*.yaml`, `.github/actions/` nem `k8s/` sem que a tarefa peça.
- Segredos (`VITE_MAPBOX_TOKEN`) vêm do environment do GitHub no build: nunca no código, em commit
  ou em log. `.env.example` só tem nomes e valores de exemplo; não commite `.env`.
- Os dados são de câmeras, radares e usuários (CPF, matrícula): nada de dado pessoal real em
  código, exemplo, issue ou log.
- `@typescript-eslint/no-explicit-any` está como aviso no `eslint.config.js` até a base ser
  tipada: código novo não acrescenta `any`.
