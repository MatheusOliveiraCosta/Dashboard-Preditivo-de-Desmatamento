# 🌿 EcoMonitor Brasil

**Dashboard Preditivo de Desmatamento — visualização, análise climática e projeção de tendências ambientais.**

O **EcoMonitor** é uma aplicação web de divulgação científica que reúne dados ambientais públicos em painéis interativos. O objetivo é facilitar a compreensão da evolução do desmatamento brasileiro, sua relação com variáveis climáticas e as projeções calculadas a partir das séries históricas disponíveis.

Projeto desenvolvido na disciplina **Oficina de Integração**, da **UTFPR**, em parceria com o projeto de extensão **Despertar para a Ciência**.

### 🌐 Acesse o projeto

**[Abrir EcoMonitor](https://ecomonitor-iota.vercel.app/)**

> **Observação sobre a publicação:** o endereço acima é publicado a partir de um fork mantido por um integrante da equipe. As mudanças deste repositório só aparecem lá depois que o fork for sincronizado.

---

## 📸 Telas

![Visão Geral no computador: indicadores, histórico e mapa colorido por estado](docs/prints/visao-geral.png)

![Correlação Climática no computador](docs/prints/correlacao-climatica.png)

<p align="center">
  <img src="docs/prints/celular-visao-geral.png" width="240" alt="Visão Geral no celular">
  <img src="docs/prints/celular-menu.png" width="240" alt="Menu aberto no celular">
  <img src="docs/prints/celular-correlacao.png" width="240" alt="Correlação Climática no celular">
</p>

## ✨ Funcionalidades

O sistema é organizado em quatro telas principais:

| Tela | Recursos |
| --- | --- |
| **Visão Geral** | Indicadores de desmatamento, série histórica, mapa dinâmico do Brasil e análises textuais. |
| **Correlação Climática** | Comparação de desmatamento, temperatura média e precipitação; tratamento específico para localidades com apenas um ano de dados climáticos. |
| **Projeção de Tendência** | Visualização de dados históricos, valores projetados, intervalos de incerteza e explicação metodológica. |
| **Modo Apresentação** | Exibição dos gráficos em formato adequado para demonstrações e apresentações. |

Outros recursos incluem:

- **Filtros por localidade e período**, aplicados aos indicadores e gráficos disponíveis.
- **Mapa vetorial dos estados brasileiros**, produzido a partir de GeoJSON e D3, com destaque para o estado selecionado e reutilização dos dados geográficos em cache.
- **Exportação de dados e gráficos** nos formatos disponíveis em cada tela, incluindo CSV e PNG; recursos de relatório em PDF dependem da versão da interface.
- **Insights explicativos** derivados dos dados processados, com opção de reescrita pelo Google Gemini.
- **Estados de carregamento, ausência de dados e erros**, para não apresentar valores inexistentes como resultados válidos.

> O destaque do mapa representa a **localidade selecionada**, não o polígono exato da área desmatada. As projeções são estimativas estatísticas, não garantias de eventos futuros. Correlação não implica causalidade.

## 🛠️ Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | Vue 3, TypeScript, Vite, Pinia, Vue Router |
| Visualização | Chart.js, D3 Geo, SVG e GeoJSON |
| Backend | Python, FastAPI |
| Banco de dados | PostgreSQL 16 |
| Processamento | ETL em Python (PRODES, INMET e MapBiomas quando disponível) |
| Textos de insight | Templates e integração opcional com Google Gemini |
| Ambiente local | Docker e Docker Compose |
| Publicação do frontend | Vercel |

## 🧩 Arquitetura

```text
Arquivos ambientais públicos
   ├── PRODES / INPE
   ├── INMET
   └── MapBiomas (opcional, conforme disponibilidade)
          │
          ▼
    ETL em Python
    ├── Importação e validação
    ├── Agregações
    ├── Projeções
    └── Insights (template / Gemini opcional)
          │
          ▼
      PostgreSQL
          │
          ▼
     API FastAPI
          │
          ▼
    Frontend Vue 3
```

O **site publicado lê arquivos JSON prontos**, gerados pelo ETL com as mesmas funções da API. Por isso abre sem esperar servidor ou banco. A **API é somente de leitura** e continua disponível para desenvolvimento e para quem quiser consultar os dados.

Detalhes do contrato de dados, das rotas e do processamento estão em [`docs/arquitetura-contrato-api.md`](docs/arquitetura-contrato-api.md).

## 📁 Estrutura do repositório

```text
Dashboard-Preditivo-de-Desmatamento/
├── backend/                 # API FastAPI
├── database/                # Esquema PostgreSQL e migrações
├── data/                    # Arquivos e dados de entrada/saída
├── docs/                    # Documentação técnica e contrato da API
├── ecomonitor-frontend/     # Aplicação Vue 3 + TypeScript
├── etl/                     # Pipeline de dados, projeções e insights
├── tests/                   # Testes de integração e processamento
├── docker-compose.yml       # Serviços para desenvolvimento local
├── .env.example             # Exemplo de variáveis do Docker/ETL
└── README.md
```

## 🚀 Executar localmente com Docker

### Pré-requisitos

- Git e **Git LFS** instalados.
- Docker Desktop com Docker Compose disponível.
- Espaço em disco para os arquivos do INMET, banco PostgreSQL e imagens Docker.

### 1. Clonar e baixar os arquivos do Git LFS

```powershell
git clone https://github.com/MatheusOliveiraCosta/Dashboard-Preditivo-de-Desmatamento.git
cd Dashboard-Preditivo-de-Desmatamento
git lfs install
git lfs pull
```

O repositório utiliza Git LFS para arquivos ZIP grandes do INMET. Confira a presença dos arquivos de entrada em `data/raw/inmet/` e `data/raw/prodes/`. Outros anos podem exigir arquivos adicionais, conforme a disponibilidade das fontes.

### 2. Configurar as variáveis de ambiente

No **PowerShell**, na raiz do repositório:

```powershell
Copy-Item .env.example .env
```

Ajuste as credenciais do PostgreSQL no `.env`, se necessário. **Não envie o `.env` ao GitHub.** A chave do Gemini é opcional.

### 3. Iniciar o banco e processar os arquivos

```powershell
docker compose up -d db
docker compose run --rm etl
```

O ETL lê os arquivos disponíveis, popula o PostgreSQL e prepara os indicadores, projeções e textos de insight.

### 4. Iniciar a API e o frontend

```powershell
docker compose up -d --build backend frontend
docker compose ps
```

| Serviço | Endereço local |
| --- | --- |
| Interface EcoMonitor | http://localhost:5173 |
| Documentação interativa da API | http://localhost:8000/docs |
| Verificação da API | http://localhost:8000/api/v1/health |

> **Atenção:** o banco criado pelo Docker é local. A publicação na Vercel não disponibiliza automaticamente esse banco na internet.

### Alternativa: executar o frontend pelo npm

Com a API e o banco em execução, abra outro terminal:

```powershell
cd ecomonitor-frontend
Copy-Item .env.example .env
npm install
npm run dev
```

No arquivo `ecomonitor-frontend/.env`, use:

```dotenv
VITE_FONTE_DADOS=api
VITE_API_URL=http://localhost:8000
```

`VITE_FONTE_DADOS=api` faz as telas usarem a API local. Sem essa variável, o site lê os arquivos prontos de `public/dados` e não precisa de API nem de banco. Para conferir a compilação do frontend, execute `npm run build` **dentro de `ecomonitor-frontend/`**.

> Caso o Docker não reconheça uma dependência recém-adicionada ao frontend, pode ser necessário reconstruir seu contêiner e renovar o volume de `node_modules`: `docker compose up -d --no-deps --build --force-recreate --renew-anon-volumes frontend` (na raiz do projeto).

## 📊 Fontes de dados e limitações

- **PRODES/INPE:** registros anuais de desmatamento, conforme as séries disponíveis por estado e bioma.
- **INMET:** temperatura e precipitação obtidas a partir dos dados meteorológicos processados pelo ETL.
- **MapBiomas:** fonte complementar quando os arquivos correspondentes estão disponíveis.

A disponibilidade de dados **não é idêntica para todas as localidades e anos**. Algumas análises climáticas podem conter somente um ano de observação; nesses casos, o painel deve apresentar valores absolutos, sem sugerir uma correlação temporal sustentada por vários anos.

### Atualização automática

Toda segunda-feira o GitHub Actions roda [`atualizar-dados.yml`](.github/workflows/atualizar-dados.yml), que:

1. baixa o PRODES (INPE) e, quando há um novo ano encerrado, o clima do INMET;
2. confere os arquivos e para se algo estiver incompleto ou muito diferente do publicado;
3. recalcula tudo em um banco temporário e grava os arquivos de `ecomonitor-frontend/public/dados`.

Se uma etapa falhar, o site continua com os dados anteriores. O PRODES é divulgado **uma vez por ano**, então na maioria das semanas só muda a data da verificação. Para rodar na hora: aba **Actions → Atualizar dados → Run workflow**.

Para rodar no computador, com o banco em execução: `python etl/atualizar.py`.

### Testes

O GitHub roda todos eles a cada pull request ([`testes.yml`](.github/workflows/testes.yml)).

```bash
# Dados e API (precisa de um PostgreSQL local; veja tests/conftest.py)
pip install -r requirements-dev.txt
python -m pytest

# Telas, no celular e no computador (dentro de ecomonitor-frontend/)
npx playwright install chromium   # só na primeira vez
npm run build && npm run test:e2e
```

### Reprocessar partes do ETL

Na raiz do repositório:

```powershell
# Reprocessar somente a fonte climática
docker compose run --rm etl python run.py --fontes inmet

# Recalcular agregados, projeções e insights a partir do banco carregado
docker compose run --rm etl python run.py --fontes agregados,projecao,insights
```

## ✨ Insights com Google Gemini (opcional)

Os textos são preparados no **ETL** e disponibilizados posteriormente pela API. Não há chamada ao Gemini a cada mudança de filtro no navegador.

No `.env` da raiz, é possível configurar:

```dotenv
GEMINI_API_KEY=
GEMINI_MODEL=
```

Sem essas configurações, o processamento utiliza **templates de texto**. O projeto contém uma validação para impedir o uso de respostas que introduzam números incompatíveis com os indicadores calculados. As credenciais não devem ser colocadas no frontend ou enviadas ao repositório.

O nome do modelo compatível pode variar; consulte a [documentação oficial do Gemini](https://ai.google.dev/gemini-api/docs/models).

## 🧪 Testes e validação

O repositório inclui testes de integração do fluxo ETL → banco de dados → API. **Os testes de integração utilizam um banco próprio e podem recriá-lo**; nunca aponte `TEST_DATABASE_URL` para o banco que contém os dados que deseja preservar.

```powershell
# Com um ambiente Python preparado e um banco EXCLUSIVO para testes:
python -m pip install -r etl/requirements.txt -r backend/requirements-dev.txt
$env:TEST_DATABASE_URL = 'postgresql://USUARIO:SENHA@localhost:5432/ecomonitor_test'
python -m pytest
```

Para o frontend:

```powershell
cd ecomonitor-frontend
npm install
npm run build
```

## 🤝 Contribuição e fluxo de trabalho

Para evitar conflitos em um projeto colaborativo:

1. Atualize sua `main` local a partir de `origin/main`.
2. Crie uma branch para cada funcionalidade ou correção.
3. Faça commits pequenos, com mensagens descritivas.
4. Abra um Pull Request para a `main` e revise as alterações antes do merge.
5. Depois do merge, sincronize o fork vinculado à Vercel, quando necessário, para atualizar o frontend publicado.

Evite enviar arquivos `.env`, senhas, tokens, dumps de banco e artefrojeto distribuído sob a [licença MI](LICENSE).
