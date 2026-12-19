# VulnCENTER — Məhsul tələbləri (v3)

## İstifadəçi
- Qeydiyyat və giriş edə bilər; oturum httpOnly çerezində tutulur.
- E-poçt adresi SMTP tənzimləndikdə təsdiq tələb olunur; şifrə unudulduqda e-poçt ilə sıfırlanır.
- İsteyə bağlı TOTP MFA (authenticator tətbiqi) qurula bilər.
- Zəiflik/insident hesabatı başlıq, kateqoriya, risk səviyyəsi, təsvir, təsir edən sistem, CVE/CVSS və son tarix ilə yaradılır.
- İstifadəçi yalnız öz hesabatlarını görür və durumlarını izləyir; şərh əlavə edə bilər.
- Təhlükəsizlik checklist-ləri hesaba bağlıdır; işarələr saxlanılır.
- Təqdimetmə zamanı parol, açar və fərdi məlumat paylaşmamaq xəbərdarlığı göstərilir.

## SOC analitiki / Admin
- İcmalda hesabat sayı, kritik hesabatlar, araşdırma/həll vəziyyəti, risk paylanması, son hesabatlar, meyllər və orta müdaxilə vaxtı (MTTR) görünür.
- Bütün hesabatlar axtarıla, risk və statusa görə filtrlənə bilər; saxlanılmış görünümlər istifadə edilə bilər.
- Statusu dəyişdirmək, kritik tapıntını prioritetləşdirmək, hesabata məsul təyin etmək, düzeltmə sübutu yazmaq və yenidən yoxlamaq mümkündür.
- Komanda üzvlərinin hesab aktivliyi dəyişdirilə bilər; öz hesabını dayandırmaq olmaz.
- CSV və PDF ixracı, toplu status/prioritet əməliyyatı və audit qeydləri mövcuddur.

## Canlı yeniləmə və inteqrasiya
- Yeni hesabat, status/prioritet dəyişikliyi və checklist işarələri Supabase Realtime → SSE ilə arayüzə çatdırılır.
- Servis rolü açarı boşdursa uygulama işləyir, canlı yeniləmə bağlı qalır.
- Status dəyişikliyində e-poçt və Slack bildirimi göndərilir; hesabat yaradıldıqda Jira məsələsi açılabilir (tənzimlənməyə bağlı).

## Texnoloji tələblər
- Frontend: React + TypeScript + Vite, React Router, Redux Toolkit / RTK Query.
- Backend: Node.js + Express + TypeScript, `pg`, `zod`, `jsonwebtoken`, `scrypt`, `otplib`, `nodemailer`, `pdfkit`.
- Veritabanı: Supabase Postgres (`public` schema), migration'lar `supabase/migrations/` altında.
- Deploy: Render.com tək Web Service (statik frontend + API), bütün sırlar mühit dəyişəni.

## İşlətmə
- `pnpm install`, `.env` doldurulur (şifrələri istifadəçi özü əlavə edir), `pnpm dev`.
- İstehsal: `pnpm build` + `pnpm start`; `pnpm test` testləri işlədir.
