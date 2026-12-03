
export type QuestionnaireStatus = 'draft' | 'published' | 'closed';
export type QuestionType = 'single_choice' | 'multi_choices';
export type ResultVisibility = 'always' | 'after_vote' | 'closed';

export type Questionnaire = {
  id: number;
  created_by: number;
  title: string;
  description: string;
  status: QuestionnaireStatus;
  deadline: string;
  type: QuestionType;
  max_choices: number;
  language_code: string;
  visibility: ResultVisibility;
  created_at: string;
};

export type ListItem = {
  questionnaire: Questionnaire;
  choices: { id: number; title: string; display_order: number }[];
};

export type Detail = {
  questionnaire: Questionnaire;
  choices: { choice_id: number; choice_title: string; display_order: number }[];
};

export type Results = {
  questionnaire_id: number;
  total_votes: number;
  choices: { choice_id: number; title: string; display_order: number; selection_count: number }[];
};

export type MyVote = {
  vote_id: number;
  choices: { choice_id: number; title: string }[];
};

export type Gender = 'male' | 'female' | 'other';

export type Profile = {
  display_name: string;
  birth_year: number | null;
  birth_month: number | null;
  prefecture: number | null;
  gender: Gender | null;
};

export type Me = Profile & {
  id: number;
  handle: string;
  email: string | null;
  profile_completed: boolean;
};

export type Language = { code: string; name: string; native_name: string };

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: init.body ? { 'Content-Type': 'application/json' } : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new ApiError(res.status, text.trim() || res.statusText);
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

async function orNull<T>(p: Promise<T>, statuses: number[]): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof ApiError && statuses.includes(e.status)) return null;
    throw e;
  }
}

export const api = {
  list: (offset = 0, limit = 20) =>
    request<ListItem[]>(`/v1/questionnaires?limit=${limit}&offset=${offset}`),
  get: (id: string) => request<Detail>(`/v1/questionnaires/${id}`),
  results: (id: string) => request<Results>(`/v1/questionnaires/${id}/results`),
  myVote: (id: string) => orNull(request<MyVote>(`/v1/questionnaires/${id}/vote`), [401, 404]),
  vote: (id: string, choiceIds: number[]) =>
    request(`/v1/questionnaires/${id}/vote`, {
      method: 'POST',
      body: JSON.stringify({ choice_ids: choiceIds }),
    }),
  me: () => orNull(request<Me>('/v1/me'), [401]),
  login: (email: string, password: string) =>
    request<void>('/v1/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  logout: () => request<void>('/v1/auth/logout', { method: 'POST' }),
  anonymous: () => request<void>('/v1/auth/anonymous', { method: 'POST' }),
  saveProfile: (profile: Profile) =>
    request<void>('/v1/me/profile', { method: 'PUT', body: JSON.stringify(profile) }),
  createEmailLogin: (email: string, password: string) =>
    request<void>('/v1/me/email-login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  languages: () => request<Language[]>('/v1/languages'),
  create: (
    status: 'draft' | 'published',
    body: {
      title: string;
      description: string;
      deadline: string;
      type: QuestionType;
      max_choices: number;
      language_code: string;
      visibility: ResultVisibility;
      choices: { title: string }[];
    },
  ) =>
    request<{ id: number }>(`/v1/questionnaires/${status}`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};

export function describeError(e: unknown): string {
  if (!(e instanceof ApiError)) return '通信できませんでした。API が起動しているか確かめてください。';
  const known: Record<string, string> = {
    'email already exists': 'このメールアドレスはもう登録されています。',
    'email login already exists': 'このアカウントにはもうバックアップがあります。',
    'deadline must be in the future': '締切は今より後の日時にしてください。',
    'at least two choices are required': '選択肢は 2 つ以上必要です。',
    'max_choices cannot exceed the number of choices': '選べる数が選択肢の数を超えています。',
    'choice title must be 20 characters or less': '選択肢は 20 文字以内にしてください。',
  };
  if (known[e.message]) return known[e.message];
  if (e.status === 401) return 'ログインが必要です。';
  if (e.status === 409) return 'この投票はもう済んでいます。';
  if (e.status >= 500) return 'サーバーでエラーが起きました。時間をおいてもう一度試してください。';
  return `送れませんでした（${e.message}）`;
}
