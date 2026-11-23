# CineWeb — Sistema de Gestão de Cinema

Monorepo com:

- **Backend/** — API REST em NestJS + Prisma (PostgreSQL) com autenticação JWT e Swagger.
- **Frontend/** — SPA em React + Vite + TypeScript, Bootstrap/Bootstrap Icons, React Router e validação com Zod. **Painel de quem administra o cinema.**
- **Mobile/** — App em React Native + Expo (Expo Go) + TypeScript, com Expo Router. **App do cliente do cinema.**
- **docker-compose.yml** — Kafka, usado nas notificações de filmes novos.

## Como rodar

### 1. Backend (porta 3001)

Pré-requisito: PostgreSQL rodando e `Backend/.env` com `DATABASE_URL` e `JWT_SECRET`.

```bash
cd Backend
npm install
npx prisma migrate deploy   # aplica as migrations (inclui os campos novos)
npm run start:dev
```

Swagger: http://localhost:3001/api

### 2. Frontend (porta 5173)

```bash
cd Frontend
npm install
npm run dev
```

Acesse http://localhost:5173. Se a API estiver em outra URL, crie `Frontend/.env` a partir de `.env.example` (`VITE_API_URL`).

### 3. Kafka (notificações de filmes novos)

Pré-requisito: Docker Desktop.

```bash
docker compose up -d          # na raiz do projeto
```

E em `Backend/.env` adicione `KAFKA_BROKERS="localhost:9092"` (veja `Backend/.env.example`), depois reinicie o backend.
O log deve mostrar `Kafka conectado. Consumindo: cinema.movies.created`.

Sem Kafka a API continua funcionando: as notificações são gravadas direto no banco (o log avisa).

### 4. App mobile (Expo Go)

Pré-requisito: app **Expo Go** instalado no celular, e celular e computador **na mesma rede Wi-Fi**.

```bash
cd Mobile
npm install
npx expo start
```

Leia o QR code com a câmera (iOS) ou pelo Expo Go (Android). O app usa automaticamente o IP do computador
na porta 3001 para falar com a API. Se não conectar:

- libere a porta 3001 no Firewall do Windows (o endereço usado aparece na tela de login do app);
- ou crie `Mobile/.env` com `EXPO_PUBLIC_API_URL=http://SEU_IP:3001` (veja `Mobile/.env.example`);
- em redes que bloqueiam conexão entre aparelhos, use `npx expo start --tunnel` e exponha a API por outro meio.

### 5. Primeiro acesso

Na tela **Entrar → Cadastrar**, crie um usuário. Listagens e venda de ingressos são públicas;
cadastrar, editar e excluir filmes, salas, sessões, ingressos e alimentos exige login (JWT).

## Funcionalidades

| Rota         | O que faz |
|--------------|-----------|
| `/filmes`    | Lista em cards, cadastro (título, sinopse, classificação, duração, gênero, datas de exibição) e exclusão |
| `/salas`     | Cadastro (número, capacidade, descrição opcional) e listagem |
| `/sessoes`   | Agendamento com selects de filme e sala, data/hora e valor; listagem com nome do filme e número da sala; botão **Vender Ingresso** |
| `/ingressos` | Ingressos vendidos e total arrecadado; editar assento/tipo e cancelar |
| `/lanches` | Cadastro de alimentos (pipoca, bebida, doce, salgado, combo) com preço e disponibilidade |

Com login, filmes, salas, sessões, ingressos e alimentos podem ser **editados** (formulário em modo edição) e **excluídos**.

**Venda de ingresso:** modal com escolha Inteira/Meia, mapa de assentos (ocupados ficam bloqueados) e valor final.
A meia custa 50% da inteira — o valor é recalculado no servidor.

## App mobile (cliente)

| Tela | O que faz |
|------|-----------|
| Login / Cadastro | Autenticação JWT; o token fica salvo com `expo-secure-store` e a sessão é restaurada ao abrir o app |
| Filmes | Lista com busca e filtro por gênero; detalhes do filme com as próximas sessões |
| Sessões | Sessões futuras agrupadas por dia, com lugares livres |
| Escolha de lugares | Mapa de assentos, vários lugares por compra, Inteira/Meia por assento |
| Lanches | Cardápio (combos primeiro), carrinho e confirmação do pedido |
| Compras | Meus ingressos e meus pedidos de lanches |
| Avisos | Notificações de filmes novos; toque abre o filme |

### Notificação de filmes novos (Kafka)

```
Admin cadastra filme (web) ─► POST /movies ─► produtor publica no tópico "cinema.movies.created"
                                                   │
                         consumidor Kafka (grupo "cinema-notifications") ◄─┘
                                   │ grava em Notification
                                   ▼
          App consulta GET /notifications?afterId=… a cada 15 s ─► notificação local no celular
```

O Expo Go não recebe push remoto no Android (SDK 53+), por isso o app consulta a API enquanto está aberto
(e sempre que volta ao primeiro plano) e exibe uma notificação local com `expo-notifications`.

### Rotas novas da API

| Método | Rota | Uso |
|--------|------|-----|
| GET | `/auth/me` | Dados do usuário logado |
| POST | `/tickets/me` | Compra de um ou mais assentos pelo usuário logado (`{ sessionId, seats: [{ seatNumber, type }] }`) |
| GET | `/tickets/me` | Meus ingressos |
| POST | `/orders` | Pedido de lanches/combos (`{ items: [{ foodId, quantity }] }`), preço calculado no servidor |
| GET | `/orders/me` | Meus pedidos |
| GET | `/orders` | Todos os pedidos (login) |
| GET | `/notifications?afterId=` | Notificações geradas pelo consumidor Kafka |

## Validações (Zod no front, class-validator no back)

- Filme: título obrigatório, duração > 0, sinopse com no mínimo 10 caracteres, data final ≥ inicial.
- Sessão: filme e sala obrigatórios; data não pode ser retroativa (validado também na API).
- Sala: número e capacidade positivos; número de sala não pode repetir.
- Ingresso: tipo Inteira/Meia; assento dentro da capacidade e não ocupado.

## Mapeamento com o enunciado

O enunciado sugere `json-server`; aqui o front consome a API NestJS já existente.
Os recursos equivalem a: `filmes → /movies`, `salas → /rooms`, `sessoes → /sessions`, `ingressos → /tickets`, `lanches → /foods`.
Toda a comunicação com a API está isolada em `Frontend/src/api/`.
