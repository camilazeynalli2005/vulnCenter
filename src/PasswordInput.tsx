import { useState, type InputHTMLAttributes } from 'react';

export default function PasswordInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return <div className="password-wrap">
    <input {...props} type={visible ? 'text' : 'password'} className={`text-input password-input ${className}`} />
    <button className="password-toggle" type="button" aria-label={visible ? 'Şifrəni gizlət' : 'Şifrəni göstər'} onClick={() => setVisible(value => !value)}>
      {visible ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.6 10.6 0 0 1 12 5c5 0 9 4.5 9 7 0 1.1-.7 2.4-1.8 3.6M6.2 6.3C4 7.8 3 9.7 3 12c0 2.5 4 7 9 7 1.5 0 2.9-.4 4.1-1" /></svg>
        : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>}
    </button>
  </div>;
}
