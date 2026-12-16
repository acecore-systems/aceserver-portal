# タイムアタック

種類: 仕様
状態: 有効
確認日: 未確認

Minecraft プラグイン race_timer の記録をポータルで公開するための、ページ構成、データ保存、Webhook と読み取り API の契約を示します。
本番化の手順は [タイムアタック連携運用](04_運用設計/10_タイムアタック連携運用.md) を参照してください。

## 全体像

```text
race_timer（自宅系サーバー）
  │ 記録更新 → デバウンス → コース単位の全量スナップショット
  │ POST /api/time-attack/webhook（HMAC-SHA256 署名、HTTPS、外向き通信のみ）
  ▼
Cloudflare Pages Functions ── D1（SEARCH_RATE_LIMIT_DB の time_attack_* テーブル）
  ▲ GET /api/time-attack/courses, /api/time-attack/course?id=…, /api/time-attack/head/<hash>.png
  │
静的ページ /time-attack/ と /time-attack/<id>/（コース情報はビルド時、記録は閲覧時に取得）
```

- 送信方向はプラグインからポータルへの push に限る。ポータルからゲームサーバーへの接続は不要で、ポートフォワーディングした自宅系サーバーを公開 API として晒さない。
- 記録はページの再ビルドを伴わずに反映する。Webhook が D1 を更新し、ページは閲覧時に読み取り API から最新値を取る。これが「プラグインがページ更新を促す」経路である。
- コース情報（表示名・マップ・スクリーンショット・説明）の正本はポータルの CMS コンテンツ `src/content/site/time-attack.json` に置く。記録の正本はプラグインの SQLite に置き、ポータルの D1 はその写しとする。

## コースの識別

- プラグインのコース名を **コース ID** として扱う（1〜32 文字。英数字、`_`、`-`、かな、漢字、`ー`）。プラグインの数値 ID は削除後に再利用されるため使わない。
- ポータルに公開するコースは `time-attack.json` に登録したものだけとする。D1 に記録があっても未登録のコースはページに出さない。
- プラグイン側でコース名を変えた場合、旧 ID の記録は削除扱いで送られ、新 ID で送り直される。ポータル側の `id` も合わせて変える。

## コース情報（CMS）

`src/content/site/time-attack.json`

```json
{
  "courses": [
    {
      "id": "spring-circuit",
      "name": "春のサーキット",
      "description": "1行目\n\n段落を空行で区切るプレーンテキスト",
      "map": {
        "src": "/uploads/time-attack/spring-map.png",
        "alt": "コース全体図"
      },
      "screenshots": [
        { "src": "/uploads/time-attack/spring-1.png", "alt": "スタート地点" }
      ]
    }
  ]
}
```

| フィールド    | 必須 | 内容                                                         |
| ------------- | ---- | ------------------------------------------------------------ |
| `id`          | 必須 | プラグインのコース名。重複不可。URL は `/time-attack/<id>/`  |
| `name`        | 必須 | レース場の名前                                               |
| `description` | 必須 | 説明。プレーンテキスト、空行で段落を分ける                   |
| `map`         | 任意 | レース場のマップ画像                                         |
| `screenshots` | 任意 | スクリーンショット（0 枚以上、カルーセル表示）。`alt` は必須 |

画像は CMS のメディア（`public/uploads/`）に置く。並び順は配列の順とする。

## ページ

日本語のみ（hreflang は `ja` のみ）。グローバルナビには載せない。

- `/time-attack/`: コース一覧。各コースのサムネイル（先頭のスクリーンショット）、名前、総合 1 位の記録とプレイヤー、参加者数を表示する。
- `/time-attack/<id>/`: コース詳細。スクリーンショットのカルーセル、マップ、説明、総合ランキング（順位・頭部アイコン・プレイヤー名・タイム・記録日）、区間ごとの最速記録。ランキングのプレイヤーを選ぶと、そのプレイヤーの区間ベストと、区間最速との差を表示する。
- 記録 API が無効・失敗のときは、コース情報だけを表示し「記録を取得できませんでした」と示す。
- トップページ（日本語のみ）の「サーバーでのレース記録」: 登録コースのうち記録が 1 件以上あるものから 1 つをランダムに選び、総合の上位 5 件を表示する。再読み込みのたびにコースが変わる。API の失敗、表示できるコースがない、記録が空のときは、セクションごと非表示にする。

## Webhook

`POST /api/time-attack/webhook`

### 署名

| ヘッダー                 | 内容                                                                                     |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| `Content-Type`           | `application/json`                                                                       |
| `X-TimeAttack-Timestamp` | 送信時刻（UNIX 秒、10 進整数）                                                           |
| `X-TimeAttack-Signature` | `v1=` + 小文字 16 進の HMAC-SHA256(secret, `"v1:" + timestamp + "." + 生の本文バイト列`) |

- 共有シークレットはポータルの Pages secret `TIME_ATTACK_WEBHOOK_SECRET` と、プラグインの `config.yml` の `portal.secret` に同じ値を置く。リポジトリと既定の設定値には入れない。32 バイト以上のランダム値とする。
- ポータルは時刻差が ±300 秒を超える要求を拒否し、署名を定数時間で比較する。
- 本文の上限は 512 KiB。

### 本文（version 1）

```json
{
  "version": 1,
  "generatedAt": 1765790000000,
  "courses": [
    {
      "id": "spring-circuit",
      "deleted": false,
      "mode": "TIME_ATTACK",
      "laps": 3,
      "checkpoints": 4,
      "orderedCheckpoints": true,
      "records": [
        {
          "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5",
          "name": "Notch",
          "laps": 3,
          "totalMs": 83456,
          "recordedAt": 1765789000000,
          "skin": "a1b2…（textures.minecraft.net/texture/ の後ろの 16 進 hash、不明なら null）"
        }
      ],
      "segmentBests": [
        {
          "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5",
          "segment": 0,
          "ms": 12345
        }
      ],
      "wrHistory": [
        {
          "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5",
          "name": "Notch",
          "laps": 3,
          "totalMs": 83456,
          "achievedAt": 1765789000000
        }
      ]
    },
    { "id": "old-course", "deleted": true }
  ]
}
```

- `courses` は 1〜50 件。各要素はそのコースの**全量**で、ポータルは同じ ID の既存データを置き換える。差分ではないため、再送しても結果は変わらない。
- `deleted: true` のときは `id` 以外を省略でき、ポータルはそのコースの記録を消す。
- `mode` は `TIME_ATTACK` か `RACE`。`laps` は現在の有効周回数（周回無効なら 1）。`checkpoints` は CP 数で、区間数は `checkpoints + 1`。
- `records` はプレイヤーごと・周回数ごとの自己ベスト（プラグインの `records` テーブル）。`laps` が現在値と違う記録も含めて送り、ポータルは現在の `laps` と一致する記録だけをランキングに使う。
- `segmentBests` はプレイヤーごとの区間ベスト（`segment_bests`）。`segment` は 0 始まり（0 = 計測開始 → CP1、最後 = 最終 CP → GOAL）。順番強制 OFF のコースは空。
- `uuid` はハイフン付き小文字、`name` は 1〜16 文字（`segmentBests` には名前を持たない）。`totalMs` と `ms` は 1 以上 86,400,000 以下の整数。
- `wrHistory` は総合タイムの世界記録（WR）の推移で、任意。プレイヤーが WR を更新した時点の記録を、全 `laps` 分、`achievedAt`（UNIX ミリ秒）昇順で全量送る。最大 1000 件、`name` は 1〜16 文字、`totalMs` は上記と同じ範囲。省略時は空配列として扱い、既存の履歴を置き換える。区間の WR 推移は対象外。
- 期間限定挑戦の記録（`event_records`）は送らない。

### 古い送信の扱い

ポータルはコースごとに最後に適用した `generatedAt` を保持し、それ以下の `generatedAt` の要素は適用せず `skipped` に入れる。削除時も `generatedAt` は保持する。

### 応答

| 状態 | 本文                                            | プラグインの扱い             |
| ---- | ----------------------------------------------- | ---------------------------- |
| 200  | `{"ok":true,"applied":["id"],"skipped":["id"]}` | 成功                         |
| 400  | `{"ok":false,"error":"invalid_payload"}` など   | 送信内容の誤り。警告して再送 |
| 401  | `{"ok":false,"error":"invalid_signature"}` など | 設定の誤り。警告して再送     |
| 413  | `{"ok":false,"error":"payload_too_large"}`      | 警告して再送                 |
| 503  | `{"ok":false,"error":"disabled"}`               | 再送対象                     |

プラグインは 200 以外の応答と通信失敗のすべてで、失敗したコースを「未送信」に戻し、指数バックオフ（10 秒から倍々、最大 10 分）で再送する。送る内容は再送時点の最新の全量とする。全量の置き換えなので再送しても結果は変わらず、設定の誤り（400・401・413）も修正後に自動で回復する。誤りが続く間は、最大 10 分ごとに警告がログに出る。

## 読み取り API

すべて `GET`、`Cache-Control: public, max-age=15`。`TIME_ATTACK_ENABLED` が `"true"` でないときは 503。

### `GET /api/time-attack/courses`

```json
{
  "courses": [
    {
      "id": "spring-circuit",
      "laps": 3,
      "segments": 5,
      "entrants": 12,
      "updatedAt": 1765790000000,
      "top": {
        "uuid": "…",
        "name": "Notch",
        "totalMs": 83456,
        "recordedAt": 1765789000000,
        "skin": "…"
      }
    }
  ]
}
```

`top` は記録が無ければ `null`。`entrants` は現在の周回数での記録人数。

### `GET /api/time-attack/course?id=<コース ID>`

```json
{
  "course": {
    "id": "spring-circuit",
    "mode": "TIME_ATTACK",
    "laps": 3,
    "segments": 5,
    "orderedCheckpoints": true,
    "updatedAt": 1765790000000
  },
  "ranking": [
    {
      "rank": 1,
      "uuid": "…",
      "name": "Notch",
      "totalMs": 83456,
      "recordedAt": 1765789000000,
      "skin": "…"
    }
  ],
  "segmentRecords": [
    { "segment": 0, "ms": 12000, "uuid": "…", "name": "Notch", "skin": "…" }
  ],
  "playerSegments": { "<uuid>": [12345, null, 15000, 16000, 20111] },
  "wrHistory": [
    {
      "achievedAt": 1765780000000,
      "totalMs": 85000,
      "uuid": "…",
      "name": "Notch",
      "skin": "…",
      "diffMs": null
    },
    {
      "achievedAt": 1765789000000,
      "totalMs": 83456,
      "uuid": "…",
      "name": "Notch",
      "skin": "…",
      "diffMs": -1544
    }
  ]
}
```

- `ranking` は `totalMs` 昇順、同タイムは `recordedAt` 昇順。同タイムは同順位とする。
- `segmentRecords` は区間ごとの最速（同タイムは先にランキング上位のプレイヤー）。記録の無い区間は含めない。
- `playerSegments` は区間数の長さの配列で、記録の無い区間は `null`。プレイヤー名は `ranking` から引く。ランキングにいないプレイヤーの名前は `null` になり得る。
- `wrHistory` は現在の `laps` の WR 推移を `achievedAt` 昇順で返す（同値は `totalMs` 昇順）。`diffMs` は直前の WR との差（ミリ秒、負数 = 短縮）で、最初の行は `null`。`skin` は `time_attack_records` の同じ UUID から引き、無ければ `null`。履歴が無ければ空配列。
- 未知の ID は 404。

### `GET /api/time-attack/head/<hash>.png`

- `<hash>` は 16 進 32〜64 文字。`https://textures.minecraft.net/texture/<hash>` からスキンを取得し、顔（8×8）と帽子レイヤーを合成した 8×8 の PNG を返す。表示側は `image-rendering: pixelated` で拡大する。
- 成功時は `Cache-Control: public, max-age=31536000, immutable`、Cache API にも保存する。取得失敗は 404 で、表示側は既定のアイコンに差し替える。

## D1 テーブル

`migrations/time-attack/0001_time_attack.sql` を参照。

- `time_attack_courses`: コース ID、モード、周回数、CP 数、順番強制、最後に適用した `generated_at`、`updated_at`、削除フラグ。
- `time_attack_records`: (course_id, uuid, laps) ごとの自己ベスト、名前、記録時刻、スキン hash。
- `time_attack_segment_bests`: (course_id, uuid, segment) ごとの区間ベスト。
- `time_attack_wr_history`: コースごとの総合 WR の推移（course_id, laps, uuid, name, total_ms, achieved_at）。

コースごとの置き換えは D1 の `batch()` で 1 トランザクションにまとめる。

## プラグイン側（race_timer）

- `config.yml` の `portal:` で設定する。既定は無効。

  ```yaml
  portal:
    enabled: false
    url: '' # 例: https://<ポータルのホスト>/api/time-attack/webhook
    secret: ''
    debounceSeconds: 10
    timeoutSeconds: 10
  ```

- `url` は `https://` 必須（`http://localhost`・`http://127.0.0.1` のみ試験用に許可）。`enabled` が真でも `url` か `secret` が空なら送信しない。
- 自己ベスト・区間ベストの更新、プレイヤーやコースの記録消去、コースの削除・名前変更・周回数や CP 構成の変更で、そのコースを「未送信」にする。最後の変更から `debounceSeconds` 秒後にまとめて送る。
- スナップショットはメインスレッドで組み立て、送信は `java.net.http.HttpClient` の非同期送信で行う。メインスレッドを待たせない。
- 起動時（有効時）と `/race portal sync` で全コースを未送信にする。`/race portal status` で送信状態、`/race portal reload` で設定を読み直す。いずれも OP 権限。
- スキン hash は、プレイヤーのログイン時と完走時にプロフィールのテクスチャ URL から取り、プラグインの SQLite に保存する。
