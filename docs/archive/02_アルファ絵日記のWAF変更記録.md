# アルファ絵日記のWAF変更記録

種類: 記録
実施日: 2026-10-06
対象: acecore.netのアルファ絵日記と共有Alpha Chat用WAFルール

2026年10月6日に確認したアルファ絵日記のWAF設定と、適用前後の差を記録します。

## 目的

該当なし

## 対象と方法

WAFはリポジトリ設定からactive状態を断定できない。2026-10-06の変更前のCloudflare API readでは、`acecore.net`の有効rule `aff68656a65042b1a7c144e77d860881`（version 3）が`POST /api/alpha-chat`、`POST /api/alpha-diary`、`GET /api/alpha-diary-image/*`を合算し、IP・data center単位で5 requests / 10 seconds超を10秒blockしていた。本文と画像で枠を共有するため、日付の連続閲覧で画像だけが先に止まることがある。

## 経過

該当なし

## 結果

同日、ユーザー指定の10 requests / 10 secondsへ緩和した。rule version 4では画像GETを対象から外し、二つのPOST APIをIP・data center単位で10 requests / 10 seconds超で10秒blockする。Cloudflare APIで適用後の式、閾値、期間、action、enabledを読み直して確認済み。現在のFree planではrate limiting ruleは1件、counting periodとblock durationは10秒に限られるため、以前の初期案の120 requests / 60 secondsによる画像専用ruleはそのまま追加できない。[Cloudflareのplan別制限](https://developers.cloudflare.com/waf/rate-limiting-rules/)を確認する。

## 判断

該当なし

## 残件

該当なし

## 参照

- [アルファ絵日記運用](../04_運用設計/04_アルファ絵日記運用.md)
