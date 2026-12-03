import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, describeError, type Detail, type MyVote, type Results } from '../api';
import { useAuth } from '../auth';
import { isClosed, untilDeadline } from '../format';

export function DetailPage() {
  const { id = '' } = useParams();
  const { me } = useAuth();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [results, setResults] = useState<Results | null>(null);
  const [myVote, setMyVote] = useState<MyVote | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [d, v] = await Promise.all([api.get(id), me ? api.myVote(id) : Promise.resolve(null)]);
      setDetail(d);
      setMyVote(v);
      const closed = isClosed(d.questionnaire.deadline, d.questionnaire.status);
      const canSee =
        d.questionnaire.visibility === 'always' ||
        (d.questionnaire.visibility === 'after_vote' && (v !== null || closed)) ||
        (d.questionnaire.visibility === 'closed' && closed);
      setResults(canSee ? await api.results(id) : null);
    } catch (e) {
      setError(describeError(e));
    }
  }, [id, me]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error && !detail) return <p className="notice notice-error">{error}</p>;
  if (!detail) return <p className="empty">読み込んでいます</p>;

  const q = detail.questionnaire;
  const closed = isClosed(q.deadline, q.status);
  const voted = myVote !== null;
  const canVote = !!me && !voted && !closed;
  const single = q.type === 'single_choice';
  const mine = new Set(myVote?.choices.map((c) => c.choice_id));
  const counts = new Map(results?.choices.map((c) => [c.choice_id, c.selection_count]));
  const total = results?.total_votes ?? 0;
  const top = Math.max(0, ...(results?.choices.map((c) => c.selection_count) ?? [0]));
  const choices = detail.choices.slice().sort((a, b) => a.display_order - b.display_order);

  function toggle(choiceId: number) {
    if (single) return setPicked([choiceId]);
    setPicked((prev) =>
      prev.includes(choiceId)
        ? prev.filter((x) => x !== choiceId)
        : prev.length < q.max_choices
          ? [...prev, choiceId]
          : prev,
    );
  }

  async function submit() {
    setSending(true);
    setError('');
    try {
      await api.vote(id, picked);
      setPicked([]);
      await load();
    } catch (e) {
      setError(describeError(e));
    } finally {
      setSending(false);
    }
  }

  return (
    <article className="detail">
      <Link to="/" className="back">
        一覧にもどる
      </Link>
      <h1 className="detail-title">{q.title}</h1>
      {q.description && <p className="detail-desc">{q.description}</p>}
      <p className="feed-meta">
        <span>{untilDeadline(q.deadline)}</span>
        <span>{single ? '1つ選ぶ' : `${q.max_choices}つまで選べる`}</span>
        {results && <span>{total}人が回答</span>}
      </p>

      <ol className="ballot" aria-label="選択肢">
        {choices.map((c) => {
          const count = counts.get(c.choice_id) ?? 0;
          const share = total > 0 ? Math.round((count / total) * 100) : 0;
          const isMine = mine.has(c.choice_id);
          const isPicked = picked.includes(c.choice_id);
          return (
            <li key={c.choice_id}>
              <button
                type="button"
                className="ballot-row"
                data-picked={isPicked || undefined}
                data-mine={isMine || undefined}
                data-leading={(results && count === top && top > 0) || undefined}
                disabled={!canVote}
                aria-pressed={canVote ? isPicked : undefined}
                onClick={() => toggle(c.choice_id)}
              >
                {results && <span className="ballot-fill" style={{ width: `${share}%` }} aria-hidden />}
                <span className="ballot-label">{c.choice_title}</span>
                {isMine && <span className="ballot-mine">あなた</span>}
                {results && (
                  <span className="ballot-share">
                    {share}
                    <small>%</small>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>

      {error && <p className="notice notice-error">{error}</p>}

      {canVote && (
        <button type="button" className="button" disabled={picked.length === 0 || sending} onClick={submit}>
          {sending ? '投票しています' : '投票する'}
        </button>
      )}
      {!me && !closed && (
        <p className="notice">
          投票するには<Link to="/login">ログイン</Link>してください。
        </p>
      )}
      {closed && <p className="notice">この質問は締め切られました。</p>}
      {!results && !closed && q.visibility === 'after_vote' && me && !voted && (
        <p className="hint">投票すると結果が見られます。</p>
      )}
      {!results && q.visibility === 'closed' && !closed && <p className="hint">結果は締切のあとに公開されます。</p>}
    </article>
  );
}
