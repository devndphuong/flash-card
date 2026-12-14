/**
 * What learners mix up and get wrong, for the grammar points of lessons 1–25.
 * Shown on the grammar postcards under "Dễ nhầm" and "Lỗi hay gặp".
 */

export interface GrammarNote {
  /** Points that look alike, and how to tell them apart. */
  confuse?: { with: string; tip: string }[];
  /** A wrong sentence, the right one, and why. */
  mistakes?: { wrong: string; right: string; why: string }[];
}

export const GRAMMAR_NOTES: Record<string, GrammarNote> = {
  "l1-1": {
    confuse: [{ with: "〜が〜です", tip: "は nêu chủ đề đã biết (“còn nói về… thì”); が nhấn vào chủ thể mới hoặc trả lời cho だれ/何 (bài 10, 16)." }],
    mistakes: [
      { wrong: "わたしは マイ。", right: "わたしは マイです。", why: "Trong câu lịch sự phải có です ở cuối." },
      { wrong: "わたしは マイさんです。", right: "わたしは マイです。", why: "Không thêm さん vào tên của chính mình." },
    ],
  },
  "l1-2": {
    confuse: [{ with: "〜ではありません", tip: "じゃありません là cách nói thường ngày; ではありません trang trọng hơn, nghĩa như nhau." }],
    mistakes: [{ wrong: "わたしは学生ありません。", right: "わたしは学生じゃありません。", why: "Phủ định của です là じゃありません, không bỏ じゃ." }],
  },
  "l1-3": {
    mistakes: [{ wrong: "マイさんは学生ですか？はい、学生ですか。", right: "はい、学生です。", why: "Câu trả lời không giữ か." }],
  },
  "l1-4": {
    confuse: [{ with: "は", tip: "も thay cho は khi điều đó cũng đúng với người/vật khác: マイさんも学生です。" }],
    mistakes: [{ wrong: "わたしはも学生です。", right: "わたしも学生です。", why: "も thay hẳn は, không đi cùng." }],
  },
  "l1-5": {
    mistakes: [{ wrong: "ABC会社員です。", right: "ABCの社員です。", why: "Danh từ nối danh từ cần の (“nhân viên của ABC”)." }],
  },
  "l2-1": {
    confuse: [{ with: "この・その・あの", tip: "これ/それ/あれ đứng một mình; この/その/あの luôn đi kèm danh từ: この本." }],
    mistakes: [{ wrong: "これ本はわたしのです。", right: "この本はわたしのです。", why: "Trước danh từ dùng この, không dùng これ." }],
  },
  "l2-2": {
    mistakes: [{ wrong: "このはいくらですか。", right: "これはいくらですか。", why: "この phải có danh từ theo sau; đứng một mình dùng これ." }],
  },
  "l2-5": {
    mistakes: [{ wrong: "その本はわたしです。", right: "その本はわたしのです。", why: "“Của tôi” là わたしの; わたしです nghĩa là “là tôi”." }],
  },
  "l3-1": {
    confuse: [{ with: "こちら・そちら・あちら", tip: "Cùng nghĩa ここ/そこ/あそこ nhưng lịch sự hơn, hay dùng với khách." }],
  },
  "l3-3": {
    confuse: [{ with: "どこ・どちら", tip: "どちら là cách hỏi lịch sự của どこ, cũng dùng để hỏi tên công ty, trường." }],
  },
  "l3-5": {
    mistakes: [{ wrong: "これは何円ですか。", right: "これはいくらですか。", why: "Hỏi giá tiền dùng いくら." }],
  },
  "l4-1": {
    mistakes: [
      { wrong: "よじ", right: "よじ（4時）· しちじ（7時）· くじ（9時）", why: "4, 7, 9 giờ đọc là よじ, しちじ, くじ, không phải よんじ, ななじ, きゅうじ." },
      { wrong: "ろくふん", right: "ろっぷん（6分）", why: "1, 3, 4, 6, 8, 10 phút có âm biến: いっぷん, さんぷん, よんぷん, ろっぷん, はっぷん, じゅっぷん." },
    ],
  },
  "l4-4": {
    confuse: [{ with: "Không có に", tip: "Giờ, ngày, thứ có に (7時に, 日曜日に); 今日・明日・毎朝・来週 không có に." }],
    mistakes: [{ wrong: "明日に行きます。", right: "明日行きます。", why: "Từ chỉ thời gian tương đối (明日, 毎日…) không thêm に." }],
  },
  "l4-5": {
    confuse: [{ with: "まで / までに", tip: "まで: kéo dài đến lúc đó; までに (bài 17): hạn chót, xong trước lúc đó." }],
  },
  "l5-1": {
    confuse: [{ with: "へ / に", tip: "Với động từ di chuyển, へ (đọc là え) chỉ hướng, に chỉ đích đến; ở N5 dùng thay nhau được." }],
    mistakes: [{ wrong: "学校を行きます。", right: "学校へ行きます。", why: "Nơi đến đi với へ hoặc に, không phải を." }],
  },
  "l5-3": {
    mistakes: [
      { wrong: "歩きで行きます。", right: "歩いて行きます。", why: "Đi bộ không dùng で mà dùng 歩いて." },
      { wrong: "電車に行きます。", right: "電車で行きます。", why: "Phương tiện đi lại dùng で." },
    ],
  },
  "l5-4": {
    confuse: [{ with: "と (bài 4)", tip: "Bài 4: と nối danh từ “A và B”; bài 5: と sau người là “cùng với”." }],
  },
  "l6-1": {
    mistakes: [{ wrong: "水が飲みます。", right: "水を飲みます。", why: "Tân ngữ trực tiếp của động từ dùng を." }],
  },
  "l6-3": {
    confuse: [{ with: "に (bài 10)", tip: "で: nơi hành động xảy ra (図書館で勉強します); に: nơi tồn tại (図書館にいます)." }],
    mistakes: [{ wrong: "レストランに食べます。", right: "レストランで食べます。", why: "Nơi diễn ra hành động dùng で." }],
  },
  "l6-4": {
    confuse: [{ with: "〜ましょう", tip: "〜ませんか mời lịch sự, để người kia chọn; 〜ましょう rủ trực tiếp hoặc đồng ý lời mời." }],
  },
  "l7-3": {
    confuse: [{ with: "もらいます", tip: "あげます: tôi cho người khác (người nhận đi với に); もらいます: tôi nhận từ ai (người cho đi với に hoặc から)." }],
  },
  "l7-4": {
    mistakes: [{ wrong: "父をもらいました。", right: "父にもらいました。", why: "Người cho đi với に (hoặc から), vật nhận đi với を." }],
  },
  "l7-5": {
    mistakes: [{ wrong: "いいえ、まだ食べませんでした。", right: "いいえ、まだです。/ まだ食べていません。", why: "Trả lời “chưa” dùng まだです, không dùng quá khứ phủ định." }],
  },
  "l8-1": {
    confuse: [{ with: "Tính từ い và な", tip: "きれい, ゆうめい, きらい tận cùng bằng い nhưng là tính từ な." }],
    mistakes: [{ wrong: "きれくないです。", right: "きれいじゃありません。", why: "きれい là tính từ な, không chia như tính từ い." }],
  },
  "l8-2": {
    mistakes: [
      { wrong: "高いじゃありません。", right: "高くないです。", why: "Tính từ い: bỏ い thêm くない." },
      { wrong: "いくないです。", right: "よくないです。", why: "いい chia từ よい: よくない, よかった." },
    ],
  },
  "l8-3": {
    mistakes: [{ wrong: "静か町です。", right: "静かな町です。", why: "Tính từ な đứng trước danh từ cần な." }],
  },
  "l8-4": {
    mistakes: [{ wrong: "あまりおいしいです。", right: "あまりおいしくないです。", why: "あまり luôn đi với thể phủ định." }],
  },
  "l8-6": {
    confuse: [{ with: "から (lý do)", tip: "が nối hai ý trái ngược (“nhưng”); から nêu lý do (“vì”)." }],
  },
  "l9-1": {
    mistakes: [{ wrong: "わたしは音楽を好きです。", right: "わたしは音楽が好きです。", why: "好き, きらい, 上手, わかります đi với が." }],
  },
  "l9-2": {
    mistakes: [{ wrong: "日本語をわかります。", right: "日本語がわかります。", why: "わかります dùng が cho thứ được hiểu." }],
  },
  "l9-4": {
    confuse: [{ with: "どうして / なぜ", tip: "Hỏi lý do bằng どうして; trả lời bằng 〜から." }],
    mistakes: [{ wrong: "から、時間がありません。", right: "時間がありませんから。", why: "から đứng sau câu nêu lý do." }],
  },
  "l10-1": {
    confuse: [{ with: "います / あります", tip: "います cho người, con vật (thứ tự di chuyển được); あります cho đồ vật, cây cối, sự kiện." }],
    mistakes: [{ wrong: "犬があります。", right: "犬がいます。", why: "Con vật dùng います." }],
  },
  "l10-2": {
    confuse: [{ with: "〜は〜にあります", tip: "Nơi に 物 が あります: giới thiệu cái gì ở đó; 物 は 場所 に あります: cái đã biết thì ở đâu." }],
  },
  "l10-5": {
    confuse: [{ with: "と", tip: "と liệt kê đủ (chỉ có A và B); や〜など liệt kê vài ví dụ (A, B, v.v.)." }],
  },
  "l11-1": {
    mistakes: [
      { wrong: "りんごを三個ください。（さんこ）", right: "りんごを三つください。", why: "Đồ vật chung chung từ 1–10 đếm bằng ひとつ, ふたつ, みっつ…" },
      { wrong: "二人の学生がいます。", right: "学生が二人います。", why: "Số lượng thường đứng ngay trước động từ." },
    ],
  },
  "l11-4": {
    mistakes: [{ wrong: "一週間で三回", right: "一週間に三回", why: "Tần suất “bao nhiêu lần trong một khoảng” dùng に." }],
  },
  "l12-1": {
    mistakes: [{ wrong: "きのうは雨ですでした。", right: "きのうは雨でした。", why: "Quá khứ của danh từ + です là でした." }],
  },
  "l12-2": {
    mistakes: [
      { wrong: "楽しいでした。", right: "楽しかったです。", why: "Quá khứ tính từ い: bỏ い thêm かったです." },
      { wrong: "いかったです。", right: "よかったです。", why: "いい → よかった." },
    ],
  },
  "l12-3": {
    confuse: [{ with: "〜のほうが", tip: "A は B より〜: A hơn B; trả lời câu hỏi どちら dùng B より A のほうが〜." }],
    mistakes: [{ wrong: "大阪は東京よりのほうが大きいです。", right: "大阪は東京より大きいです。", why: "Không gộp より và のほうが vào cùng một vật." }],
  },
  "l13-1": {
    confuse: [{ with: "〜たい", tip: "ほしい: muốn có một vật (N がほしい); 〜たい: muốn làm một việc (V たい)." }],
    mistakes: [{ wrong: "車をほしいです。", right: "車がほしいです。", why: "ほしい đi với が." }],
  },
  "l13-2": {
    mistakes: [
      { wrong: "日本へ行くたいです。", right: "日本へ行きたいです。", why: "たい gắn vào thể ます bỏ ます (行き)." },
      { wrong: "マイさんはパンが食べたいです。", right: "マイさんはパンを食べたがっています。（N4）", why: "〜たい chỉ nói mong muốn của mình hoặc hỏi người đối diện." },
    ],
  },
  "l13-3": {
    mistakes: [{ wrong: "本を買うに行きます。", right: "本を買いに行きます。", why: "Mục đích: thể ます bỏ ます + に行きます." }],
  },
  "l14-1": {
    mistakes: [
      { wrong: "行いて", right: "行って", why: "行く là ngoại lệ: 行って, 行った." },
      { wrong: "書って", right: "書いて", why: "Động từ nhóm 1 tận cùng く → いて." },
    ],
  },
  "l14-2": {
    confuse: [{ with: "〜ないでください (bài 17)", tip: "〜てください: hãy làm; 〜ないでください: xin đừng làm." }],
  },
  "l14-3": {
    confuse: [{ with: "〜ています (bài 15)", tip: "Bài 14: đang làm (hành động); bài 15: trạng thái kéo dài (住んでいます, 結婚しています)." }],
  },
  "l15-1": {
    confuse: [{ with: "〜てはいけません", tip: "〜てもいいです: được phép; 〜てはいけません: cấm. Trả lời “không được” lịch sự: すみません、ちょっと…" }],
  },
  "l15-4": {
    mistakes: [{ wrong: "いいえ、知っていません。", right: "いいえ、知りません。", why: "Phủ định của 知っています là 知りません." }],
  },
  "l16-1": {
    mistakes: [{ wrong: "朝起きます、顔を洗います。", right: "朝起きて、顔を洗います。", why: "Nối các hành động theo thứ tự bằng thể て; thì nằm ở động từ cuối." }],
  },
  "l16-2": {
    mistakes: [{ wrong: "この部屋は広いて、明るいです。", right: "この部屋は広くて、明るいです。", why: "Tính từ い: bỏ い thêm くて; tính từ な và danh từ thêm で." }],
  },
  "l16-3": {
    confuse: [{ with: "〜て、〜", tip: "〜てから nhấn mạnh “sau khi xong A mới B”; 〜て chỉ kể thứ tự." }],
  },
  "l16-4": {
    mistakes: [{ wrong: "マイさんの髪は長いです。", right: "マイさんは髪が長いです。", why: "Mô tả đặc điểm của người: 人 は 部分 が 形容詞." }],
  },
  "l17-1": {
    mistakes: [
      { wrong: "会あない", right: "会わない", why: "Động từ tận cùng う → わない." },
      { wrong: "あらない", right: "ない", why: "Thể ない của ある là ない." },
    ],
  },
  "l17-3": {
    confuse: [{ with: "〜なくてもいいです", tip: "〜なければなりません: phải làm; 〜なくてもいいです: không cần làm." }],
  },
  "l18-2": {
    mistakes: [{ wrong: "日本語を話すができます。", right: "日本語を話すことができます。", why: "Cần こと sau động từ thể từ điển." }],
  },
  "l18-4": {
    confuse: [{ with: "〜てから", tip: "V(từ điển)まえに: trước khi; Vてから: sau khi. Danh từ: 食事のまえに." }],
    mistakes: [{ wrong: "寝ましたまえに", right: "寝るまえに", why: "Trước まえに luôn là thể từ điển, kể cả khi nói chuyện quá khứ." }],
  },
  "l19-2": {
    mistakes: [{ wrong: "富士山に登るのことがあります。", right: "富士山に登ったことがあります。", why: "Kinh nghiệm: thể た + ことがあります." }],
  },
  "l19-3": {
    mistakes: [{ wrong: "本を読んだり、音楽を聞きます。", right: "本を読んだり、音楽を聞いたりします。", why: "〜たり〜たりします: cả hai vế đều có たり và kết bằng します." }],
  },
  "l19-4": {
    mistakes: [{ wrong: "寒いになりました。", right: "寒くなりました。", why: "Tính từ い: bỏ い thêm くなります; tính từ な và danh từ thêm になります." }],
  },
  "l20-1": {
    mistakes: [{ wrong: "（bạn bè）明日、行きますか？", right: "明日、行く？", why: "Nói với bạn thân dùng thể thường; dùng thể lịch sự nghe xa cách." }],
  },
  "l20-2": {
    mistakes: [{ wrong: "（thể thường, câu hỏi）学生だ？", right: "学生？", why: "Câu hỏi thể thường của danh từ và tính từ な bỏ だ." }],
  },
  "l21-1": {
    mistakes: [
      { wrong: "明日は雨と思います。", right: "明日は雨だと思います。", why: "Danh từ và tính từ な cần だ trước と思います." },
      { wrong: "おいしいだと思います。", right: "おいしいと思います。", why: "Tính từ い không thêm だ." },
    ],
  },
  "l21-2": {
    confuse: [{ with: "と思います", tip: "と言いました dẫn lời người khác nói; と思います là ý kiến của mình." }],
  },
  "l21-3": {
    confuse: [{ with: "と思います", tip: "でしょう: phỏng đoán, hay dùng trong dự báo; と思います: ý kiến riêng của người nói." }],
    mistakes: [{ wrong: "明日は雨だでしょう。", right: "明日は雨でしょう。", why: "Danh từ và tính từ な nối thẳng với でしょう, không có だ." }],
  },
  "l22-1": {
    mistakes: [
      { wrong: "これはわたしが撮りました写真です。", right: "これはわたしが撮った写真です。", why: "Câu bổ nghĩa đứng trước danh từ dùng thể thường." },
      { wrong: "わたしは撮った写真です。", right: "わたしが撮った写真です。", why: "Chủ ngữ trong mệnh đề bổ nghĩa dùng が, không dùng は." },
    ],
  },
  "l23-1": {
    confuse: [{ with: "〜と (bài 23)", tip: "とき: khi (một thời điểm); と: hễ… thì (kết quả tất yếu, máy móc, đường đi)." }],
    mistakes: [{ wrong: "暇のとき", right: "暇なとき", why: "Tính từ な + な + とき; danh từ + の + とき." }],
  },
  "l23-2": {
    mistakes: [{ wrong: "このボタンを押すと、電気をつけてください。", right: "このボタンを押すと、電気がつきます。", why: "Sau と không dùng ý muốn, nhờ vả, mệnh lệnh." }],
  },
  "l24-1": {
    confuse: [{ with: "あげます", tip: "くれます: người khác cho TÔI (hoặc người nhà tôi); あげます: tôi cho người khác." }],
    mistakes: [{ wrong: "母はわたしに本をあげました。", right: "母はわたしに本をくれました。", why: "Người khác cho mình dùng くれます." }],
  },
  "l24-3": {
    confuse: [{ with: "〜てくれます", tip: "AにVてもらいます: tôi nhờ/được A làm (chủ ngữ là tôi); AがVてくれます: A làm cho tôi (chủ ngữ là A)." }],
  },
  "l25-1": {
    confuse: [{ with: "〜と (bài 23)", tip: "たら dùng được với ý muốn, lời khuyên ở vế sau; と thì không." }],
    mistakes: [{ wrong: "雨が降るたら", right: "雨が降ったら", why: "たら gắn vào thể た." }],
  },
  "l25-3": {
    mistakes: [
      { wrong: "高いても買います。", right: "高くても買います。", why: "Tính từ い: くても; tính từ な và danh từ: でも." },
    ],
  },
};
