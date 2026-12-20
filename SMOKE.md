# VulnCENTER — təhvil öncesi yoxlama

Canlı: https://vulncenter.onrender.com/

## 1. Ümumi
- [ ] `/` açılış sayfası açılır, alt çizgi yok, buton hover'ları çalışıyor.
- [ ] `/api/health` → `{"ok":true,...}`.
- [ ] `/api/ready` → `{"ready":true}`.

## 2. Hesap akışı
- [ ] `/register` ile yeni hesap açılır (rol `user`).
- [ ] E-posta SMTP ayarlıysa doğrulama linki gelir; `/verify` çalışır.
- [ ] `/login` giriş yapılır; panel açılır.
- [ ] Şifrə unuttum → mail → `/reset` ile şifrə yenilenir (SMTP ayarlıysa).
- [ ] MFA açık hesapta girişte 6 haneli kod istenir; kapalı hesapta istenmez.

## 3. Hesabat akışı
- [ ] Yeni hesabat oluşturulur (başlık, kategori, risk, təsvir, varlıq, CVE/CVSS, son tarix, komanda).
- [ ] Listede arama, risk/status/komanda filtreleri çalışır.
- [ ] Hesabat detayında şerh yazılır; başka kullanıcının hesabatına icazesiz giriş 403 döner.
- [ ] Admin status/prioritet değiştirir, yeniden yoxlama yapar.
- [ ] CSV ve PDF indirilir (filtreler uygulanır).
- [ ] Panelde aktivite ve MTTR gerçek değerleri gösterir.

## 4. Admin
- [ ] `/app/users` açılır; kullanıcı aktif/pasif, komanda ataması çalışır.
- [ ] Yeni komanda oluşturulur ve silinir.
- [ ] Toplu status/prioritet işlemi çalışır.
- [ ] `/app/audit` kayıtları görünür.

## 5. Profil
- [ ] `/app/profile` açılır; ad/baş harfler güncellenir.
- [ ] E-posta değişikliği MFA kodu (veya MFA yoksa şifrə) ile onaylanır.
- [ ] Şifrə değişikliği sonrası diğer cihazlarda yeniden giriş gerekir.
- [ ] Avatar yüklenir (PNG/JPEG/WebP, ≤2 MB). İlk yüklemede `avatars` bucket'ı oluşur.
- [ ] MFA kurulum QR'ı profilde görünür, açma/kapatma çalışır.

## 6. Çıkış ve mobil
- [ ] Çıxış sonrası sayfa yenilenmeden giriş ekranına geçer; refresh token geçersizdir.
- [ ] Mobil ekranda menü açılır, kartlar tek sütuna yığılır.

## 7. Render paneli (sırları paylaşma)
- [ ] `NODE_ENV=production`
- [ ] `APP_URL=https://vulncenter.onrender.com`
- [ ] `DATABASE_URL`, `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` tanımlı
- [ ] `SMTP_*` (e-posta akışları için)
- [ ] `SLACK_WEBHOOK_URL`, `JIRA_*` (kullanılıyorsa)
- [ ] Deploy edilen commit GitHub `main` ile aynı.

## 8. Teslim
- [ ] Admin giriş bilgileri müəllimə güvenli kanalla iletildi (GitHub/README/SMOKE'a yazılmadı).
- [ ] Yeni teslim tarihi müəllimden alındı.
