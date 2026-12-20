import { Link } from 'react-router-dom';

const features = [
  { icon: 'shield', title: 'Təhlükəsiz bildirim', text: 'Zəiflik və insidentləri başlıq, kateqoriya, risk və təsvir ilə komandaya ötürün.' },
  { icon: 'activity', title: 'Risk panosu', text: 'Kritik tapıntılar, risk paylanması, son dəyişikliklər və zaman içində meyllər.' },
  { icon: 'check', title: 'Günlük yoxlama', text: 'Hesaba bağlı təhlükəsizlik siyahısı və tamamlanma vəziyyəti.' },
  { icon: 'users', title: 'Rol əsaslı idarəetmə', text: 'SOC analitiki və istifadəçi görünüşləri, server tərəfində yoxlanılan icazələr.' },
];

export default function LandingPage() {
  return <div className="landing">
    <header className="landing-nav flex items-center">
      <span className="auth-shield">VC</span>
      <strong>VulnCENTER</strong>
      <nav><Link to="/login">Daxil ol</Link><Link className="button button-primary button-small" to="/register">Qeydiyyatdan keç</Link></nav>
    </header>
    <main className="landing-main">
      <span className="auth-kicker">SECURITY OPERATIONS CENTER</span>
      <h1>Zəiflikləri təhlükəsiz bildirin, riskləri vaxtında idarə edin.</h1>
      <p>VulnCENTER — zəiflik tapan istifadəçilərlə SOC komandasını bir araya gətirən, real veritabanı üzərində işləyən təhlükəsizlik əməliyyatları paneli.</p>
      <div className="landing-actions flex flex-wrap gap-3"><Link className="button button-primary" to="/register">Hesab yarat</Link><Link className="button button-quiet" to="/login">Komandaya qayıt</Link></div>
      <div className="landing-features">{features.map(feature => <section className="panel landing-feature" key={feature.title}><h2>{feature.title}</h2><p>{feature.text}</p></section>)}</div>
      <section className="panel landing-about"><h2>Kimlər üçün?</h2><p>Təhlükəsizlik tədqiqatçıları, insidentə cavab verən SOC analitikləri və riskləri prioritetləşdirməsi gereken komanda rəhbərləri üçün.</p><p>Bildirim → araşdırma → həll → yenidən yoxlama iş axışını dəstəkləyir.</p></section>
    </main>
    <footer className="landing-footer">
      <span>© VulnCENTER</span>
      <span><Link to="/gizlilik">Gizlilik</Link><Link to="/kosullar">İstifadə şərtləri</Link><a href="mailto:camilazeynalli6@gmail.com">Dəstək</a></span>
    </footer>
  </div>;
}
