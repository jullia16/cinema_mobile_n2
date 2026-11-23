# CineWeb — Sistema de Gestão de Cinema

Monorepo com:

- **Backend/** — API REST em NestJS + Prisma (PostgreSQL) com autenticação JWT e Swagger.
- **Frontend/** — SPA em React + Vite + TypeScript, Bootstrap/Bootstrap Icons, React Router e validação com Zod.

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

### 3. Primeiro acesso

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

## Validações (Zod no front, class-validator no back)

- Filme: título obrigatório, duração > 0, sinopse com no mínimo 10 caracteres, data final ≥ inicial.
- Sessão: filme e sala obrigatórios; data não pode ser retroativa (validado também na API).
- Sala: número e capacidade positivos; número de sala não pode repetir.
- Ingresso: tipo Inteira/Meia; assento dentro da capacidade e não ocupado.

## Mapeamento com o enunciado

O enunciado sugere `json-server`; aqui o front consome a API NestJS já existente.
Os recursos equivalem a: `filmes → /movies`, `salas → /rooms`, `sessoes → /sessions`, `ingressos → /tickets`, `lanches → /foods`.
Toda a comunicação com a API está isolada em `Frontend/src/api/`.
