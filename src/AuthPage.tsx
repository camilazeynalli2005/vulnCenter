import { useState, type FormEvent } from 'react';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useGetMeQuery, useLoginMutation, useRegisterMutation } from './store';

function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as FetchBaseQueryError).data;
    if (data && typeof data === 'object' && 'error' in data) return String(data.error);
  }
  return 'Əməliyyat başarısız oldu. Bilgileri kontrol edin.';
}

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const navigate = useNavigate();
  const { data, isLoading } = useGetMeQuery();
  const [login, { isLoading: loggingIn }] = useLoginMutation();
  const [register, { isLoading: registering }] = useRegisterMutation();
  const [error, setError] = useState('');
  const busy = loggingIn || registering;

  if (isLoading) return <div className="auth-screen"><div className="auth-loading">Yüklənir...</div></div>;
  if (data?.user) return <Navigate to="/" replace />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const name = String(form.get('name') ?? '').trim();
    try {
      if (mode === 'login') await login({ email, password }).unwrap();
      else await register({ name, email, password }).unwrap();
      navigate('/', { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return <div className="auth-screen">
    <div className="auth-card">
      <div className="auth-brand"><span className="auth-shield">CG</span><span><strong>CyberGuard</strong><small>HUB / SECURITY OPS</small></span></div>
      <span className="auth-kicker">{mode === 'login' ? 'TƏHLÜKƏSİZ GİRİŞ' : 'YENİ HESAB'}</span>
      <h1>{mode === 'login' ? 'Komandaya qayıdın' : 'Hesabınızı yaradın'}</h1>
      <p className="auth-description">{mode === 'login' ? 'Hesabatlarınızı və risk vəziyyətini görmək üçün giriş edin.' : 'İlk qeydiyyat edən istifadəçi SOC analitiki (admin) olur.'}</p>

      <form onSubmit={event => void submit(event)}>
        {mode === 'register' && <>
          <label className="field-label" htmlFor="authName">Ad və soyad <span>*</span></label>
          <input className="text-input" id="authName" name="name" autoComplete="name" maxLength={80} placeholder="Kamran Əliyev" required />
        </>}
        <label className="field-label" htmlFor="authEmail">E-poçt <span>*</span></label>
        <input className="text-input" id="authEmail" name="email" type="email" autoComplete="email" maxLength={120} placeholder="ad@cyberguard.local" required />
        <label className="field-label" htmlFor="authPassword">Şifre <span>*</span></label>
        <input className="text-input" id="authPassword" name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' ? 8 : 1} placeholder="••••••••" required />
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>
          {busy ? 'Gözləyin...' : mode === 'login' ? 'Giriş et' : 'Qeydiyyatdan keç'}
        </button>
      </form>

      <p className="auth-switch">
        {mode === 'login' ? 'Hesabınız yoxdur? ' : 'Artıq hesabınız var? '}
        <Link to={mode === 'login' ? '/register' : '/login'}>{mode === 'login' ? 'Qeydiyyatdan keçin' : 'Giriş edin'}</Link>
      </p>
      <div className="auth-note">Şifrəniz güvenli şəkildə (scrypt) saklanır. Demo məlumatı yoxdur — bütün yazılar gerçek veritabanındadır.</div>
    </div>
  </div>;
}
