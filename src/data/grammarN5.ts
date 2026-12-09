import { type GrammarLesson, lesson } from "./grammarBuild";

/** JLPT N5 grammar, lessons 1–25. */
export const LESSONS_N5: GrammarLesson[] = [
  lesson(
    1,
    "Giới thiệu bản thân",
    [
      ["〜は〜です", "… là …", "N1 は N2 です", "Câu khẳng định cơ bản. は (đọc là わ) đánh dấu chủ đề, です làm câu lịch sự.", "わたし[は]マイ[です]。", "Tôi là Mai."],
      ["〜じゃありません", "không phải là …", "N1 は N2 じゃ(では)ありません", "Phủ định của です. ではありません trang trọng hơn.", "わたしは先生[じゃありません]。", "Tôi không phải là giáo viên."],
      ["〜か", "… phải không? (câu hỏi)", "Câu + か", "Thêm か cuối câu để hỏi, lên giọng ở cuối.", "マイさんは学生です[か]。", "Mai là sinh viên phải không?"],
      ["〜も", "… cũng …", "N も …", "も thay cho は khi điều nói về N giống điều vừa nói trước đó.", "ラオさん[も]学生です。", "Anh Rao cũng là sinh viên."],
      ["〜の〜", "… của …, … thuộc …", "N1 の N2", "Nối hai danh từ: N1 nói rõ N2 thuộc về đâu, của ai.", "わたしはさくら大学[の]学生です。", "Tôi là sinh viên trường đại học Sakura."],
      ["〜さん・〜歳", "anh/chị … · … tuổi", "Tên + さん · 何歳 / おいくつ", "さん gắn sau tên người khác, không dùng cho chính mình.", "田中[さん]は[何歳]ですか。", "Anh Tanaka bao nhiêu tuổi?"],
    ],
    [
      {
        title: "Lần đầu gặp mặt",
        text: `
A: はじめまして。田中[です]。どうぞよろしく。| Rất vui được gặp bạn. Tôi là Tanaka. Rất mong được giúp đỡ.
B: はじめまして。わたし[は]マイ[です]。ベトナムから来ました。| Rất vui được gặp anh. Tôi là Mai. Tôi đến từ Việt Nam.
A: マイさん[は]学生[ですか]。| Mai là sinh viên à?
B: はい、さくら大学[の]学生です。| Vâng, tôi là sinh viên đại học Sakura.
A: そうですか。わたし[も]さくら大学の学生です。| Vậy à. Tôi cũng là sinh viên đại học Sakura.`,
      },
      {
        title: "Không phải người Trung Quốc",
        text: `
A: マイさんは中国人ですか。| Mai là người Trung Quốc à?
B: いいえ、中国人[じゃありません]。ベトナム人です。| Không, tôi không phải người Trung Quốc. Tôi là người Việt Nam.
A: 失礼ですが、[おいくつですか]。| Xin lỗi, bạn bao nhiêu tuổi?
B: 二十二[歳]です。田中[さん]は？| Tôi 22 tuổi. Còn anh Tanaka?
A: わたし[も]二十二歳です。| Tôi cũng 22 tuổi.`,
      },
    ],
  ),
  lesson(
    2,
    "Đồ vật quanh ta",
    [
      ["これ・それ・あれ", "cái này · cái đó · cái kia", "これ/それ/あれ は N です", "これ gần người nói, それ gần người nghe, あれ xa cả hai.", "[これ]は辞書です。", "Đây là cuốn từ điển."],
      ["この・その・あの 〜", "… này · … đó · … kia", "この/その/あの + N", "Luôn đi kèm một danh từ phía sau.", "[この]本はわたしのです。", "Quyển sách này là của tôi."],
      ["そうです・そうじゃありません", "đúng vậy · không phải vậy", "はい、そうです / いいえ、そうじゃありません", "Trả lời ngắn cho câu hỏi danh từ.", "はい、[そうです]。", "Vâng, đúng vậy."],
      ["〜か、〜か", "… hay …?", "S1 か、S2 か", "Câu hỏi lựa chọn, trả lời bằng chính lựa chọn đó, không dùng はい/いいえ.", "これは「1」です[か]、「7」です[か]。", "Đây là số 1 hay số 7?"],
      ["〜の (lược danh từ)", "cái của …", "N の (thay cho N の N)", "Khi danh từ phía sau đã rõ thì có thể bỏ đi.", "このかさは田中さん[の]です。", "Chiếc ô này là của anh Tanaka."],
      ["何の〜", "… về cái gì", "何の + N", "Hỏi nội dung hay loại của một vật.", "これは[何の]本ですか。", "Đây là sách về gì?"],
    ],
    [
      {
        title: "Cái đó là gì?",
        text: `
B: 田中さん、[それ]は何ですか。| Anh Tanaka, cái đó là gì vậy?
A: [これ]ですか。日本のおかしです。| Cái này à? Là bánh kẹo Nhật.
B: じゃ、[あれ]は？| Vậy cái kia thì sao?
A: [あれ]はおちゃです。どうぞ。| Cái kia là trà. Mời bạn.
B: ありがとうございます。| Cảm ơn anh.`,
      },
      {
        title: "Chiếc ô của ai",
        text: `
A: [この]かさはだれ[の]ですか。| Chiếc ô này của ai vậy?
B: わたし[の]です。| Của tôi đấy.
A: [それ]は[何の]雑誌ですか。| Còn đó là tạp chí về gì?
B: カメラの雑誌です。| Là tạp chí về máy ảnh.
A: マイさんのです[か]、ラオさんのです[か]。| Của Mai hay của anh Rao?
B: ラオさんのです。| Của anh Rao.`,
      },
    ],
  ),
  lesson(
    3,
    "Nơi chốn",
    [
      ["ここ・そこ・あそこ", "chỗ này · chỗ đó · chỗ kia", "ここ/そこ/あそこ は N です", "Chỉ địa điểm. こちら/そちら/あちら là cách nói lịch sự.", "[ここ]は食堂です。", "Đây là nhà ăn."],
      ["〜は〜(場所)です", "… ở …", "N は 場所 です", "Nói vị trí của người, vật.", "トイレ[は]あそこ[です]。", "Nhà vệ sinh ở đằng kia."],
      ["どこ・どちら", "ở đâu", "N は どこ/どちら ですか", "どちら lịch sự hơn, cũng dùng để hỏi tên công ty, trường, đất nước.", "エレベーターは[どこ]ですか。", "Thang máy ở đâu?"],
      ["どこの〜", "… của nước nào, hãng nào", "どこの + N", "Hỏi xuất xứ của sản phẩm.", "これは[どこの]時計ですか。", "Đây là đồng hồ của nước nào?"],
      ["いくらですか", "bao nhiêu tiền", "N は いくらですか", "Hỏi giá. Số tiền + 円.", "このネクタイは[いくらですか]。", "Cái cà vạt này bao nhiêu tiền?"],
    ],
    [
      {
        title: "Ở cửa hàng bách hoá",
        text: `
B: すみません、くつ売り場は[どこ]ですか。| Xin lỗi, quầy giày ở đâu ạ?
A: 地下一階です。| Ở tầng hầm một.
B: どうも。……このくつは[いくらですか]。| Cảm ơn. …Đôi giày này bao nhiêu tiền ạ?
A: 八千円です。| 8.000 yên.
B: [どこの]くつですか。| Giày của nước nào vậy?
A: イタリアのです。| Của Ý ạ.`,
      },
      {
        title: "Hỏi đường trong trường",
        text: `
B: すみません。[ここ]は図書館ですか。| Xin lỗi. Đây có phải thư viện không ạ?
A: いいえ、図書館は[あそこ]です。| Không, thư viện ở đằng kia.
B: 事務所は[どちら]ですか。| Văn phòng ở đâu ạ?
A: 事務所は[そこ]です。| Văn phòng ở chỗ đó.
B: ありがとうございました。| Cảm ơn anh nhiều.`,
      },
    ],
  ),
  lesson(
    4,
    "Giờ giấc và sinh hoạt",
    [
      ["今〜時〜分です", "bây giờ là … giờ … phút", "今 〜時〜分 です", "Hỏi giờ: 今何時ですか.", "[今]九時半[です]。", "Bây giờ là 9 giờ rưỡi."],
      ["〜ます・〜ません", "làm … / không làm …", "V-ます · V-ません", "Động từ thể lịch sự ở hiện tại, tương lai hoặc thói quen.", "毎朝六時に起き[ます]。", "Mỗi sáng tôi dậy lúc 6 giờ."],
      ["〜ました・〜ませんでした", "đã … / đã không …", "V-ました · V-ませんでした", "Thể quá khứ lịch sự.", "きのう勉強し[ませんでした]。", "Hôm qua tôi đã không học."],
      ["〜(時間)に〜", "vào lúc …", "時間 に V", "Dùng に với thời điểm có con số. Không dùng với 毎朝, きのう…", "七時[に]朝ごはんを食べます。", "Tôi ăn sáng lúc 7 giờ."],
      ["〜から〜まで", "từ … đến …", "N1 から N2 まで", "Điểm bắt đầu và kết thúc của thời gian hay nơi chốn.", "九時[から]五時[まで]働きます。", "Tôi làm việc từ 9 giờ đến 5 giờ."],
      ["〜と〜", "… và …", "N1 と N2", "Nối hai danh từ.", "休みは土曜日[と]日曜日です。", "Ngày nghỉ là thứ bảy và chủ nhật."],
      ["〜ね", "… nhỉ", "Câu + ね", "Tìm sự đồng tình, hoặc tỏ ra đồng cảm.", "毎日大変です[ね]。", "Ngày nào cũng vất vả nhỉ."],
    ],
    [
      {
        title: "Mấy giờ bạn dậy?",
        text: `
A: マイさんは毎朝何時に起き[ますか]。| Mai mỗi sáng dậy lúc mấy giờ?
B: 六時[に]起き[ます]。| Tôi dậy lúc 6 giờ.
A: 早いです[ね]。きのうは？| Sớm nhỉ. Còn hôm qua?
B: きのうは日曜日でしたから、十時に起き[ました]。| Hôm qua là chủ nhật nên tôi dậy lúc 10 giờ.
A: いいですね。| Thích nhỉ.`,
      },
      {
        title: "Giờ mở cửa ngân hàng",
        text: `
B: すみません、銀行は何時[から]何時[まで]ですか。| Xin lỗi, ngân hàng mở từ mấy giờ đến mấy giờ ạ?
A: 九時から三時までです。| Từ 9 giờ đến 3 giờ.
B: 休みは何曜日ですか。| Nghỉ vào thứ mấy ạ?
A: 土曜日[と]日曜日です。| Thứ bảy và chủ nhật.
B: そうですか。今、何時ですか。| Vậy à. Bây giờ là mấy giờ ạ?
A: 二時四十分です。| 2 giờ 40 phút.`,
      },
    ],
  ),
  lesson(
    5,
    "Đi lại",
    [
      ["〜へ行きます", "đi đến …", "場所 へ 行きます/来ます/帰ります", "へ (đọc え) chỉ hướng di chuyển.", "あした京都[へ行きます]。", "Ngày mai tôi đi Kyoto."],
      ["どこ[へ]も行きません", "không đi đâu cả", "疑問詞 + も + V-ません", "Phủ định toàn bộ.", "日曜日は[どこへも]行き[ません]でした。", "Chủ nhật tôi đã không đi đâu cả."],
      ["〜で行きます", "đi bằng …", "乗り物 で 行きます", "で chỉ phương tiện. Đi bộ là 歩いて.", "電車[で]会社へ行きます。", "Tôi đi làm bằng tàu điện."],
      ["〜と行きます", "đi cùng …", "人 と V", "と chỉ người cùng làm. Một mình: 一人で.", "友だち[と]日本へ来ました。", "Tôi đến Nhật cùng bạn."],
      ["いつ", "khi nào", "いつ V-ますか", "Hỏi thời điểm, không đi với に.", "[いつ]国へ帰りますか。", "Khi nào bạn về nước?"],
      ["〜よ", "… đấy", "Câu + よ", "Báo cho người nghe điều họ chưa biết.", "この電車は甲子園へ行きません[よ]。", "Tàu này không đi Koshien đâu đấy."],
    ],
    [
      {
        title: "Cuối tuần đi Kyoto",
        text: `
A: 週末、どこ[へ行きます]か。| Cuối tuần bạn đi đâu?
B: 京都[へ行きます]。| Tôi đi Kyoto.
A: だれと行きますか。| Bạn đi với ai?
B: 友だち[と]行きます。新幹線[で]行きます。| Tôi đi với bạn. Đi bằng Shinkansen.
A: [いつ][帰ります]か。| Khi nào bạn về?
B: 日曜日に帰ります。| Chủ nhật tôi về.`,
      },
      {
        title: "Ở sân ga",
        text: `
B: すみません。甲子園までいくらですか。| Xin lỗi, đến Koshien bao nhiêu tiền ạ?
A: 三百五十円です。| 350 yên.
B: この電車は甲子園[へ]行きますか。| Tàu này có đi Koshien không ạ?
A: いいえ、行きません[よ]。次の普通ですよ。| Không, không đi đâu. Chuyến tàu thường kế tiếp đấy.
B: どうもありがとうございました。| Cảm ơn anh nhiều.`,
      },
    ],
  ),
  lesson(
    6,
    "Rủ rê, hẹn hò",
    [
      ["〜を〜ます", "làm (gì đó)", "N を V(他動詞)", "を đánh dấu đối tượng của hành động.", "毎朝コーヒー[を]飲みます。", "Mỗi sáng tôi uống cà phê."],
      ["何をしますか", "làm gì", "何を しますか", "Hỏi hoạt động.", "あした[何をしますか]。", "Ngày mai bạn làm gì?"],
      ["〜で〜ます (nơi chốn)", "làm … tại …", "場所 で V", "で chỉ nơi hành động diễn ra.", "駅[で]新聞を買います。", "Tôi mua báo ở nhà ga."],
      ["〜ませんか", "… không? (mời)", "V-ませんか", "Lời mời lịch sự.", "いっしょに京都へ行き[ませんか]。", "Cùng đi Kyoto không?"],
      ["〜ましょう", "cùng … nào", "V-ましょう", "Đề nghị hoặc hưởng ứng cùng làm.", "ちょっと休み[ましょう]。", "Nghỉ một chút nào."],
    ],
    [
      {
        title: "Cùng ăn tối nhé",
        text: `
A: いっしょに晩ごはん[を]食べ[ませんか]。| Cùng ăn tối không?
B: いいですね。食べ[ましょう]。| Hay đấy. Cùng ăn nhé.
A: どこ[で]食べましょうか。| Mình ăn ở đâu nhỉ?
B: 駅の前のレストラン[で]食べましょう。| Ăn ở nhà hàng trước ga nhé.
A: 何時に会い[ましょうか]。| Mình gặp nhau lúc mấy giờ?
B: 七時に駅で会い[ましょう]。| Gặp nhau ở ga lúc 7 giờ nhé.`,
      },
      {
        title: "Kế hoạch ngày mai",
        text: `
B: 田中さん、あした[何をしますか]。| Anh Tanaka, ngày mai anh làm gì?
A: 図書館で本[を]読みます。マイさんは？| Tôi đọc sách ở thư viện. Còn Mai?
B: 友だちとテニス[を]します。| Tôi chơi tennis với bạn.
A: どこでしますか。| Chơi ở đâu?
B: 大学[で]します。田中さんもし[ませんか]。| Chơi ở trường. Anh cũng chơi không?
A: ええ、ぜひ。| Có, nhất định rồi.`,
      },
    ],
  ),
  lesson(
    7,
    "Cho và nhận",
    [
      ["〜で (công cụ)", "bằng …", "道具 で V", "で chỉ dụng cụ, phương tiện, ngôn ngữ.", "はし[で]ごはんを食べます。", "Tôi ăn cơm bằng đũa."],
      ["〜は〜語で何ですか", "… tiếng … là gì", "「từ」 は 〜語 で 何ですか", "Hỏi cách nói một từ trong ngôn ngữ khác.", "「ありがとう」は英語[で何ですか]。", "\"Arigatou\" tiếng Anh là gì?"],
      ["〜にあげます", "tặng, cho …", "人 に N を あげます", "Mình cho người khác.", "母[に]花を[あげました]。", "Tôi đã tặng hoa cho mẹ."],
      ["〜にもらいます", "nhận từ …", "人 に/から N を もらいます", "Mình nhận từ người khác.", "友だち[に]本を[もらいました]。", "Tôi đã nhận sách từ bạn."],
      ["もう〜ました", "đã … rồi", "もう V-ました", "Trả lời phủ định: いいえ、まだです.", "[もう]昼ごはんを食べ[ました]か。", "Bạn đã ăn trưa chưa?"],
    ],
    [
      {
        title: "Món quà sinh nhật",
        text: `
A: すてきなシャツですね。| Áo sơ mi đẹp nhỉ.
B: ありがとうございます。誕生日に母[に][もらいました]。| Cảm ơn anh. Tôi nhận được từ mẹ vào sinh nhật.
A: わたしもあした友だち[に]花を[あげます]。| Ngày mai tôi cũng tặng hoa cho bạn.
B: [もう]花を買い[ましたか]。| Anh đã mua hoa chưa?
A: いいえ、[まだです]。| Chưa, vẫn chưa.`,
      },
      {
        title: "Viết thiệp bằng tiếng Nhật",
        text: `
B: 田中さん、「Happy birthday」は日本語[で何ですか]。| Anh Tanaka, "Happy birthday" tiếng Nhật là gì?
A: 「お誕生日おめでとう」です。| Là "Otanjoubi omedetou".
B: カードは日本語で書きます。何[で]書きましょうか。| Tôi sẽ viết thiệp bằng tiếng Nhật. Viết bằng gì nhỉ?
A: このペン[で]書いてください。| Hãy viết bằng cây bút này.
B: ありがとうございます。| Cảm ơn anh.`,
      },
    ],
  ),
  lesson(
    8,
    "Tính từ",
    [
      ["い形容詞・な形容詞", "tính từ đuôi い / đuôi な", "Aい です · Aな です", "Tính từ đứng cuối câu với です; な-adj bỏ な.", "富士山は[高い]です。この町は[静か]です。", "Núi Phú Sĩ cao. Thị trấn này yên tĩnh."],
      ["〜くないです・〜じゃありません", "không …", "Aい→Aくないです · Aな→Aじゃありません", "Phủ định tính từ. いい → よくないです.", "このカレーは[辛くないです]。", "Món cà ri này không cay."],
      ["Aい/Aな + N", "N … (bổ nghĩa)", "Aい + N · Aな + N", "Tính từ đứng trước danh từ để bổ nghĩa.", "奈良は[静かな町]です。", "Nara là một thị trấn yên tĩnh."],
      ["とても・あまり", "rất · không … lắm", "とても A · あまり A(phủ định)", "あまり luôn đi với thể phủ định.", "このパンは[あまり]おいしくないです。", "Bánh mì này không ngon lắm."],
      ["どう・どんな", "thế nào · … như thế nào", "N は どうですか · どんな N", "どう hỏi cảm nhận, どんな hỏi tính chất của danh từ.", "日本の生活は[どう]ですか。", "Cuộc sống ở Nhật thế nào?"],
      ["〜が、〜", "…, nhưng …", "S1 が、S2", "Nối hai vế đối lập.", "日本の食べ物はおいしいです[が]、高いです。", "Đồ ăn Nhật ngon nhưng đắt."],
    ],
    [
      {
        title: "Cuộc sống ở Nhật",
        text: `
A: 日本の生活は[どう]ですか。| Cuộc sống ở Nhật thế nào?
B: [楽しい]です。でも、物が[高い]です。| Vui lắm. Nhưng đồ đắt.
A: この町は[静か]ですか。| Thị trấn này có yên tĩnh không?
B: はい、[静かな]町です。[あまり][うるさくない]です。| Vâng, là thị trấn yên tĩnh. Không ồn lắm.
A: 冬は[寒い]ですよ。| Mùa đông lạnh đấy.`,
      },
      {
        title: "Thăm nhà bạn",
        text: `
A: どうぞ、お茶を。| Mời bạn trà.
B: いただきます。……[おいしい]お茶です[ね]。| Cháu xin. …Trà ngon quá ạ.
A: ありがとう。お仕事は[どう]ですか。| Cảm ơn. Công việc thế nào?
B: [忙しい]です[が]、[おもしろい]です。| Bận nhưng thú vị ạ.
A: そうですか。[どんな]仕事ですか。| Vậy à. Là công việc như thế nào?
B: 日本語を教える仕事です。| Là công việc dạy tiếng Nhật ạ.`,
      },
    ],
  ),
  lesson(
    9,
    "Sở thích và lý do",
    [
      ["〜が好きです", "thích …", "N が 好き/嫌い/上手/下手 です", "Đối tượng của 好き, 上手… dùng が.", "わたしは日本料理[が好きです]。", "Tôi thích món Nhật."],
      ["〜がわかります・あります", "hiểu … · có …", "N が わかります / あります", "わかる, ある (sở hữu) cũng dùng が.", "わたしは漢字[がわかります]。", "Tôi hiểu chữ Hán."],
      ["よく・だいたい・少し", "rõ · đại khái · một chút", "副詞 + わかります", "Mức độ hiểu. Phủ định: あまり / 全然 + ません.", "英語が[少し]わかります。", "Tôi hiểu tiếng Anh một chút."],
      ["〜から (lý do)", "vì …", "S1 から、S2", "Nêu lý do, đứng trước kết quả.", "時間がありません[から]、新聞を読みません。", "Vì không có thời gian nên tôi không đọc báo."],
      ["どうして", "tại sao", "どうして 〜か · 〜から。", "Trả lời bằng 〜から.", "[どうして]きのう休みましたか。", "Tại sao hôm qua bạn nghỉ?"],
    ],
    [
      {
        title: "Món ăn yêu thích",
        text: `
A: マイさんはどんな食べ物[が好きですか]。| Mai thích món ăn nào?
B: すし[が好きです]。| Tôi thích sushi.
A: なっとうはどうですか。| Còn natto thì sao?
B: なっとう[は]ちょっと……。[あまり][好きじゃありません]。| Natto thì hơi… Tôi không thích lắm.
A: わたしもです。| Tôi cũng vậy.`,
      },
      {
        title: "Lời mời bị từ chối",
        text: `
A: マイさん、あした映画を見ませんか。| Mai ơi, ngày mai đi xem phim không?
B: すみません。あしたはちょっと……。| Xin lỗi. Ngày mai thì hơi…
A: [どうして]ですか。| Sao vậy?
B: 友だちと約束があります[から]。| Vì tôi có hẹn với bạn.
A: そうですか。じゃ、また今度。| Vậy à. Thế để lần sau nhé.`,
      },
    ],
  ),
  lesson(
    10,
    "Có ở đâu",
    [
      ["〜があります・〜がいます", "có …", "N が あります(vật) / います(người, con vật)", "あります cho đồ vật, cây; います cho người, động vật.", "公園に猫[がいます]。", "Ở công viên có con mèo."],
      ["〜に〜があります", "ở … có …", "場所 に N が あります/います", "Nói có gì ở một nơi.", "机の上[に]本[があります]。", "Trên bàn có quyển sách."],
      ["〜は〜にあります", "… ở …", "N は 場所 に あります/います", "Nói vị trí của một thứ đã biết.", "マイさん[は]部屋[にいます]。", "Mai đang ở trong phòng."],
      ["上・下・前・後ろ・中…", "trên, dưới, trước, sau, trong…", "N の 上/下/前/後ろ/中/となり", "Từ chỉ vị trí.", "駅[の前]に銀行があります。", "Trước nhà ga có ngân hàng."],
      ["〜や〜など", "… và … (vân vân)", "N1 や N2 など", "Liệt kê vài ví dụ tiêu biểu.", "箱の中に手紙[や]写真[など]があります。", "Trong hộp có thư, ảnh, v.v."],
    ],
    [
      {
        title: "Tìm cửa hàng tiện lợi",
        text: `
B: この近く[に]コンビニ[がありますか]。| Gần đây có cửa hàng tiện lợi không?
A: ええ、駅[の前][に][あります]よ。| Có, ở trước nhà ga đấy.
B: あ、あそこに猫[がいます]ね。| A, đằng kia có con mèo kìa.
A: コンビニの猫です。いつも[います]。| Là mèo của cửa hàng. Lúc nào cũng ở đó.`,
      },
      {
        title: "Chìa khoá ở đâu?",
        text: `
A: マイさん、かぎ[は]どこ[にありますか]。| Mai ơi, chìa khoá ở đâu?
B: 机[の上]にありませんか。| Không có trên bàn à?
A: ありません。机の上には本[や]ノート[など]があります。| Không có. Trên bàn có sách, vở các thứ.
B: じゃ、かばん[の中]は？| Vậy trong cặp thì sao?
A: あ、ありました。| A, có đây rồi.`,
      },
    ],
  ),
  lesson(
    11,
    "Đếm số lượng",
    [
      ["〜つ・〜人・〜枚・〜台", "cách đếm", "N を 数量 V", "Số đếm đứng ngay trước động từ: りんごを三つ買います.", "りんごを[四つ]買いました。", "Tôi đã mua 4 quả táo."],
      ["何人・いくつ", "bao nhiêu (người, cái)", "何人 / いくつ / 何枚 ですか", "Hỏi số lượng.", "家族は[何人]ですか。", "Gia đình bạn có mấy người?"],
      ["〜時間・〜週間・〜か月", "trong … (khoảng thời gian)", "期間 + V", "Thời lượng không đi với に.", "毎日八[時間]働きます。", "Mỗi ngày tôi làm việc 8 tiếng."],
      ["〜に〜回", "… lần trong …", "期間 に 回数 V", "Tần suất.", "一週間[に]二[回]テニスをします。", "Một tuần tôi chơi tennis hai lần."],
      ["〜だけ", "chỉ …", "数量/N + だけ", "Giới hạn số lượng.", "休みは日曜日[だけ]です。", "Ngày nghỉ chỉ có chủ nhật."],
      ["どのくらい", "bao lâu", "どのくらい V-ますか", "Hỏi khoảng thời gian.", "日本に[どのくらい]いますか。", "Bạn ở Nhật bao lâu?"],
    ],
    [
      {
        title: "Gửi bưu kiện",
        text: `
B: これ、ベトナムまでお願いします。| Cái này gửi đi Việt Nam ạ.
A: 船便ですか、航空便ですか。| Đường biển hay đường hàng không ạ?
B: 航空便で[どのくらい]かかりますか。| Đường hàng không mất bao lâu ạ?
A: 一[週間]ぐらいです。| Khoảng một tuần.
B: じゃ、航空便で。それから切手を五[枚]ください。| Vậy gửi hàng không. Và cho tôi 5 con tem.`,
      },
      {
        title: "Gia đình",
        text: `
A: マイさんは家族が[何人]いますか。| Mai có mấy người trong gia đình?
B: 五[人]です。兄が[一人]と妹が[二人]います。| Năm người. Tôi có một anh trai và hai em gái.
A: よく国へ電話しますか。| Bạn có hay gọi điện về nhà không?
B: 一週間[に]一[回]ぐらいします。| Khoảng một tuần một lần.
A: 日本に兄弟は？| Ở Nhật bạn có anh em không?
B: いいえ、わたし[だけ]です。| Không, chỉ có mình tôi.`,
      },
    ],
  ),
  lesson(
    12,
    "So sánh và quá khứ",
    [
      ["〜でした・〜じゃありませんでした", "đã là … / đã không phải …", "N/Aな でした · じゃありませんでした", "Quá khứ của danh từ và tính từ đuôi な.", "きのうは雨[でした]。", "Hôm qua trời mưa."],
      ["〜かったです・〜くなかったです", "đã … / đã không …", "Aい→Aかったです · Aくなかったです", "Quá khứ của tính từ đuôi い. いい→よかったです.", "旅行は[楽しかったです]。", "Chuyến du lịch đã rất vui."],
      ["〜より〜", "… hơn …", "N1 は N2 より A です", "So sánh N1 với N2.", "東京は大阪[より]大きいです。", "Tokyo lớn hơn Osaka."],
      ["どちらが〜・〜のほうが", "cái nào … hơn", "N1 と N2 と どちらが A ですか · N のほうが A です", "Hỏi và trả lời so sánh hai thứ.", "コーヒー[のほうが]好きです。", "Tôi thích cà phê hơn."],
      ["〜で何がいちばん〜", "… nhất trong …", "N の中で 何/だれ/どこ が いちばん A ですか", "So sánh nhất trong một nhóm.", "果物の中で何が[いちばん]好きですか。", "Trong các loại trái cây, bạn thích gì nhất?"],
    ],
    [
      {
        title: "Sau chuyến du lịch",
        text: `
A: 北海道はどう[でした]か。| Hokkaido thế nào?
B: とても[楽しかったです]。でも、[寒かったです]。| Rất vui. Nhưng lạnh lắm.
A: 天気は？| Thời tiết thì sao?
B: あまり[よくなかったです]。雨[でした]。| Không tốt lắm. Trời mưa.
A: 食べ物は[おいしかったですか]。| Đồ ăn có ngon không?
B: はい、カニが[いちばん]おいしかったです。| Có, cua là ngon nhất.`,
      },
      {
        title: "Tokyo hay Osaka",
        text: `
A: 東京と大阪と、[どちらが]大きいですか。| Tokyo và Osaka, nơi nào lớn hơn?
B: 大阪[より]東京[のほうが]大きいです。| Tokyo lớn hơn Osaka.
A: じゃ、どちらが好きですか。| Vậy bạn thích nơi nào hơn?
B: 大阪[のほうが]好きです。食べ物がおいしいですから。| Tôi thích Osaka hơn. Vì đồ ăn ngon.
A: 日本の町[の中で]どこが[いちばん]好きですか。| Trong các thành phố Nhật, bạn thích nơi nào nhất?
B: 京都が[いちばん]好きです。| Tôi thích Kyoto nhất.`,
      },
    ],
  ),
  lesson(
    13,
    "Mong muốn",
    [
      ["〜がほしいです", "muốn có …", "N が ほしいです", "Mong muốn sở hữu đồ vật của bản thân.", "新しいカメラ[がほしいです]。", "Tôi muốn có máy ảnh mới."],
      ["〜たいです", "muốn làm …", "V(bỏ ます) + たいです", "Mong muốn làm gì của bản thân. Phủ định: たくないです.", "富士山に登り[たいです]。", "Tôi muốn leo núi Phú Sĩ."],
      ["〜に行きます (mục đích)", "đi để …", "場所 へ V(bỏ ます)/N に 行きます", "Nói mục đích của việc đi lại.", "デパートへ買い物[に行きます]。", "Tôi đi bách hoá để mua sắm."],
      ["どこか・何か", "đâu đó · cái gì đó", "どこか / 何か", "Chỉ nơi, vật không xác định.", "冬休みは[どこか]へ行きましたか。", "Kỳ nghỉ đông bạn có đi đâu không?"],
      ["ご〜", "(kính ngữ)", "ご + N", "Thêm ご để nói lịch sự về việc của người khác.", "[ご]注文は？", "Quý khách gọi món gì ạ?"],
    ],
    [
      {
        title: "Kỳ nghỉ hè",
        text: `
A: 夏休みに何をし[たいですか]。| Kỳ nghỉ hè bạn muốn làm gì?
B: 富士山に登り[たいです]。| Tôi muốn leo núi Phú Sĩ.
A: いいですね。ほかには？| Hay nhỉ. Còn gì nữa không?
B: 新しいカメラ[がほしいです]。| Tôi muốn có một chiếc máy ảnh mới.
A: じゃ、秋葉原へカメラを見[に行きませんか]。| Vậy đi Akihabara xem máy ảnh không?
B: ええ、ぜひ。| Vâng, nhất định rồi.`,
      },
      {
        title: "Ở nhà hàng",
        text: `
A: おなかがすきましたね。[何か]食べ[たいです]ね。| Đói bụng nhỉ. Muốn ăn gì đó quá.
B: あの店に入りましょう。| Vào quán kia đi.
A: いらっしゃいませ。[ご]注文は？| Xin chào quý khách. Quý khách gọi món gì ạ?
B: 牛どんをください。| Cho tôi một bát cơm bò.
A: わたしは冷たいものが飲み[たいです]。ジュースもお願いします。| Tôi muốn uống gì đó lạnh. Cho thêm nước ép nữa.`,
      },
    ],
  ),
  lesson(
    14,
    "Thể て · nhờ vả",
    [
      ["Vて形", "thể て", "書く→書いて · 飲む→飲んで · 食べる→食べて · する→して", "Thể nối quan trọng, dùng cho nhiều mẫu câu.", "ちょっと待[って]ください。", "Xin hãy đợi một chút."],
      ["〜てください", "hãy … / xin …", "V-て + ください", "Nhờ, yêu cầu lịch sự.", "ここに名前を書い[てください]。", "Hãy viết tên vào đây."],
      ["〜ています (đang)", "đang …", "V-て + います", "Hành động đang diễn ra.", "今、雨が降っ[ています]。", "Bây giờ trời đang mưa."],
      ["〜ましょうか", "để tôi … nhé?", "V-ましょうか", "Đề nghị giúp người khác.", "荷物を持ち[ましょうか]。", "Để tôi xách hành lý giúp nhé?"],
    ],
    [
      {
        title: "Đi taxi",
        text: `
B: 緑町までお願いします。| Cho tôi đến Midori-cho.
A: はい。| Vâng.
B: すみません。あの信号を右へ曲がっ[てください]。| Xin lỗi. Hãy rẽ phải ở cột đèn kia.
A: 右ですね。| Rẽ phải nhỉ.
B: ええ。……ここで止め[てください]。| Vâng. …Hãy dừng ở đây.
A: 千二百円です。荷物を下ろし[ましょうか]。| 1.200 yên. Để tôi lấy hành lý xuống nhé?`,
      },
      {
        title: "Điện thoại",
        text: `
A: もしもし、マイさん。今、何をし[ていますか]。| Alô, Mai à. Giờ bạn đang làm gì?
B: 図書館で勉強し[ています]。| Tôi đang học ở thư viện.
A: 雨が降っ[ています]よ。傘を持っ[ていますか]。| Trời đang mưa đấy. Bạn có mang ô không?
B: いいえ……。| Không…
A: じゃ、迎えに行き[ましょうか]。| Vậy để tôi đến đón nhé?`,
      },
    ],
  ),
  lesson(
    15,
    "Xin phép · trạng thái",
    [
      ["〜てもいいですか", "… có được không?", "V-て + も いいですか", "Xin phép. Từ chối: すみません、ちょっと…", "写真を撮っ[てもいいですか]。", "Tôi chụp ảnh có được không?"],
      ["〜てはいけません", "không được …", "V-て + は いけません", "Cấm đoán, thường ở nội quy.", "ここでたばこを吸っ[てはいけません]。", "Không được hút thuốc ở đây."],
      ["〜ています (trạng thái)", "(đang) …", "住んでいます · 結婚しています · 持っています", "Trạng thái kéo dài, nghề nghiệp, thói quen.", "大阪に住ん[でいます]。", "Tôi sống ở Osaka."],
      ["知っています", "biết", "知っています · 知りません", "Phủ định là 知りません (không dùng 知っていません).", "田中さんの電話番号を[知っていますか]。", "Bạn có biết số điện thoại của anh Tanaka không?"],
    ],
    [
      {
        title: "Ở bảo tàng",
        text: `
B: この写真を撮っ[てもいいですか]。| Tôi chụp ảnh này có được không?
A: ええ、どうぞ。| Vâng, xin mời.
B: 窓を開け[てもいいですか]。| Tôi mở cửa sổ được không?
A: すみません、ちょっと寒いので……。| Xin lỗi, vì hơi lạnh nên…
B: あ、ここでたばこを吸っ[てはいけません]ね。| À, ở đây không được hút thuốc nhỉ.
A: ええ、外でお願いします。| Vâng, xin hút ở bên ngoài.`,
      },
      {
        title: "Gia đình bạn làm gì",
        text: `
A: マイさんのご家族はどこに住ん[でいますか]。| Gia đình Mai sống ở đâu?
B: ダナンに住ん[でいます]。| Sống ở Đà Nẵng.
A: お兄さんは何をし[ていますか]。| Anh trai bạn làm gì?
B: 銀行で働い[ています]。もう結婚し[ています]。| Anh ấy làm ở ngân hàng. Anh ấy đã kết hôn rồi.
A: ダナンはきれいな町ですね。テレビで[知っています]。| Đà Nẵng là thành phố đẹp nhỉ. Tôi biết qua tivi.`,
      },
    ],
  ),
  lesson(
    16,
    "Nối câu",
    [
      ["〜て、〜て、〜", "… rồi … rồi …", "V1-て、V2-て、V3", "Liệt kê hành động theo thứ tự.", "朝起き[て]、顔を洗っ[て]、ごはんを食べます。", "Sáng dậy, rửa mặt rồi ăn cơm."],
      ["〜くて・〜で", "… và …", "Aい→Aくて · Aな/N→で", "Nối tính từ và danh từ.", "この部屋は広[くて]明るいです。", "Phòng này rộng và sáng."],
      ["〜てから", "sau khi …", "V1-て + から、V2", "Làm V2 sau khi làm xong V1.", "仕事が終わっ[てから]、飲みに行きます。", "Xong việc rồi tôi đi uống."],
      ["〜は〜が〜", "… thì … (đặc điểm)", "N1 は N2 が A", "Mô tả đặc điểm của N1.", "象[は]鼻[が]長いです。", "Con voi có vòi dài."],
      ["どうやって", "làm thế nào", "どうやって V-ますか", "Hỏi cách thức, đường đi.", "大学まで[どうやって]行きますか。", "Đến trường đi thế nào?"],
    ],
    [
      {
        title: "Rút tiền ở máy ATM",
        text: `
B: すみません、使い方を教えてください。| Xin lỗi, chỉ tôi cách dùng với.
A: まずカードを入れ[て]、暗証番号を押し[て]ください。| Trước tiên đưa thẻ vào, rồi bấm mã PIN.
B: はい。| Vâng.
A: 金額を押し[てから]、確認を押します。| Bấm số tiền xong rồi bấm xác nhận.
B: できました。ありがとうございます。| Được rồi. Cảm ơn anh.`,
      },
      {
        title: "Giới thiệu quê hương",
        text: `
A: ダナンは[どんな]町ですか。| Đà Nẵng là thành phố như thế nào?
B: 海がきれい[で]、食べ物がおいしい町です。| Là thành phố biển đẹp, đồ ăn ngon.
A: 人はどうですか。| Con người thì sao?
B: 優し[くて]親切です。ダナン[は]夏[が]暑いですよ。| Hiền và tốt bụng. Đà Nẵng mùa hè thì nóng đấy.
A: ハノイから[どうやって]行きますか。| Từ Hà Nội đi thế nào?
B: 飛行機で一時間ぐらいです。| Đi máy bay khoảng một tiếng.`,
      },
    ],
  ),
  lesson(
    17,
    "Thể ない",
    [
      ["Vない形", "thể ない", "書く→書かない · 食べる→食べない · する→しない · 来る→こない", "Thể phủ định thường.", "お酒を飲ま[ない]人もいます。", "Cũng có người không uống rượu."],
      ["〜ないでください", "xin đừng …", "V-ない + で ください", "Nhờ người khác đừng làm gì.", "ここに車を止め[ないでください]。", "Xin đừng đỗ xe ở đây."],
      ["〜なければなりません", "phải …", "V-ない(bỏ い) + ければなりません", "Nghĩa vụ, việc bắt buộc.", "薬を飲ま[なければなりません]。", "Tôi phải uống thuốc."],
      ["〜なくてもいいです", "không … cũng được", "V-ない(bỏ い) + くてもいいです", "Không cần làm.", "あした来[なくてもいいです]。", "Ngày mai không đến cũng được."],
      ["〜は (tân ngữ làm chủ đề)", "còn … thì …", "N(tân ngữ) は V", "Đưa tân ngữ lên làm chủ đề.", "荷物[は]ここに置かないでください。", "Hành lý thì xin đừng để ở đây."],
    ],
    [
      {
        title: "Ở phòng khám",
        text: `
A: どうしましたか。| Bạn bị làm sao?
B: きのうから頭が痛いんです。| Tôi bị đau đầu từ hôm qua.
A: かぜですね。この薬を飲ま[なければなりません]。| Cảm rồi. Bạn phải uống thuốc này.
B: お風呂に入っ[てもいいですか]。| Tôi tắm có được không?
A: 今晩は入ら[ないでください]。| Tối nay xin đừng tắm.
B: あしたは会社へ行か[なくてもいいですか]。| Ngày mai tôi không đi làm có được không?`,
      },
      {
        title: "Quy định khi thi",
        text: `
A: テストの時、辞書を使わ[ないでください]。| Khi kiểm tra, xin đừng dùng từ điển.
B: はい。スマホ[は]？| Vâng. Còn điện thoại thì sao?
A: スマホも見[ないでください]。| Cũng xin đừng xem điện thoại.
B: 名前はカタカナで書か[なければなりませんか]。| Tên có phải viết bằng katakana không?
A: いいえ、ローマ字で書い[てもいいです]。| Không, viết bằng chữ Latinh cũng được.`,
      },
    ],
  ),
  lesson(
    18,
    "Thể từ điển · khả năng",
    [
      ["辞書形", "thể từ điển", "書く · 飲む · 食べる · する · 来る", "Thể nguyên dạng của động từ.", "毎日日本語を勉強[する]。", "Hằng ngày học tiếng Nhật."],
      ["〜ことができます", "có thể …", "V-る / N + ことができます / ができます", "Nói khả năng hoặc điều được phép.", "わたしはピアノを弾く[ことができます]。", "Tôi có thể chơi piano."],
      ["趣味は〜ことです", "sở thích là …", "趣味は V-る ことです", "Nói sở thích bằng động từ.", "[趣味は]写真を撮る[ことです]。", "Sở thích của tôi là chụp ảnh."],
      ["〜まえに", "trước khi …", "V-る / Nの / 数量 + まえに", "Hành động xảy ra trước một việc khác.", "寝る[まえに]、本を読みます。", "Trước khi ngủ, tôi đọc sách."],
      ["なかなか〜ない", "mãi mà không …", "なかなか + V-ない", "Khó, không dễ như mong đợi.", "[なかなか]馬を見ることができません。", "Mãi mà không thấy được ngựa."],
    ],
    [
      {
        title: "Sở thích",
        text: `
A: マイさんの[趣味は]何ですか。| Sở thích của Mai là gì?
B: 写真を撮る[ことです]。| Là chụp ảnh.
A: どんな写真を撮りますか。| Bạn chụp ảnh gì?
B: 動物の写真です。特に馬の写真が好きです。| Ảnh động vật. Tôi đặc biệt thích ảnh ngựa.
A: 日本では[なかなか]馬を見る[ことができません]ね。| Ở Nhật mãi mà không thấy được ngựa nhỉ.
B: ええ。北海道へ行けば見る[ことができます]よ。| Vâng. Đi Hokkaido là thấy được đấy.`,
      },
      {
        title: "Thủ tục ở ngân hàng",
        text: `
B: カードで払う[ことができますか]。| Có thể trả bằng thẻ không ạ?
A: はい、できます。| Vâng, được ạ.
B: 口座を作る[まえに]、何が必要ですか。| Trước khi mở tài khoản cần những gì ạ?
A: パスポートと在留カードです。| Hộ chiếu và thẻ cư trú.
B: 日曜日も来る[ことができますか]。| Chủ nhật có đến được không ạ?
A: いいえ、日曜日は休みです。| Không, chủ nhật nghỉ ạ.`,
      },
    ],
  ),
  lesson(
    19,
    "Thể た · kinh nghiệm",
    [
      ["Vた形", "thể た", "書いた · 飲んだ · 食べた · した · 来た", "Thể quá khứ thường, cách chia giống thể て.", "きのう映画を見[た]。", "Hôm qua tôi đã xem phim."],
      ["〜たことがあります", "đã từng …", "V-た + ことがあります", "Kể kinh nghiệm.", "相撲を見[たことがあります]。", "Tôi đã từng xem sumo."],
      ["〜たり〜たりします", "lúc thì … lúc thì …", "V1-たり、V2-たり します", "Kể vài hành động tiêu biểu.", "日曜日は掃除し[たり]、洗濯し[たりします]。", "Chủ nhật tôi lúc thì dọn dẹp, lúc thì giặt giũ."],
      ["〜くなります・〜になります", "trở nên …", "Aい→Aくなります · Aな/N→になります", "Sự thay đổi trạng thái.", "寒[くなりました]ね。", "Trời trở lạnh rồi nhỉ."],
    ],
    [
      {
        title: "Kinh nghiệm ở Nhật",
        text: `
A: マイさんは北海道へ行っ[たことがありますか]。| Mai đã từng đến Hokkaido chưa?
B: はい、一度行っ[たことがあります]。| Rồi, tôi đã từng đi một lần.
A: スキーをし[たことがありますか]。| Bạn đã từng trượt tuyết chưa?
B: いいえ、まだ[ありません]。| Chưa, tôi chưa từng.
A: じゃ、冬休みにいっしょに行きませんか。| Vậy kỳ nghỉ đông cùng đi không?`,
      },
      {
        title: "Ngày nghỉ",
        text: `
A: 休みの日は何をしますか。| Ngày nghỉ bạn làm gì?
B: 掃除をし[たり]、洗濯をし[たりします]。| Lúc thì dọn dẹp, lúc thì giặt đồ.
A: 出かけませんか。| Bạn không ra ngoài à?
B: 時々買い物に行っ[たり]、映画を見[たりします]。| Thỉnh thoảng đi mua sắm hoặc xem phim.
A: 最近、日本語が上手[になりました]ね。| Dạo này tiếng Nhật của bạn giỏi lên rồi nhỉ.
B: ありがとうございます。| Cảm ơn anh.`,
      },
    ],
  ),
  lesson(
    20,
    "Văn nói thân mật",
    [
      ["普通形", "thể thường", "行く · 行かない · 行った · 行かなかった", "Dùng với bạn bè, gia đình, trong văn viết.", "あした東京へ[行く]？", "Mai đi Tokyo không?"],
      ["Aい/Aな/N thể thường", "thể thường của tính từ, danh từ", "高い・高かった · 暇だ・暇だった · 雨だ", "です bỏ đi, な-adj và N dùng だ.", "きのうは[暇だった]。", "Hôm qua rảnh."],
      ["うん・ううん", "ừ · không", "はい→うん · いいえ→ううん", "Trả lời trong hội thoại thân mật.", "[うん]、行く。", "Ừ, đi."],
      ["〜けど", "… nhưng …", "S1 けど、S2", "Dạng thân mật của が.", "行きたい[けど]、時間がない。", "Muốn đi nhưng không có thời gian."],
      ["(lược trợ từ) 〜？", "… không?", "Câu hỏi lên giọng, bỏ か và trợ từ", "Hỏi thân mật bằng cách lên giọng cuối câu.", "コーヒー、[飲む]？", "Uống cà phê không?"],
    ],
    [
      {
        title: "Rủ bạn đi chơi",
        cast: ["小林", "マイ"],
        text: `
A: マイちゃん、あした[暇]？| Mai ơi, mai rảnh không?
B: [うん]、暇だ[けど]……どうして？| Ừ, rảnh nhưng… sao vậy?
A: いっしょにお花見に[行かない]？| Đi ngắm hoa anh đào với tớ không?
B: いいね。[行く]、[行く]！| Hay đấy. Đi, đi!
A: じゃ、十時に駅で。| Vậy 10 giờ ở ga nhé.
B: [うん]、わかった。| Ừ, hiểu rồi.`,
      },
      {
        title: "Chuyện hôm qua",
        cast: ["小林", "マイ"],
        text: `
A: きのうのパーティー、[楽しかった]？| Bữa tiệc hôm qua vui không?
B: [うん]、すごく[楽しかった]。料理もおいしかったよ。| Ừ, vui lắm. Đồ ăn cũng ngon nữa.
A: 田中さんも[来た]？| Anh Tanaka cũng đến à?
B: [ううん]、[来なかった]。仕事だったって。| Không, không đến. Nghe nói bận việc.
A: そう。残念だね。| Vậy à. Tiếc nhỉ.`,
      },
    ],
  ),
  lesson(
    21,
    "Ý kiến và lời nói",
    [
      ["〜と思います", "tôi nghĩ là …", "普通形 + と思います", "Nêu ý kiến, phỏng đoán.", "あしたは雨が降る[と思います]。", "Tôi nghĩ mai trời sẽ mưa."],
      ["〜と言いました", "đã nói là …", "「câu」/普通形 + と言いました", "Trích dẫn lời nói.", "田中さんは「行きます」[と言いました]。", "Anh Tanaka đã nói là \"tôi sẽ đi\"."],
      ["〜でしょう？", "… phải không?", "普通形 + でしょう？(lên giọng)", "Xác nhận điều người nghe hẳn đã biết.", "あしたパーティーに行く[でしょう]？", "Mai bạn đi tiệc phải không?"],
      ["〜で〜があります (sự kiện)", "có (sự kiện) ở …", "場所 で N(sự kiện) が あります", "Sự kiện diễn ra ở đâu.", "東京[で]サッカーの試合[があります]。", "Ở Tokyo có trận bóng đá."],
      ["〜でも", "… hay gì đó", "N + でも V", "Đưa ra gợi ý nhẹ nhàng.", "お茶[でも]飲みませんか。", "Uống trà hay gì đó không?"],
    ],
    [
      {
        title: "Bàn về trận đấu",
        text: `
A: 今晩、サッカーの試合[がありますね]。| Tối nay có trận bóng đá nhỉ.
B: ええ。どちらが勝つ[と思いますか]。| Vâng. Anh nghĩ đội nào sẽ thắng?
A: 日本が勝つ[と思います]。| Tôi nghĩ Nhật sẽ thắng.
B: 田中さんはサッカーが好き[でしょう]？| Anh Tanaka thích bóng đá phải không?
A: ええ、大好きです。いっしょにビール[でも]飲みながら見ませんか。| Vâng, rất thích. Cùng vừa uống bia vừa xem không?`,
      },
      {
        title: "Lời nhắn của trưởng phòng",
        text: `
B: 田中さん、部長は何[と言いましたか]。| Anh Tanaka, trưởng phòng đã nói gì vậy?
A: 会議は三時から[だと言いました]。| Ông ấy nói cuộc họp bắt đầu từ 3 giờ.
B: 資料は足りる[と思いますか]。| Anh nghĩ tài liệu có đủ không?
A: 足りない[と思います]。もう少しコピーしましょう。| Tôi nghĩ không đủ. Photo thêm một ít đi.`,
      },
    ],
  ),
  lesson(
    22,
    "Mệnh đề bổ nghĩa",
    [
      ["名詞修飾", "N mà …", "普通形 + N", "Cả một câu đứng trước để bổ nghĩa cho danh từ.", "これは母が[作った]ケーキです。", "Đây là cái bánh mẹ tôi làm."],
      ["〜が〜N (chủ ngữ trong mệnh đề)", "N mà (ai) …", "人 が V + N", "Chủ ngữ trong mệnh đề bổ nghĩa dùng が.", "田中さん[が]住んでいる町は静かです。", "Thị trấn anh Tanaka sống thì yên tĩnh."],
      ["V-る + 時間/約束/用事", "thời gian/hẹn/việc để …", "V-る + 時間・約束・用事", "Động từ bổ nghĩa cho các danh từ chỉ thời gian, việc.", "朝ごはんを食べる[時間]がありません。", "Tôi không có thời gian ăn sáng."],
      ["〜ませんか (về ý kiến)", "… thì sao?", "Câu hỏi đề xuất về N đã bổ nghĩa", "Gợi ý dựa trên điều kiện.", "駅から近い部屋は[ありませんか]。", "Không có phòng nào gần ga à?"],
    ],
    [
      {
        title: "Tìm phòng trọ",
        text: `
A: どんな部屋がいいですか。| Bạn muốn phòng như thế nào?
B: 駅から[近い]部屋がいいです。| Tôi muốn phòng gần ga.
A: これはどうですか。[去年できた]アパートです。| Phòng này thì sao? Là căn hộ mới xây năm ngoái.
B: 家賃が少し高いですね。もう少し[安い]部屋はありませんか。| Tiền nhà hơi đắt nhỉ. Không có phòng nào rẻ hơn à?
A: じゃ、こちらは？[学生がたくさん住んでいる]アパートです。| Vậy căn này? Là căn hộ có nhiều sinh viên sống.`,
      },
      {
        title: "Không có thời gian",
        text: `
A: マイさん、[朝ごはんを食べる時間]がありますか。| Mai có thời gian ăn sáng không?
B: いいえ、毎朝忙しくて……。| Không, sáng nào cũng bận…
A: これ、わたしが[作った]おにぎりです。どうぞ。| Đây là cơm nắm tôi làm. Mời bạn.
B: わあ、ありがとうございます。| Oa, cảm ơn anh.
A: 今晩、何か[用事]がありますか。| Tối nay bạn có việc gì không?
B: 友だちと[会う約束]があります。| Tôi có hẹn gặp bạn.`,
      },
    ],
  ),
  lesson(
    23,
    "Khi nào · hễ mà",
    [
      ["〜とき", "khi …", "V/Aい/Aな/Nの + とき", "Thời điểm xảy ra việc khác.", "道を渡る[とき]、車に気をつけてください。", "Khi qua đường, hãy chú ý xe cộ."],
      ["〜と (hễ)", "hễ … thì …", "V-る + と、…", "Kết quả tự nhiên, tất yếu; chỉ đường.", "このボタンを押す[と]、お釣りが出ます。", "Ấn nút này thì tiền thừa sẽ ra."],
      ["〜が (trong mệnh đề phụ)", "(chủ ngữ)", "N が V (trong mệnh đề phụ)", "Chủ ngữ trong mệnh đề phụ dùng が, không dùng は.", "音[が]小さいとき、ここを回します。", "Khi âm thanh nhỏ thì vặn chỗ này."],
      ["〜を (đi qua)", "đi qua …", "場所 を 渡る/散歩する/出る", "を chỉ nơi đi qua hoặc rời khỏi.", "公園[を]散歩します。", "Tôi đi dạo trong công viên."],
    ],
    [
      {
        title: "Hỏi đường đến bưu điện",
        text: `
B: すみません、郵便局はどこですか。| Xin lỗi, bưu điện ở đâu ạ?
A: この道をまっすぐ行く[と]、右にあります。| Đi thẳng đường này thì sẽ thấy ở bên phải.
B: 橋[を]渡りますか。| Có phải qua cầu không ạ?
A: ええ。橋を渡る[とき]、車に気をつけてくださいね。| Có. Khi qua cầu hãy cẩn thận xe nhé.
B: ありがとうございます。| Cảm ơn anh.`,
      },
      {
        title: "Dùng máy bán vé",
        text: `
B: このボタンを押す[と]、どうなりますか。| Ấn nút này thì sẽ thế nào ạ?
A: 押す[と]、切符が出ます。| Ấn vào thì vé sẽ ra.
B: お釣り[が]出ない[とき]は？| Khi tiền thừa không ra thì sao ạ?
A: この赤いボタンを押してください。| Hãy ấn nút đỏ này.
B: 子どもの[とき]、こんな機械はありませんでした。| Hồi nhỏ không có máy thế này.`,
      },
    ],
  ),
  lesson(
    24,
    "Cho nhận hành động",
    [
      ["くれます", "(ai đó) cho tôi", "人 は (わたしに) N を くれます", "Người khác cho mình hoặc người nhà mình.", "姉がペンを[くれました]。", "Chị tôi đã cho tôi cây bút."],
      ["〜てあげます", "làm … cho (ai)", "V-て + あげます", "Mình làm gì đó giúp người khác.", "友だちに地図をかい[てあげました]。", "Tôi đã vẽ bản đồ cho bạn."],
      ["〜てもらいます", "được (ai) làm cho", "人 に V-て + もらいます", "Mình nhận hành động giúp đỡ từ người khác.", "田中さんに傘を貸し[てもらいました]。", "Tôi được anh Tanaka cho mượn ô."],
      ["〜てくれます", "(ai) làm … cho tôi", "人 が V-て + くれます", "Người khác làm giúp mình, thể hiện biết ơn.", "友だちが引っ越しを手伝っ[てくれました]。", "Bạn tôi đã giúp tôi chuyển nhà."],
    ],
    [
      {
        title: "Chuyển nhà",
        text: `
A: 引っ越しはどうでしたか。| Chuyển nhà thế nào rồi?
B: 友だちが手伝っ[てくれました]。| Bạn tôi đã giúp tôi.
A: それはよかったですね。| Thế thì tốt quá nhỉ.
B: 車も貸し[てもらいました]。| Tôi còn được cho mượn xe nữa.
A: お礼に何かし[てあげましたか]。| Bạn có làm gì để cảm ơn không?
B: ベトナム料理を作っ[てあげました]。| Tôi đã nấu món Việt cho bạn ấy.`,
      },
      {
        title: "Món quà từ chị",
        text: `
A: すてきなペンですね。| Chiếc bút đẹp nhỉ.
B: 誕生日に姉が[くれました]。| Chị tôi tặng tôi vào sinh nhật.
A: わたしも友だちに本を[もらいました]。| Tôi cũng nhận được sách từ bạn.
B: 田中さんの誕生日に、わたしがケーキを作っ[てあげます]よ。| Sinh nhật anh Tanaka, tôi sẽ làm bánh cho anh.
A: 本当ですか。うれしいです。| Thật à? Tôi vui quá.`,
      },
    ],
  ),
  lesson(
    25,
    "Điều kiện · dù cho",
    [
      ["〜たら (nếu)", "nếu …", "普通形過去 + ら", "Giả định điều kiện.", "雨が降っ[たら]、行きません。", "Nếu trời mưa thì tôi không đi."],
      ["〜たら (khi … xong)", "khi … xong thì", "V-た + ら、…", "Việc chắc chắn sẽ xảy ra, sau đó làm việc khác.", "駅に着い[たら]、電話してください。", "Đến ga thì gọi điện cho tôi."],
      ["〜ても", "dù … cũng", "V-て/Aくて/Aで/Nで + も", "Kết quả không thay đổi dù có điều kiện đó.", "雨が降っ[ても]、行きます。", "Dù trời mưa tôi vẫn đi."],
      ["もし・いくら", "nếu như · dù … bao nhiêu", "もし〜たら · いくら〜ても", "Nhấn mạnh giả định và mức độ.", "[いくら]考え[ても]、わかりません。", "Dù nghĩ bao nhiêu cũng không hiểu."],
    ],
    [
      {
        title: "Hẹn ở ga",
        text: `
A: 駅に着い[たら]、電話してください。| Đến ga thì gọi điện cho tôi nhé.
B: はい。[もし]雨だっ[たら]、どうしますか。| Vâng. Nếu trời mưa thì làm sao ạ?
A: 雨だっ[たら]、車で迎えに行きます。| Nếu mưa thì tôi lái xe đến đón.
B: ありがとうございます。| Cảm ơn anh.
A: 遅れ[ても]、大丈夫ですよ。| Có đến muộn cũng không sao đâu.`,
      },
      {
        title: "Chia tay",
        text: `
A: マイさん、国へ帰っ[たら]、何をしますか。| Mai về nước rồi sẽ làm gì?
B: 日本の会社で働きたいです。| Tôi muốn làm ở công ty Nhật.
A: 国へ帰っ[ても]、日本語の勉強を続けてくださいね。| Dù về nước cũng hãy tiếp tục học tiếng Nhật nhé.
B: はい。[いくら]忙しく[ても]、毎日少し勉強します。| Vâng. Dù bận đến mấy tôi cũng sẽ học một chút mỗi ngày.
A: 日本へ来[たら]、また会いましょう。| Khi đến Nhật thì lại gặp nhau nhé.`,
      },
    ],
  ),
];
