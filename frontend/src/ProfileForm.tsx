import { useState, type FormEvent } from 'react';
import { api, describeError, type Gender, type Profile } from './api';
import { GENDERS, PREFECTURES } from './prefectures';

const NOW = new Date();
const YEARS = Array.from({ length: NOW.getFullYear() - 1900 + 1 }, (_, i) => NOW.getFullYear() - i);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const NO_ANSWER = '';

export function ProfileForm({
  initial,
  submitLabel,
  sendingLabel,
  onSaved,
}: {
  initial: Profile;
  submitLabel: string;
  sendingLabel: string;
  onSaved: () => void | Promise<void>;
}) {
  const [displayName, setDisplayName] = useState(initial.display_name === 'ゲスト' ? '' : initial.display_name);
  const [year, setYear] = useState(initial.birth_year ? String(initial.birth_year) : NO_ANSWER);
  const [month, setMonth] = useState(initial.birth_month ? String(initial.birth_month) : NO_ANSWER);
  const [prefecture, setPrefecture] = useState(initial.prefecture ? String(initial.prefecture) : NO_ANSWER);
  const [gender, setGender] = useState<Gender | ''>(initial.gender ?? NO_ANSWER);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const birthIncomplete = (year === NO_ANSWER) !== (month === NO_ANSWER);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await api.saveProfile({
        display_name: displayName.trim(),
        birth_year: year ? Number(year) : null,
        birth_month: month ? Number(month) : null,
        prefecture: prefecture ? Number(prefecture) : null,
        gender: gender || null,
      });
      await onSaved();
    } catch (err) {
      setError(describeError(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label className="field">
        <span>ユーザー名</span>
        <input required maxLength={20} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        <small>ほかの人にも見えます。本名は使わないでください。</small>
      </label>

      <fieldset className="field">
        <legend>生まれた年月</legend>
        <div className="select-row">
          <select value={year} onChange={(e) => setYear(e.target.value)} aria-label="生まれた年">
            <option value={NO_ANSWER}>答えない</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}年
              </option>
            ))}
          </select>
          <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="生まれた月">
            <option value={NO_ANSWER}>答えない</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}月
              </option>
            ))}
          </select>
        </div>
        {birthIncomplete && <small className="warn">年と月の両方を選ぶか、両方「答えない」にしてください。</small>}
      </fieldset>

      <label className="field">
        <span>住んでいる都道府県</span>
        <select value={prefecture} onChange={(e) => setPrefecture(e.target.value)}>
          <option value={NO_ANSWER}>答えない</option>
          {PREFECTURES.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="field">
        <legend>性別</legend>
        <div className="segmented">
          {[...GENDERS, { value: NO_ANSWER, label: '答えない' } as const].map((g) => (
            <label key={g.label} data-checked={gender === g.value || undefined}>
              <input
                type="radio"
                name="gender"
                checked={gender === g.value}
                onChange={() => setGender(g.value as Gender | '')}
              />
              {g.label}
            </label>
          ))}
        </div>
      </fieldset>

      {error && <p className="notice notice-error">{error}</p>}
      <button type="submit" className="button" disabled={sending || birthIncomplete || !displayName.trim()}>
        {sending ? sendingLabel : submitLabel}
      </button>
    </form>
  );
}
