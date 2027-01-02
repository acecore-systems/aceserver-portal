# DynmapワールドJSONの一括読み取り

種類: 手順書
状態: 有効
確認日: 未確認

DynmapワールドJSONの一括読み取りを公開ホストへ導入し、検証・切り戻しを行う手順をまとめます。

## 目的

地図の読み取り先を変更した後も、Git連携の自動配備で同じ世代を維持し、旧データの誤配信を防ぎます。

## 前提

公開ホストで `DYNMAP_WORLD_BUNDLE_GENERATIONS` に `hostname=generation` を設定すると、既存World JSONのURLから一括オブジェクトの対象世界を返します。複数ホストはカンマで区切ります。この変数を設定していないホストは従来の個別ファイルを読みます。予約名前空間は有効化の有無にかかわらず直接アクセスできません。R2の別の公開入口も無効であることを適用前に確認してください。

## 手順

### 運用を終えたシーズンα

`mc-map-season-a.acecore.net` は旧リンクの転送だけに使います。トップと `/index.html` からは、座標などのクエリを引き継がずにポータルの地図一覧へ転送します。JSON、画像タイル、その他の旧パスは410を返し、R2を読みません。ポータルの旧ページは9言語とも対応する言語の地図一覧へ移します。

稼働中の `season-a-c`（Season Creative）は別のホストです。世代指定、R2接続、公開案内、状態取得を維持します。旧ワールドと過去の地図データは保存します。

### 有効化

Workers Buildsのルートは `cloudflare/dynmap-r2-cache` です。通常の配備には `npx --prefix ../.. wrangler deploy --config wrangler.jsonc --keep-vars --strict` を使います。`--keep-vars` は実行時の世代設定を引き継ぎ、`--strict` はダッシュボードやスクリプトAPIからの変更を検出すると上書きを止めます。ビルド用の環境変数に世代を入れても配信先は変わりません。 [Workers Buildsの設定](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Wranglerの配備オプション](https://developers.cloudflare.com/workers/wrangler/commands/workers/)

世代を切り替えるときもWranglerを使います。ダッシュボードやスクリプトAPIで変数だけを直接書き換えると、次回の自動配備が止まります。レビューした原本から `wrangler versions upload` に `--keep-vars --strict` と `--var` で変更後のホスト一覧全体を渡し、トラフィックを移す前に変更対象と残りのホストを照合します。実際の値をGitやログに残さないでください。

初回はこの変数を空に保ちます。Dynmapで期間限定の `test` を行い、ストレージの認証済み読み取りで同じ時点の本文・時刻・天候・プレイヤー・イベントを個別JSONと比較します。継続する場合は新世代の `dual` で両方のJSONがそろい、新しい同じ周期のデータで応答できることを確認した後、対象ホストだけランタイム変数に追加します。既存URLと読み取りを確認した後、次の通常起動でDynmapを `bundle` に変更します。

## 検証

### 自動配備が競合で停止したとき

1. Workers Buildsの失敗ログで `last updated via the script API` や `Aborting the upload operation because of conflicts` を確認します。CIの `--dry-run` で検査できるのは、ビルドとローカル設定までです。競合を確認できない場合は、失敗した工程を先に調べます。
2. リポジトリのルートで `npm run check:dynmap:deployment` を実行します。運用端末の `CLOUDFLARE_ACCOUNT_ID` と読み取り権限のある `CLOUDFLARE_API_TOKEN` を使い、配備元、単一版への100%配信、互換設定、R2接続と世代指定を照合します。7ホストすべてが一括モードの構成を前提とします。途中移行や世代変更中の差分を自動承認しません。
3. 稼働版のIDを記録し、承認されたコミットで `npm ci` を実行します。Workerのディレクトリで次のコマンドを使い、生成したモジュールと稼働中のコードをバイト単位で比較します。直前の操作で何が変わったかを確認し、説明できない差分があれば停止します。

   ```sh
   npx --prefix ../.. wrangler deploy --config wrangler.jsonc --keep-vars --strict --dry-run --outdir ../../.wrangler/dynmap-compare
   ```

4. 同一コードの復旧が承認された場合だけ、同じディレクトリで下記を実行します。この候補作成だけは `--strict` を付けず、通常の配備設定は維持します。登録直後にサービス情報のETagと更新元は最新の候補版を指します。実際に配信中の版と割合は配備履歴から確認します。候補のUUIDを渡した検査では、この2つを区別して照合します。

   ```sh
   npx --prefix ../.. wrangler versions upload --config wrangler.jsonc --keep-vars --outdir ../../.wrangler/dynmap-candidate
   # 出力された候補版のUUIDを入力する
   read -r CANDIDATE_ID
   npm --prefix ../.. run check:dynmap:deployment -- "$CANDIDATE_ID"
   ```

5. 出力したコードが手順3と一致し、候補の検査が成功し、稼働版が手順3のままであることを確認してから `npx --prefix ../.. wrangler versions deploy "${CANDIDATE_ID}@100%" --config wrangler.jsonc` で切り替えます。失敗時は配備履歴を先に確認し、同じ操作を重ねません。
6. ルートで `npm run check:dynmap:deployment` を再実行し、各ホストのトップ、`standalone/dynmap_config.json`、各ワールドのJSONと更新時刻を切替前と比較します。新しい配備で障害が発生した場合は、他の配備が入っていないことを確かめ、手順3で記録した稼働版に戻します。最後にGit連携の通常ビルドの成功と配備先を確認します。

地図のトップが開けても、発行元のサーバーが停止して一括データが古くなるとワールドJSONは503になります。配備前からの503は、対象サーバーの稼働予定、最終発行時刻、R2の現在世代の順に確認します。

### 読み取りの上限と費用

- 一括モードは、GET、HEAD、304のいずれでも現在の世代をR2から1回読み取ります。設定、マーカー、タイル、その他の静的ファイルは従来の経路です。
- 一括オブジェクトは512 KiB・64世界までです。範囲付きR2 GETで高々上限+1バイトを要求します。欠落、壊れたデータ、不正な時刻、保護された本文、上限超過では503を返します。
- R2 Class Bの回数とWorkerリクエスト数は定常状態で従来どおりです。個別より大きなR2レスポンスのデコードと本文ETagの算出に追加CPUがかかるため、試験ではWorkerのCPU、HTTPエラー、レイテンシ、R2の読み取り・書き込みを同時に確認します。 [R2料金](https://developers.cloudflare.com/r2/pricing/) · [Workers料金](https://developers.cloudflare.com/workers/platform/pricing/)

## 切り戻し

切り戻す場合はDynmapの個別発行を再開し、全世界の個別JSONが最新であることを確認してから対象ホストの世代指定を外します。移行中に世代指定と発行がそろわない場合、新しい世代が利用可能になるまで503です。期限内の一括オブジェクトで指定世界が存在しない場合は404を返します。旧一括世代と旧個別ファイルへの自動フォールバックはありません。結果に `no-store` を指定し、手元の条件付き要求には個別の本文ETagで応答します。

## 参照

該当なし
