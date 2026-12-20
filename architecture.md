# VulnCENTER — Arxitektura və dizayn

## Məhsul mahiyyəti
VulnCENTER sistem və layihələrində zəiflik tapan istifadəçiləri həmin tapıntıları təhlükəsiz bildirməyə, SOC analitiklərini isə hesabatları prioritetləşdirib izləməyə birləşdirən təhlükəsizlik əməliyyatları panelidir. Xarakteri: ayıq, etibarlı, aydın.

## Dizayn istiqaməti
- **Hərəkət:** premium SOC idarəetmə konsolu — yüksək siqnal-səs nisbəti, sıx, amma nəfəs alan məlumat görünüşü.
- **Rəng fəlsəfəsi:** dərin dəniz mavisi və soyuq kömür fonu; qırmızı yalnız kritik risk və əsas əməliyyat üçün; yaşıl/cyan sağlamlıq və canlı vəziyyət üçün.
- **Maket:** solda daimi naviqasiya, yuxarıda kontekst və rol, mərkəzdə statistik baxış, aşağıda son tapıntılar və checklist. Kiçik ekranda menyu paneli üzərinə çıxır.
- **Qarşılıqlı əlaqə:** hesabat göndərmə modalı, canlı axtarış və status/risk filtrləri, prioritet keçidi, giriş/qeydiyyat, çıxış, MFA qurulumu.

## Texniki quruluş (v3)

```
Tarayıcı (React 19 + Vite)
   └─ RTK Query → /api
        └─ Express + TypeScript
             ├─ /auth  : qeydiyyat, giriş, çıxış, refresh, e-poçt təsdiqi,
             │           şifrə sıfırlama, isteyə bağlı TOTP MFA
             ├─ /bootstrap, /reports, /checks, /users, /teams, /profile, /stats, /reporting
             ├─ /stream: Realtime hadisələri (SSE)
             └─ pg → Supabase Postgres (public schema)
Render.com → tək Web Service: dist/ + /api
```

### Frontend
- `src/main.tsx`: React root, Redux Provider, BrowserRouter.
- `src/App.tsx`: bütün ekranlar və marşrutlar. Rol serverdən (`/auth/me`) gəlir.
- `src/LandingPage.tsx`: ictimai tanıtım səhifəsi (`/`).
- `src/AuthPage.tsx`, `VerifyPage.tsx`, `ResetPage.tsx`: giriş, qeydiyyat, təsdiq və şifrə yeniləmə.
- `src/ProfilePage.tsx`: profil məlumatları, avatar, MFA qurulumu və şifrə dəyişikliyi (`SecurityPanel`).
- `src/ChecklistPanel.tsx`: gündəlik təhlükəsizlik siyahısı (`/app/checklist` və panel içində).
- `src/AuditPage.tsx`: audit qeydləri.
- `src/store.ts`: `fetchBaseQuery` üzərində RTK Query API; access token bitdikdə refresh cookie'si ilə təkrar cəhd.
- `src/data.ts`: tiplər və checklist qrupları. `localStorage` yoxdur.
- `src/ui.tsx`: ümumi `PageHeading`.

### Backend
- `server/index.ts`: DB yoxlaması, realtime başladılması, HTTP server.
- `server/app.ts`: Express tətbiqi, çerez oxuma, SPA static serving, xəta işləyicisi.
- `server/auth.ts`: `scrypt` ilə şifrə hash'i, JWT, `httpOnly` + `SameSite=Lax` çerez.
- `server/middleware.ts`: `requireAuth`, `requireAdmin` — icazə serverdə yoxlanılır.
- `server/mail.ts`, `server/notify.ts`, `server/mfa.ts`: e-poçt, Slack/Jira bildirimləri, TOTP.
- `server/audit.ts`: audit qeydi.
- `server/routes/*`: auth, bootstrap, reports, checks, users, stats, reporting.
- `server/realtime.ts`: Supabase `postgres_changes` aboneliyi → SSE.

### Veritabanı
Cədvəllər `public` schema'sındadır: `users`, `reports`, `priorities`, `checks`, `email_tokens`, `audit_log`, `comments`, `status_history`, `saved_views`, `teams`. RLS açıqdır; uygulama doğrudan Postgres bağlantısı ilə çalışır və icazəni serverdə kontrol edir. Migration'lar `supabase/migrations/` altında.

Açıq qeydiyyat həmişə `user` rolü yaradır. Admin hesabı Supabase SQL Editor vasitəsilə `role = 'admin'` və scrypt hash'i ilə yaradılır.

### Təhlükəsizlik
- Şifrələr düz mətn saxlanılmır (`scrypt` + random salt), 12 simvol və mürəkkəblik qaydası var.
- JWT access (15 dk) və refresh (30 gün) yalnız `httpOnly` çerezindədir.
- Rol və icazə server tərəfində yoxlanılır; admin endpoint'leri qorunur.
- E-poçt təsdiqi, şifrə sıfırlama token-ləri, isteyə bağlı TOTP MFA.
- Girdilər zod ilə doğrulanır; auth endpoint'lerində rate limit var.
- `.env` git tərəfindən göz ardı edilir; sırlar sohbete yazılmır.
- Bilinən istisna: Render mühitində Supabase sertifikat zənciri doğrulanamadığı üçün `rejectUnauthorized: false` istifadə olunur; TLS şifrələməsi qalır, CA pinleme gələcək iş olaraq qeyd edilir.

### İşlətmə
```bash
pnpm install
# .env: DATABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SMTP_*, JIRA_* dəyərləri
pnpm dev        # web :3000, api :3001 (Vite /api proxy)
pnpm build      # tsc + vite build + esbuild server
pnpm start      # istehsal: tək proses həm dist/ həm /api
pnpm test
```

Deploy: `render.yaml` — tək Render Web Service, `healthCheckPath: /api/ready` (DB yoxlaması). `/api/health` yalnız prosesin sağlamlığını göstərir.

Qeyd: Vercel ayrı frontend deploy'u yoxdur (tək Render qəbul edildi). Son tarix və admin giriş məlumatları təhvil prosesində ayrıca razılaşdırılır.
