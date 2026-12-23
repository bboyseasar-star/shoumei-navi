# 依存関係

外部の部品はありません（ライブラリ・Webフォント・画像・音声・外部API・npm の部品を使っていません）。文字は、端末にある日本語フォントで表示します。外部との通信もありません。

## 同梱している自作ファイル

どれも MIT（LICENSE。作者が権利を有する独自プログラム）です。

|ファイル|用途|
|---|---|
|`index.html`・`style.css`|読み込みの順番と、見た目|
|`modal-dialog.js`|画面の真ん中に出す確認のモーダル（自作の共通部品）|
|`js/geom.js`|点・辺・角のそろえ方と計算|
|`js/terms.js`|合同条件・相似条件、判定の種類と一言|
|`js/model.js`|データの読み出し、証明文の組み立て|
|`js/store.js`|端末の中の記録|
|`js/course.js`|コース・出題・クリアの計算|
|`js/flow.js`|1問の進行と判定、ヒント|
|`js/fig.js`|図（SVG）|
|`js/extract.js`|2つの三角形をならべる図と動き|
|`js/ui.js`|印・ボタンなど、画面の共通部品|
|`js/view-home.js`|ホームと問題一覧|
|`js/view-problem.js`|問題と完了の画面|
|`js/view-dict.js`|辞書|
|`js/view-map.js`|相関図|
|`js/view-guide.js`|「証明のつくり」のページ|
|`js/app.js`|起動・画面の切り替え・操作の受け取り|
|`data/dict.js`・`data/map.js`・`data/courses.js`・`data/guide.js`|辞書・相関図・コース・「証明のつくり」のデータ|
|`data/problems/`|問題のデータ（1問1ファイル）|
