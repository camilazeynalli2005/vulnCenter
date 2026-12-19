import { useState, type FormEvent } from 'react';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForgotPasswordMutation, useGetMeQuery, useLoginMutation, useMfaVerifyMutation, useRegisterMutation } from './store';

function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as FetchBaseQueryError).data;
    if (data && typeof data === 'object' && 'error' in data) return String(data.error);
  }
  return 'Əməliyyat uğursuz oldu. Məlumatları yoxlayın.';
}

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const navigate = useNavigate();
  const { data, isLoading } = useGetMeQuery();
  const [login, { isLoading: loggingIn }] = useLoginMutation();
  const [register, { isLoading: registering }] = useRegisterMutation();
  const [forgot, { isLoading: sending }] = useForgotPasswordMutation();
  const [mfaVerify, { isLoading: verifying }] = useMfaVerifyMutation();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [challenge, setChallenge] = useState<string | null>(null);
  const [showForgot, setShowForgot] = useState(false);
  const busy = loggingIn || registering || verifying || sending;

  if (isLoading) return <div className="auth-screen"><div className="auth-loading">Yüklənir...</div></div>;
  if (data?.user && !challenge) return <Navigate to="/app" replace />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const name = String(form.get('name') ?? '').trim();
    const code = String(form.get('code') ?? '').trim();
    try {
      if (challenge) {
        await mfaVerify({ token: challenge, code }).unwrap();
        navigate('/app', { replace: true });
        return;
      }
      if (mode === 'login') {
        const result = await login({ email, password }).unwrap();
        if (result.mfaRequired && result.token) setChallenge(result.token);
        else navigate('/app', { replace: true });
      } else {
        await register({ name, email, password }).unwrap();
        navigate('/app', { replace: true });
      }
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const sendForgot = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      await forgot(String(form.get('email') ?? '').trim()).unwrap();
      setNotice('Şifrə sıfırlama linki e-poçt adresinə göndərildi.');
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return <div className="auth-screen">
    <div className="auth-card">
      <div className="auth-brand"><span className="auth-shield">VC</span><span><strong>VulnCENTER</strong><small>SECURITY OPERATIONS</small></span></div>
      <span className="auth-kicker">{challenge ? 'İKİ FAKTORLU DOĞRULAMA' : mode === 'login' ? 'TƏHLÜKƏSİZ GİRİŞ' : 'YENİ HESAB'}</span>
      <h1>{challenge ? 'Doğrulama kodu' : mode === 'login' ? 'Komandaya qayıdın' : 'Hesabınızı yaradın'}</h1>
      <p className="auth-description">{challenge
        ? 'Authenticator tətbiqindəki 6 rəqəmli kodu daxil edin.'
        : mode === 'login'
          ? 'Hesabatlarınızı və risk vəziyyətini görmək üçün giriş edin.'
          : 'İlk qeydiyyatdan keçən istifadəçi SOC analitiki (admin) olur.'}</p>

      {showForgot && !challenge ? <form onSubmit={event => void sendForgot(event)}>
        <label className="field-label" htmlFor="forgotEmail">E-poçt <span>*</span></label>
        <input className="text-input" id="forgotEmail" name="email" type="email" required placeholder="ad@cyberguard.local" />
        {notice && <div className="auth-notice" role="status">{notice}</div>}
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? 'Gözləyin...' : 'Link göndər'}</button>
        <p className="auth-switch"><button className="link-button" type="button" onClick={() => setShowForgot(false)}>Girişə qayıt</button></p>
      </form> : <form onSubmit={event => void submit(event)}>
        {challenge ? <>
          <label className="field-label" htmlFor="mfaCode">Doğrulama kodu <span>*</span></label>
          <input className="text-input" id="mfaCode" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" placeholder="000000" required autoFocus />
        </> : <>
          {mode === 'register' && <>
            <label className="field-label" htmlFor="authName">Ad və soyad <span>*</span></label>
            <input className="text-input" id="authName" name="name" autoComplete="name" maxLength={80} placeholder="Kamran Əliyev" required />
          </>}
          <label className="field-label" htmlFor="authEmail">E-poçt <span>*</span></label>
          <input className="text-input" id="authEmail" name="email" type="email" autoComplete="email" maxLength={120} placeholder="ad@cyberguard.local" required />
          <label className="field-label" htmlFor="authPassword">Şifrə <span>*</span></label>
          <input className="text-input" id="authPassword" name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' ? 12 : 1} placeholder="••••••••" required />
          {mode === 'register' && <div className="auth-hint">Ən az 12 simvol, böyük və kiçik hərf, rəqəm və xüsusi simvol.</div>}
        </>}
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>
          {busy ? 'Gözləyin...' : challenge ? 'Doğrula' : mode === 'login' ? 'Daxil ol' : 'Qeydiyyatdan keç'}
        </button>
        {mode === 'login' && !challenge && <p className="auth-switch"><button className="link-button" type="button" onClick={() => setShowForgot(true)}>Şifrəmi unutdum</button></p>}
      </form>}

      {!challenge && !showForgot && <p className="auth-switch">
        {mode === 'login' ? 'Hesabınız yoxdur? ' : 'Artıq hesabınız var? '}
        <Link to={mode === 'login' ? '/register' : '/login'}>{mode === 'login' ? 'Qeydiyyatdan keçin' : 'Daxil olun'}</Link>
      </p>}
      <div className="auth-note">Şifrəniz təhlükəsiz şəkildə (scrypt) saxlanılır. Bütün yazılar real veritabanında tutulur.</div>
    </div>
  </div>;
}
