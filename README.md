# questionapp

アンケートを作って投票・コメント・いいねができる SNS のバックエンド API。Go の標準ライブラリ（`net/http`・`database/sql`）と MySQL で書いている。

## なぜ作ったか

データ工学研究室でデータの重要性を学ぶと同時に、最近 YouTube や X で質問（アンケート）機能がよく使われているのを見ていた。でも、その結果だけ見ても、傾向や情報の結びつきがわからないのが勿体無いと思い、情報を結びつけられる SNS を作っている。

今は、結びつけられる形で保存するところまで。分析の機能はこれから。

## 技術の選び方

- **Go**：バックエンドの負荷的なパフォーマンス改善に、初心者が一番アプローチしやすい言語だと感じた（ドキュメントが充実している）
- **ORM なし**：SQL をしっかり書いた方が可読性がよく、SQL をもとに考えておけば次の開発にも生きる、純粋に型付きで構造体が帰ってくるORMがあればソレを利用する
- **セッション認証**：簡易的に原理を理解できるため、実運用をする際にはライブラリに依存させた方が安全性が高い
- **投票の重複**：DB の一意制約で止め、アプリは重複エラー（1062）を 409 に変換する。先に SELECT で確かめる方式だと、同時に押されたときにすり抜けるため
- **トランザクション**：複数のテーブルに書き込みが走り、整合性を保つ必要がある部分（アンケート＋選択肢の作成、投票＋回答項目の作成、コメントの作成）
- そのほか、グレースフルシャットダウン、構造化ログ（slog の JSON）、開発時の pprof、アーキテクチャは開発速度を考えて一エンドポイント一ハンドラーにしている

## エンドポイント

全部で 38。🔒 はログインが必要（セッション）。

| 分類 | メソッド | パス | |
|---|---|---|---|
| ヘルスチェック | GET | `/health` | |
| 認証 | POST | `/v1/auth/signup` | |
| | POST | `/v1/auth/login` | |
| | POST | `/v1/auth/logout` | |
| アンケート | GET | `/v1/questionnaires` | |
| | GET | `/v1/questionnaires/{questionnaire_id}` | |
| | GET | `/v1/questionnaires/{questionnaire_id}/choices` | |
| | GET | `/v1/questionnaires/{questionnaire_id}/results` | |
| | POST | `/v1/questionnaires/{status}` | 🔒 |
| | PATCH | `/v1/me/questionnaires/{questionnaire_id}/status` | 🔒 |
| | DELETE | `/v1/me/questionnaires/{questionnaire_id}` | 🔒 |
| 投票 | GET | `/v1/questionnaires/{questionnaire_id}/vote` | 🔒 |
| | POST | `/v1/questionnaires/{questionnaire_id}/vote` | 🔒 |
| コメント | GET | `/v1/questionnaires/{questionnaire_id}/comments` | |
| | POST | `/v1/questionnaires/{questionnaire_id}/comments` | 🔒 |
| | DELETE | `/v1/me/comments/{comment_id}` | 🔒 |
| いいね | GET | `/v1/questionnaires/{questionnaire_id}/likes` | |
| | GET | `/v1/questionnaires/{questionnaire_id}/likes/count` | |
| | POST | `/v1/questionnaires/{questionnaire_id}/likes` | 🔒 |
| | DELETE | `/v1/questionnaires/{questionnaire_id}/likes` | 🔒 |
| ユーザー | GET | `/v1/users/{user_id}` | |
| | GET | `/v1/users/{user_id}/questionnaires` | |
| | GET | `/v1/users/{user_id}/comments` | |
| フォロー | GET | `/v1/users/{user_id}/following` | |
| | GET | `/v1/users/{user_id}/followers` | |
| | POST | `/v1/me/follows` | 🔒 |
| | DELETE | `/v1/me/follows/{following_id}` | 🔒 |
| 自分 | GET | `/v1/me` | 🔒 |
| | PATCH | `/v1/me` | 🔒 |
| | DELETE | `/v1/me` | 🔒 |
| | GET | `/v1/me/likes` | 🔒 |
| 設定 | GET | `/v1/me/setting` | 🔒 |
| | PUT | `/v1/me/setting` | 🔒 |
| | PATCH | `/v1/me/setting` | 🔒 |
| | GET | `/v1/me/notification-settings` | 🔒 |
| | PUT | `/v1/me/notification-settings/{channel}` | 🔒 |
| 言語 | GET | `/v1/languages` | |
| | POST | `/v1/languages` | |

リクエストの例は `backend/doc/http/` にある。

## 構成

```
backend/                    Go の API
  cmd/api/                  エントリーポイント
  config/                   環境変数の読み込み
  handler/                  HTTP ハンドラー
  middleware/               認証
  model/                    リクエスト・レスポンスの型
  internal/database/        DB 接続、RDS の TLS 設定
  internal/httpapi/         ルーティング
  internal/logger/          slog の設定
  db/migrations/            マイグレーション（golang-migrate）
  db/seeds/                 開発用のデータ
  doc/http/                 リクエストの例
  Dockerfile
frontend/                   画面（Vite + React + TypeScript）
infra/                      AWS の Terraform
loadtest/                   k6 の負荷試験
compose.yaml・Makefile      ローカルで MySQL・API・画面を動かす
```

## ローカルで動かす

必要なもの：Docker、Go、Node.js、[golang-migrate](https://github.com/golang-migrate/migrate)

```bash
cp .env.example .env              # DEV_DB_* を埋める
make up                           # MySQL を起動してマイグレーション
make seed                         # 開発用のデータを入れる
make api                          # API を起動（:8080）

npm --prefix frontend install     # 初回だけ
make web                          # 画面を起動（http://localhost:5173）
```

画面の開発サーバーは `/v1` を `:8080` に転送する。詳しくは `frontend/README.md`。

`APP_ENV=development` のときは `DEV_DB_*` を読み、TLS なしで接続する。それ以外のときは `DB_*` を読み、RDS の証明書を検証して接続する。

## デプロイ（AWS）

リージョンは ap-southeast-2。検証用なので、使う日だけ apply して、終わったら destroy する。

```
利用者 ──80──▶ ALB ──8080──▶ ECS Fargate（ARM）──3306・TLS──▶ RDS MySQL 8.4
                                                                  ▲
手元 ──SSM のトンネル──▶ 踏み台（t4g.micro）──3306─────────────────┘
```

| ファイル | 中身 |
|---|---|
| `infra/main.tf` | provider、ECR |
| `infra/network.tf` | VPC、public / private サブネット（2 AZ）、IGW、ルートテーブル |
| `infra/security.tf` | セキュリティグループ |
| `infra/database.tf` | RDS |
| `infra/ecs.tf` | ロググループ、実行ロール、タスク定義、サービス |
| `infra/alb.tf` | ALB、ターゲットグループ、リスナー |
| `infra/bastion.tf` | SSM で入る踏み台 |

### セキュリティグループ

| SG | 開けるポート | 許可する相手 |
|---|---|---|
| alb | 80 | どこからでも |
| ecs | 8080 | alb の SG |
| rds | 3306 | ecs の SG、bastion の SG |
| bastion | なし | — |

相手は IP ではなく SG で指定している。ECS のタスクは起動のたびに IP が変わるため。

### 検証用に割り切っているところ

| 項目 | 今回 | 本番なら |
|---|---|---|
| ECS の置き場所 | public サブネット＋公開 IP（NAT Gateway の費用を削る） | private サブネット＋VPC エンドポイント |
| RDS | Single-AZ、自動バックアップなし | Multi-AZ、バックアップあり、削除保護 |
| デプロイ | 手元で build・push | GitHub Actions |
| マイグレーション | 踏み台から手で流す | CI か ECS の単発タスクで流す |

### デプロイの手順

必要なもの：Terraform、AWS CLI、Session Manager プラグイン、Docker、golang-migrate、jq

```bash
# 1. インフラを作る（RDS の作成に 5〜10 分かかる）
terraform -chdir=infra apply

# 2. イメージを ECR に push する
URL=$(terraform -chdir=infra output -raw ecr_repository_url)
aws ecr get-login-password --region ap-southeast-2 | docker login --username AWS --password-stdin "${URL%%/*}"
docker build -t "${URL}:latest" backend
docker push "${URL}:latest"

# 3. 新しいイメージでタスクを入れ替える
aws ecs update-service --region ap-southeast-2 --cluster questionapp --service questionapp-api --force-new-deployment

# 4. 踏み台経由でマイグレーションを流す（ターミナルを 2 つ使う）
#    ターミナル 1：トンネルを開いたままにする
aws ssm start-session --region ap-southeast-2 \
  --target "$(terraform -chdir=infra output -raw bastion_instance_id)" \
  --document-name AWS-StartPortForwardingSessionToRemoteHost \
  --parameters "{\"host\":[\"$(terraform -chdir=infra output -raw rds_endpoint)\"],\"portNumber\":[\"3306\"],\"localPortNumber\":[\"13306\"]}"

#    ターミナル 2：パスワードを Secrets Manager から取り出して流す
SECRET_ARN=$(aws rds describe-db-instances --region ap-southeast-2 --db-instance-identifier questionapp-db \
  --query 'DBInstances[0].MasterUserSecret.SecretArn' --output text)
DB_PASS=$(aws secretsmanager get-secret-value --region ap-southeast-2 --secret-id "$SECRET_ARN" \
  --query SecretString --output text | jq -r '.password | @uri')
migrate -path backend/db/migrations \
  -database "mysql://admin:${DB_PASS}@tcp(127.0.0.1:13306)/questionapp?tls=skip-verify&multiStatements=true" up

# 5. 確かめる
curl "http://$(terraform -chdir=infra output -raw alb_dns_name)/health"

# 6. 終わったら消す
terraform -chdir=infra destroy
```

トンネル越しは `127.0.0.1` に接続するため、証明書の名前と一致しない。人が手で使う入口なので、ここだけ `tls=skip-verify` にしている。アプリは名前まで検証する。

## 設計で決めたこと

### RDS の証明書を検証する

最初は `tls=true` で接続していたが、ECS 上で `x509: certificate signed by unknown authority` が出て起動できなかった。RDS の証明書は AWS 独自の認証局が発行していて、コンテナがその認証局を知らないため。

AWS が配布している CA バンドルを `go:embed` でバイナリに埋め込み、`mysql.RegisterTLSConfig` で `rds` という名前で登録して、DSN を `tls=rds` にした（`backend/internal/database/tls.go`）。`tls=skip-verify` なら動くが、接続先が本物の RDS かを確かめられなくなるので選ばなかった。

### DB のパスワードをファイルに書かない

RDS の `manage_master_user_password` で、パスワードの作成と保管を Secrets Manager に任せている。ECS はタスク定義の `secrets` で起動時に受け取る。実行ロールには、そのシークレット 1 つだけを読む権限を付けている。

### 踏み台は SSM で入る

SSH の 22 番は開けず、鍵も配らない。踏み台の SG は ingress が空で、IAM で入れる人を管理する。

## これから

- k6 で負荷試験（投票の集中、締切の競合。COUNT 集計・行ロック・カウンターテーブルを比べる）
- DB に接続できずに終了したとき、終了コードが 0 になっている点を直す
