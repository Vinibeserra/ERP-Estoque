# StockPro ERP

Sistema completo de gestão de estoque, vendas, clientes, usuários e financeiro.

## Stack

- **Frontend**: React 18 + TypeScript + TailwindCSS + Zustand + React Query + Recharts
- **Backend**: Node.js + Express + TypeScript
- **Banco de Dados**: MongoDB + Prisma ORM
- **Autenticação**: JWT + bcrypt
- **Containerização**: Docker + Docker Compose

## Funcionalidades

- Autenticação com JWT e controle de acesso por roles (Admin, Gerente, Vendedor)
- Dashboard com gráficos de faturamento e indicadores
- Gestão de Usuários (somente Admin)
- Gestão de Produtos com upload de imagem
- Controle de Estoque com alertas de estoque baixo
- PDV (Ponto de Venda) completo
- Gestão de Clientes com histórico de compras
- Módulo Financeiro com análise de lucratividade
- Relatórios por período, vendedor e produto
- Audit Trail (log de ações)
- Paginação e busca em todas as listagens

## Requisitos

- Node.js 18+
- MongoDB 7+
- npm ou yarn

## Setup Local

### 1. Configurar Banco de Dados

```bash
# Com Docker (recomendado):
docker run -d \
  --name stockpro-db \
  -e MONGO_INITDB_ROOT_USERNAME=<seu-usuario> \
  -e MONGO_INITDB_ROOT_PASSWORD=<sua-senha> \
  -e MONGO_INITDB_DATABASE=stockpro \
  -p 27017:27017 \
  mongo:7-jammy
```

### 2. Backend

```bash
cd server
npm install
cp .env.example .env
# Edite o .env com suas configurações

npx prisma db push
npm run prisma:seed
npm run dev
```

### 3. Frontend

```bash
cd client
npm install
npm run dev
```

Acesse: http://localhost:5173

### 4. Com Docker Compose (produção)

```bash
cp .env.example .env
# Preencha as variáveis no .env antes de subir
docker-compose up -d
```

## Credenciais de Acesso

As credenciais padrão são geradas pelo seed (`npm run prisma:seed`).
Consulte o arquivo `server/src/utils/seed.ts` para ver os emails configurados.
> As senhas podem ser alteradas após o primeiro login pelo painel Admin.

## Estrutura de Pastas

```
ERP Estoque/
├── server/                  # Backend Node.js
│   ├── src/
│   │   ├── controllers/     # Lógica das rotas
│   │   ├── middlewares/     # Auth, RBAC, rate limit, upload
│   │   ├── routes/          # Definição das rotas
│   │   └── utils/           # JWT, hash, audit, seed
│   ├── prisma/
│   │   └── schema.prisma    # Schema do banco de dados
│   ├── .env.example         # Variáveis de ambiente necessárias
│   └── package.json
│
├── client/                  # Frontend React
│   ├── src/
│   │   ├── components/      # Componentes reutilizáveis
│   │   ├── layouts/         # Layouts e proteção de rotas
│   │   ├── pages/           # Páginas da aplicação
│   │   ├── store/           # Zustand (auth, toast)
│   │   ├── types/           # TypeScript types
│   │   └── utils/           # Formatação
│   └── package.json
│
├── docker-compose.yml
└── README.md
```

## API Endpoints

| Método | Rota | Descrição | Roles |
|--------|------|-----------|-------|
| POST | /api/auth/login | Login | Público |
| GET | /api/auth/me | Usuário atual | Autenticado |
| GET | /api/users | Listar usuários | Admin |
| POST | /api/users | Criar usuário | Admin |
| PUT | /api/users/:id | Atualizar usuário | Admin |
| PATCH | /api/users/:id/active | Ativar/Desativar | Admin |
| PATCH | /api/users/:id/reset-password | Resetar senha | Admin |
| GET | /api/products | Listar produtos | Autenticado |
| POST | /api/products | Criar produto | Admin, Gerente |
| PUT | /api/products/:id | Atualizar produto | Admin, Gerente |
| DELETE | /api/products/:id | Desativar produto | Admin |
| GET | /api/clients | Listar clientes | Autenticado |
| POST | /api/clients | Criar cliente | Autenticado |
| GET | /api/sales | Listar vendas | Autenticado |
| POST | /api/sales | Criar venda | Autenticado |
| GET | /api/sales/:id | Detalhes da venda | Autenticado |
| PATCH | /api/sales/:id/cancel | Cancelar venda | Admin, Gerente |
| GET | /api/dashboard/summary | Resumo do dashboard | Admin, Gerente |
| GET | /api/reports/financial | Relatório financeiro | Admin, Gerente |
| GET | /api/categories | Listar categorias | Autenticado |
