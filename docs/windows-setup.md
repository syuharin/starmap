# Windows環境セットアップガイド

## 必要なソフトウェア

以下のソフトウェアをインストールしてください：

1. Node.js v22.15以上
   - [Node.js公式サイト](https://nodejs.org/)からLTS版をダウンロード
   - コマンドプロンプトで`node --version`を実行して、インストールを確認

2. Git for Windows
   - [Git公式サイト](https://git-scm.com/download/win)からインストーラーをダウンロード
   - コマンドプロンプトで`git --version`を実行して、インストールを確認

3. Visual Studio Code
   - [VS Code公式サイト](https://code.visualstudio.com/)からインストーラーをダウンロード
   - 以下の拡張機能をインストール：
     - ESLint
     - Prettier
     - TypeScript
     - GitLens

## プロジェクトのセットアップ

1. プロジェクトのクローン
```cmd
git clone [repository-url]
cd starmap
```

2. Node.jsパッケージのインストール
```cmd
npm install
```

3. 環境変数の設定
   - プロジェクトルートに `.env` という名前のファイルを作成し、以下の内容を記述します（公開用キーのみ。`sb_secret_` で始まるキーは使わないこと）。
     ```dotenv
     REACT_APP_SUPABASE_URL=https://<project-ref>.supabase.co
     REACT_APP_SUPABASE_KEY=sb_publishable_...
     ```
   - Supabase のプロジェクトがない場合は、[README](../README.md) の「データベース（Supabase）」の手順で作成します。

4. 開発サーバーの起動
```cmd
npm run dev
```

## アクセス方法

- http://localhost:3002

## トラブルシューティング

1. Node.js関連のエラー
   - `node_modules`を削除して`npm install`を再実行
   - 必要に応じて`npm cache clean --force`を実行

2. ポート競合
   - 使用するポート（3002）が他のプロセスで使用されていないか確認
   - タスクマネージャーで確認し、必要に応じて該当プロセスを終了

3. データを取得できない
   - `.env` の `REACT_APP_SUPABASE_URL` と `REACT_APP_SUPABASE_KEY` が正しいか確認し、変更した場合は開発サーバーを起動し直します。
   - Supabase の管理画面で、プロジェクトが一時停止していないか確認します。

## 開発のヒント

1. VSCodeでの開発
   - プロジェクトフォルダをVSCodeで開く
   - ESLintとPrettierの設定を有効化

2. デバッグ
   - VSCodeのデバッグ機能を使用
   - ブラウザの開発者ツールを活用

3. コード変更
   - フロントエンド：ホットリロードが有効
   - `.env`・webpackの設定：変更後は開発サーバーを再起動
