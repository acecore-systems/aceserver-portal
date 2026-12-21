# PortalのOpenAI Batch翻訳

種類: 手順書
状態: 有効
確認日: 未確認

Portalの翻訳をOpenAI Batchへ切り替える設定と、結果の回収・再試行の手順をまとめます。

## 目的

日本語正本の既存受付条件を維持する。CMSの直接保存、検証済みの通常編集・週次SEO引き継ぎ、明示的な手動受付が対象。日本語原文と受付差分を署名し、固定コンテンツは既存訳のsourceHashを基準に未反映の編集をまとめる。URL、コード、Markdown内のHTML構造は保護し、内部リンクはPortalの既存ルールでロケール化する。

## 前提

該当なし

## 手順

### 設定

- PortalのActions secret `OPENAI_TRANSLATION_API_KEY` に、翻訳専用OpenAIプロジェクトのキーを登録する。FilesとBatchの読み書きが必要。既存のPortal Translation Bot Appと `PORTAL_TRANSLATION_CONTRACT_SECRET` を使う。
- デフォルトブランチから [Collect Portal Translation Batch](../.github/workflows/collect-openai-translation-batch.yml) の資格確認を実行する。FilesとBatchの一覧へGETだけ行い、応答本文やIDをログへ出さない。
- 資格確認に成功してから、PortalのActions variable `PORTAL_OPENAI_TRANSLATION_ENABLED` を `true` にする。設定前の新規受付は既存Copilotを使う。切替後にOpenAIが利用できない場合は受付ジョブが失敗する。経路の切替前に既存Copilot翻訳PRと回収中のBatchを確認する。
- 中央配布の `portal.translation.batch` を [ai-model-routerの配布コミット](https://github.com/acecore-systems/ai-model-router/blob/ab307da2d31c0cc6aff81531651b610950eae437/dist/consumers/aceserver-portal.json) に固定している。OpenAI Responses Batchを翻訳・校閲とも GPT-6.2 Sol の medium で実行する。

### 回収と再試行

毎時17分の定期回収では、軽量ランナーでjournalのツリーを確認する。未処理分のactiveディレクトリが存在しないと確認できた場合だけ本回収を省く。照会失敗時と手動回収時は通常どおり回収する。専用のjournal branchに署名済み受付、Batchと入力ファイルの識別子、処理結果を保存する。完了済み証跡は別ディレクトリに保管する。作成応答を失った場合は元の入力ファイルとmetadataで照合し、追加投入を止めたまま回収する。

期限切れ時に実行済みの行を `custom_id` で保存済み結果から復元する。エラーファイルが明示した `batch_expired` の行のみ、回収ワークフローの `check_credentials` をオフにし、ログに出た `retry_key` を入力して再試行できる。一工程につき一回、最大20行。翻訳・校閲の各投入は最大80行、400 KB、1行あたり最大6,000出力トークン、推定3 USDを上限とする。料金基準は[OpenAIの短文脈Batch価格](https://developers.openai.com/api/docs/pricing)を参照。回収期限は受付後5日。

校閲を通過した結果は、同じ受付につき1つのDraft PRになる。Portal専用Appの発行元、署名済み原文と変更ファイル、最新ソース、Portal CI、および検証済みheadを通常のマージワークフローで確認する。

## 検証

該当なし

## 切り戻し

該当なし

## 参照

該当なし

### Batch作成がHTTP 400で拒否された場合

翻訳の作成時にHTTP 400が返ったことをログと受付記録で確認し、原因を確認または切り分けるために再実行の承認を得た場合に限り、回収画面で `check_credentials` をオフにして `rejected_key` に対象の受付キーを指定する。タイムアウトや通信切断など結果が不明な場合は指定しない。期限切れ行の `retry_key` とは併用しない。

既存の署名、原本の版、Batch一覧、保存済み入力ファイルを照合する。一致するBatchがあれば回収し、未登録のときだけ受付記録に試行済みと書き込んでから、同じ入力ファイルを1回だけ再利用する。自動回収では再送しない。診断ログには固定の分類とHTTPステータスだけを出し、APIの生のエラー本文は出さない。

### 複数記事と容量上限

記事は1本ごとに8言語の依頼を作り、固定データは別にまとめる。最初の送信前に受付分を合計して80行・推定3米ドルの上限を確認する。個別ファイルが400 KBを超える場合は翻訳入力から補助資料の旧日本語だけを省く。日本語正本、既訳、校閲入力は切り捨てない。上限内に収まらなければ停止する。

請求・利用枠の拒否が出たら課金設定を確認し、同じ依頼を繰り返さない。別途レビューした8言語の翻訳がmainに反映されている場合は、各ファイルの先頭のsourceHashと日本語原本を照合し、回収時に受付を完了する。引き継ぎ記録に名前が残っているだけで未翻訳とは判断しない。
