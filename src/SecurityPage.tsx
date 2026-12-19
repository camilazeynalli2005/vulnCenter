import { useState, type FormEvent } from 'react';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { PageHeading } from './ui';
import { useGetMeQuery, useMfaDisableMutation, useMfaEnableMutation, useMfaSetupMutation } from './store';

function errorText(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as FetchBaseQueryError).data;
    if (data && typeof data === 'object' && 'error' in data) return String(data.error);
  }
  return 'Əməliyyat uğursuz oldu.';
}

export default function SecurityPage() {
  const { data } = useGetMeQuery();
  const [setup, { isLoading: preparing }] = useMfaSetupMutation();
  const [enable, { isLoading: enabling }] = useMfaEnableMutation();
  const [disable, { isLoading: disabling }] = useMfaDisableMutation();
  const [secret, setSecret] = useState<{ secret: string; qr: string } | null>(null);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const enabled = Boolean(data?.user.mfaEnabled);

  const startSetup = async () => {
    setError('');
    setMessage('');
    try {
      const result = await setup().unwrap();
      setSecret({ secret: result.secret, qr: result.qr });
    } catch (caught) { setError(errorText(caught)); }
  };

  const submit = async (event: FormEvent<HTMLFormElement>, action: 'enable' | 'disable') => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      if (action === 'enable') await enable(code).unwrap();
      else await disable(code).unwrap();
      setMessage(action === 'enable' ? 'İki faktorlu doğrulama aktivləşdirildi.' : 'İki faktorlu doğrulama bağlanıldı.');
      setSecret(null);
      setCode('');
    } catch (caught) { setError(errorText(caught)); }
  };

  return <>
    <PageHeading title="Hesab təhlükəsizliyi" description="Şifrənizi və iki faktorlu doğrulamanı buradan idarə edin." />
    <div className="settings-grid">
      <section className="panel settings-card">
        <h2 className="panel-title">İki faktorlu doğrulama (TOTP)</h2>
        <p className="panel-subtitle">İstəyə bağlıdır — authenticator tətbiqi ilə 6 rəqəmli kod.</p>
        <div className="settings-status"><span className={`status-badge ${enabled ? 'status-resolved' : ''}`}>{enabled ? 'Aktivdir' : 'Bağlıdır'}</span></div>
        {!secret && !enabled && <button className="button button-primary" type="button" onClick={() => void startSetup()} disabled={preparing}>{preparing ? 'Hazırlanır...' : 'Quruluma başla'}</button>}
        {secret && <form onSubmit={event => void submit(event, 'enable')} className="mfa-setup">
          <img src={secret.qr} alt="Authenticator QR kodu" className="mfa-qr" />
          <div className="mfa-secret">Açar: <code>{secret.secret}</code></div>
          <label className="field-label" htmlFor="enableCode">Tətbiqdəki kod <span>*</span></label>
          <input className="text-input" id="enableCode" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={event => setCode(event.currentTarget.value)} placeholder="000000" required />
          <button className="button button-primary" type="submit" disabled={enabling}>{enabling ? 'Yoxlanılır...' : 'Aktivləşdir'}</button>
        </form>}
        {enabled && <form onSubmit={event => void submit(event, 'disable')} className="mfa-setup">
          <label className="field-label" htmlFor="disableCode">Bağlamaq üçün kod <span>*</span></label>
          <input className="text-input" id="disableCode" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={event => setCode(event.currentTarget.value)} placeholder="000000" required />
          <button className="button button-quiet" type="submit" disabled={disabling}>{disabling ? 'Yoxlanılır...' : 'MFA-nı bağla'}</button>
        </form>}
        {message && <div className="auth-notice" role="status">{message}</div>}
        {error && <div className="auth-error" role="alert">{error}</div>}
      </section>
      <section className="panel settings-card">
        <h2 className="panel-title">Şifrə qaydaları</h2>
        <p className="panel-subtitle">Yeni şifrələr aşağıdakı tələblərə cavab verməlidir.</p>
        <ul className="rules-list">
          <li>Ən az 12 simvol</li>
          <li>Böyük və kiçik hərf</li>
          <li>Ən az bir rəqəm</li>
          <li>Ən az bir xüsusi simvol</li>
        </ul>
      </section>
    </div>
  </>;
}
