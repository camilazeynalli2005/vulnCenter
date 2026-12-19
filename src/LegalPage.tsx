import { Link } from 'react-router-dom';

const support = 'camilazeynalli6@gmail.com';

export default function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const privacy = kind === 'privacy';
  return <div className="auth-screen"><div className="auth-card legal-card">
    <div className="auth-brand"><span className="auth-shield">VC</span><span><strong>VulnCENTER</strong><small>SECURITY OPERATIONS</small></span></div>
    <span className="auth-kicker">{privacy ? 'GİZLİLİK BƏYANATI' : 'İSTİFADƏ ŞƏRTLƏRİ'}</span>
    <h1>{privacy ? 'Gizlilik bəyanatı' : 'İstifadə şərtləri'}</h1>

    {privacy ? <>
      <section className="legal-section"><h2>Toplanan məlumatlar</h2><p>Ad, e-poçt adresi, şifrənin scrypt ilə alınmış hash'i, rol və hesab vəziyyəti. Hesabatlarınıza başlıq, kateqoriya, risk, təsvir, təsir edən sistem, CVE/CVSS, son tarix, şərhlər və düzəltmə qeydləri daxildir.</p></section>
      <section className="legal-section"><h2>Saxlama və müddət</h2><p>Məlumatlar Supabase Postgres veritabanında, Render üzərində işləyən tək server vasitəsilə saxlanılır. Hesabınız silinənə qədər məlumatlar saxlanılır; audit qeydləri və status tarixçəsi hesabatla əlaqəli olaraq qalır. Yedəkləmə və saxlama müddəti hosting tənzimlərinə tabedir.</p></section>
      <section className="legal-section"><h2>Üçüncü tərəflər</h2><p>Supabase (veritabanı və realtime), Render (hosting), SMTP provayderi (e-poçt təsdiqi və şifrə sıfırlama), Slack və Jira (isteğe bağlı bildirim və inteqrasiya). Bu xidmətlər yalnız tənzimləndiyi hallarda istifadə olunur.</p></section>
      <section className="legal-section"><h2>Silinmə və düzəltmə</h2><p>Hesab və hesabat məlumatlarınızın silinməsi üçün <a href={`mailto:${support}`}>{support}</a> adresinə yazın. Təhlükəsizlik qeydləri qanuni tələblər çərçivəsində saxlanıla bilər.</p></section>
      <section className="legal-section"><h2>Təhlükəsizlik</h2><p>Şifrələr açıq saxlanılmır, oturum çerezləri httpOnly və SameSite ilə qurulur, icazələr server tərəfində yoxlanılır, giriş və dəyişikliklər audit qeydinə yazılır.</p></section>
    </> : <>
      <section className="legal-section"><h2>Məqsəd</h2><p>VulnCENTER zəiflik və insident bildirimi, risk prioritetləşdirməsi və SOC iş axışı üçün nəzərdə tutulub.</p></section>
      <section className="legal-section"><h2>İstifadəçi öhdəlikləri</h2><ul className="rules-list"><li>Yalnız özünüzün və ya səlahiyyətli olduğunuz sistemlərin hesabatını paylaşın.</li><li>Şifrə, açar və şəxsi məlumatları hesabatlara əlavə etməyin.</li><li>İcazəsiz sistemlərə giriş cəhdi və yanlış hesabat qadağandır.</li></ul></section>
      <section className="legal-section"><h2>Məsuliyyət</h2><p>Xidmət "olduğu kimi" təqdim olunur. İstifadəçi hesabat məlumatlarının düzgünlüyündən məsuldur.</p></section>
      <section className="legal-section"><h2>Əlaqə</h2><p>Suallar və dəstək üçün: <a href={`mailto:${support}`}>{support}</a></p></section>
    </>}

    <Link className="button button-primary auth-submit" to="/">Ana səhifəyə keç</Link>
  </div></div>;
}
