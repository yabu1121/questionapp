import { useState, type FormEvent } from 'react';
import { api, describeError } from '../api';
import { useAuth } from '../auth';
import { ProfileForm } from '../ProfileForm';

export function MePage() {
  const { me, refresh } = useAuth();
  const [saved, setSaved] = useState(false);

  if (!me) return null;

  return (
    <section>
      <h1 className="page-title">マイページ</h1>

      <h2 className="section-title">プロフィール</h2>
      <ProfileForm
        initial={me}
        submitLabel="保存する"
        sendingLabel="保存しています"
        onSaved={async () => {
          await refresh();
          setSaved(true);
        }}
      />
      {saved && <p className="notice">保存しました。</p>}

      <h2 className="section-title">バックアップ</h2>
      {me.email ? (
        <p>
          <strong>{me.email}</strong> でバックアップ済みです。別の端末では、このメールアドレスでログインすると戻れます。
        </p>
      ) : (
        <BackupForm onDone={refresh} />
      )}
    </section>
  );
}

function BackupForm({ onDone }: { onDone: () => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await api.createEmailLogin(email, password);
      await onDone();
    } catch (err) {
      setError(describeError(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <p className="hint">
        今のアカウントは、このブラウザにだけ保存されています。端末を変えても続きから使いたい場合だけ、メールアドレスとパスワードを登録してください。
      </p>
      <label className="field">
        <span>メールアドレス</span>
        <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        <span>パスワード</span>
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <small>8文字以上</small>
      </label>
      {error && <p className="notice notice-error">{error}</p>}
      <button type="submit" className="button" disabled={sending}>
        {sending ? '登録しています' : 'バックアップを作る'}
      </button>
    </form>
  );
}
