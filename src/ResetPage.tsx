import { useState, type FormEvent } from 'react';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { Link, useSearchParams } from 'react-router-dom';
import PasswordInput from './PasswordInput';
import { useResetPasswordMutation } from './store';

export default function ResetPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [reset, { isLoading, isSuccess }] = useResetPasswordMutation();
  const [error, setError] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      await reset({ token, password: String(form.get('password') ?? '') }).unwrap();
    } catch (caught) {
      if (caught && typeof caught === 'object' && 'data' in caught) {
        const data = (caught as FetchBaseQueryError).data;
        if (data && typeof data === 'object' && 'error' in data) setError(String(data.error));
      } else setError('Şifrə yenilənmədi.');
    }
  };

  return <div className="auth-screen"><div className="auth-card">
    <div className="auth-brand"><span className="auth-shield">VC</span><span><strong>VulnCENTER</strong><small>SECURITY OPERATIONS</small></span></div>
    <span className="auth-kicker">ŞİFRƏ YENİLƏMƏ</span>
    <h1>Yeni şifrə təyin edin</h1>
    <p className="auth-description">Ən az 12 simvol, böyük və kiçik hərf, rəqəm və xüsusi simvol istifadə edin.</p>
    {isSuccess ? <>
      <div className="auth-notice">Şifrəniz yeniləndi. Yenidən giriş edə bilərsiniz.</div>
      <Link className="button button-primary auth-submit" to="/login">Daxil ol</Link>
    </> : <form onSubmit={event => void submit(event)}>
      <label className="field-label" htmlFor="newPassword">Yeni şifrə <span>*</span></label>
      <PasswordInput id="newPassword" name="password" minLength={12} required autoComplete="new-password" />
      {error && <div className="auth-error" role="alert">{error}</div>}
      <button className="button button-primary auth-submit" type="submit" disabled={isLoading || !token}>{isLoading ? 'Gözləyin...' : 'Şifrəni yenilə'}</button>
    </form>}
  </div></div>;
}
