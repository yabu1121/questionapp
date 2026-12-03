import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { ProfileForm } from '../ProfileForm';

export function StartPage() {
  const { me, refresh } = useAuth();
  const navigate = useNavigate();

  if (!me) return null;
  if (me.profile_completed) return <Navigate to="/" replace />;

  return (
    <section>
      <h1 className="page-title">はじめる</h1>
      <p className="lead">
        メールアドレスもパスワードも要りません。答えた人の年代や地域ごとの傾向を出すために、わかる範囲で教えてください。どれも「答えない」にできます。
      </p>
      <ProfileForm
        initial={me}
        submitLabel="はじめる"
        sendingLabel="保存しています"
        onSaved={async () => {
          await refresh();
          navigate('/');
        }}
      />
      <p className="hint">
        別の端末でつくったアカウントがある方は<Link to="/login">そちらに戻る</Link>
      </p>
    </section>
  );
}
