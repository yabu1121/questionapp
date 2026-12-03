import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, describeError, type Language, type QuestionType, type ResultVisibility } from '../api';
import { useAuth } from '../auth';

function weekLater(): string {
  const d = new Date(Date.now() + 7 * 24 * 3_600_000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function CreatePage() {
  const { me, loading } = useAuth();
  const navigate = useNavigate();
  const [languages, setLanguages] = useState<Language[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [choices, setChoices] = useState(['', '']);
  const [type, setType] = useState<QuestionType>('single_choice');
  const [maxChoices, setMaxChoices] = useState(2);
  const [visibility, setVisibility] = useState<ResultVisibility>('after_vote');
  const [deadline, setDeadline] = useState(weekLater);
  const [language, setLanguage] = useState('ja');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.languages().then(setLanguages).catch(() => setLanguages([]));
  }, []);

  if (loading) return <p className="empty">読み込んでいます</p>;
  if (!me)
    return (
      <p className="notice">
        質問をつくるには<Link to="/login">ログイン</Link>してください。
      </p>
    );

  const filled = choices.map((c) => c.trim()).filter(Boolean);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      const res = await api.create('published', {
        title,
        description,
        deadline: new Date(deadline).toISOString(),
        type,
        max_choices: type === 'single_choice' ? 1 : Math.min(maxChoices, filled.length),
        language_code: language,
        visibility,
        choices: filled.map((t) => ({ title: t })),
      });
      navigate(`/q/${res.id}`);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1 className="page-title">質問をつくる</h1>

      <label className="field">
        <span>質問</span>
        <input required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="field">
        <span>補足（なくてもよい）</span>
        <textarea maxLength={255} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>

      <fieldset className="field">
        <legend>選択肢</legend>
        {choices.map((c, i) => (
          <div key={i} className="choice-input">
            <input
              maxLength={20}
              value={c}
              aria-label={`選択肢${i + 1}`}
              onChange={(e) => setChoices(choices.map((x, j) => (j === i ? e.target.value : x)))}
            />
            {choices.length > 2 && (
              <button
                type="button"
                className="button-quiet"
                onClick={() => setChoices(choices.filter((_, j) => j !== i))}
              >
                消す
              </button>
            )}
          </div>
        ))}
        {choices.length < 10 && (
          <button type="button" className="button-quiet" onClick={() => setChoices([...choices, ''])}>
            選択肢を足す
          </button>
        )}
        <small>1つ20文字まで。2つ以上。</small>
      </fieldset>

      <fieldset className="field">
        <legend>選び方</legend>
        <label className="radio">
          <input type="radio" checked={type === 'single_choice'} onChange={() => setType('single_choice')} />
          1つだけ
        </label>
        <label className="radio">
          <input type="radio" checked={type === 'multi_choices'} onChange={() => setType('multi_choices')} />
          複数
          {type === 'multi_choices' && (
            <input
              type="number"
              className="inline-number"
              min={2}
              max={Math.max(2, filled.length)}
              value={maxChoices}
              onChange={(e) => setMaxChoices(Number(e.target.value))}
              aria-label="選べる数"
            />
          )}
          {type === 'multi_choices' && 'つまで'}
        </label>
      </fieldset>

      <fieldset className="field">
        <legend>結果を見せるタイミング</legend>
        <label className="radio">
          <input type="radio" checked={visibility === 'after_vote'} onChange={() => setVisibility('after_vote')} />
          投票した人に
        </label>
        <label className="radio">
          <input type="radio" checked={visibility === 'always'} onChange={() => setVisibility('always')} />
          いつでも誰にでも
        </label>
        <label className="radio">
          <input type="radio" checked={visibility === 'closed'} onChange={() => setVisibility('closed')} />
          締切のあと
        </label>
      </fieldset>

      <div className="field-row">
        <label className="field">
          <span>締切</span>
          <input type="datetime-local" required value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </label>
        <label className="field">
          <span>言語</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value)}>
            {(languages.length ? languages : [{ code: 'ja', name: 'Japanese', native_name: '日本語' }]).map((l) => (
              <option key={l.code} value={l.code}>
                {l.native_name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="notice notice-error">{error}</p>}
      <button type="submit" className="button" disabled={sending || filled.length < 2 || !title.trim()}>
        {sending ? '公開しています' : '公開する'}
      </button>
    </form>
  );
}
