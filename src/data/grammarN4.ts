import { type GrammarLesson, lesson } from "./grammarBuild";

/** JLPT N4 grammar, lessons 26–50. */
export const LESSONS_N4: GrammarLesson[] = [
  lesson(
    26,
    "Giải thích và nhờ vả",
    [
      ["〜んです", "(giải thích, hỏi lý do)", "普通形 + んです (Aな/N → なんです)", "Hỏi hoặc giải thích hoàn cảnh, nghe tự nhiên hơn khi nói.", "どうした[んですか]。", "Có chuyện gì vậy?"],
      ["〜ていただけませんか", "có thể … giúp tôi được không", "V-て + いただけませんか", "Nhờ vả rất lịch sự.", "書き方を教え[ていただけませんか]。", "Anh có thể chỉ cách viết giúp tôi được không?"],
      ["〜たらいいですか", "nên … thì được", "疑問詞 + V-たら いいですか", "Xin lời khuyên.", "どこでチケットを買っ[たらいいですか]。", "Tôi nên mua vé ở đâu?"],
      ["〜んですが、〜", "…, (nên) …", "普通形 + んですが、…", "Mở đầu câu chuyện trước khi nhờ vả hay hỏi.", "日本語で手紙を書いた[んですが]、見ていただけませんか。", "Tôi đã viết thư bằng tiếng Nhật, anh xem giúp được không?"],
    ],
    [
      {
        title: "Mất chìa khoá",
        text: `
A: どうした[んですか]。| Có chuyện gì vậy?
B: かぎをなくした[んです]。| Tôi làm mất chìa khoá.
A: どこでなくした[んですか]。| Bạn làm mất ở đâu?
B: それがわからない[んです]。どうし[たらいいですか]。| Chính là không biết. Tôi nên làm sao đây?
A: 交番へ行っ[たらいいですよ]。| Bạn nên đến đồn cảnh sát.`,
      },
      {
        title: "Phân loại rác",
        text: `
B: すみません、ごみの出し方がわからない[んですが]……。| Xin lỗi, tôi không biết cách đổ rác…
A: 燃えるごみは月曜日と木曜日に出してください。| Rác cháy được thì đổ vào thứ hai và thứ năm.
B: 瓶はいつ出し[たらいいですか]。| Chai lọ thì đổ khi nào ạ?
A: 第三土曜日です。| Thứ bảy tuần thứ ba.
B: 紙に書い[ていただけませんか]。| Anh viết ra giấy giúp tôi được không?
A: ええ、いいですよ。| Vâng, được thôi.`,
      },
    ],
  ),
  lesson(
    27,
    "Thể khả năng",
    [
      ["可能動詞", "có thể …", "書く→書ける · 食べる→食べられる · する→できる · 来る→こられる", "Đối tượng thường dùng が: 日本語が話せます.", "漢字が[読めます]。", "Tôi đọc được kanji."],
      ["見えます・聞こえます", "nhìn thấy · nghe thấy", "N が 見えます / 聞こえます", "Tự nhiên lọt vào mắt, tai.", "ここから富士山が[見えます]。", "Từ đây nhìn thấy núi Phú Sĩ."],
      ["できます (hoàn thành)", "được làm xong, mới có", "N が できます", "Một thứ được hoàn thành, xuất hiện.", "駅の前に大きいスーパーが[できました]。", "Trước ga mới có một siêu thị lớn."],
      ["しか〜ない", "chỉ …", "N/数量 + しか + V-ない", "Nhấn mạnh sự ít ỏi, luôn đi với phủ định.", "ひらがな[しか]書け[ません]。", "Tôi chỉ viết được hiragana."],
      ["〜は (đối chiếu)", "… thì (còn … thì không)", "N1 は …、N2 は …", "So sánh hai thứ đối lập.", "ビール[は]飲めますが、ワイン[は]飲めません。", "Bia thì uống được, còn rượu vang thì không."],
    ],
    [
      {
        title: "Đọc được không?",
        text: `
A: マイさんは漢字が[読めますか]。| Mai có đọc được kanji không?
B: 簡単な漢字なら[読めます]。でも、まだ百[しか][書けません]。| Kanji đơn giản thì đọc được. Nhưng tôi mới chỉ viết được 100 chữ.
A: 刺身は[食べられますか]。| Bạn có ăn được sashimi không?
B: 刺身[は]食べられますが、納豆[は]食べられません。| Sashimi thì ăn được, còn natto thì không.`,
      },
      {
        title: "Căn phòng mới",
        text: `
A: 新しい部屋はどうですか。| Phòng mới thế nào?
B: 窓から海が[見えます]。夜は波の音が[聞こえます]。| Từ cửa sổ nhìn thấy biển. Buổi tối nghe thấy tiếng sóng.
A: いいですね。買い物は？| Thích nhỉ. Còn mua sắm thì sao?
B: 先月、近くにスーパーが[できました]から、便利です。| Tháng trước gần đó mới có siêu thị nên tiện lắm.`,
      },
    ],
  ),
  lesson(
    28,
    "Vừa … vừa …",
    [
      ["〜ながら", "vừa … vừa …", "V1(bỏ ます) + ながら V2", "Hai hành động cùng lúc, V2 là chính.", "音楽を聞き[ながら]勉強します。", "Tôi vừa nghe nhạc vừa học."],
      ["〜ています (thói quen)", "(thường xuyên) …", "V-て + います", "Thói quen, việc làm liên tục trong một thời gian.", "毎朝ジョギングをし[ています]。", "Sáng nào tôi cũng chạy bộ."],
      ["〜し、〜し", "vừa … lại vừa …", "普通形 + し", "Liệt kê nhiều lý do.", "駅に近い[し]、家賃も安い[し]、いい部屋です。", "Vừa gần ga, tiền nhà lại rẻ, là phòng tốt."],
      ["それで", "vì thế", "S1。それで、S2", "Nối kết quả với lý do vừa nói.", "道が込んでいました。[それで]、遅れました。", "Đường đông. Vì thế tôi đến muộn."],
    ],
    [
      {
        title: "Cách học",
        text: `
A: マイさんはどうやって勉強し[ていますか]。| Mai học bằng cách nào?
B: 音楽を聞き[ながら]勉強します。| Tôi vừa nghe nhạc vừa học.
A: わたしは歩き[ながら]単語を覚えます。| Tôi thì vừa đi bộ vừa nhớ từ.
B: でも、スマホを見[ながら]歩かないでくださいね。| Nhưng đừng vừa đi vừa nhìn điện thoại nhé.`,
      },
      {
        title: "Chọn căn hộ",
        text: `
A: どうしてこのアパートにしたんですか。| Sao bạn chọn căn hộ này?
B: 駅に近い[し]、家賃も安い[し]。| Vừa gần ga, tiền nhà lại rẻ.
A: 部屋は広いですか。| Phòng có rộng không?
B: 広くないけど、明るい[し]、静かです。[それで]、決めました。| Không rộng nhưng sáng sủa, lại yên tĩnh. Vì thế tôi chọn.`,
      },
    ],
  ),
  lesson(
    29,
    "Trạng thái · lỡ làm",
    [
      ["〜ています (kết quả)", "đang ở trạng thái …", "N が V(自動詞)-て います", "Trạng thái là kết quả của một sự thay đổi.", "窓が開い[ています]。", "Cửa sổ đang mở."],
      ["〜てしまいました", "lỡ … mất rồi", "V-て + しまいました", "Tiếc nuối vì việc không mong muốn.", "電車に傘を忘れ[てしまいました]。", "Tôi lỡ để quên ô trên tàu mất rồi."],
      ["〜てしまいます", "làm xong hết", "V-て + しまいます", "Hoàn thành trọn vẹn.", "この本はもう読ん[でしまいました]。", "Cuốn sách này tôi đã đọc xong hết rồi."],
      ["ありました (tìm thấy)", "(tìm) thấy rồi", "N が ありました", "Phát hiện ra thứ đang tìm.", "あ、財布が[ありました]。", "A, thấy ví rồi."],
    ],
    [
      {
        title: "Quên đồ trên tàu",
        text: `
B: すみません、電車に傘を忘れ[てしまいました]。| Xin lỗi, tôi lỡ để quên ô trên tàu mất rồi.
A: どんな傘ですか。| Ô như thế nào ạ?
B: 青くて、長い傘です。名前が書い[てあります]。| Ô dài, màu xanh. Có ghi tên.
A: ちょっと待ってください。……[ありました]。これですか。| Xin chờ một chút. …Có đây rồi. Phải cái này không?
B: はい、それです。| Vâng, đúng nó.`,
      },
      {
        title: "Văn phòng buổi sáng",
        text: `
A: あれ、窓が開い[ています]ね。| Ơ, cửa sổ đang mở nhỉ.
B: すみません、閉めるのを忘れ[てしまいました]。| Xin lỗi, tôi lỡ quên đóng mất.
A: 電気もつい[ています]よ。| Đèn cũng đang bật đấy.
B: あ、すぐ消します。| A, tôi tắt ngay.
A: 報告書はもう書い[てしまいましたか]。| Bạn đã viết xong báo cáo chưa?`,
      },
    ],
  ),
  lesson(
    30,
    "Chuẩn bị sẵn",
    [
      ["〜てあります", "(đã được) … sẵn", "N が V(他動詞)-て あります", "Trạng thái do ai đó làm có chủ ý.", "カレンダーに予定が書い[てあります]。", "Trên lịch có ghi sẵn lịch trình."],
      ["〜ておきます", "làm sẵn …", "V-て + おきます", "Chuẩn bị trước, hoặc để nguyên.", "旅行の前にホテルを予約し[ておきます]。", "Trước chuyến đi tôi đặt sẵn khách sạn."],
      ["まだ〜ています", "vẫn còn …", "まだ + khẳng định", "Trạng thái vẫn tiếp diễn.", "[まだ]雨が降っ[ています]。", "Trời vẫn còn mưa."],
      ["〜とか", "… chẳng hạn", "N1 とか N2 とか", "Liệt kê ví dụ, thân mật hơn や.", "野菜[とか]果物[とか]をたくさん食べます。", "Tôi ăn nhiều rau, trái cây chẳng hạn."],
    ],
    [
      {
        title: "Chuẩn bị tiệc",
        text: `
A: パーティーの前に、何をし[ておきましょうか]。| Trước bữa tiệc, mình chuẩn bị sẵn gì đây?
B: 飲み物を買っ[ておいてください]。| Anh mua sẵn đồ uống giúp tôi nhé.
A: いすは？| Còn ghế thì sao?
B: そのままにし[ておいてください]。| Cứ để nguyên đó nhé.
A: テーブルにお菓子が置い[てありますね]。| Trên bàn có đặt sẵn bánh kẹo nhỉ.
B: ええ、さっき並べ[ておきました]。| Vâng, tôi vừa bày sẵn rồi.`,
      },
      {
        title: "Ghi chú trên lịch",
        text: `
B: あれ、壁にカレンダーが貼っ[てありますね]。| Ơ, trên tường có dán lịch nhỉ.
A: ええ、予定が書い[てあります]。| Ừ, có ghi sẵn lịch trình đấy.
B: 来週は何がありますか。| Tuần sau có gì vậy?
A: 会議[とか]出張[とか]、いろいろです。| Họp hành, công tác các kiểu.
B: 外は[まだ]雨が降っ[ていますか]。| Bên ngoài vẫn còn mưa à?`,
      },
    ],
  ),
  lesson(
    31,
    "Dự định",
    [
      ["意向形", "thể ý chí (hãy cùng …)", "行く→行こう · 食べる→食べよう · する→しよう", "Dạng thân mật của 〜ましょう.", "ちょっと休[もう]。", "Nghỉ một chút nào."],
      ["〜(よ)うと思っています", "định …", "意向形 + と思っています", "Dự định đã nghĩ từ trước.", "日本で働[こうと思っています]。", "Tôi định làm việc ở Nhật."],
      ["〜つもりです", "dự định …", "V-る / V-ない + つもりです", "Ý định chắc chắn.", "今年は国へ帰らない[つもりです]。", "Năm nay tôi định không về nước."],
      ["〜予定です", "dự kiến …", "V-る / Nの + 予定です", "Lịch trình đã được sắp xếp.", "来月出張する[予定です]。", "Tháng sau tôi dự kiến đi công tác."],
      ["まだ〜ていません", "vẫn chưa …", "まだ + V-て いません", "Việc chưa xảy ra.", "[まだ]決め[ていません]。", "Tôi vẫn chưa quyết định."],
    ],
    [
      {
        title: "Sau khi tốt nghiệp",
        text: `
A: 卒業したら、何をしますか。| Tốt nghiệp xong bạn sẽ làm gì?
B: 日本の会社で働[こうと思っています]。| Tôi định làm việc ở công ty Nhật.
A: どこの会社ですか。| Công ty nào vậy?
B: [まだ]決め[ていません]。| Tôi vẫn chưa quyết định.
A: じゃ、日本語をもっと勉強しないとね。| Vậy phải học tiếng Nhật thêm nhỉ.
B: ええ、来年N3を受け[ようと思っています]。| Vâng, sang năm tôi định thi N3.`,
      },
      {
        title: "Kỳ nghỉ đông",
        text: `
B: 冬休みは国へ帰る[つもりですか]。| Kỳ nghỉ đông anh có định về quê không?
A: いいえ、今年は帰らない[つもりです]。| Không, năm nay tôi định không về.
B: どうしてですか。| Sao vậy ạ?
A: アルバイトをしてお金をためる[つもりです]。春に旅行する[予定です]から。| Tôi định làm thêm để tiết kiệm tiền. Vì mùa xuân tôi dự kiến đi du lịch.`,
      },
    ],
  ),
  lesson(
    32,
    "Lời khuyên và phỏng đoán",
    [
      ["〜たほうがいいです", "nên …", "V-た + ほうがいい · V-ない + ほうがいい", "Lời khuyên.", "病院へ行っ[たほうがいいですよ]。", "Bạn nên đi bệnh viện đấy."],
      ["〜でしょう", "có lẽ …", "普通形 + でしょう (Aな/N bỏ だ)", "Phỏng đoán, hay dùng trong dự báo thời tiết.", "あしたは晴れる[でしょう]。", "Ngày mai có lẽ trời nắng."],
      ["〜かもしれません", "có thể …, không chừng", "普通形 + かもしれません", "Khả năng thấp hơn でしょう.", "約束の時間に間に合わない[かもしれません]。", "Có thể tôi không kịp giờ hẹn."],
      ["きっと・たぶん", "chắc chắn · có lẽ", "きっと/たぶん + 〜でしょう", "Mức độ chắc chắn.", "[きっと]合格するでしょう。", "Chắc chắn sẽ đỗ."],
    ],
    [
      {
        title: "Bị đau họng",
        text: `
B: のどが痛いんです。| Tôi bị đau họng.
A: 病院へ行っ[たほうがいいですよ]。| Bạn nên đi bệnh viện đấy.
B: 今日はアルバイトがあるんですが……。| Hôm nay tôi có ca làm thêm…
A: 無理をし[ないほうがいいです]よ。熱が出る[かもしれません]から。| Đừng cố quá thì hơn. Vì có thể bị sốt đấy.
B: そうですね。休みます。| Đúng vậy. Tôi sẽ nghỉ.`,
      },
      {
        title: "Dự báo thời tiết",
        text: `
B: あしたは雨が降る[でしょうか]。| Ngày mai liệu có mưa không nhỉ?
A: 天気予報では、曇り[でしょう]と言っていました。| Dự báo thời tiết nói có lẽ trời nhiều mây.
B: じゃ、傘はいらない[でしょう]ね。| Vậy chắc là không cần ô nhỉ.
A: でも、夕方は降る[かもしれません]。持って行っ[たほうがいいですよ]。| Nhưng chiều tối có thể mưa. Nên mang theo thì hơn.`,
      },
    ],
  ),
  lesson(
    33,
    "Mệnh lệnh · ý nghĩa",
    [
      ["命令形・禁止形", "hãy … ! · cấm …", "行け · 食べろ · しろ / V-る + な", "Mệnh lệnh mạnh, gặp ở biển báo, cổ vũ thể thao.", "がんばれ！ 止まる[な]！", "Cố lên! Không được dừng!"],
      ["〜という意味です", "có nghĩa là …", "N は 〜 という意味です", "Giải thích ý nghĩa.", "「立入禁止」は入る[なという意味です]。", "\"Tachiiri kinshi\" có nghĩa là cấm vào."],
      ["〜と伝えていただけませんか", "nhắn giúp rằng …", "普通形 + と 伝えていただけませんか", "Nhờ chuyển lời.", "会議は十時からだ[と伝えていただけませんか]。", "Nhắn giúp rằng cuộc họp từ 10 giờ được không?"],
      ["〜と書いてあります", "có ghi là …", "「…」と 書いてあります", "Nội dung được viết ở đâu đó.", "ここに「禁煙」[と書いてあります]。", "Ở đây có ghi là \"cấm hút thuốc\"."],
    ],
    [
      {
        title: "Biển báo khó hiểu",
        text: `
B: すみません、あの漢字は何と読むんですか。| Xin lỗi, chữ Hán kia đọc là gì ạ?
A: 「立入禁止」です。| Là "Tachiiri kinshi".
B: どういう意味ですか。| Nghĩa là gì ạ?
A: 入る[なという意味です]。| Có nghĩa là cấm vào.
B: あそこには何[と書いてありますか]。| Ở đằng kia có ghi gì vậy?
A: 「止まれ」です。車は止まれ[という意味です]。| "Tomare". Nghĩa là xe phải dừng lại.`,
      },
      {
        title: "Nhắn lời qua điện thoại",
        text: `
A: はい、さくら商事です。| Vâng, công ty Sakura xin nghe.
B: マイと申しますが、田中さんはいらっしゃいますか。| Tôi là Mai, anh Tanaka có ở đó không ạ?
A: 今、外出しています。| Anh ấy hiện đang ra ngoài.
B: じゃ、あしたの会議は十時からだ[と伝えていただけませんか]。| Vậy nhắn giúp anh ấy rằng cuộc họp ngày mai bắt đầu từ 10 giờ được không ạ?
A: はい、わかりました。| Vâng, tôi hiểu rồi.`,
      },
    ],
  ),
  lesson(
    34,
    "Theo như · sau khi",
    [
      ["〜とおりに", "theo như …", "V-た/V-る + とおりに · Nの + とおりに", "Làm đúng như mẫu, hướng dẫn.", "わたしが言う[とおりに]書いてください。", "Hãy viết theo như tôi nói."],
      ["〜たあとで", "sau khi …", "V-た + あとで · Nの + あとで", "Việc xảy ra sau.", "仕事の[あとで]、飲みに行きましょう。", "Sau giờ làm đi uống nhé."],
      ["〜て/〜ないで (cách thức)", "… (mà) / không … (mà)", "V1-て V2 · V1-ないで V2", "Trạng thái khi làm V2.", "傘を持た[ないで]出かけました。", "Tôi ra ngoài mà không mang ô."],
      ["〜ないで、〜 (thay vì)", "không … mà …", "V1-ないで、V2", "Thay vì làm V1 thì làm V2.", "日曜日はどこも行か[ないで]、家で休みました。", "Chủ nhật tôi không đi đâu mà nghỉ ở nhà."],
    ],
    [
      {
        title: "Học nấu ăn",
        text: `
A: まず、わたしがやる[とおりに]やってみてください。| Trước tiên hãy làm thử theo như tôi làm.
B: はい。| Vâng.
A: 野菜を切っ[たあとで]、肉を焼きます。| Sau khi thái rau thì nướng thịt.
B: 油を入れ[ないで]焼くんですか。| Nướng mà không cho dầu ạ?
A: ええ。レシピに書いてある[とおりに]作れば、おいしくなりますよ。| Vâng. Làm theo như công thức ghi thì sẽ ngon thôi.`,
      },
      {
        title: "Chủ nhật lười biếng",
        text: `
A: 日曜日は何をしましたか。| Chủ nhật bạn làm gì?
B: どこも行か[ないで]、家で寝ていました。| Tôi không đi đâu mà ngủ ở nhà.
A: 朝ごはんは？| Còn bữa sáng?
B: 食べ[ないで]、昼まで寝ていました。| Tôi không ăn, ngủ đến trưa luôn.
A: 映画を見[たあとで]、いっしょに食事しませんか。| Xem phim xong cùng đi ăn không?`,
      },
    ],
  ),
  lesson(
    35,
    "Điều kiện ば",
    [
      ["〜ば", "nếu …", "行く→行けば · 安い→安ければ · 静かなら · Nなら", "Điều kiện cần để có kết quả.", "毎日話せ[ば]、上手になります。", "Nếu nói hằng ngày thì sẽ giỏi."],
      ["〜なら", "nếu là … thì", "N / 普通形 + なら", "Đưa lời khuyên dựa trên chủ đề vừa nói.", "パソコン[なら]、秋葉原が安いですよ。", "Nếu là máy tính thì Akihabara rẻ đấy."],
      ["〜ばいいですか", "nên … thì được", "疑問詞 + V-ば いいですか", "Xin lời khuyên (giống 〜たらいいですか).", "どうすれ[ばいいですか]。", "Tôi nên làm thế nào?"],
      ["〜ば〜ほど", "càng … càng …", "V-ば V-る ほど · Aければ Aい ほど", "Mức độ tăng theo.", "練習すれ[ば]する[ほど]上手になります。", "Càng luyện tập càng giỏi."],
    ],
    [
      {
        title: "Học thế nào cho giỏi",
        text: `
B: どうすれ[ば]日本語が上手になりますか。| Làm thế nào thì giỏi tiếng Nhật ạ?
A: 毎日話せ[ば]、上手になりますよ。| Nếu nói hằng ngày thì sẽ giỏi thôi.
B: 時間がなけれ[ば]？| Nếu không có thời gian thì sao ạ?
A: 十分でもいいです。話せ[ば]話す[ほど]上手になります。| Mười phút cũng được. Càng nói càng giỏi.`,
      },
      {
        title: "Mua máy tính",
        text: `
B: パソコンを買いたいんですが。| Tôi muốn mua máy tính…
A: パソコン[なら]、秋葉原が安いですよ。| Nếu là máy tính thì Akihabara rẻ đấy.
B: 何で行け[ばいいですか]。| Tôi nên đi bằng gì ạ?
A: 電車で行く[なら]、山手線が便利です。| Nếu đi tàu điện thì tuyến Yamanote tiện lắm.
B: ありがとうございます。| Cảm ơn anh.`,
      },
    ],
  ),
  lesson(
    36,
    "Để · trở nên",
    [
      ["〜ように", "để …", "V-る / V-ない / 可能形 + ように", "Mục đích là một trạng thái (không có chủ ý).", "忘れない[ように]、メモします。", "Tôi ghi chú để không quên."],
      ["〜ようになります", "đã trở nên (có thể) …", "V-る / 可能形 + ようになります", "Sự thay đổi dần về khả năng, thói quen.", "ニュースがわかる[ようになりました]。", "Tôi đã hiểu được tin tức rồi."],
      ["〜ようにしています", "cố gắng (thường xuyên) …", "V-る / V-ない + ようにしています", "Nỗ lực duy trì một thói quen.", "毎日野菜を食べる[ようにしています]。", "Tôi cố gắng ăn rau mỗi ngày."],
      ["〜ようにしてください", "hãy cố gắng …", "V-る / V-ない + ようにしてください", "Yêu cầu nhẹ nhàng về thói quen.", "遅れない[ようにしてください]。", "Hãy cố gắng đừng đến muộn."],
    ],
    [
      {
        title: "Tiến bộ",
        text: `
A: マイさん、日本語が上手になりましたね。| Mai giỏi tiếng Nhật lên nhiều rồi nhỉ.
B: ありがとうございます。ニュースがわかる[ようになりました]。| Cảm ơn anh. Tôi đã hiểu được tin tức rồi.
A: 納豆は？| Còn natto thì sao?
B: 最近、食べられる[ようになりました]。| Gần đây tôi đã ăn được rồi.
A: すごいですね。| Giỏi quá nhỉ.`,
      },
      {
        title: "Giữ gìn sức khoẻ",
        text: `
A: 健康のために何かしていますか。| Bạn có làm gì để giữ sức khoẻ không?
B: 毎朝歩く[ようにしています]。| Tôi cố gắng đi bộ mỗi sáng.
A: わたしは甘い物を食べない[ようにしています]。| Tôi thì cố không ăn đồ ngọt.
B: 夜は早く寝る[ようにしてください]ね。| Buổi tối hãy cố ngủ sớm nhé.
A: 寝坊しない[ように]、目覚ましを二つかけています。| Tôi đặt hai cái đồng hồ báo thức để không ngủ quên.`,
      },
    ],
  ),
  lesson(
    37,
    "Bị động",
    [
      ["受身形", "bị … / được …", "書く→書かれる · 食べる→食べられる · する→される", "Người làm hành động đi với に.", "先生にほめ[られました]。", "Tôi được thầy khen."],
      ["〜に〜を〜られます", "bị (ai) … (cái gì của mình)", "人 に N を V-られます", "Bị làm gì đó lên đồ vật, bộ phận của mình.", "電車で足を踏ま[れました]。", "Tôi bị giẫm chân trên tàu."],
      ["〜によって", "bởi …", "N は 人 によって V-られます", "Tác giả, người sáng tạo trong câu bị động.", "この絵はピカソ[によって]描か[れました]。", "Bức tranh này được vẽ bởi Picasso."],
      ["〜から/〜で作られます", "được làm từ …", "N から/で 作られます", "から: nguyên liệu biến đổi, で: chất liệu nhìn thấy.", "ビールは麦[から]作ら[れます]。", "Bia được làm từ lúa mạch."],
    ],
    [
      {
        title: "Một ngày xui xẻo",
        text: `
A: 元気がないですね。| Trông bạn không được vui nhỉ.
B: 先生にしから[れました]。| Tôi bị thầy mắng.
A: どうしてですか。| Sao vậy?
B: 電車で足を踏ま[れて]、遅刻したんです。それに、雨に降ら[れて]……。| Tôi bị giẫm chân trên tàu rồi đến muộn. Lại còn bị mưa ướt…
A: 大変でしたね。| Vất vả quá nhỉ.`,
      },
      {
        title: "Tham quan chùa",
        text: `
B: このお寺はいつ建て[られた]んですか。| Ngôi chùa này được xây khi nào ạ?
A: 八百年ぐらい前に建て[られました]。| Được xây khoảng 800 năm trước.
B: だれ[によって]建て[られました]か。| Được xây bởi ai ạ?
A: 有名な僧[によって]建て[られました]。木[で]作ら[れて]いますよ。| Bởi một nhà sư nổi tiếng. Được làm bằng gỗ đấy.`,
      },
    ],
  ),
  lesson(
    38,
    "Danh từ hoá bằng の",
    [
      ["〜のは〜です", "việc … thì …", "V-る + の は A です", "Biến động từ thành danh từ để nhận xét.", "絵をかく[のは]楽しいです。", "Việc vẽ tranh thì rất vui."],
      ["〜のが〜です", "(thích, giỏi) việc …", "V-る + の が 好き/上手/早い です", "Đối tượng của sở thích, năng lực.", "わたしは歌う[のが]好きです。", "Tôi thích hát."],
      ["〜のを忘れました", "quên (làm) …", "V-る + の を 忘れました", "Quên làm việc gì.", "電気を消す[のを忘れました]。", "Tôi quên tắt điện."],
      ["〜のを知っていますか", "có biết (việc) … không", "普通形 + の を 知っていますか", "Hỏi về một thông tin.", "田中さんが結婚した[のを知っていますか]。", "Bạn có biết anh Tanaka đã kết hôn không?"],
      ["〜のは〜です (nhấn mạnh)", "… là (chính) …", "普通形 + の は N です", "Nhấn mạnh thông tin quan trọng.", "わたしが生まれた[のは]ダナンです。", "Nơi tôi sinh ra là Đà Nẵng."],
    ],
    [
      {
        title: "Sở thích",
        text: `
A: マイさんは何をする[のが]好きですか。| Mai thích làm gì?
B: 料理を作る[のが]好きです。でも、片づける[のは]嫌いです。| Tôi thích nấu ăn. Nhưng ghét dọn dẹp.
A: わかります。わたしは絵をかく[のが]好きです。| Tôi hiểu. Tôi thì thích vẽ tranh.
B: 絵をかく[のは]楽しいですね。| Vẽ tranh vui nhỉ.`,
      },
      {
        title: "Tin bất ngờ",
        text: `
A: 山田さんが会社をやめた[のを知っていますか]。| Bạn có biết anh Yamada đã nghỉ việc không?
B: えっ、知りませんでした。| Hả, tôi không biết.
A: 留学する[のは]来月だそうですよ。| Nghe nói tháng sau anh ấy đi du học đấy.
B: あ、プレゼントを買う[のを忘れました]……。| A, tôi quên mua quà mất…`,
      },
    ],
  ),
  lesson(
    39,
    "Nguyên nhân",
    [
      ["〜て/〜くて/〜で (cảm xúc)", "vì … nên (cảm thấy)", "V-て/Aくて/Aで + 感情", "Nguyên nhân dẫn đến cảm xúc, trạng thái.", "ニュースを聞い[て]、びっくりしました。", "Nghe tin, tôi đã giật mình."],
      ["〜で (nguyên nhân là N)", "vì …", "N(事故、病気、地震…) で", "Nguyên nhân là sự kiện, tai nạn.", "事故[で]電車が遅れました。", "Tàu đến muộn vì tai nạn."],
      ["〜ので", "vì …", "普通形 + ので (Aな/N → なので)", "Lý do khách quan, nhẹ nhàng, lịch sự hơn から.", "用事がある[ので]、お先に失礼します。", "Vì có việc nên tôi xin phép về trước."],
      ["途中で", "giữa chừng", "V-る/Nの + 途中で", "Đang trên đường hoặc giữa lúc làm gì.", "会社へ行く[途中で]、財布を落としました。", "Trên đường đi làm tôi đánh rơi ví."],
    ],
    [
      {
        title: "Đến muộn",
        text: `
A: 遅かったですね。| Bạn đến muộn nhỉ.
B: すみません。事故[で]電車が止まってしまって……。| Xin lỗi. Tàu bị dừng vì tai nạn…
A: 大丈夫でしたか。| Có sao không?
B: ええ。でも、来る[途中で]財布を落として、困りました。| Vâng. Nhưng trên đường đến tôi đánh rơi ví, khổ quá.
A: 財布が見つかっ[て]、よかったですね。| May mà tìm được ví nhỉ.`,
      },
      {
        title: "Xin về sớm",
        text: `
B: 部長、すみません。熱がある[ので]、早く帰ってもいいですか。| Trưởng phòng, xin lỗi. Vì tôi bị sốt nên có thể về sớm được không ạ?
A: それはいけませんね。ゆっくり休んでください。| Thế thì không ổn. Hãy nghỉ ngơi đi.
B: ありがとうございます。お先に失礼します。| Cảm ơn ạ. Tôi xin phép về trước.
A: 心配[で]、夜電話しますね。| Lo quá, tối tôi sẽ gọi điện nhé.`,
      },
    ],
  ),
  lesson(
    40,
    "Có … hay không · thử",
    [
      ["疑問詞〜か", "(từ để hỏi) … không biết", "疑問詞 + 普通形 + か", "Đưa câu hỏi có từ để hỏi vào trong câu.", "会議が何時に終わる[か]わかりません。", "Tôi không biết cuộc họp kết thúc lúc mấy giờ."],
      ["〜かどうか", "có … hay không", "普通形 + かどうか", "Câu hỏi có/không nằm trong câu.", "間違いがない[かどうか]、調べてください。", "Hãy kiểm tra xem có sai sót hay không."],
      ["〜てみます", "thử …", "V-て + みます", "Làm thử để biết.", "この服を着[てみてもいいですか]。", "Tôi mặc thử bộ đồ này được không?"],
      ["〜さ", "độ (dài, cao…)", "Aい → Aさ", "Biến tính từ thành danh từ chỉ mức độ.", "この橋の長[さ]はどのくらいですか。", "Độ dài của cây cầu này khoảng bao nhiêu?"],
    ],
    [
      {
        title: "Mua sắm",
        text: `
B: この靴、履い[てみてもいいですか]。| Tôi đi thử đôi giày này được không?
A: どうぞ。サイズはいかがですか。| Xin mời. Cỡ thế nào ạ?
B: ちょっと小さいです。もう少し大きいのがある[かどうか]、見ていただけませんか。| Hơi nhỏ. Anh xem giúp có đôi lớn hơn hay không được không?
A: 少々お待ちください。| Xin đợi một chút.`,
      },
      {
        title: "Ăn thử món mới",
        text: `
A: このラーメン、食べ[てみて]ください。| Bạn ăn thử món ramen này đi.
B: ……おいしい！どこで買えるんですか。| …Ngon quá! Mua ở đâu được ạ?
A: 駅前の店です。何時まで開いている[か]わかりませんが。| Cửa hàng trước ga. Tôi không biết mở đến mấy giờ.
B: 今度、行っ[てみます]。| Lần tới tôi sẽ thử đến.`,
      },
    ],
  ),
  lesson(
    41,
    "Kính ngữ cho nhận",
    [
      ["いただきます・くださいます・やります", "nhận (kính) · cho (kính) · cho (người dưới)", "目上 に いただきます · 目上 が くださいます · 目下/動物 に やります", "Cho nhận với người trên và người dưới.", "社長に時計を[いただきました]。", "Tôi được giám đốc tặng đồng hồ."],
      ["〜ていただきます", "được (người trên) làm cho", "目上 に V-て + いただきます", "Kính ngữ của 〜てもらいます.", "先生に作文を直し[ていただきました]。", "Tôi được cô sửa bài văn cho."],
      ["〜てくださいます", "(người trên) làm cho tôi", "目上 が V-て + くださいます", "Kính ngữ của 〜てくれます.", "部長が駅まで送っ[てくださいました]。", "Trưởng phòng đã tiễn tôi đến ga."],
      ["〜てやります", "làm cho (người dưới, con vật)", "V-て + やります", "Làm cho em nhỏ, con cái, vật nuôi.", "犬を散歩に連れて行っ[てやります]。", "Tôi dắt chó đi dạo."],
    ],
    [
      {
        title: "Đám cưới",
        text: `
A: 結婚おめでとうございます。| Chúc mừng đám cưới.
B: ありがとうございます。部長にお祝いを[いただきました]。| Cảm ơn ạ. Tôi được trưởng phòng tặng quà mừng.
A: スピーチは？| Còn bài phát biểu?
B: 先生が話し[てくださいました]。| Thầy giáo đã phát biểu cho ạ.
A: 写真は？| Ảnh thì sao?
B: 田中さんに撮っ[ていただきました]。| Tôi được anh Tanaka chụp cho ạ.`,
      },
      {
        title: "Chuyện nhà",
        text: `
A: 日曜日は何をしましたか。| Chủ nhật bạn làm gì?
B: 弟に宿題を教え[てやりました]。| Tôi dạy em trai làm bài tập.
A: 優しいですね。| Hiền nhỉ.
B: それから、猫にえさを[やって]、庭の花に水を[やりました]。| Sau đó cho mèo ăn và tưới nước cho hoa trong vườn.`,
      },
    ],
  ),
  lesson(
    42,
    "Mục đích",
    [
      ["〜ために", "để … / vì …", "V-る / Nの + ために", "Mục đích có chủ ý, hoặc vì lợi ích của N.", "家を買う[ために]、貯金しています。", "Tôi đang tiết kiệm để mua nhà."],
      ["〜のに (dùng để)", "dùng để …", "V-る + の に 使います/いいです/かかります", "Công dụng, chi phí, thời gian để làm gì.", "このはさみは花を切る[のに]使います。", "Cái kéo này dùng để cắt hoa."],
      ["〜に (cho …)", "cho, để …", "N + に 使います/いいです", "Mục đích với danh từ.", "この辞書は勉強[に]便利です。", "Từ điển này tiện cho việc học."],
      ["〜は〜にかかります", "tốn … để …", "V-る の に 時間/お金 が かかります", "Tốn bao nhiêu để làm gì.", "家を建てる[のに]三千万円[かかります]。", "Xây nhà tốn 30 triệu yên."],
    ],
    [
      {
        title: "Tiết kiệm tiền",
        text: `
A: 何の[ために]お金をためているんですか。| Bạn tiết kiệm tiền để làm gì?
B: 日本に留学する[ために]ためています。| Tôi tiết kiệm để đi du học Nhật.
A: 留学する[のに]どのくらい[かかりますか]。| Đi du học tốn khoảng bao nhiêu?
B: 一年で二百万円ぐらいかかります。| Một năm tốn khoảng 2 triệu yên.
A: がんばってください。| Cố lên nhé.`,
      },
      {
        title: "Dụng cụ nhà bếp",
        text: `
B: これは何[に]使うんですか。| Cái này dùng để làm gì ạ?
A: 野菜を切る[のに]使います。| Dùng để thái rau.
B: 便利ですね。| Tiện nhỉ.
A: ええ、料理する時間を短くする[のに]いいですよ。家族の[ために]毎日使っています。| Vâng, rất tốt để rút ngắn thời gian nấu. Tôi dùng mỗi ngày vì gia đình.`,
      },
    ],
  ),
  lesson(
    43,
    "Trông có vẻ",
    [
      ["〜そうです (sắp …)", "có vẻ sắp …", "V(bỏ ます) + そうです", "Dấu hiệu một việc sắp xảy ra.", "雨が降り[そうです]。", "Trời có vẻ sắp mưa."],
      ["〜そうです (trông có vẻ)", "trông có vẻ …", "Aい(bỏ い)/Aな + そうです · いい→よさそう", "Đoán dựa trên những gì nhìn thấy.", "このケーキはおいし[そうです]。", "Cái bánh này trông ngon."],
      ["〜てきます", "đi … rồi về", "V-て + きます", "Đi làm gì đó rồi quay lại.", "ちょっとたばこを買っ[てきます]。", "Tôi đi mua thuốc lá một chút rồi về."],
      ["〜そうな N", "N trông có vẻ …", "Aそう + な N", "Dùng như tính từ đuôi な.", "おいし[そうな]りんごですね。", "Quả táo trông ngon nhỉ."],
    ],
    [
      {
        title: "Ở tiệm bánh",
        text: `
B: わあ、このケーキ、おいし[そうですね]。| Oa, cái bánh này trông ngon quá.
A: ええ。でも高[そうです]ね。| Ừ. Nhưng trông có vẻ đắt nhỉ.
B: あ、雨が降り[そうです]よ。| A, trời sắp mưa rồi đấy.
A: じゃ、わたし、コンビニで傘を買っ[てきます]。| Vậy tôi đi mua ô ở cửa hàng tiện lợi rồi quay lại.`,
      },
      {
        title: "Bạn trông mệt",
        text: `
A: マイさん、眠[そうですね]。| Mai trông có vẻ buồn ngủ nhỉ.
B: ゆうべ、遅くまで勉強したんです。| Tối qua tôi học đến khuya.
A: コーヒーを買っ[てきましょうか]。| Để tôi đi mua cà phê nhé?
B: ありがとうございます。あ、そのボタン、取れ[そうです]よ。| Cảm ơn anh. A, cái cúc áo kia sắp tuột rồi đấy.`,
      },
    ],
  ),
  lesson(
    44,
    "Quá … · dễ, khó",
    [
      ["〜すぎます", "quá …", "V(bỏ ます)/Aい(bỏ い)/Aな + すぎます", "Vượt quá mức.", "ゆうべお酒を飲み[すぎました]。", "Tối qua tôi uống rượu quá nhiều."],
      ["〜やすい・〜にくい", "dễ … · khó …", "V(bỏ ます) + やすい/にくい", "Mức độ dễ hay khó làm.", "このペンは書き[やすい]です。", "Cây bút này dễ viết."],
      ["〜く/〜にします", "làm cho …", "Aい→Aくします · Aな/N→にします", "Chủ động thay đổi trạng thái.", "音を小さ[く]します。", "Tôi vặn nhỏ âm thanh."],
      ["〜にします (chọn)", "chọn …", "N に します", "Quyết định chọn.", "わたしはコーヒー[にします]。", "Tôi chọn cà phê."],
    ],
    [
      {
        title: "Ở tiệm cắt tóc",
        text: `
A: 今日はどうしますか。| Hôm nay bạn muốn làm thế nào?
B: 短[く]してください。長[すぎて]、洗い[にくい]んです。| Cắt ngắn giúp tôi. Dài quá nên khó gội.
A: このくらいでいいですか。| Thế này được chưa?
B: もう少し短[く]してください。| Cắt ngắn thêm một chút nữa ạ.
A: シャンプーはどれ[にしますか]。| Bạn chọn dầu gội nào?`,
      },
      {
        title: "Uống quá chén",
        text: `
A: 顔色が悪いですね。| Sắc mặt bạn không tốt nhỉ.
B: ゆうべ飲み[すぎた]んです。| Tối qua tôi uống quá nhiều.
A: このお茶はどうですか。飲み[やすい]ですよ。| Trà này thì sao? Dễ uống lắm đấy.
B: ありがとうございます。じゃ、お昼はうどん[にします]。| Cảm ơn anh. Vậy trưa nay tôi chọn mì udon.`,
      },
    ],
  ),
  lesson(
    45,
    "Trường hợp · vậy mà",
    [
      ["〜場合は", "trong trường hợp …", "V/A/Nの + 場合は", "Tình huống giả định, thường trong hướng dẫn.", "火事の[場合は]、エレベーターを使わないでください。", "Trường hợp hoả hoạn, xin đừng dùng thang máy."],
      ["〜のに", "… vậy mà …", "普通形 + のに (Aな/N → なのに)", "Kết quả trái với mong đợi, kèm bất mãn.", "約束したのに、彼は来ませんでした。", "Đã hứa vậy mà anh ấy không đến."],
      ["〜のに (tiếc nuối)", "… vậy mà (tiếc thật)", "…のに。", "Bỏ vế sau, thể hiện tiếc nuối.", "せっかく作った[のに]。", "Đã mất công làm vậy mà…"],
    ],
    [
      {
        title: "Trượt kỳ thi",
        text: `
B: たくさん勉強した[のに]、試験に落ちました。| Đã học rất nhiều vậy mà vẫn trượt.
A: それは残念でしたね。| Tiếc thật nhỉ.
B: 日曜日な[のに]、図書館にも行ったんです。| Chủ nhật vậy mà tôi còn đi thư viện.
A: 次はきっと大丈夫ですよ。| Lần sau chắc chắn sẽ ổn thôi.`,
      },
      {
        title: "Hướng dẫn sử dụng",
        text: `
B: カードをなくした[場合は]、どうしたらいいですか。| Trường hợp làm mất thẻ thì nên làm sao ạ?
A: すぐこの番号に電話してください。| Hãy gọi ngay số này.
B: 夜の[場合は]？| Nếu là ban đêm thì sao ạ?
A: 二十四時間大丈夫です。| 24 giờ đều được.
B: 先週も聞いた[のに]、また忘れてしまいました。| Tuần trước đã hỏi rồi vậy mà tôi lại quên mất.`,
      },
    ],
  ),
  lesson(
    46,
    "Thời điểm của hành động",
    [
      ["〜ところです", "sắp … / đang … / vừa …", "V-る/V-ている/V-た + ところです", "Thời điểm ngay trước, trong và ngay sau hành động.", "今から出かける[ところです]。", "Bây giờ tôi sắp ra ngoài."],
      ["〜たばかりです", "vừa mới …", "V-た + ばかりです", "Cảm giác của người nói là mới xảy ra.", "先月日本に来[たばかりです]。", "Tôi vừa mới đến Nhật tháng trước."],
      ["〜はずです", "chắc chắn là …", "普通形 + はずです", "Suy luận có căn cứ.", "田中さんは今日来る[はずです]。", "Chắc chắn hôm nay anh Tanaka sẽ đến."],
    ],
    [
      {
        title: "Gọi điện đúng lúc",
        text: `
A: もしもし、今、いいですか。| Alô, bây giờ có tiện không?
B: すみません、今、出かける[ところです]。| Xin lỗi, tôi đang sắp ra ngoài.
A: 資料は届きましたか。| Tài liệu đã đến chưa?
B: ちょうど今、読んでいる[ところです]。| Đúng lúc tôi đang đọc.
A: 昨日送ったので、もう着いている[はずです]。| Hôm qua tôi đã gửi nên chắc chắn đã đến rồi.`,
      },
      {
        title: "Máy tính mới",
        text: `
A: このパソコン、調子が悪いんです。| Máy tính này bị trục trặc.
B: 先週買っ[たばかり]なのに？| Mới mua tuần trước mà?
A: ええ。説明書を見ればわかる[はずです]が……。| Vâng. Xem sách hướng dẫn chắc sẽ hiểu nhưng…
B: 今、店に電話した[ところです]。すぐ来るそうです。| Tôi vừa gọi điện cho cửa hàng. Nghe nói họ sẽ đến ngay.`,
      },
    ],
  ),
  lesson(
    47,
    "Nghe nói · hình như",
    [
      ["〜そうです (nghe nói)", "nghe nói …", "普通形 + そうです", "Truyền đạt thông tin nghe được. Nguồn: 〜によると.", "天気予報によると、雪が降る[そうです]。", "Theo dự báo thời tiết, nghe nói tuyết sẽ rơi."],
      ["〜ようです", "hình như …", "普通形 + ようです (Aな→な, N→の)", "Phán đoán từ quan sát.", "隣の部屋にだれもいない[ようです]。", "Hình như phòng bên không có ai."],
      ["声/音/におい/味がします", "nghe thấy tiếng … · có mùi … · có vị …", "N が します", "Cảm nhận bằng giác quan.", "いいにおい[がします]ね。", "Có mùi thơm nhỉ."],
    ],
    [
      {
        title: "Tin bão",
        text: `
A: ニュースによると、来週台風が来る[そうです]。| Theo tin tức, nghe nói tuần sau có bão.
B: 本当ですか。旅行に行くのに……。| Thật à? Tôi định đi du lịch mà…
A: でも、あまり強くない[そうです]よ。| Nhưng nghe nói không mạnh lắm đâu.
B: よかった。| May quá.`,
      },
      {
        title: "Phòng bên cạnh",
        text: `
B: 隣の部屋、だれもいない[ようです]ね。| Phòng bên cạnh hình như không có ai nhỉ.
A: 旅行に行った[みたいです]よ。| Hình như họ đi du lịch rồi.
B: あれ、何か音[がします]よ。| Ơ, có tiếng gì đó kìa.
A: いいにおい[もします]ね。もう帰ってきた[ようです]ね。| Còn có mùi thơm nữa. Hình như họ về rồi nhỉ.`,
      },
    ],
  ),
  lesson(
    48,
    "Sai khiến",
    [
      ["使役形", "bắt / cho (ai) làm", "行く→行かせる · 食べる→食べさせる · する→させる · 来る→こさせる", "Người trên bắt hoặc cho người dưới làm.", "子どもに野菜を食べ[させます]。", "Tôi bắt con ăn rau."],
      ["〜を/〜に〜させます", "bắt (ai) …", "人 を V(自動詞)させます · 人 に N を V(他動詞)させます", "Tự động từ dùng を, tha động từ dùng に.", "息子[を]塾に行か[せます]。", "Tôi cho con trai đi học thêm."],
      ["〜させていただけませんか", "xin cho phép tôi …", "V-させて + いただけませんか", "Xin phép rất lịch sự.", "少し休ま[せていただけませんか]。", "Xin cho phép tôi nghỉ một chút được không?"],
      ["〜させてください", "xin cho tôi …", "V-させて + ください", "Xin phép, xung phong.", "わたしにやら[せてください]。", "Hãy để tôi làm."],
    ],
    [
      {
        title: "Tuổi thơ",
        text: `
A: 子どものころ、親にピアノを習わ[せられ]ましたか。| Hồi nhỏ bạn có bị bố mẹ bắt học piano không?
B: いいえ、好きなことをさ[せて]くれました。| Không, bố mẹ cho tôi làm điều tôi thích.
A: いい親ですね。わたしは毎日塾に行か[されました]。| Bố mẹ tốt nhỉ. Tôi thì ngày nào cũng bị bắt đi học thêm.
B: 大変でしたね。| Vất vả nhỉ.`,
      },
      {
        title: "Xin nghỉ phép",
        text: `
B: 部長、来月国へ帰ら[せていただけませんか]。| Trưởng phòng, tháng sau xin cho phép tôi về nước được không ạ?
A: 何かあったんですか。| Có chuyện gì sao?
B: 姉が結婚するんです。| Chị tôi kết hôn ạ.
A: それはおめでとう。いいですよ。| Chúc mừng nhé. Được thôi.
B: ありがとうございます。仕事は田中さんにやら[せて]もらいます。| Cảm ơn ạ. Công việc tôi sẽ nhờ anh Tanaka làm.`,
      },
    ],
  ),
  lesson(
    49,
    "Tôn kính ngữ",
    [
      ["尊敬語 (れる・られる)", "(kính ngữ)", "書く→書かれる · 来る→来られる · する→される", "Nâng hành động của người trên, giống thể bị động.", "社長は何時に来[られますか]。", "Giám đốc mấy giờ sẽ đến ạ?"],
      ["お〜になります", "(kính ngữ)", "お + V(bỏ ます) + になります", "Kính ngữ thông dụng.", "部長はもう[お帰りになりました]。", "Trưởng phòng đã về rồi ạ."],
      ["特別尊敬語", "kính ngữ đặc biệt", "いらっしゃる · 召し上がる · おっしゃる · ご覧になる · なさる", "Một số động từ có từ kính ngữ riêng.", "何を[召し上がりますか]。", "Ngài dùng món gì ạ?"],
      ["お〜ください", "xin hãy …", "お + V(bỏ ます) + ください", "Yêu cầu rất lịch sự.", "こちらで[お待ちください]。", "Xin hãy đợi ở đây."],
    ],
    [
      {
        title: "Khách đến công ty",
        text: `
B: 部長は何時ごろ[いらっしゃいますか]。| Trưởng phòng khoảng mấy giờ sẽ đến ạ?
A: 三時ごろ[いらっしゃる]予定です。| Dự kiến khoảng 3 giờ ông ấy sẽ đến.
B: 部長は何を[召し上がります]か。| Trưởng phòng dùng gì ạ?
A: コーヒーを[召し上がります]。| Ông ấy dùng cà phê.
B: わかりました。お客様、こちらで[お待ちください]。| Tôi hiểu rồi. Thưa quý khách, xin hãy đợi ở đây.`,
      },
      {
        title: "Hỏi thăm thầy giáo",
        text: `
A: 先生、週末はどこかへ[行かれました]か。| Thưa thầy, cuối tuần thầy có đi đâu không ạ?
B: ええ、京都へ行きました。| Có, tôi đi Kyoto.
A: 紅葉を[ご覧になりました]か。| Thầy có ngắm lá đỏ không ạ?
B: ええ、とてもきれいでした。| Có, đẹp lắm.
A: 先生が[おっしゃった]お寺に、わたしも行ってみたいです。| Em cũng muốn thử đến ngôi chùa thầy nói ạ.`,
      },
    ],
  ),
  lesson(
    50,
    "Khiêm nhường ngữ",
    [
      ["お〜します", "(khiêm nhường)", "お/ご + V(bỏ ます) + します", "Hạ thấp hành động của mình khi làm cho người trên.", "お荷物を[お持ちします]。", "Để tôi mang hành lý cho ạ."],
      ["特別謙譲語", "khiêm nhường ngữ đặc biệt", "参る · おる · いただく · 申す · いたす · 拝見する · 伺う", "Một số động từ có dạng khiêm nhường riêng.", "マイと[申します]。", "Tôi tên là Mai."],
      ["丁寧語", "từ lịch sự", "ございます · でございます", "Thay あります / です khi nói rất lịch sự.", "トイレはあちらに[ございます]。", "Nhà vệ sinh ở phía kia ạ."],
    ],
    [
      {
        title: "Phỏng vấn xin việc",
        text: `
A: どうぞお座りください。| Mời bạn ngồi.
B: 失礼いたします。ベトナムから[参りました]マイと[申します]。| Xin phép ạ. Tôi tên là Mai, đến từ Việt Nam.
A: 日本にはどのくらい住んでいますか。| Bạn sống ở Nhật bao lâu rồi?
B: 三年[おります]。| Tôi đã ở được ba năm ạ.
A: 何か質問はありますか。| Bạn có câu hỏi gì không?
B: 一つ[伺って]もよろしいでしょうか。| Tôi có thể hỏi một câu được không ạ?`,
      },
      {
        title: "Ở khách sạn",
        text: `
A: いらっしゃいませ。お荷物を[お持ちします]。| Kính chào quý khách. Để tôi mang hành lý cho ạ.
B: ありがとう。レストランはどこですか。| Cảm ơn. Nhà hàng ở đâu?
A: 二階に[ございます]。ご案内[いたします]。| Ở tầng hai ạ. Tôi xin dẫn đường.
B: 朝ごはんは何時からですか。| Bữa sáng từ mấy giờ?
A: 七時から[でございます]。お部屋に[お届けします]こともできます。| Từ 7 giờ ạ. Chúng tôi cũng có thể mang lên phòng ạ.`,
      },
    ],
  ),
];
