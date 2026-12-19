# CyberGuard Hub — Məhsul tələbləri (v2)

## İstifadəçi
- Qeydiyyat və giriş yapılabilir; oturum httpOnly çerezlerde tutulur.
- Zəiflik/insident hesabatı başlıq, kateqoriya, risk səviyyəsi və təsvir ilə yaradılır; veritabanına yazılır.
- İstifadəçi yalnız öz hesabatlarını görür və durumlarını izləyir.
- Təhlükəsizlik checklist-ləri hesaba bağlıdır; işarələr saklanır.
- Təqdimetmə zamanı parol, açar və fərdi məlumat paylaşmamaq xəbərdarlığı göstərilir.

## SOC analitiki / Admin
- İcmalda hesabat sayı, kritik hesabatlar, araşdırma/həll vəziyyəti, risk paylanması və son hesabatlar görünür.
- Bütün hesabatlar axtarıla, risk və statusa görə filtrlənə bilər.
- Statusu dəyişdirmək və kritik tapıntını prioritetləşdirmək mümkündür (yalnız sunucuda doğrulanan admin yetkisiyle).
- İstifadəçilər ekranından hesab aktivliyi dəyiştirilebilir; kendi hesabını devre dışı bırakamaz.

## Canlı güncelleme
- Yeni hesabat, status/prioritet değişikliği ve checklist işaretleri Supabase Realtime üzerinden sunucuya, sunucudan SSE ile arayüze iletilir.
- Servis rolü anahtarı tanımlı değilse uygulama çalışır, canlı güncelleme kapalı kalır.

## Texnoloji tələblər
- Frontend: React + TypeScript + Vite, React Router, Redux Toolkit / RTK Query.
- Backend: Node.js + Express + TypeScript, `pg`, `zod`, `jsonwebtoken`, `scrypt`.
- Veritabanı: Supabase Postgres (`public` schema), migration'lar `supabase/migrations/` altında.
- Deploy: Render.com tek Web Service (statik frontend + API), tüm sırlar env var.

## Çalıştırma
- `pnpm install`, `.env` doldurulur (şifreler kullanıcı tarafından eklenir), `pnpm dev`.
- Üretim: `pnpm build` + `pnpm start`; `pnpm test` testleri çalıştırır.
