# VulnCENTER — Təhvil qeydi

## Layihə
Zəiflik və insident bildirimi, risk prioritetləşdirməsi və SOC iş axışı üçün veb panel.

Canlı: https://vulncenter.onrender.com/
Repository: https://github.com/camilazeynalli2005/vulnCenter

## Texnologiyalar
- Frontend: React 19, TypeScript, Vite, React Router, Redux Toolkit / RTK Query, Tailwind CSS
- Backend: Node.js, Express, TypeScript, PostgreSQL (Supabase), Zod
- Təhlükəsizlik: scrypt parol hash'i, JWT + httpOnly cookie, rol və hesabat səviyyəsində icazə, audit qeydi, isteyə bağlı TOTP MFA
- Deploy: Render.com — tək Web Service, frontend və API eyni origin-də

## Əsas funksiyalar
- Açılış səhifəsi, qeydiyyat, giriş, e-poçt təsdiqi, şifrə sıfırlama
- Panel: kritik tapıntılar, risk paylanması, aktivlik və MTTR, son hesabatlar, gündəlik checklist
- Hesabatlar: axtarış və filtrlər, risk və status, komanda/sorumlu/SLA, şərhlər, düzəltmə sübutu, yenidən yoxlama
- Admin: istifadəçi və komanda idarəetməsi, status/prioritet, toplu əməliyyat
- CSV/PDF ixracı, saxlanılmış görünümlər, audit qeydləri, realtime yeniləmə
- Profil: ad, baş harflər, e-posta, şifrə və avatar

## Çalıştırma
```bash
pnpm install
pnpm dev      # web :3000, API :3001
pnpm build
pnpm start
pnpm test
```

`.env` ilə bağlantı və admin hesabının SQL ilə yaradılması təlimatı `README.md` faylındadır.

## Qeyd
Admin giriş məlumatları bu sənəddə və GitHub-da saxlanılmır; müəllimə təhlükəsiz kanalla ayrıca ötürülür.

## Bilinən sınırlar
- TLS: Render ortamında sertifika zinciri doğrulanamadığı için `rejectUnauthorized: false` kullanılır; bağlantı TLS ile şifrelidir.
- Deploy: yalnız Render (Vercel ayrı frontend yok).
- Son tarih hatırlatması, ekip bazlı checklist ve dosya kanıtı yükleme bu sürümde yok.
- Canlı kontrol adımları `SMOKE.md` dosyasındadır.
