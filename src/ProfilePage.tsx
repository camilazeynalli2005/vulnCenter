import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import PasswordInput from './PasswordInput';
import SecurityPanel from './SecurityPanel';
import { PageHeading } from './ui';
import { useChangeEmailMutation, useChangePasswordMutation, useGetProfileQuery, useUpdateProfileMutation, useUploadAvatarMutation } from './store';

function errorText(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as FetchBaseQueryError).data;
    if (data && typeof data === 'object' && 'error' in data) return String(data.error);
  }
  return 'Əməliyyat uğursuz oldu.';
}

export default function ProfilePage() {
  const { data, isLoading } = useGetProfileQuery();
  const [updateProfile] = useUpdateProfileMutation();
  const [changeEmail] = useChangeEmailMutation();
  const [changePassword] = useChangePasswordMutation();
  const [uploadAvatar] = useUploadAvatarMutation();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [initials, setInitials] = useState('');
  const [email, setEmail] = useState('');
  const [emailConfirmation, setEmailConfirmation] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  if (isLoading) return <div className="loading-screen">Yüklənir...</div>;
  const profile = data?.profile;
  if (!profile) return <div className="loading-screen">Profil tapılmadı.</div>;

  const report = async (action: () => Promise<unknown>, okMessage: string) => {
    setError('');
    setNotice('');
    try { await action(); setNotice(okMessage); }
    catch (caught) { setError(errorText(caught)); }
  };

  const saveBasics = (event: FormEvent) => {
    event.preventDefault();
    void report(async () => {
      await updateProfile({ name: name || profile.name, initials: initials || profile.initials }).unwrap();
    }, 'Ad və baş hərflər yeniləndi.');
  };

  const saveEmail = (event: FormEvent) => {
    event.preventDefault();
    void report(async () => {
      await changeEmail({ email, confirmation: emailConfirmation }).unwrap();
      setEmailConfirmation('');
    }, profile.mfa_enabled ? 'E-poçt MFA ilə təsdiqləndi.' : 'E-poçt şifrə ilə təsdiqləndi.');
  };

  const savePassword = (event: FormEvent) => {
    event.preventDefault();
    void report(async () => {
      await changePassword({ currentPassword, newPassword }).unwrap();
      setCurrentPassword('');
      setNewPassword('');
    }, 'Şifrə dəyişdirildi; digər cihazlarda yenidən giriş edin.');
  };

  const pickAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setError('Şəkil 2 MB-dan böyük ola bilməz.'); return; }
    const reader = new FileReader();
    reader.onload = () => void report(async () => {
      await uploadAvatar(String(reader.result)).unwrap();
    }, 'Avatar yeniləndi.');
    reader.readAsDataURL(file);
  };

  return <>
    <PageHeading title="Profilim" description="Şəxsi məlumatlarınızı və hesab təhlükəsizliyinizi buradan idarə edin." />
    <div className="profile-grid">
      <section className="panel profile-card">
        <div className="profile-identity">
          {profile.avatar_url ? <img className="profile-avatar" src={profile.avatar_url} alt="Profil şəkli" /> : <span className="profile-avatar fallback">{profile.initials}</span>}
          <div><h2>{profile.name}</h2><p>{profile.email}</p></div>
        </div>
        <div className="profile-facts">
          <span>Rol: <strong>{profile.role === 'admin' ? 'SOC analitiki' : 'İstifadəçi'}</strong></span>
          <span>Komanda: <strong>{profile.team_name || 'Təyin edilməyib'}</strong></span>
          <span>Vəziyyət: <strong>{profile.active ? 'Aktiv' : 'Dayandırılıb'}</strong></span>
          <span>Qeydiyyat: <strong>{new Date(profile.created_at).toLocaleDateString('az-AZ')}</strong></span>
          <span>E-poçt: <strong>{profile.email_verified ? 'Təsdiqlənib' : 'Təsdiqlənməyib'}</strong></span>
          <span>MFA: <strong>{profile.mfa_enabled ? 'Aktivdir' : 'Bağlıdır'}</strong></span>
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pickAvatar} />
        <button className="button button-quiet" type="button" onClick={() => fileRef.current?.click()}>Şəkil yüklə</button>
      </section>

      <div className="profile-forms">
        <section className="panel settings-card"><h2 className="panel-title">Əsas məlumatlar</h2>
          <form onSubmit={saveBasics}>
            <label className="field-label" htmlFor="profileName">Ad və soyad</label>
            <input className="text-input" id="profileName" defaultValue={profile.name} onChange={event => setName(event.currentTarget.value)} maxLength={80} />
            <label className="field-label" htmlFor="profileInitials">Baş hərflər</label>
            <input className="text-input" id="profileInitials" defaultValue={profile.initials} onChange={event => setInitials(event.currentTarget.value)} maxLength={2} />
            <button className="button button-primary" type="submit">Saxla</button>
          </form>
        </section>

        <section className="panel settings-card"><h2 className="panel-title">E-poçt dəyişikliyi</h2><p className="panel-subtitle">{profile.mfa_enabled ? 'MFA doğrulama kodu ilə təsdiq olunur.' : 'Mevcut şifrəniz ilə təsdiq olunur.'}</p>
          <form onSubmit={saveEmail}>
            <label className="field-label" htmlFor="profileEmail">Yeni e-poçt</label>
            <input className="text-input" id="profileEmail" type="email" value={email} onChange={event => setEmail(event.currentTarget.value)} placeholder={profile.email} required />
            <label className="field-label" htmlFor="emailConfirmation">{profile.mfa_enabled ? 'MFA kodu' : 'Mevcut şifrə'}</label>
            {profile.mfa_enabled
              ? <input className="text-input" id="emailConfirmation" type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={emailConfirmation} onChange={event => setEmailConfirmation(event.currentTarget.value)} required />
              : <PasswordInput id="emailConfirmation" value={emailConfirmation} onChange={event => setEmailConfirmation(event.currentTarget.value)} required />}
            <button className="button button-quiet" type="submit">E-poçtu dəyiş</button>
          </form>
        </section>

        <section className="panel settings-card"><h2 className="panel-title">Şifrə dəyişikliyi</h2>
          <form onSubmit={savePassword}>
            <label className="field-label" htmlFor="currentPassword">Mevcut şifrə</label>
            <PasswordInput id="currentPassword" value={currentPassword} onChange={event => setCurrentPassword(event.currentTarget.value)} required />
            <label className="field-label" htmlFor="newPassword">Yeni şifrə</label>
            <PasswordInput id="newPassword" minLength={12} value={newPassword} onChange={event => setNewPassword(event.currentTarget.value)} required />
            <div className="auth-hint">Ən az 12 simvol, böyük və kiçik hərf, rəqəm və xüsusi simvol.</div>
            <button className="button button-quiet" type="submit">Şifrəni dəyiş</button>
          </form>
        </section>
        <SecurityPanel />
      </div>
    </div>
    {notice && <div className="auth-notice" role="status">{notice}</div>}
    {error && <div className="auth-error" role="alert">{error}</div>}
  </>;
}
