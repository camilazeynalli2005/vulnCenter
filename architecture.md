# CyberGuard Hub — Arxitektura və dizayn

## Məhsul mahiyyəti
CyberGuard Hub sistem və layihələrində zəiflik tapan istifadəçiləri həmin tapıntıları təhlükəsiz bildirməyə, SOC analitiklərini isə hesabatları prioritetləşdirib izləməyə birləşdirən təhlükəsizlik əməliyyatları panelidir. Xarakteri: ayıq, etibarlı, aydın.

## Dizayn istiqaməti
- **Hərəkət:** premium SOC idarəetmə konsolu — yüksək siqnal-səs nisbəti, sıx, amma nəfəs alan məlumat görünüşü.
- **Rəng fəlsəfəsi:** dərin dəniz mavisi və soyuq kömür fonu; qırmızı yalnız kritik risk və əsas əməliyyat üçün; yaşıl/cyan sağlamlıq və canlı vəziyyət üçün.
- **Maket:** solda daimi naviqasiya, yuxarıda kontekst və rol, mərkəzdə statistik baxış, aşağıda son tapıntılar və checklist. Kiçik ekranda menyu paneli üzərinə çıxır.
- **Qarşılıqlı əlaqə:** hesabat göndərmə modalı, canlı axtarış və status/risk filtrləri, prioritet keçidi, giriş/qeydiyyat, çıxış.
- **Animasiya:** qısa 160–220 ms opacity/translate keçidləri; davamlı parıltı yoxdur.

## Texniki quruluş (v2 — real backend)

```
Tarayıcı (React 19 + Vite)
   └─ RTK Query → /api
        └─ Express + TypeScript
             ├─ /auth  : qeydiyyat, giriş, çıxış, refresh, mən
             ├─ /bootstrap, /reports, /checks, /users
             ├─ /stream: Realtime hadisələri (SSE)
             └─ pg → Supabase Postgres (public schema)
Render.com → tək Web Service: dist/ + /api
```

### Frontend
- `src/main.tsx`: React root, Redux Provider, BrowserRouter.
- `src/App.tsx`: bütün ekranlar və marşrutlar. Rol artıq demo dəyişdiricisi deyil — serverdən (`/auth/me`) gəlir.
- `src/AuthPage.tsx`: giriş və qeydiyyat ekranları.
- `src/store.ts`: `fetchBaseQuery` üzərində RTK Query API; access token bitdikdə refresh cookie'si ilə təkrar cəhd.
- `src/data.ts`: tiplər və checklist qrupları. Artıq `localStorage` yoxdur.
- `src/index.css`: dark SOC dizaynı, responsive kırılımlar, auth ekranı.

### Backend
- `server/index.ts`: DB yoxlaması, realtime başladılması, HTTP server.
- `server/app.ts`: Express tətbiqi, çerez oxuma, SPA static serving, xəta işləyicisi.
- `server/auth.ts`: `scrypt` ilə şifre hash'i, JWT imzalama/doğrulama, `httpOnly` + `SameSite=Lax` çerez poet.
- `server/middleware.ts`: `requireAuth`, `requireAdmin` — yetkilendirme sunucuda yapılır.
- `server/routes/*`: auth, bootstrap, reports, checks, users.
- `server/realtime.ts`: Supabase `postgres_changes` aboneliyi → SSE (`/api/stream`) → RTK Query tag invalidasiyası.
- `server/validate.ts` / `server/http.ts`: zod input doğrulaması, hata sınıfı, rate limiting.

### Veritabanı
Bağlı Supabase projesi boş olduğu için CyberGuard cədvəlləri standart `public` schema'sındadır: `users`, `reports`, `priorities`, `checks`. RLS açıqdır; uygulama doğrudan Postgres bağlantısı ilə çalışır və yetkisini sunucuda kontrol eder. Migration: `supabase/migrations/20261219000001_cyberguard_schema.sql`.

İlk qeydiyyatdan keçən istifadəçi `admin` rolü alır; sonrakılar `user`.

### Təhlükəsizlik
- Şifreler düz metinde saklanmaz (`scrypt` + random salt).
- JWT access (15 dk) və refresh (30 gün) yalnızca `httpOnly` çerezde; JS tarafından okunamaz.
- Rol kontrolü sunucuda; admin endpoint'leri `requireAdmin` ile korunur.
- Tüm girdiler zod ile doğrulanır; auth endpoint'lerinde rate limit var.
- SQL parametrik olarak yazılır; RLS ikinci savunma katmanıdır.
- `.env` git tarafından yok sayılır; sırlar sohbete yazılmaz.

### İşletme
```bash
pnpm install
# .env dosyasına DATABASE_URL (session pooler + şifre) ve SUPABASE_SERVICE_ROLE_KEY eklenir
pnpm dev        # web :3000, api :3001 (Vite /api proxy)
pnpm build      # tsc + vite build + esbuild server
pnpm start      # üretim: tek süreç hem dist/ hem /api
pnpm test
```

Deploy: `render.yaml` — tek Render Web Service, `healthCheckPath: /api/health`.
