# Beauty Care Prototype

Next.js App Router scaffold for the Beauty Care MVP.

## Local Setup

```bash
npm install
cp .env.example .env
docker compose up -d
npx prisma generate
npm run dev
```

Set `AUTH_SECRET` in `.env` to a random value with at least 32 characters before using auth outside local smoke tests.

Open:

- `http://localhost:3000`
- `http://localhost:3000/business/login`
- `http://localhost:3000/business/register`
- `http://localhost:3000/business`
- `http://localhost:3000/client/login`
- `http://localhost:3000/client/register`
- `http://localhost:3000/client/account`
- `http://localhost:3000/api/health`
- `http://localhost:3000/api/debug/db`

## Checks

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Database

PostgreSQL local chạy qua Docker Compose trên cổng `5433`.

```bash
docker compose up -d
npm run db:migrate
npm run db:seed
```

Seed có thể chạy lại an toàn bằng `upsert`. Nếu muốn làm sạch toàn bộ dữ liệu local:

```bash
npm run db:reset
npm run db:seed
```

## Dev Seed Accounts

Tất cả password dưới đây chỉ dùng cho môi trường local. Trong database, password được hash bằng bcrypt cost `12`.

| App | Login | Password |
| --- | --- | --- |
| Business Owner | `owner@luxurynails.example` | `BeautyCare123!` |
| Business Manager | `LN001_mai` | `BeautyCare123!` |
| Business Receptionist | `LN001_lan` | `BeautyCare123!` |
| Business Technician | `LN001_tuan` | `BeautyCare123!` |
| Business Accountant | `LN001_an` | `BeautyCare123!` |
| Customer | `owner@luxurynails.example` | `BeautyCare123!` |

Seed cố tình dùng cùng email cho Business Owner và Customer để xác nhận quy tắc **2 Account Tables**: `BusinessAccount` và `CustomerAccount` là 2 bảng riêng, email được phép trùng giữa hai bảng.

## Scope

This project currently includes the Next.js scaffold, identity database foundation,
custom credentials auth, bcrypt password hashing, JWT HttpOnly cookie sessions,
business/customer registration and login, logout/session revocation, protected
`/business` and `/client/account` routes, `GET /api/auth/me`, audit logging, lockout
tracking, and the Business App permission matrix.

OAuth, biometric login, QR password reset, permission toggle UI, booking/payment/service
domains, and production dashboards are intentionally out of scope until later prompts.
