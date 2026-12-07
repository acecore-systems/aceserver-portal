このリポジトリはエースサーバーポータルの Astro 静的サイトで、Cloudflare Pages にデプロイされています。

変更前に `AGENTS.md` を確認してください。要点は次の通りです。

- GitHub 上のユーザー向け文章は、明示がない限り日本語で書く。
- PR タイトルと本文は日本語にし、関連 Issue、概要、確認、補足を簡潔に書く。
- 差分は目的に必要な範囲に絞り、既存の Astro、TypeScript、UnoCSS、Sveltia CMS 構成を尊重する。
- 日本語原本の通常編集では翻訳本文と既存の sourceHash を保持し、npm run prepare:translation で引継ぎ記録を生成する。明示的に翻訳が依頼された場合は対象訳と対応する sourceHash を更新し、通常の翻訳検証を通す。
- CMS content の shape は `src/content.config.ts` を正とし、横断制約は `npm run validate:content` で確認する。
- CMS JSONはGitHub GraphQL readで本文が省略されない448 KiB以下に限定し、runtime validatorと回帰テストの上限を同期する。
- CMSログインはAcecoreID / Accessとし、保存は同一origin proxyが署名済み連携GitHub ID・現在push権限を再検証し、Portal専用Worker発行のrepository限定Contents-only installation tokenで、CMS管理対象だけをexpected HEAD付きで `main` へ直接commitする。source code、schema、CMS設定、workflowは従来どおりPRとCIを使う。
- サイト出力に影響する変更では `npm run build` を実行する。
- CMS/content/schema/route/link に関わる変更では `npm run format:check`、`npm run validate:content`、`npm run build` を確認する。
- docs/template のみなら対象ファイルの format check と `git diff --check` を行う。
