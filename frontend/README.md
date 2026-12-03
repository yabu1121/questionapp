# frontend

questionapp の画面。Vite + React + TypeScript。

アンケートに答えると、選択肢がそのまま結果のバーになる。メールアドレスもパスワードもなしで使い始められ、端末を変えたい人だけがマイページでメールのログインを紐づける。

## 動かす

API をリポジトリのルートで `make api` して `:8080` で起動しておく。

```bash
npm install
npm run dev   # http://localhost:5173（ルートからは make web）
```

開発中は Vite が `/v1` と `/health` を `localhost:8080` に転送する（`vite.config.ts`）。API のセッション Cookie は `HttpOnly`・`SameSite=Lax` なので、画面と API を同じオリジンに見せる必要がある。本番でも、同じドメインの下で API に転送する形にする。

## 画面

| パス | 中身 |
|---|---|
| `/` | 受付中の質問の一覧 |
| `/q/:id` | 質問に答える。答えると結果が見える |
| `/start` | 初めて来た人の入口。ユーザー名と、生まれた年月・都道府県・性別（どれも「答えない」を選べる） |
| `/me` | プロフィールの編集、メールでのログインの紐づけ（任意） |
| `/login` | 別の端末で作ったアカウントに戻る |
| `/new` | 質問をつくる |

## 使っている API

| API | 用途 |
|---|---|
| `POST /v1/auth/anonymous` | Cookie がなければ、匿名アカウントを作る |
| `GET /v1/me` | 自分の情報。`profile_completed` が false なら `/start` へ |
| `PUT /v1/me/profile` | ユーザー名と属性を保存する |
| `POST /v1/me/email-login` | 今のアカウントに、メールとパスワードでのログイン方法を作る |
| `POST /v1/auth/login` | 紐づけたメールで戻る |
| `GET /v1/questionnaires` ほか | 一覧・詳細・投票・結果・作成 |
