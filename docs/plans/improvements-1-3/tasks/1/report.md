# Task 1 実装報告

## 変更内容

- `src/seatcount/seats.py` に、経路別に σ を推定する EM と BIC による席数選択、環境内で a と b を共有する格子探索を追加した。既存の `fit_grid_clouds` と `grid_k` は変更していない。
- 同ファイルに歩行距離、到着の向き、円周平均、向きの差を求める関数を追加した。`assemble_hands` は既存条件を満たした候補に `veto` を適用し、距離順の確定前に除いた全候補を `attrs["vetoed"]` に記録する。
- `scripts/06_seats.py` は席点と同じ範囲の歩行ステップを使い、最後の補正点からの歩行距離 `L` と、最後のピンを除いて補正した軌跡の終点手前 1 m の向き `head_deg` を CSV の末尾に追加する。既存の席点計算と描画処理は維持した。
- `outputs/06_seats/seat_points.csv` を再生成した。受け入れテストは編集していない。コミット、ブランチ切り替え、push は行っていない。

## 指定コマンド

次の3件はすべて Windows で uv が起動せず、出力なしで終了した。終了コードは `-1073741502`（`0xC0000142`）。サンドボックス外での実行申請も `approval request failed` で受け付けられなかった。

- `uv run pytest -q`
- `uv run ruff check src scripts tests`
- `PYTHONUTF8=1 uv run python scripts/06_seats.py`（cmd.exe で環境変数を設定して実行）

## 代替検証

Python 3.12.14 本体から `.venv/Lib/site-packages` と `src` を参照し、`python -c` で以下を実行した。Windows 依存 DLL の読み込みに失敗するため、検証プロセス内だけで WMI、ctypes、SciPy の低水準コールバックなどの読み込みを回避した。仮想環境やソースにこの対処は書き込んでいない。

- 受け入れテストと席数の既存テストは `pytest.main` で `-q tests/test_improvements.py tests/test_seats.py -p no:cacheprovider --durations=3` を実行し、`18 passed in 197.81s`。うち受け入れテストは10件。共有 σ の距離依存のテストに193.65秒を要した。この実行では使わない信号処理とクラスタリングのインポートを一時的に代替した。EM と BIC は実装したコードと実際の NumPy、SciPy の `logsumexp` で検証した。
- 既存テストは `pytest.main` で `-q --ignore=tests/test_improvements.py -p no:cacheprovider --tb=short --basetemp <一時パス>` を実行し、`50 passed in 2.58s`。初回は一時ディレクトリの権限で5件がセットアップエラーとなった。再実行では `outputs/` 内の一時ディレクトリに親の権限を継承させた。描画は無効にし、並列処理を抑えて実行した。
- `runpy.run_path('scripts/06_seats.py')` で読み込んだ `main()` を既存の PDR キャッシュで CSV 書き出しまで実行した。描画ライブラリを読み込めないためスタイル設定と図の再生成は省いた。603 行、10 列。追加2列の非有限値は各0件。全行で L ≥ 0、−180 ≤ head_deg ≤ 180。新しい2列を取り除くと既存8列がヘッダーを含めて元の CSV とバイト単位で一致した。既存の図2枚の SHA-256 も変化なし。
- Python の `compile` で対象2ファイルの構文を確認した。100文字を超える行はなかった。追加のアサーションで σ 上限と対数尤度、格子の同点と境界、時刻の線形補間、ピンなし、1歩が窓より長い場合の向き、全候補の拒否を確認し、すべて通った。

## 判断と未解決事項

- 同点では a 次いで b が小さい組を採るため、格子を昇順で走査し、BIC が厳密に小さい場合だけ更新する。関数の呼び出し中は経路と σ の値が同一のときだけ結果を再利用し、σ を丸めない。正解配置や席ラベルは推定に使用していない。
- 指定の uv 環境での一括実行、Ruff、図の再生成は未確認。`.venv\Scripts\ruff.exe check src scripts tests` の直接実行も同じ起動エラーで終了した。
