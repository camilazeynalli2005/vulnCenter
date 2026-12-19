# VulnCENTER

Zəiflik bildirimi və SOC hesabat idarəetmə paneli — real backend ilə.

## Nə dəyişdi
- Demo/`localStorage` yoxdur. Bütün məlumatlar Supabase Postgres-də saxlanılır.
- Giriş/qeydiyyat var: şifrələr `scrypt` ilə hash'lanır, oturum `httpOnly` çerezində tutulur.
- E-poçt təsdiqi, şifrə sıfırlama və isteyə bağlı TOTP MFA var.
- Rol (admin / user) serverdən gəlir; demo rol düğmesi kaldırıldı.
- İlk qeydiyyatdan keçən istifadəçi **admin** olur; sonrakılar **user**.
- Hesabatlarda varlıq, CVE/CVSS, son tarix, atama, şərh, düzəltmə sübutu və yenidən yoxlama var.
- Dəyişikliklər Supabase Realtime → SSE üzərindən digər açıq ekranlara canlı gəlir.
- CSV/PDF ixracı, saxlanılmış görünümlər, toplu əməliyyat və audit qeydləri var.

## Yerli işlətmə

```bash
pnpm install
pnpm dev
```

Arayüz: http://localhost:3000, API: http://localhost:3001 (Vite `/api` sorğularını yönləndirir).

### `.env` tənzimləri
`.env` faylı yaradıldı. İki sahəni sen doldurmalısan (dəyərləri mənə yazma):

1. `DATABASE_URL` — session pooler bağlantı ünvanı + veritabanı şifrəsi:
   https://supabase.com/dashboard/project/gdqyeoavueuskzsiwwei/database/settings
2. `SUPABASE_SERVICE_ROLE_KEY` — canlı yeniləmə üçün:
   https://supabase.com/dashboard/project/gdqyeoavueuskzsiwwei/settings/api-keys

`JWT_SECRET` artıq yaradıldı və fayldadır. E-poçt axışları üçün `SMTP_*` dəyərlərini doldur; boş qalarsa doğrulama pasif olur. Boş `SUPABASE_SERVICE_ROLE_KEY` canlı yeniləməni bağlı saxlayar, qalan hər şey işləyir.

## İstehsal / Render

```bash
pnpm build
pnpm start
```

Tək Node prosesi həm hazır frontend'i (`dist/`), həm də API-ni sunur. `render.yaml` Render.com üçün hazırdır:
- Build: `pnpm install --frozen-lockfile && pnpm build`
- Start: `pnpm start`
- Sağlamlıq yoxlaması: `/api/health`
- `DATABASE_URL`, `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_*`, `SLACK_WEBHOOK_URL`, `JIRA_*` mühit dəyişəni olaraq girilir.

## Test

```bash
pnpm test
```

## Veritabanı

Migration'lar: `supabase/migrations/` altında — `users`, `reports`, `priorities`, `checks`, `email_tokens`, `audit_log`, `comments`, `status_history`, `saved_views`. RLS açıqdır.
