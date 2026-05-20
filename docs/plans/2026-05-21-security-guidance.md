# 作業予定: セキュリティ指針の追記

- 作成日: 2026-05-21
- 担当: Claude (依頼者: waga)
- 種別: ドキュメントのみ

## 背景

依頼者から CSRF 対策の有無について確認があり、現状サンプル本体は GET のみで実害は無いが、今後の機能追加を見据えてセキュリティ方針をリポジトリに残すべきとの合意。

## 対応

1. `claude.md` (ワークフロー本体) に `セキュリティ対策` セクションを追加し、`大原則` と `やってはいけないこと` にも該当項目を追記する
2. `docs/specifications/authentication.md` に「CSRF 対策」セクションを追加し、Server Actions / Cookie SameSite / Origin 検証の選択肢を記述

## 影響範囲

- `claude.md` — 大原則 / 新セクション / やってはいけないこと
- `docs/specifications/authentication.md` — CSRF 節追加、変更履歴

## 完了条件

- [ ] claude.md に「セキュリティ対策」が独立セクションとして存在
- [ ] authentication.md の CSRF 節で対策の選択肢が読める
- [ ] PR は依頼者が作成 (本対応は push まで)
