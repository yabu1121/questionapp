import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, describeError } from '../api';
import { useAuth } from '../auth';

export function LoginPage() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await api.login(email, password);
      await refresh();
      navigate('/');
    } catch (err) {
      setError(
        err instanceof ApiError && (err.status === 401 || err.status === 400)
          ? 'メールアドレスかパスワードが違います。'
          : describeError(err),
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1 className="page-title">アカウントに戻る</h1>
      <p className="lead">マイページでバックアップを作ったときの、メールアドレスとパスワードを入れてください。</p>
      <label className="field">
        <span>メールアドレス</span>
        <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        <span>パスワード</span>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      {error && <p className="notice notice-error">{error}</p>}
      <button type="submit" className="button" disabled={sending}>
        {sending ? '確かめています' : '戻る'}
      </button>
    </form>
  );
}
