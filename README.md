# traPDeck

traP 内製のスライド共有サービスです。PDF をアップロードすると、部員がブラウザで読めるようになります。

## 技術構成

|                |                                                                                         |
| -------------- | --------------------------------------------------------------------------------------- |
| フロントエンド | React + TypeScript / React Router / TanStack Query / Mantine / Tailwind CSS / react-pdf |
| バックエンド   | Hono + TypeScript / @hono/zod-openapi / Prisma 7                                        |
| DB             | MariaDB                                                                                 |
| ファイル保管   | S3 互換ストレージ（本番環境は MinIO）                                                   |
| 認証           | NeoShowcaseの部員認証ユーザー名は `X-Forwarded-User` ヘッダーで受け取る                 |
| PaaS           | NeoShowcase                                                                             |
| ツールチェイン | Vite+（`vp`）                                                                           |

```
apps/web       フロントエンド
apps/server    バックエンド/本番ではビルド済みの web も配信する
packages/api   API の型（server が生成した openapi.json から作る）
```

## 必要なもの

- **[Vite+](https://viteplus.dev/guide/)**（`vp` コマンド）
- **Docker**（Docker Compose が使えること）
- **poppler-utils**（PDF のページ数を読む `pdfinfo` と、サムネイルを作る `pdftoppm`）

  ```bash
  sudo apt install poppler-utils   # Ubuntu / WSL
  brew install poppler             # macOS
  ```

## 手元で動かす

### 1. 依存を入れる

```bash
git clone https://github.com/oER4/trapdeck.git
cd trapdeck
vp install
```

### 2. DB とストレージを起動する

```bash
docker compose up -d
```

| サービス | ポート                        | 中身                                                                    |
| -------- | ----------------------------- | ----------------------------------------------------------------------- |
| MariaDB  | 3307                          | DB `trapdeck`（ユーザー・パスワードとも `trapdeck`）                    |
| MinIO    | 9100（API）/ 9101（管理画面） | バケット `trapdeck` を自動で作る（ユーザー・パスワードとも `trapdeck`） |

ポートは、ほかのプロジェクト（booQ など）と重ならないよう、あえて標準からずらしてあります。

### 3. 環境変数のファイルを作る

```bash
cp apps/server/.env.example apps/server/.env.local
```

`DEV_USER` を自分の traQ ID に変えてください。開発中は、本番の部員認証の代わりに、このユーザーでログインしていることになります（本番では無視されます）。

### 4. DB を準備する

```bash
vp -C apps/server exec prisma generate         # Prisma のクライアントを生成
vp -C apps/server exec prisma migrate deploy   # テーブルを作る
```

`prisma generate` は、`schema.prisma` を変えたときや、`vp install` をし直したときにも実行してください。

### 5. 起動する

```bash
vp run dev
```

- 画面：<http://localhost:5173>
- API：<http://localhost:8787/api/v1>

## 開発でよく使うコマンド

```bash
vp check                  # フォーマット・lint・型チェック
vp run -r test            # テスト（docker compose up -d が必要）
vp run -r build           # ビルド
vp run ready              # 上の3つをまとめて
```

- テストは、開発用とは別の DB `trapdeck_test` とバケット `trapdeck-test` を毎回作り直して使うので、開発用のデータは消えません。
- API を変えたら、型を作り直してください。

  ```bash
  vp -C apps/server run gen:openapi   # server から openapi.json を書き出す
  vp -C packages/api run gen          # openapi.json から型（schema.d.ts）を作る
  ```

- DB のスキーマを変えたら、`apps/server/prisma/migrations/` にマイグレーションを足してください。
