# CyberGuard Hub

Zəiflik bildirmə və SOC hesabat idarəetmə paneli — real backend ilə.

## Nə dəyişdi
- Artıq demo/`localStorage` yoxdur. Bütün məlumatlar Supabase Postgres-dədir.
- Giriş/qeydiyyat var: şifreler `scrypt` ilə hash'lenir, oturum `httpOnly` çerezlerde tutulur.
- Rol (admin / user) sunucudan gəlir; demo rol düğmesi kaldırıldı.
- İlk qeydiyyatdan keçen kişi **admin** olur; sonrakılar **user**.
- Dəyişikliklər Supabase Realtime → SSE üzərindən digər açıq ekranlara canlı gəlir.

## Yerel çalıştırma

```bash
pnpm install
pnpm dev
```

Arayüz: http://localhost:3000, API: http://localhost:3001 (Vite `/api` isteklerini otomatik yönlendirir).

### `.env` ayarları
`.env` dosyası oluşturuldu. İki alanı sen doldurmalısın (değerleri bana yazma):

1. `DATABASE_URL` — session pooler bağlantı adresi + veritabanı şifresi:
   https://supabase.com/dashboard/project/gdqyeoavueuskzsiwwei/database/settings
2. `SUPABASE_SERVICE_ROLE_KEY` — canlı güncelleme için:
   https://supabase.com/dashboard/project/gdqyeoavueuskzsiwwei/settings/api-keys

`JWT_SECRET` zaten üretildi ve dosyada. Boş bırakırsan canlı güncelleme kapalı kalır, uygulamanın geri kalanı çalışır.

## Üretim / Render

```bash
pnpm build
pnpm start
```

Tek Node süreci hem hazır frontend'i (`dist/`) hem de API'yi sunar. `render.yaml` Render.com için hazır:
- Build: `pnpm install --frozen-lockfile && pnpm build`
- Start: `pnpm start`
- Sağlık kontrolü: `/api/health`
- `DATABASE_URL`, `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` Render ortam değişkeni olarak girilir.

## Test

```bash
pnpm test
```

## Veritabanı

Migration: `supabase/migrations/20261219000001_cyberguard_schema.sql` — `users`, `reports`, `priorities`, `checks` tabloları, RLS açık. Mevcut veritabanına uygulandı.
