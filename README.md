# Job Application Tracker

App full-stack para trackear postulaciones: empresa, rol, estado, fecha, notas y links.

Stack:
- React + TypeScript (Vite)
- Node.js + Express + TypeScript
- PostgreSQL + Prisma
- Auth con JWT
- Dashboard con charts (Recharts)

## 1) Requisitos

- Node.js 20+
- Docker (para PostgreSQL local)

## 2) Setup rápido

```bash
docker compose up -d
cp server/.env.example server/.env
npm install
npm run dev
```

Frontend: http://localhost:5173  
Backend: http://localhost:4000

## 3) Base de datos

```bash
npm run prisma:generate --workspace server
npm run prisma:migrate --workspace server
```

## 4) Scripts útiles

```bash
npm run dev
npm run build
npm run test
```

## 5) API principal

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/applications`
- `POST /api/applications`
- `PATCH /api/applications/:id`
- `DELETE /api/applications/:id`
- `GET /api/dashboard/stats`

## 6) CI

Hay workflow de GitHub Actions en `.github/workflows/ci.yml` que ejecuta build y tests del backend.
