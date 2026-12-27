# 星図表示アプリケーション

> **Note:** このプロジェクトの一部は、AIコーディングアシスタント（Cline）の支援を受けて開発されました。AIはコード生成、デバッグ、ドキュメント作成などのタスクを支援しました。

## 概要
本アプリケーションは、現在位置や特定の日時に基づいて夜空の星図を表示するWebアプリケーション (PC/モバイル対応) です。
現在地または都市の選択による観測地点の指定、カレンダーによる日時指定に対応し、インタラクティブな星図表示を実現します。

## 主な機能
### 実装済み
- オリオン座、北斗七星、夏の大三角（アステリズム）の表示（主要な星と星座線）
- インタラクティブな操作（ズーム、視点変更、回転）
- 夜間モード対応
- 星の等級に応じた大きさの調整
- Three.jsによる3D表示
- 検索機能（星や星座の名前から検索、日本語対応）
- 選択した天体への自動フォーカス機能
  - 方位円中心からの視点で天体を追跡
  - スムーズな回転アニメーション
  - ESCキーや背景クリックでフォーカス解除
- **検索した星座の方向表示機能**
  - コンパスローズ上に星座の方向を示す3D矢印を表示
  - 星座名、方角、高度情報をラベルで表示
  - 地平線下の星座も表示
- 日本語名とバイエル符号の表示
- 方位円中心視点の実装
  - 地上からの観測視点を再現
  - 広視野角（75度）での星空表示
  - 北向き初期視点

### 今後の実装予定
- 過去・未来の星図表示
- さらなる星座の追加
- 方位磁石との連携（コンパス連動）
- 星座の詳細情報表示
- カメラ位置のGPS連動

## 技術スタック
### フロントエンド
- React
- Three.js (WebGL)
- @react-three/fiber
- @react-three/drei
- Material-UI（UIコンポーネント）
- dayjs（日時処理）

### バックエンド
- Supabase（PostgreSQL、Data API）

## セットアップ手順

### 必要条件
- Node.js (v22.15以上)
- npm または yarn

### 開発環境のセットアップ

#### Windows環境
Windows環境でのセットアップ方法については、[Windows環境セットアップガイド](docs/windows-setup.md)を参照してください。

#### WSL/Linux環境

1. リポジトリのクローン
```bash
git clone https://github.com/syuharin/starmap.git
cd starmap
```

2. 依存パッケージのインストール
```bash
npm install
```

3. プロジェクトルートに `.env` ファイルを作成し、Supabase の接続先を設定（公開用キーのみ。`sb_secret_` で始まるキーは使わないこと）
```dotenv
REACT_APP_SUPABASE_URL=https://<project-ref>.supabase.co
REACT_APP_SUPABASE_KEY=sb_publishable_...
```
Supabase のプロジェクトがない場合は、[データベース（Supabase）](#データベースsupabase)の手順で作成してください。

### 開発サーバーの起動

```bash
npm run dev
```
http://localhost:3002 で起動します。

### 現在の制限事項
- 表示できるのは、オリオン座・北斗七星・夏の大三角・こと座・わし座・はくちょう座と、代表的な10星座（カシオペア座・さそり座・ふたご座・おうし座・しし座・おおいぬ座・こいぬ座・おとめ座・ペガスス座・こぐま座）のみ
- 星座の詳細情報表示は未実装

## デプロイ手順

### クラウドデプロイ (Vercel / Supabase)
本アプリケーションは以下のサービスを使用したクラウドデプロイに対応しています。

#### データベース（Supabase）
1. [Supabase](https://supabase.com/dashboard) で新しいプロジェクトを作成します。
2. SQL Editor で [`supabase/setup.sql`](supabase/setup.sql) の内容を1回だけ実行します。テーブルと初期データが作成され、公開用キーには読み取りだけが許可されます。
3. 続けて [`supabase/add-constellations.sql`](supabase/add-constellations.sql) の内容を1回だけ実行します。代表的な10星座が追加されます。
4. 続けて [`supabase/add-summer-constellations.sql`](supabase/add-summer-constellations.sql) の内容を1回だけ実行します。こと座・わし座・はくちょう座に星と星座線が加わります。
5. Project URL と Publishable key（`sb_publishable_` で始まるもの）を控えておきます。

無料プランでは、利用の少ない状態が1週間続くとプロジェクトが一時停止します。停止した場合は、Supabase の管理画面から再開してください。

#### フロントエンド（Vercel）
1. [Vercel](https://vercel.com/) でアカウントを作成し、GitHubリポジトリと連携します。
2. 新しいプロジェクトを作成し、以下の設定を行います。
   - **Framework Preset**: `Other`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
3. 環境変数を設定します。
   - `REACT_APP_SUPABASE_URL`: Supabase の Project URL
   - `REACT_APP_SUPABASE_KEY`: Supabase の Publishable key
4. デプロイを実行します。

## 開発プロセス

### ブランチ戦略
- `main`: プロダクションブランチ
- `develop`: 開発ブランチ
- `feature/*`: 新機能の開発
- `bugfix/*`: バグ修正
- `hotfix/*`: 緊急のバグ修正

### 継続的インテグレーション
プロジェクトはGitHub Actionsを使用して以下の自動化を行っています：
- フロントエンドのビルドとテスト
- コードスタイルチェック（ESLint）

## ライセンス
MIT License

## 貢献について
プルリクエストやイシューの報告は大歓迎です。
大きな変更を加える場合は、まずイシューを作成して変更内容を議論させていただけると幸いです。

コントリビューションの詳細については[CONTRIBUTING.md](CONTRIBUTING.md)を参照してください。
