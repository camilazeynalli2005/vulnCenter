import { Link } from 'react-router-dom';

export default function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const privacy = kind === 'privacy';
  return <div className="auth-screen"><div className="auth-card legal-card">
    <div className="auth-brand"><span className="auth-shield">VC</span><span><strong>VulnCENTER</strong><small>SECURITY OPERATIONS</small></span></div>
    <span className="auth-kicker">{privacy ? 'GİZLİLİK BƏYANATI' : 'İSTİFADƏ ŞƏRTLƏRİ'}</span>
    <h1>{privacy ? 'Gizlilik' : 'İstifadə şərtləri'}</h1>
    {privacy ? <>
      <p className="auth-description">VulnCENTER hesabatları, prioritetləri və kontrol siyahısı vəziyyətlərini sizin istifadə etdiyiniz veritabanında saxlayır.</p>
      <ul className="rules-list">
        <li>Şifrələr scrypt ilə hash'lanır, açıq şəkildə saxlanılmır.</li>
        <li>Oturum çerezləri httpOnly və SameSite olaraq qurulur.</li>
        <li>Hesabatlara yalnız daxil olmuş və icazəsi olan istifadəçilər baxa bilər.</li>
        <li>Demo və ya nümunə şəxsi məlumat daxil etməyin.</li>
      </ul>
    </> : <>
      <p className="auth-description">Bu panel zəiflik bildirimi və insident idarəetməsi üçün nəzərdə tutulub.</p>
      <ul className="rules-list">
        <li>Yalnız özünüzün və ya səlahiyyətli olduğunuz sistemlərin hesabatını paylaşın.</li>
        <li>Şifrə, açar və şəxsi məlumatları hesabatlara əlavə etməyin.</li>
        <li>İcazəsiz sistemlərə giriş cəhdi qadağandır.</li>
      </ul>
    </>}
    <Link className="button button-primary auth-submit" to="/">Ana səhifəyə keç</Link>
  </div></div>;
}
