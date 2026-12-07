# Repository Guidelines

このリポジトリはエースサーバーポータルの Astro 静的サイトです。AI エージェントや自動化ツールは、変更前にこのファイルを確認してください。

## 基本方針

- ユーザー指示、issue/PR 本文、チェックリストを受け入れ条件として扱い、このファイルより具体的な現在の指示を優先する。
- GitHub 上のユーザー向け文章（issue、pull request、コメント、レビュー返信、作業報告）は、明示がない限り日本語で書く。
- 既存の Astro、TypeScript、Tailwind CSS v4、Sveltia CMS、Cloudflare Pages 構成に合わせ、差分は目的に必要な範囲に絞る。
- 関連のない整形、リファクタリング、生成物更新を混ぜない。
- 既存の未コミット変更や別 branch の作業を戻さない。
- 失敗した検証、未実施の確認、外部要因による制約は隠さず報告する。

## Stories の執筆

`src/content/stories/` の新規記事・改訂では、[読みものの執筆・参考リンク・公開方針](docs/04_運用設計/05_読みものの執筆・参考リンク・公開方針.md)を読む。参加・遊び方・トラブルなど読者の疑問に答え、関連する参考URLをSEO改善の標準施策として掲載する。過去の出来事と現在の案内を分け、WIKIの可変情報を複製しない。通常は日本語正本だけを編集し、npm run prepare:translation で引継ぎ記録を生成する。翻訳本文と既存の sourceHash は維持し、main 統合後に既存の翻訳処理へ渡す。多言語の更新を明示されたときは、対象訳を更新して通常の翻訳検証を通す。

## CMS とコンテンツ

- 固定ページの通常編集も日本語正本を変更し、npm run prepare:translation で自動翻訳へ引き継ぐ。固定ルートの追加・削除はルートとリンクの移行を明示する。
- CMS 編集対象は `src/content/pages/*.json` と `src/content/site/*.json` を正とする。
- CMS JSONはGitHub GraphQL readで本文が省略されない448 KiB以下に限定し、runtime validatorと回帰テストの上限を同期する。
- CMS content の shape は `src/content.config.ts` の Astro Content Collections schema に合わせる。
- 複数ファイルをまたぐ制約（slug とファイル名、内部リンク、CMS config の公開フィールドなど）は `npm run validate:content` で確認する。
- 公開 URL は `slug` ベースの route を正とし、CMS editable content に `path` を戻さない。
- `main` は本番ソースの唯一の正とし、Cloudflare Pages の production deploy 元も GitHub 連携の `main` にする。
- CMSログインはAcecoreID / Accessで統一する。署名済み連携GitHub数値IDからrepositoryの現在push権限を毎回照合し、共通admin権限で置き換えない。
- CMS のpublication branchは `main` にし、同一originのREST / GraphQL proxyがGitHub user、repository権限、書き込みpath、最新HEADを検証して、CMS管理対象とproxyが生成する翻訳引継ぎだけをexpected HEAD付きの1 commitで `main` へ直接保存する。
- Sveltia CMSではEditorial Workflowが未実装のため、`publish_mode: editorial_workflow` の設定だけで保存経路を成立させたと判断しない。
- Cherry / HattのCloudflare Access認証型とは認証情報とbackend actorを共用しない。content-only制約とatomicなdirect commitという書き込み方針だけを揃える。
- `cms-content` のような恒久的な CMS 投稿受け皿 branch は使わない。
- source code、schema、CMS設定、workflowの変更はPRとCIを通して `main` に入れる。direct commitはproxy allowlist内のCMSコンテンツとメディア、およびproxy自身が補う翻訳引継ぎに限定する。
- GitHub Appはrepository単位で分離する。Portal専用WorkerがContents writeだけの短期installation tokenを発行し、PagesはPrivate Service Bindingで取得する。App private keyはPagesへ配布しない。

## 検証

- サイト出力に影響する変更では原則 `npm run build` を実行する。
- Markdown、JSON、YAML、Astro、TypeScript、CSS を変更した場合は `npm run format:check` を実行する。
- CMS/content/schema/route/link に関わる変更では `npm run validate:content` を実行する。
- コミット前に `git diff --check` を実行する。
- Windows sandbox で `spawn EPERM` が出た場合は、同じコマンドを権限付きで再実行して環境要因か切り分ける。

## PR 作成

- PR タイトルと本文は日本語で書き、`.github/pull_request_template.md` に沿って関連 Issue、概要、確認、補足を簡潔に書く。
- PR は draft で作成してよい。差分レビューと必要な検証が通ったら、ユーザー指示の範囲で ready にしてよい。
- 実行したコマンドは省略せず書く。実行していない検証は「未実施」と明記する。

## 共通SEO・執筆ガイドの参照

新規記事・改訂の共通方針は、[共通執筆ガイド](https://github.com/acecore-systems/seo-content-ops/blob/main/docs/01-writing-guide.md) と [このサイトの補足](https://github.com/acecore-systems/seo-content-ops/blob/main/docs/sites/aceserver-portal.md) を確認する。

実装、コンテンツschema、翻訳、検証、CMS、公開手順は、このrepoの最新のguidanceとローカルガイドを正本とする。共通ガイドの参照だけで、変更・翻訳・公開の権限や経路を追加しない。

参照先は非公開repoのため、閲覧権限がない場合や取得できない場合は、読めなかった資料を明記し、このrepoの既存ガイドに従う。読者向けの公開参考資料を非公開のガイドリンクへ置き換えない。

## 日本語SEO改訂の例外

週次SEOは日本語の改訂・校閲・Draft PRまでとし、[翻訳引き継ぎ手順](docs/seo-translation-handoff.md)に従って統合後の既存自動翻訳へ渡す。8言語の同時改訂は要求しない。元訳のhashは保持し、翻訳待ち宣言と実原稿を照合する。
