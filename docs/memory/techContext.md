# 技術コンテキスト

## 技術スタック

### フロントエンド
1. 基本フレームワーク
   - React（UIフレームワーク）
   - TypeScript（型安全性）

2. UI/UXライブラリ
   - Material-UI（UIコンポーネント）
   - @react-three/fiber（Three.js React バインディング）
   - @react-three/drei（Three.js ユーティリティ）

3. 状態管理
   - Redux Toolkit
   - React Hooks
   - ローカルステート

4. 描画エンジン
   - Three.js（WebGL）
   - WebGL
   - Canvas 2D（フォールバック）

### バックエンド
1. Supabase
   - PostgreSQL（データベース）
   - Data API（PostgREST による自動生成API）

### 開発ツール
1. パッケージマネージャー
   - npm/yarn

2. ビルドツール
   - webpack
   - TypeScript Compiler

3. テストフレームワーク
   - Jest + React Testing Library
   - Puppeteer（ヘッドレステスト）
     - **注意:** ヘッドレスモードではWebGLのサポートが不安定な場合がある。テスト実行時にWebGL関連のエラーが発生する場合、`--enable-webgl`, `--ignore-gpu-blacklist` などの起動オプション追加や、ヘッドフルモード (`headless: false`) でのデバッグが必要になることがある。

## 開発環境

### システム要件
1. Windows環境
   - Windows 10/11
   - メモリ：8GB以上推奨
   - Node.js v20.12以上
   - Git for Windows
   - Visual Studio Code

2. WSL2環境
   - Windows 10 バージョン2004以降
   - WSL2が有効化されていること
   - 仮想化機能の有効化
   - メモリ：8GB以上推奨
   - Windows Terminal（推奨）

### 環境固有の設定
1. Windows環境
   - npm/yarnのグローバルパッケージ設定
   - VSCode拡張機能の設定

2. WSL固有の設定
   - ネットワークポート転送の設定
   - ファイルシステムのパフォーマンス最適化
   - メモリ割り当ての調整
   - プロセス管理の設定

### トラブルシューティング
1. プロセス管理
   - 実行中プロセスの確認方法
   - プロセスのクリーンアップ手順
   - ポート競合の解決方法 (`EADDRINUSE`): `netstat -ano | findstr "<ポート番号>"` でプロセスID (PID) を特定し、`taskkill /PID <PID> /F` で強制終了する。
   - メモリリークの対処

2. Windows環境の問題
   - npm/yarnのパッケージ問題
   - ポート使用状況の確認
   - パーミッション関連の問題

3. WSL環境の問題
   - WSLとWindowsの連携問題
   - ファイルパーミッションの問題
   - ネットワーク接続の問題
   - パフォーマンスの問題

3. テスト実行時の注意点
   - プロセスの分離実行
   - リソースの解放確認
   - エラーログの確認方法
   - 再試行メカニズムの利用
   - **ES Module環境での設定ファイル:** `package.json` で `"type": "module"` を指定している場合、CommonJS形式の設定ファイル（例: `babel.config.js`, `webpack.config.js`）は `.cjs` 拡張子に変更する必要がある (`babel.config.cjs`, `webpack.config.cjs`)。ESLint設定 (`eslint.config.js`) 内でこれらの設定ファイルを読み込む場合は、`requireConfigFile: true` を指定する。
   - **CIスクリプトでのサーバー起動:** E2Eテストなどで開発サーバーが必要な場合、`concurrently` と `wait-on` を使用してサーバーを起動し、準備完了を待機する。
   - **テストセレクタ:** Puppeteerテストで要素を待機する場合、クラス名よりも `data-testid` 属性を使用する方が安定性が高い。

### IDE/エディタ
1. VSCode推奨設定
   - Remote - WSL拡張機能
   - WSL固有の設定
   - デバッグ設定
   - 必要な拡張機能：
     - ESLint
     - Prettier
     - TypeScript
     - GitLens
     - Remote - WSL

### 環境構築手順
1. リポジトリのクローン
```bash
git clone [repository-url]
cd starmap
```

2. WSL環境設定（Windows）
```bash
# WSL2のインストールと設定
wsl --install
wsl --set-default-version 2

# 開発環境のセットアップ
sudo apt update
sudo apt install nodejs npm
```

3. フロントエンド環境
```bash
npm install
```

4. 環境変数の設定
   - プロジェクトルートに `.env` ファイルを作成し、Supabase の接続先を設定
   ```dotenv
   REACT_APP_SUPABASE_URL=https://<project-ref>.supabase.co
   REACT_APP_SUPABASE_KEY=sb_publishable_...
   ```

### 開発サーバー
```bash
npm run dev
```

## ツール群

### CI/CD
1. GitHub Actions
   - ビルド自動化
   - テスト実行
   - コードスタイルチェック
   - **ローカル実行:**
     - フロントエンド: `npm run ci:frontend` (Lint, Test, Build) - サーバー起動とテスト実行を連携済み。

2. コード品質
   - ESLint（JavaScript/TypeScript, v9 flat config形式の `eslint.config.js` で設定済み, `@babel/eslint-parser` 使用）
   - Prettier（コードフォーマット）
   - TypeScript（型チェック）

3. テストカバレッジ
   - Jest Coverage

### モニタリング
1. エラー監視
   - コンソールログ
   - エラートラッキング
   - パフォーマンスモニタリング

2. パフォーマンス計測
   - React DevTools
   - Chrome DevTools
   - WebGL Inspector
   - React Native Debugger

### セキュリティ
1. 依存関係チェック
   - npm audit
   - Snyk

2. コードスキャン
   - CodeQL
   - SonarQube
   - OWASP依存関係チェック

## データソース

### 天体データ
1. スターカタログ
   - HYG Database
   - Yale Bright Star Catalog
   - Hipparcos Catalog

 2. 補助データ
    - 星座線データ（`supabase/setup.sql`）
    - 星座境界データ
    - 天体名データ（多言語、`supabase/setup.sql`）

## デプロイメント

### クラウドデプロイ
1. フロントエンド（Vercel）
   - 環境変数による設定管理
     - `REACT_APP_SUPABASE_URL`：Supabase の Project URL
     - `REACT_APP_SUPABASE_KEY`：Supabase の Publishable key
   - ビルド設定
     - ビルドコマンド：`npm run build`
     - 出力ディレクトリ：`dist`
     - ルートファイル：`index.html`
   - CI/CD連携
     - GitHub連携
     - プレビューデプロイ
     - 自動デプロイ

2. データベース（Supabase）
   - 無料プラン（利用の少ない状態が1週間続くと一時停止）
   - `supabase/setup.sql` を SQL Editor で実行し、テーブルと初期データを作成

### ビルド設定
1. フロントエンド
   - webpack本番設定
   - アセット最適化
   - コード分割
   - 環境変数の注入（DefinePlugin）

### 配布
1. Webアプリケーション (PC/モバイル)
   - レスポンシブデザイン
   - Progressive Web App (検討中)
   - Vercelホスティング

## バージョン管理

### Git戦略
1. ブランチ管理
   - main（プロダクション）
   - develop（開発）
   - feature/*（機能開発）
   - bugfix/*（バグ修正）
   - hotfix/*（緊急修正）

2. バージョニング
   - セマンティックバージョニング
   - CHANGELOGの維持
   - リリースタグ付け

3. コードレビュー
   - プルリクエストテンプレート
   - レビューチェックリスト
   - 自動レビュー割り当て
