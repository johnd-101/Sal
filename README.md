# Budget CRUD
Stack: Next.js 16.3.4, React 19.2.8, TypeScript 5, Tailwind v4, Prisma 6.19.3, pg 8.23.0, @prisma/adapter-pg 7.10.0, Supabase JS 2.115.0

## Setup (F:\\solv\\budget)
1. Copy .env.example to BOTH .env and .env.local and fill in your Supabase DATABASE_URL (6543, ?pgbouncer=true) and DIRECT_URL (5432)
2. npm install
3. npx prisma db push
4. npm run dev  -> http://localhost:3000

## Vercel
Add DATABASE_URL + DIRECT_URL in Project Settings > Environment Variables. Build command is already `prisma generate && next build`.
