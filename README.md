# VulnCENTER

Zəiflik bildirimi və SOC hesabat idarəetmə paneli — real backend ilə.

## Nə dəyişdi
- Demo/`localStorage` yoxdur. Bütün məlumatlar Supabase Postgres-də saxlanılır.
- Giriş/qeydiyyat var: şifrələr `scrypt` ilə hash'lanır, oturum `httpOnly` çerezində tutulur.
- E-poçt təsdiqi, şifrə sıfırlama və isteyə bağlı TOTP MFA var.
- Rol (admin / user) serverdən gəlir; demo rol düğmesi kaldırıldı.
- Açıq qeydiyyat heç vaxt admin yetkisi vermir; yeni hesablar **user** rolündə açılır. İlk admin Supabase SQL Editor ilə yaradılır (aşağıya bax).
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
`.env` faylı yaradıldı. Aşağıdakı sahələri sen doldurmalısan (dəyərləri mənə yazma):

1. `DATABASE_URL` — session pooler bağlantı ünvanı + veritabanı şifrəsi:
   https://supabase.com/dashboard/project/gdqyeoavueuskzsiwwei/database/settings
2. `SUPABASE_SERVICE_ROLE_KEY` — canlı yeniləmə üçün:
   https://supabase.com/dashboard/project/gdqyeoavueuskzsiwwei/settings/api-keys

`JWT_SECRET` artıq yaradıldı və fayldadır.

Digər tənzimlər (hamısı opsional):
- `APP_URL` — doğrulama və şifrə sıfırlama linkləri üçün (Render'da `https://vulncenter.onrender.com`).
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — e-poçt doğrulama və şifrə sıfırlama üçün; boş qalarsa bu axışlar pasif olur.
- `SLACK_WEBHOOK_URL`, `JIRA_*` — bildirim və entegrasiya üçün.

Boş `SUPABASE_SERVICE_ROLE_KEY` canlı yeniləməni və avatar yüklemesini bağlı saxlayar; qalan hər şey işləyir.

İstehsalda `NODE_ENV=production` olmalı; əks halda çerez `secure` olmur.

## İstehsal / Render

```bash
pnpm build
pnpm start
```

Tək Node prosesi həm hazır frontend'i (`dist/`), həm də API-ni sunur. `render.yaml` Render.com üçün hazırdır:
- Build: `pnpm install --frozen-lockfile && pnpm build`
- Start: `pnpm start`
- Sağlamlıq yoxlaması: `/api/ready` (DB sorğusu ilə); `/api/health` yalnız proses üçün.
- `DATABASE_URL`, `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_*`, `SLACK_WEBHOOK_URL`, `JIRA_*` mühit dəyişəni olaraq girilir.

## İlk admin hesabının yaradılması

Açıq qeydiyyat yalnız `user` yaradır. Admin yaratmaq üçün:

1. Şifrə hash'ini yerli terminaldə alın (şifrə ekranda görünməz):
```bash
read -rs -p "Admin şifrəsi: " PW; echo; node -e "const c=require('crypto');const s=c.randomBytes(16).toString('hex');const h=c.scryptSync(process.argv[1],s,64).toString('hex');console.log('scrypt:'+s+':'+h)" "$PW"; unset PW
```
2. Supabase SQL Editor-da çalıştırın:
```sql
insert into public.users (name, email, password_hash, role, initials, email_verified, active)
values ('Ad Soyad', 'admin@example.com', 'scrypt:...', 'admin', 'AS', true, true);
```
3. Həmin hesabla giriş edin. Admin məlumatlarını açıq repository-yə və ya hesabata yazmayın.

## Test

```bash
pnpm test
```

## Veritabanı

Migration'lar: `supabase/migrations/` altında — `users`, `reports`, `priorities`, `checks`, `email_tokens`, `audit_log`, `comments`, `status_history`, `saved_views`, `teams`. RLS açıqdır.

Bilinən istisna: `server/db.ts` içində `rejectUnauthorized: false` Render mühitində Supabase sertifikat zəncirinin doğrulanamaması səbəbindən qalır. Bağlantı TLS ilə şifrələnir; gələcəkdə CA sertifikatı env vasitəsilə pinlənərsə doğrulama açıla bilər.
