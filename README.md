# エースサーバーポータル

エースサーバーの公式ポータルサイトです。Astro 7 + Tailwind CSS v4 + Sveltia CMS で構成しています。

コンテンツ・CMS・翻訳の変更と検証は [AGENTS.md](AGENTS.md) の方針を確認してください。

## UI スタイル

Tailwind CSS v4 は Astro の Vite プラグインで統合しています。共通の色、書体、
重み、遷移時間は `src/styles/global.css` の `@theme` に定義し、既存の共通ボタン・
パネル規約は同ファイルの `@utility` に集約しています。`@import "tailwindcss"` による
Preflight を採用し、サイト固有のグローバル基準・キーボードフォーカス・reduced motion
のルールも同ファイルで維持します。

## 開発

Node.js 24.22.1 以上を使用してください。リポジトリの固定バージョンは `.node-version` に記載しています。

```bash
npm install
npm run dev
```

## ビルド

```bash
npm run build
npm run preview
```

## 検証

```bash
npm run format:check
npm run validate:content
npm run build
```

CMS content の shape は `src/content.config.ts` の Astro Content Collections schema で検証します。
`validate:content` は slug とファイル名、内部リンク、CMS config など複数ファイルをまたぐ制約を確認します。

## 主なページ

| ページ                        | パス                         |
| ----------------------------- | ---------------------------- |
| トップ                        | `/`                          |
| 動画                          | `/youtube-search-aceserver/` |
| ワールドマップ                | `/world-map/`                |
| 読みもの                      | `/stories/`                  |
| メインサーバーワールドマップ  | `/world-map-main/`           |
| 資源サーバーワールドマップ    | `/world-map-sigen/`          |
| RPGサーバーワールドマップ     | `/world-map-rpg/`            |
| ロビーワールドマップ          | `/world-map-lobby/`          |
| RPGサブワールドマップ         | `/world-map-rpg-sub/`        |
| Season Aワールドマップ        | `/world-map-season-a/`       |
| Season Creativeワールドマップ | `/world-map-season-a-c/`     |
| イベントワールドマップ        | `/world-map-event/`          |
| タイムアタック                | `/time-attack/`              |
| Sveltia CMS                   | `/admin/`                    |

エースサーバー固有の出来事やコミュニティ記事は
`src/content/stories/*.md` を正としてポータル内で公開します。Acecoreの
コーポレートサイトには本文を複製せず、旧URLから各記事へ転送します。
Storiesは日本語を正とするPR管理コンテンツです。日本語と8言語の翻訳を
ポータル内の言語別URLで公開し、Acecore側の旧記事URLも対応する言語版へ
301で転送します。翻訳は日本語正本のsource hashと構造をbuild前に検証します。

Storiesの新規執筆と改訂は、[読みものの執筆・参考リンク・公開方針](docs/04_運用設計/05_読みものの執筆・参考リンク・公開方針.md)に従います。読者の疑問に答える構成と関連する参考URLをSEO改善の標準施策として扱います。

### 翻訳PRの自動検証とマージ

通常の編集では日本語原本を編集し、npm run prepare:translation で引継ぎ記録を作ります。既存訳を保持したままPRを統合すると自動で翻訳を依頼します。

CMSが日本語正本を`main`へ直接保存すると、`Create Translation Task`がCopilotへ
8言語の追従PRを依頼します。`Merge Translation PR`は、Copilotの署名済みactor、
同一repositoryの`copilot/` branch、固定タイトル、タスク生成時に記録した日本語正本の
LF正規化SHA-256とHMAC署名、変更可能な翻訳ファイルの完全一致、`translations.ts`の
翻訳文字列以外にコード差分がないこと、GitHub Actions由来の`Build and Format`成功を
すべて確認した場合だけsquash auto-mergeを予約します。
対象の日本語正本が後から変わったPRはstaleとして閉じ、判定不能・余分な変更・CI失敗は
fail closedでマージしません。翻訳データのキーや配列構造を変える追加・削除は自動化せず、
通常の人手レビューで扱います。

タスク生成には`COPILOT_AGENT_TOKEN`、マージ操作にはrepositoryへinstallした
`Acecore Translation Bot`とRepository Secretsの`TRANSLATION_BOT_CLIENT_ID`、
`TRANSLATION_BOT_APP_PRIVATE_KEY`を使います。source contractの署名・検証には32 byte以上の
`PORTAL_TRANSLATION_CONTRACT_SECRET`を使います。CIやPR内容のreadは権限を分離したActionsの
`GITHUB_TOKEN`で行うため、Translation BotへChecks権限は付与しません。

## CMS

Sveltia CMS では `src/content/pages/*.json` と `src/content/site/*.json` を編集します。
メディアは `public/uploads/` に保存します。

CMSログインはAcecoreIDに統一し、Accessの署名済み連携GitHub数値IDからrepositoryの現在push権限を照合します。保存用の短期installation tokenはPortal専用WorkerからPrivate Service Bindingで取得し、App秘密鍵をPagesやブラウザへ配布しません。

告知は CMS の「告知」から編集します。表示/非表示、表示順、表示トーン、リンク、表示期間を `src/content/site/announcements.json` で管理します。表示期間は訪問者のブラウザ時刻で判定するため、デプロイ後も時刻到達時に切り替わります。

Cloudflare Pages のproduction / previewでは、build前に `public/admin/runtime-config.js` を生成してSveltia CMSを手動初期化します。CMSのpublication branchは常に `main` です。保存時は同一origin proxyがCMS管理対象だけを最新の `main` へ直接commitし、Cloudflare PagesのGitHub連携がproduction deployを開始します。生成ファイルはGit管理対象外です。

## アルファくん AI 案内チャット

サイト全体に右下固定のアルファくん案内チャットを表示します。アルファくんはエースサーバーのキャラクター案内役として、参加方法、ワールド、ルール、ストーリー導線を案内します。

`functions/api/alpha-chat.ts` は同一origin検証とD1レート制限を行った後、Private Service Binding `ALPHA_CHAT_SERVICE` を通じて共有Worker `aceserver-alpha-chat` だけを呼びます。共有Workerが人格、口調、質問分類、RAG、引用検証、現在選択中のOpenAI API直結GPT-6 Lunaによる生成、正史作成を一元管理します。将来は検証済みのCloudflare Workers AI文章モデルも明示設定できます。Portal側の会話model切替flagやローカルLLM生成はなく、Service Bindingがない場合や共有Workerの応答が壊れている場合は、選択localeの固定案内を返してfail closedします。

ブラウザは`Accept: text/event-stream`を指定し、Pages Functionは共有WorkerのSSE bodyをバッファせず転送します。生成deltaは平文で逐次表示し、共有Workerが検証を終えた`complete`イベントで最終表示と会話コンテキストを確定します。別モデルやPortal内のローカル生成への切替はありません。

チャットで使う検索index、しきい値、根拠選択は共有Worker側の設定です。Portal repositoryは公開corpusの生成と同期を所有しますが、ブラウザ入口では検索や回答生成を行いません。Aceserver WIKIは引き続きルール、コマンド、参加条件、ワールド詳細、運用情報の正です。

Portal固有の `/api/search` はチャットとは別機能で、`PORTAL_SEARCH_INDEX` と共有Workerの `VoyageEmbedding` service bindingを使って公開ページを検索します。Productionのqueryは `voyage-4-lite` / 1024次元で、Previewは検索を無効化します。失敗時に別の埋め込みモデルへ切り替えません。

Voyageの検索クエリ・文書同期・同期プローブでは、`config/ai-models.generated.json` の `search.embedding` を参照します。既存索引はVoyage 4 Lite・1,024次元です。配布設定が互換条件を満たさない場合は埋め込み送信前に停止します。モデル変更時は新しいモデルで文書を再埋め込みした索引を準備し、共有Workerと呼び出し元の参照先を合わせて切り替えます。既存のコーパスIDとBGE-M3索引の同期には従来の契約を使います。

`npm run build` は `dist/vector-corpus.json` まで生成します。同期先はBGEとVoyageの許可済み索引に限定し、`--confirm-production`、管理ID、corpusと削除計画を検証します。20%超の削除は対象indexとcorpusを含む承認済みplan SHA-256が一致した場合だけ許可します。複数索引を同期する際は `approved_plan_target` で承認対象を指定します。

`.github/workflows/sync-portal-vectorize.yml` は公開commitとcorpus versionを照合し、Productionの候補索引へ同期します。Repository Variable `ACESERVER_PORTAL_VECTORIZE_SYNC_ENABLED=true` に加え、Voyage側は `PORTAL_VOYAGE_SYNC_ENABLED=true` とGitHub Environment `cloudflare-portal-search-production` の `VOYAGE_API_KEY` が必要です。BGE同期は既定で継続し、依存が解消した後に `PORTAL_BGE_SYNC_ENABLED=false` で停止できます。BGEのみ・両方・Voyageのみのreceiptを分け、別構成の完了を流用しません。候補索引と公開corpusの一致、検索品質、共有bindingを確認してから切り替えます。障害時は検索modelと6索引のbindingを一緒にrevertし、旧索引は保持します。

本番custom domainの `/api/alpha-chat` へのPOSTは、`acecore.net` zoneのCloudflare WAF rate limiting rule `Rate limit Aceserver Alpha chat` で保護します。IP・colo単位で10秒に5 requestまでとし、超過時は10秒blockします。このruleはrepository外のCloudflare設定なので、zoneを再作成した場合は再設定してください。`pages.dev` のpreview URLはこのzone-level ruleの対象外です。

### 本番 CMS の保存と公開

- 本番ソースの正は `main` です。Cloudflare Pages の production deploy 元も GitHub 連携の `main` にします。
- Sveltia CMS は `backend.branch: main` と同一originのGitHub API proxyで運用します。現行SveltiaではEditorial Workflowが未実装のため、`publish_mode` には依存しません。
- proxyがGitHub App installation、対象repository、GitHub userのpush権限、Contents-only write権限、変更path、ファイル数、容量、最新HEADを保存直前に検証し、CMS管理対象のコンテンツとメディアだけを `main` へ1 commitで直接保存します。CMSからのJSON・画像削除は拒否し、参照確認を伴う通常のPull Requestで行います。
- CMS JSONはGitHub GraphQL readで本文が省略されないよう、1ファイル448 KiB以下に限定します。
- `expectedHeadOid` が最新の `main` と一致しない場合は保存せず、CMSの再読み込みを求めます。
- 通信結果が不明な場合は同じcommitを再送せず、固有のrequest IDをGitHub履歴と照合して成功を判定します。
- `main` pushを受けてCloudflare Pagesがproduction deployします。保存後は通常数分で公開サイトへ反映されます。
- source code、schema、CMS設定、workflowの変更はCMS proxyの許可対象外です。従来どおりbranchとPRを作り、CIの `format:check`、`validate:content`、`build` を通してからmergeします。

詳しい境界と障害時の扱いは [CMS直接公開運用](docs/04_運用設計/01_CMS直接公開運用.md) を参照してください。

設計文書の入口は [docs/README.md](docs/README.md) です。

## 環境変数

- `PUBLIC_SITE_URL`: 本番の canonical / sitemap 用 URL。未設定時は `https://asv.acecore.net` を使います。
- Production secrets: `CMS_GITHUB_APP_CLIENT_ID`、`CMS_GITHUB_APP_CLIENT_SECRET`、`CMS_GITHUB_APP_INSTALLATION_ID`、`CMS_OAUTH_STATE_SECRET`。Previewには設定しません。

移行の本番切替条件と旧認証へのロールバックは [AcecoreID管理ログイン移行](docs/acecoreid-admin-migration.md) を参照してください。旧OAuthの説明が残る運用資料より、この移行手順を優先します。

## CMS の下書きと予約公開

通常の保存は即時公開です。管理画面の「下書き・公開予約」から、日本時間で公開開始を指定できます。[操作と本番の有効化手順](publication/README.md)を参照してください。
