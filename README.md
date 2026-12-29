# BMVC BI Dashboard (Vanilla HTML, CSS, JS & SVG)

Aplicação web de Business Intelligence construída seguindo rigorosamente a arquitetura **B-MVC (Builder, Model, View, Controller)** sem bibliotecas externas.

## Estrutura de Pastas

```text
bmvc-bi-dashboard/
├── index.html
├── README.md
├── data/
│   ├── sales.json          # Base de demonstração (JSON)
│   └── sales.csv           # Base de demonstração (CSV)
└── src/
    ├── Builder/
    │   ├── ConfigBuilder.js      # Chave de configuração (Local / Remoto / SQL API)
    │   ├── DataSourceBuilder.js  # Leitura JSON/CSV, LocalStorage, fetch remoto e API SQL
    │   └── SvgChartBuilder.js    # Engine nativa de gráficos SVG
    ├── Model/
    │   └── SalesModel.js         # Filtros e agregações (dia/semana/mês/ano/filial/gerência/funcionário)
    ├── View/
    │   ├── DashboardView.js      # Atualização de KPIs, gráficos, filtros e tabela
    │   └── assets/
    │       └── css/style.css     # Tema moderno dark slate em Vanilla CSS
    └── Controller/
        └── DashboardController.js # Orquestrador principal
```

## Como Executar

Por usar ES Modules (`type="module"`) e `fetch()`, abra via servidor HTTP local:

```bash
# Python
python -m http.server 8081

# ou PHP
php -S localhost:8081
```

Acesse `http://localhost:8081`.
