# 文献候補（一次スクリーニング）

作成：2026-12-14。状態：検索結果の確認のみ（本文は未読）。

## 確認の限界
- api.openalex.org / api.crossref.org / export.arxiv.org は遮断。WebFetch も arxiv.org、ar5iv、deepai.org、pmc.ncbi.nlm.nih.gov、diglib.eg.org、usenix.org で名前解決に失敗し、論文ページを直接開けなかった。
- したがって下表の書誌・内容は WebSearch の結果（タイトル・抜粋）に書かれていた範囲だけ。検索結果に無い項目は「未確認」とした。
- 確認状況：「検索結果で確認」は検索結果に書誌と要旨の抜粋があったもの。「本文未確認」は要旨も直接は開いていないもの。DOI・ページ番号は多くが未確認なので、引用前に verify-citations（ネットワーク許可後）で確かめること。
- 採否：採＝本文で読む、参＝背景として引用候補、除＝使わない。

## 観点1　初期位置・初期方向が未知の複数 PDR 軌跡の位置合わせ

TrackPuzzle の確認結果：実在する。TrackPuzzle（Wanting Li, Yongcai Wang, Xiongfei Geng, Deying Li ら）は、ラベルなし PDR 軌跡を登録（registration）して屋内の経路グラフを学習する系統の研究。2 本ある。
(a) 本体：Future Generation Computer Systems 掲載、「TrackPuzzle: Efficient registration of unlabeled PDR trajectories for learning indoor route graph」（ScienceDirect の URL 中の ID は S0167739X23002716。巻号・年・DOI は未確認、URL 形式から 2023 年頃と推測するが未確認）。
(b) 前段モジュール：arXiv 2203.03867「Featured Trajectory Generation for TrackPuzzle」（タイトルは検索結果で 2 種類表示：「…Module for TrackPuzzle」も）。内容は PDR 改良、気圧と WiFi MAC のクラスタリングによる階分け、曲がり点を頂点にして軌跡を鎖状グラフにすること。位置合わせの詳細（回転・平行移動の推定法、評価）は本文未確認。

| ID | 書誌 | 確認状況 | 採否 | 理由（本研究との関係・差分） | 根拠 URL |
|---|---|---|---|---|---|
| L1-1 | Li, Wang, ほか. TrackPuzzle: Efficient registration of unlabeled PDR trajectories for learning indoor route graph. Future Generation Computer Systems（巻・年・DOI 未確認） | 検索結果で確認（要旨の一部のみ。本文未確認） | 採（最重要） | アイデア1と直接対応。軌跡間の対応づけ後に登録して経路グラフを作る。差分：目的は経路グラフ（ナビ用）で、席数・収容数は対象外と思われる（要確認）。曲がり点を頂点に使う点は本研究の代表点に近い | https://www.sciencedirect.com/science/article/abs/pii/S0167739X23002716 |
| L1-2 | Wanting Li, Yongcai Wang, Xiongfei Geng, Deying Li. Featured Trajectory Generation for TrackPuzzle. arXiv:2203.03867 | 検索結果で確認（著者・ID・方法の概要。arXiv ページは開けず） | 採 | TrackPuzzle の前処理。曲がり点の抽出と軌跡のグラフ化、階分け。本研究の曲がり点代表点との比較対象 | https://arxiv.org/pdf/2203.03867 ; https://arxiv.org/abs/2203.03867 |
| L1-3 | 著者・タイトル未確認の arXiv:1706.00636（足装着 IMU の複数エージェント軌跡の較正・位置合わせ。WiFi フィンガープリントを使用） | 検索結果の抜粋のみ。書誌未確認 | 参（書誌確認後に判断） | 「初期位置は原点、初期方向は未知 ψ」「軌跡の位置合わせ（trajectory alignment）が必要」と抜粋にある。問題設定は一致するが WiFi を使う点が本研究の制約と異なる | https://pdf.arxiv.org/pdf/1706.00636 |
| L1-4 | Mining geometric constraints from crowd-sourced radio signals and its application to indoor positioning. arXiv:2103.11125（著者未確認） | 検索結果で確認（抜粋） | 参 | 軌跡間のペアの幾何拘束を求めグラフ最適化で変換を推定。同時位置合わせ（H3）の手法の参考。ただし電波信号を使う | https://arxiv.org/pdf/2103.11125 |
| L1-5 | US10466056B2 Trajectory matching using ambient signals（特許。発明者未確認） | 検索結果で確認（抜粋） | 参 | 曲がり・急停止などのアンカー点のパターンで軌跡を照合して統合。本研究の曲がり代表点・記号列と近い着想（先行技術として注意） | https://patents.google.com/patent/US10466056 |
| L1-6 | Santos ら. Fingerprints and Floor Plans Construction for Indoor Localisation Based on Crowdsourcing. Sensors 2019（巻・DOI 未確認。著者名は検索結果の記述「Santos et al.」のみ） | 検索結果で確認 | 参 | 注釈なしスマホデータから類似区間をクラスタ化して間取りを作る。地磁気を使う点が異なる | https://pmc.ncbi.nlm.nih.gov/articles/PMC6412534 |
| L1-7 | Guan Ran. Cambridge 博士論文（題名未確認） | 検索結果の抜粋のみ | 除（保留） | 間取りが既知の前提で軌跡を合わせる。本研究は配置図なし | https://www.repository.cam.ac.uk/handle/1810/311599?show=full |

## 観点2　群衆の歩行軌跡からの屋内地図・間取り生成

| ID | 書誌 | 確認状況 | 採否 | 理由 | 根拠 URL |
|---|---|---|---|---|---|
| L2-1 | Moustafa Alzantot, Moustafa Youssef. CrowdInside: Automatic Construction of Indoor Floorplans. ACM SIGSPATIAL GIS 2012（検索結果は「ACM GIS, 2012 年 11 月」、arXiv:1209.3794。ページ未確認） | 検索結果で確認（要旨の抜粋） | 採 | ユーザー挙げの Alzantot ら。スマホのセンサ軌跡から間取りと興味点を推定。GPS が切れる位置を入口とし DR の始点にする（アイデア2に直接関係）。席数・収容数は扱わない | https://arxiv.org/pdf/1209.3794 |
| L2-2 | Claudio Mura, Renato Pajarola, Konrad Schindler, Niloy Mitra. Walk2Map: Extracting Floor Plans from Indoor Walk Trajectories. Computer Graphics Forum 40(2)（Eurographics 2021。DOI 10.1111/cgf.142640、arXiv:2103.00262。巻号は URL「v40i2pp375-388」から） | 検索結果で確認（要旨の抜粋） | 採 | ユーザー挙げの Mura ら。一人の歩行軌跡から室内領域・扉・家具領域を学習で推定。家具領域まで。席数の推定は無い。単一軌跡で、始点既知前提かは未確認 | https://arxiv.org/pdf/2103.00262 |
| L2-3 | Ruipeng Gao ら. Jigsaw: Indoor Floor Plan Reconstruction via Mobile Crowdsensing. ACM MobiCom 2014, pp.249-260 | 検索結果で確認（要旨の抜粋） | 参 | 画像とセンサでランドマークをモデル化し配置。画像が必要で本研究の制約（軌跡のみ）と異なる。ランドマークの配置という発想は共通 | https://people.csail.mit.edu/mingmin/papers/jigsaw-paper.pdf |
| L2-4 | Jigsaw の多階版 Multi-story indoor floor plan reconstruction via mobile crowdsensing. IEEE Trans. Mobile Computing 15(6), 2016（著者は未確認） | 検索結果で確認（概要のみ） | 除 | 階間移動の検出が主。本研究の範囲外 | https://researchconnect.stonybrook.edu/en/publications/multi-story-indoor-floor-plan-reconstruction-via-mobile-crowdsens/ |
| L2-5 | Guobin Shen ら（Microsoft Research Asia）. Walkie-Markie: Indoor Pathway Mapping Made Easy. USENIX NSDI 2013 | 検索結果で確認（要旨の抜粋） | 参 | 間取り・AP 位置なしで経路地図を作る。WiFi-Mark を使う（設置機器の制約と異なるが既存 AP の信号）。軌跡統合の比較対象 | https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/shen |
| L2-6 | H. Wang, S. Sen, A. Elgohary, M. Farid, M. Youssef, R. Roy Choudhury. No Need to War-Drive: Unsupervised Indoor Localization (UnLoc). MobiSys 2012 | 検索結果で確認（概要） | 参 | 曲がりなどの見えないランドマークで位置をリセット。ランドマークによる PDR 誤差補正（観点6）の先行例 | https://typeset.io/pdf/no-need-to-war-drive-unsupervised-indoor-localization-syo75erxsa.pdf |
| L2-7 | Automatic Construction of Indoor 3D Navigation Graph from Crowdsourcing Trajectories. ISPRS Int. J. Geo-Inf. 10(3):146, 2021（著者未確認） | 検索結果に題名と DOI のみ | 参（要確認） | 軌跡から経路グラフ。TrackPuzzle と同系統 | https://doi.org/10.3390/ijgi10030146 |
| L2-8 | A Graph Optimization-Based Indoor Map Construction Method via Crowdsourcing（著者・年未確認） | 題名のみ | 参（要確認） | グラフ最適化による地図構築。同時位置合わせ（H3）の参考 | https://www.researchgate.net/publication/325162312_A_Graph_Optimization-Based_Indoor_Map_Construction_Method_via_Crowdsourcing |

## 観点3　歩行軌跡・スマホセンサからの座席・着席位置・収容数の推定

該当する直接の先行研究は検索では見つからなかった（拡張検索なし。標準検索 2 回）。

| ID | 書誌 | 確認状況 | 採否 | 理由 | 根拠 URL |
|---|---|---|---|---|---|
| L3-1 | スマホ内蔵慣性センサによる着座行動認識（Sensors 2021。著者・題名未確認。SVM で 99.90%） | 検索結果の抜粋のみ | 参（書誌確認後） | 着座の検出（どの席かは不明）。終点が着席かの判定に使える可能性 | https://pmc.ncbi.nlm.nih.gov/articles/PMC8512024 |
| L3-2 | Chon ら. 場所訪問の分割とカテゴリ推定（UbiComp 2012。題名は検索結果に明記なし。「Chon et al.」のみ） | 検索結果の抜粋のみ | 参（書誌確認後） | 滞在から場所を推定する。席数は扱わない | https://www.nd.edu/~dwang5/courses/spring18/papers/crowd-sensing/csp-ubicom12best.pdf |
| L3-3 | LineKing（Bulut, Demirbas ら。coffee-shop 行列の待ち時間をクラウドセンシングで推定。年・会議は未確認） | 検索結果で確認（抜粋） | 参 | 場所の状態を群衆から推定する例。収容数は扱わない | https://cse.buffalo.edu/~demirbas/publications/lineking.pdf |

## 観点4　席の占有検知・GPS による混雑度可視化（背景）

| ID | 書誌 | 確認状況 | 採否 | 理由 | 根拠 URL |
|---|---|---|---|---|---|
| L4-1 | UCL Library. Find a Library space（2017 年告知）と Study space availability FAQs（Web ページ） | 検索結果で確認（約 4,000 席の机の下に赤外線装置。5 分ごと更新、30 分無人で空き表示。個人は識別しない） | 採（背景） | ユーザー挙げの UCL の例。席ごとの機器と配置整備が要る点を対比できる | https://www.ucl.ac.uk/library/articles/2017/find-a-space-new-tool ; https://www.ucl.ac.uk/library/using-library/libraries-and-study-spaces/available-study-spaces/study-space-availability-faqs |
| L4-2 | Alia, Maree, Chraibi. GPS 軌跡で群衆密度を推定しヒートマップ化（2021、題名・誌名未確認）。出典は repository.aaup.edu の PDF「On the exploitation of GPS based data for real time visualisation of pedestrian dynamics in open environments」 | 検索結果の抜粋 | 採（背景） | GPS による混雑度の可視化。屋内の席数は分からない点が本研究との差分 | https://repository.aaup.edu/bitstream/123456789/1369/1/On%20the%20exploitation%20of%20GPS%20based%20data%20for%20real%20time%20visualisation%20of%20pedestrian%20dynamics%20in%20open%20environments.pdf |
| L4-3 | Estimating indoor occupancy through low-cost BLE devices. arXiv:2102.03351（著者未確認） | 検索結果で確認（題名のみ） | 参 | 設置機器による占有推定の例 | https://arxiv.org/pdf/2102.03351 |
| L4-4 | Nottingham の粒子フィルタによる在室検出の試作（題名・著者未確認） | 検索結果の抜粋のみ | 除（保留） | 個人測位で在室推定。席数ではない | https://nottingham-repository.worktribe.com/index.php/OutputFile/936672 |

## 観点5　GPS 受信状態による屋内外判定・入口検出、GPS と PDR の融合

| ID | 書誌 | 確認状況 | 採否 | 理由 | 根拠 URL |
|---|---|---|---|---|---|
| L5-1 | Accurate Entrance Position Detection Based on Wi-Fi and GPS Signals Using Machine Learning. arXiv:1912.04556（著者未確認） | 検索結果で確認（抜粋） | 採 | アイデア2に直結。入口で GPS の信号強度・衛星数が落ちることを特徴に使う。Wi-Fi を併用する点が本研究と異なる | https://arxiv.org/pdf/1912.04556 |
| L5-2 | IODetector（SenSys 2012。著者未確認） | 検索結果にファイル名のみ | 参 | 屋内外判定の古典。書誌確認が必要 | https://personal.ntu.edu.sg/limo/papers/SenSys12_IODetector.pdf |
| L5-3 | A Fast Indoor/Outdoor Transition Detection Algorithm Based on Machine Learning. Sensors 2019（著者未確認） | 検索結果で確認（機械学習で 99.11% などは抜粋のみ） | 参 | GPS 切断は 10〜35 秒遅れる、という指摘が検索結果にある。遷移検出の遅れの根拠 | https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6412305/ |
| L5-4 | An Effective GNSS/PDR Fusion Positioning Algorithm on Smartphones for Challenging Scenarios（Sensors 2024、検索結果の記述。著者未確認） | 検索結果で確認（概要） | 参 | GNSS と PDR の融合。初期方向の推定そのものは主題でない | https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10935304/ |
| L5-5 | SoiCP: A Seamless Outdoor-Indoor Crowdsensing Positioning System（著者・年未確認） | 検索結果で確認（概要） | 参 | PDR・GPS・WiFi を粒子フィルタで融合する屋内外シームレス測位 | https://www.researchgate.net/profile/Zan-Li-6/publication/339998407_SoiCP_A_Seamless_Outdoor-Indoor_Crowdsensing_Positioning_System/links/5e71b8a2a6fdcc37caf32647/SoiCP-A-Seamless-Outdoor-Indoor-Crowdsensing-Positioning-System.pdf |
| L5-6 | Seamless Outdoor-Indoor Pedestrian Positioning System with GNSS/UWB/IMU Fusion: A Comparison of EKF, FGO, and PF. arXiv:2512.10480（著者未確認） | 検索結果で確認 | 除 | UWB を使う。本研究の制約外 | https://arxiv.org/pdf/2512.10480 |

## 観点6　軌跡の記号列化・編集距離による分類、ランドマークによる PDR 誤差補正

| ID | 書誌 | 確認状況 | 採否 | 理由 | 根拠 URL |
|---|---|---|---|---|---|
| L6-1 | Indoor semantic trajectory similarity measure（ISTSM）. ISPRS Int. J. Geo-Inf. 10(2):90, 2021（著者未確認） | 検索結果で確認（概要） | 採 | 屋内軌跡に編集距離を適応し、実ショッピングモールデータで評価。記号列＋編集距離の先行例。本研究は曲がり代表点の通過順で、POI の意味情報を使わない点が差 | https://www.mdpi.com/2220-9964/10/2/90 |
| L6-2 | E-DBSCAN（屋内軌跡の滞在点列に重み付き編集距離。IJGI 10(10):669, 2021。DOI 10.3390/IJGI10100669。著者未確認） | 検索結果で確認（概要） | 参 | 滞在点列のクラスタリング。分類手法の比較対象 | https://www.doi.org/10.3390/IJGI10100669 |
| L6-3 | Movement Pattern Strings（Waterloo、Özsu ら。2003 技術報告・2004 論文。著者・正式題名は未確認） | 検索結果で確認（概要） | 参 | 方向と距離を記号列にし編集距離を使う。記号列化の古典的な根拠。屋外 | https://cs.uwaterloo.ca/~tozsu/publications/multimedia/mir2004.pdf |
| L6-4 | 屋内軌跡の類似度による歩行パターン分析（TU Wien、Hassam Ali、2022、修士論文。題名は URL から「Pattern-driven analysis of pedestrian movement」と推定） | 検索結果で確認（ERP が最良という抜粋） | 参 | 類似度尺度の比較 | https://repositum.tuwien.at/bitstream/20.500.12708/101825/1/Ali%20Hassam%20-%202022%20-%20Pattern-driven%20analysis%20of%20pedestrian%20movement.pdf |
| L6-5 | 屋内の角で向きを直角に補正する、クラウドソース軌跡の方法（eudl.eu、Springer LNICST 系と推定。題名・著者未確認） | 検索結果の抜粋のみ | 参（書誌確認後） | 曲がり補正の先行例。通路中央を歩く前提 | https://eudl.eu/pdf/10.1007/978-3-030-00557-3_31 |
| L6-6 | Landmark-based heading correction with two UKFs. EURASIP J. Wireless Commun. Netw. 2017（著者・題名未確認。DOI 10.1186/s13638-017-0941-0） | 検索結果で確認（概要） | 参 | ランドマークからの向きを慣性推定と融合 | https://jwcn-eurasipjournals.springeropen.com/articles/10.1186/s13638-017-0941-0 |
| L6-7 | 向きの固定方向への補正は、実際の経路がずれると大きな誤差になる、という指摘のある論文（PMC4813909。題名・著者未確認） | 検索結果の抜粋のみ | 参 | 曲がり補正の限界の根拠 | https://pmc.ncbi.nlm.nih.gov/articles/PMC4813909 |
| L6-8 | IMU 上の旋回検出の比較（閾値・HMM・PELT）。arXiv:2309.01405（著者未確認） | 検索結果で確認 | 参 | 曲がり検出の精度 | https://arxiv.org/pdf/2309.01405v1.pdf |

## 本研究の新規性に関する所見（暫定）
- 検索した範囲では、軌跡だけから収容数（席数）を推定する研究は見つからなかった。CrowdInside は間取りと興味点、Walk2Map は領域・扉・家具領域、TrackPuzzle は経路グラフまでで、席数には至っていない（いずれも要旨・抜粋ベース。TrackPuzzle 本体は未読）。
- 始点・初期方向が未知の軌跡の位置合わせは既に TrackPuzzle などが扱う。H3 の新規性は「位置合わせそのもの」より、「位置合わせ後の終点分布から席数まで出すこと」と「配置図なし・機器なし・軌跡のみ」の組み合わせにある。TrackPuzzle の位置合わせ手法と評価は優先して本文を読み、差分を確定すること。
- 曲がり点を使う点（アンカー点、UnLoc、TrackPuzzle の曲がり頂点、US10466056）は先行例が多い。代表点の作り方（多数の人の曲がり位置の集約）と、通過順の記号列＋編集距離による分類を組み合わせる点を差分として主張する場合は、特許 US10466056 との関係を確認する。
- 「席数推定の不在」は検索 2 回での判断。ネットワーク許可後に OpenAlex 等で再検索して確かめること。

## 次の作業
1. arxiv.org、ar5iv、pmc.ncbi.nlm.nih.gov、sciencedirect.com、usenix.org、diglib.eg.org を許可してもらい、L1-1、L1-2、L2-1、L2-2 の本文を読む。
2. 許可後に verify-citations で DOI・著者・年を確定し、「未確認」を埋める。
3. 観点3（席数・着席位置）を OpenAlex / Semantic Scholar で再検索する。
