import { Link, useSearchParams } from 'react-router-dom';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { useVerifyEmailQuery } from './store';

export default function VerifyPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const { isLoading, isSuccess, isError, error } = useVerifyEmailQuery(token, { skip: !token });

  const message = isError && error && 'data' in error
    ? String((error as FetchBaseQueryError).data && typeof (error as FetchBaseQueryError).data === 'object'
      ? ((error as FetchBaseQueryError).data as { error?: string }).error ?? ''
      : '')
    : '';

  return <div className="auth-screen"><div className="auth-card">
    <div className="auth-brand"><span className="auth-shield">VC</span><span><strong>VulnCENTER</strong><small>SECURITY OPERATIONS</small></span></div>
    <span className="auth-kicker">E-POÇT TƏSDİQİ</span>
    <h1>{isLoading ? 'Təsdiqlənir...' : isSuccess ? 'E-poçt təsdiqləndi' : isError ? 'Təsdiq uğursuz' : 'Token tapılmadı'}</h1>
    <p className="auth-description">{isLoading
      ? 'E-poçt adresiniz yoxlanılır.'
      : isSuccess
        ? 'Artıq sistemə daxil ola bilərsiniz.'
        : message || 'Link etibarsız və ya müddəti keçib.'}</p>
    <Link className="button button-primary auth-submit" to="/login">Giriş ekranına keç</Link>
  </div></div>;
}
