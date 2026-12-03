import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, describeError, type ListItem } from '../api';
import { untilDeadline } from '../format';

const PAGE = 20;

export function ListPage() {
  const [items, setItems] = useState<ListItem[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api
      .list(offset, PAGE)
      .then((page) => {
        if (!alive) return;
        setItems((prev) => (offset === 0 ? page : [...(prev ?? []), ...page]));
        setHasMore(page.length === PAGE);
      })
      .catch((e) => alive && setError(describeError(e)));
    return () => {
      alive = false;
    };
  }, [offset]);

  if (error) return <p className="notice notice-error">{error}</p>;
  if (!items) return <p className="empty">読み込んでいます</p>;

  return (
    <section>
      <h1 className="page-title">答えて、みんなの傾向を見る</h1>

      {items.length === 0 ? (
        <div className="empty">
          <p>受付中の質問はまだありません。</p>
          <Link to="/new">最初の質問をつくる</Link>
        </div>
      ) : (
        <ul className="feed">
          {items.map(({ questionnaire: q, choices }) => (
            <li key={q.id} className="feed-row">
              <Link to={`/q/${q.id}`} className="feed-link">
                <h2 className="feed-title">{q.title}</h2>
                {q.description && <p className="feed-desc">{q.description}</p>}
                <ul className="feed-choices" aria-label="選択肢">
                  {choices
                    .slice()
                    .sort((a, b) => a.display_order - b.display_order)
                    .map((c) => (
                      <li key={c.id}>{c.title}</li>
                    ))}
                </ul>
                <p className="feed-meta">
                  <span>{untilDeadline(q.deadline)}</span>
                  <span>{q.type === 'multi_choices' ? `${q.max_choices}つまで選べる` : '1つ選ぶ'}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {hasMore && (
        <button type="button" className="button-quiet" onClick={() => setOffset(offset + PAGE)}>
          もっと見る
        </button>
      )}
    </section>
  );
}
