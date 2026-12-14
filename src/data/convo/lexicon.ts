/**
 * Vocabulary of lessons 1–25 that the conversation generator can use, with
 * what each word means and how it combines. Every word here is also in the
 * Flashcard deck of the same lesson (a test checks this).
 *
 * One word per line: 日本語 | reading | tiếng Việt | lesson | kind | tags
 *   kind: n (noun) · v1 v2 v3 (verb group, dictionary form) · ai ana (adjective)
 *   tags: what the word is, used to fill a slot; a verb's obj=… names the
 *   tag its object must have.
 */
const TABLE = `
先生|せんせい|giáo viên|1|n|job
学生|がくせい|sinh viên|1|n|job
会社員|かいしゃいん|nhân viên công ty|1|n|job
銀行員|ぎんこういん|nhân viên ngân hàng|1|n|job
医者|いしゃ|bác sĩ|1|n|job
エンジニア|エンジニア|kỹ sư|1|n|job
研究者|けんきゅうしゃ|nhà nghiên cứu|1|n|job
留学生|りゅうがくせい|du học sinh|1|n|job
日本|にほん|Nhật Bản|1|n|country langc
韓国|かんこく|Hàn Quốc|1|n|country langc
中国|ちゅうごく|Trung Quốc|1|n|country langc
アメリカ|アメリカ|Mỹ|1|n|country
イギリス|イギリス|Anh|1|n|country
大学|だいがく|trường đại học|1|n|town school
病院|びょういん|bệnh viện|1|n|town
パソコン|パソコン|máy tính|2|n|item electronic buy
携帯|けいたい|điện thoại di động|2|n|item electronic buy
カメラ|カメラ|máy ảnh|2|n|item electronic buy gift
テレビ|テレビ|tivi|2|n|electronic buy furniture
車|くるま|ô tô|2|n|buy
時計|とけい|đồng hồ|2|n|item buy gift
ボールペン|ボールペン|bút bi|2|n|item stationery buy tool
鉛筆|えんぴつ|bút chì|2|n|item stationery buy tool
消しゴム|けしゴム|cục tẩy|2|n|item stationery buy
本|ほん|sách|2|n|item buy read gift
ノート|ノート|vở|2|n|item stationery buy
手帳|てちょう|sổ tay|2|n|item stationery buy gift
辞書|じしょ|từ điển|2|n|item buy
新聞|しんぶん|báo|2|n|item read buy
雑誌|ざっし|tạp chí|2|n|item read buy
帽子|ぼうし|mũ|2|n|item clothes buy gift wear-head
財布|さいふ|ví|2|n|item buy gift
かばん|かばん|cặp, túi|2|n|item buy gift
靴|くつ|giày|2|n|clothes buy wear-foot
傘|かさ|ô, dù|2|n|item buy
鍵|かぎ|chìa khóa|2|n|item
机|つくえ|bàn học|2|n|furniture
椅子|いす|cái ghế|2|n|furniture
英語|えいご|tiếng Anh|2|n|lang
受付|うけつけ|quầy lễ tân|3|n|bldg
階段|かいだん|cầu thang|3|n|bldg
エレベーター|エレベーター|thang máy|3|n|bldg
トイレ|トイレ|nhà vệ sinh|3|n|bldg
教室|きょうしつ|phòng học|3|n|bldg
事務所|じむしょ|văn phòng|3|n|bldg
会議室|かいぎしつ|phòng họp|3|n|bldg
食堂|しょくどう|nhà ăn|3|n|bldg eatplace
部屋|へや|căn phòng|3|n|room
デパート|デパート|trung tâm thương mại|3|n|town shop
スーパー|スーパー|siêu thị|3|n|town shop
映画館|えいがかん|rạp chiếu phim|3|n|town fun
喫茶店|きっさてん|quán cà phê|3|n|town eatplace
図書館|としょかん|thư viện|3|n|town
会社|かいしゃ|công ty|3|n|town work
学校|がっこう|trường học|3|n|town school
郵便局|ゆうびんきょく|bưu điện|3|n|town
銀行|ぎんこう|ngân hàng|3|n|town
駅|えき|nhà ga|3|n|town meet
月曜日|げつようび|thứ hai|4|n|dow
火曜日|かようび|thứ ba|4|n|dow
水曜日|すいようび|thứ tư|4|n|dow
木曜日|もくようび|thứ năm|4|n|dow
金曜日|きんようび|thứ sáu|4|n|dow
土曜日|どようび|thứ bảy|4|n|dow weekend
日曜日|にちようび|chủ nhật|4|n|dow weekend
朝|あさ|buổi sáng|4|n|tod
晩|ばん|buổi tối|4|n|tod
午前|ごぜん|buổi sáng|4|n|tod
午後|ごご|buổi chiều|4|n|tod
昨日|きのう|hôm qua|4|n|day-past
今日|きょう|hôm nay|4|n|day-now
明日|あした|ngày mai|4|n|day-fut
今晩|こんばん|tối nay|4|n|day-fut
試験|しけん|kỳ thi|4|n|event
会議|かいぎ|cuộc họp|4|n|event
休み|やすみ|ngày nghỉ|4|n|event
働く|はたらく|làm việc|4|v1|daily
休む|やすむ|nghỉ ngơi|4|v1|daily
起きる|おきる|thức dậy|4|v2|daily
寝る|ねる|đi ngủ|4|v2|daily
勉強する|べんきょうする|học|4|v3|daily act0
飛行機|ひこうき|máy bay|5|n|vehicle far
電車|でんしゃ|tàu điện|5|n|vehicle
地下鉄|ちかてつ|tàu điện ngầm|5|n|vehicle
バス|バス|xe buýt|5|n|vehicle
タクシー|タクシー|taxi|5|n|vehicle
自転車|じてんしゃ|xe đạp|5|n|vehicle near
バイク|バイク|xe máy|5|n|vehicle
ホテル|ホテル|khách sạn|5|n|town
美術館|びじゅつかん|bảo tàng mỹ thuật|5|n|town fun
空港|くうこう|sân bay|5|n|town
友達|ともだち|bạn bè|5|n|companion
家族|かぞく|gia đình|5|n|companion
先週|せんしゅう|tuần trước|5|n|day-past
先月|せんげつ|tháng trước|5|n|day-past
去年|きょねん|năm ngoái|5|n|day-past
来週|らいしゅう|tuần sau|5|n|day-fut
来月|らいげつ|tháng sau|5|n|day-fut
来年|らいねん|năm sau|5|n|day-fut
誕生日|たんじょうび|sinh nhật|5|n|event
行く|いく|đi|5|v1|move
来る|くる|đến|5|v3|move
帰る|かえる|về|5|v1|move
パン|パン|bánh mì|6|n|food buy
ご飯|ごはん|cơm|6|n|food
卵|たまご|trứng|6|n|food buy
肉|にく|thịt|6|n|food buy
魚|さかな|cá|6|n|food buy
野菜|やさい|rau|6|n|food buy
果物|くだもの|hoa quả|6|n|food buy gift
チョコレート|チョコレート|sô cô la|6|n|food sweet buy gift
水|みず|nước|6|n|drink buy
お茶|おちゃ|trà|6|n|drink buy
コーヒー|コーヒー|cà phê|6|n|drink buy
ジュース|ジュース|nước hoa quả|6|n|drink buy
ビール|ビール|bia|6|n|drink alcohol buy
ワイン|ワイン|rượu vang|6|n|drink alcohol buy gift
手紙|てがみ|thư|6|n|read write
メール|メール|email|6|n|read write
レポート|レポート|bản báo cáo|6|n|read write task
音楽|おんがく|nhạc|6|n|listen hobby
映画|えいが|phim|6|n|watch hobby
写真|しゃしん|ảnh|6|n|photo hobby
宿題|しゅくだい|bài tập về nhà|6|n|do task
レストラン|レストラン|nhà hàng|6|n|town eatplace
カフェ|カフェ|quán cà phê|6|n|town eatplace
店|みせ|cửa hàng|6|n|shop
食べる|たべる|ăn|6|v2|act obj=food
飲む|のむ|uống|6|v1|act obj=drink
見る|みる|xem|6|v2|act obj=watch
読む|よむ|đọc|6|v1|act obj=read
書く|かく|viết|6|v1|act obj=write
聞く|きく|nghe|6|v1|act obj=listen
買う|かう|mua|6|v1|act obj=buy
撮る|とる|chụp|6|v1|act obj=photo
する|する|làm|6|v3|act obj=do
会う|あう|gặp|6|v1|meetv
父|ちち|bố tôi|7|n|fam-own
母|はは|mẹ tôi|7|n|fam-own
お父さん|おとうさん|bố bạn|7|n|fam-other
お母さん|おかあさん|mẹ bạn|7|n|fam-other
箸|はし|đũa|7|n|utensil
スプーン|スプーン|thìa|7|n|utensil
フォーク|フォーク|nĩa|7|n|utensil
ナイフ|ナイフ|dao|7|n|utensil
はさみ|はさみ|kéo|7|n|tool
紙|かみ|giấy|7|n|cut
シャツ|シャツ|áo sơ mi|7|n|clothes buy gift wear-body
プレゼント|プレゼント|quà tặng|7|n|gift
切符|きっぷ|vé|7|n|buy
花|はな|hoa|7|n|gift buy
お金|おかね|tiền|7|n|money
クリスマス|クリスマス|Giáng sinh|7|n|event
切る|きる|cắt|7|v1|give0
送る|おくる|gửi|7|v1|send obj=send
もらう|もらう|nhận|7|v1|give
習う|ならう|học (từ ai)|7|v1|learn obj=skill
貸す|かす|cho mượn|7|v1|lend obj=item
あげる|あげる|tặng, cho|7|v2|give obj=gift
教える|おしえる|dạy|7|v2|teach obj=skill
借りる|かりる|mượn|7|v2|lend obj=item
きれい|きれい|đẹp|8|ana|a-place a-person a-thing pos
親切|しんせつ|tốt bụng|8|ana|a-person pos
元気|げんき|khỏe mạnh|8|ana|a-person pos
静か|しずか|yên tĩnh|8|ana|a-place pos
にぎやか|にぎやか|náo nhiệt|8|ana|a-place pos
有名|ゆうめい|nổi tiếng|8|ana|a-place a-person pos
便利|べんり|tiện lợi|8|ana|a-place a-thing pos
暇|ひま|rảnh|8|ana|a-state
忙しい|いそがしい|bận|8|ai|a-state
大きい|おおきい|to|8|ai|a-thing a-place
小さい|ちいさい|nhỏ|8|ai|a-thing a-place
新しい|あたらしい|mới|8|ai|a-thing a-place pos
古い|ふるい|cũ|8|ai|a-thing a-place neg
いい|いい|tốt|8|ai|a-gen pos
暑い|あつい|nóng|8|ai|a-weather neg
寒い|さむい|lạnh|8|ai|a-weather neg
難しい|むずかしい|khó|8|ai|a-study neg
高い|たかい|đắt|8|ai|a-price neg
安い|やすい|rẻ|8|ai|a-price pos
面白い|おもしろい|thú vị|8|ai|a-exp a-study pos
楽しい|たのしい|vui|8|ai|a-exp pos
おいしい|おいしい|ngon|8|ai|a-food pos
かわいい|かわいい|dễ thương|8|ai|a-thing pos
白い|しろい|trắng|8|ai|a-color
赤い|あかい|đỏ|8|ai|a-color
青い|あおい|xanh|8|ai|a-color
黒い|くろい|đen|8|ai|a-color
桜|さくら|hoa anh đào|8|n|sight
山|やま|núi|8|n|nature dest
富士山|ふじさん|núi Phú Sĩ|8|n|dest
町|まち|thành phố|8|n|townword
料理|りょうり|món ăn|8|n|cuisine
生活|せいかつ|cuộc sống|8|n|life
好き|すき|thích|9|ana|like
嫌い|きらい|ghét|9|ana|like
上手|じょうず|giỏi|9|ana|skilladj
下手|へた|kém|9|ana|skilladj
スポーツ|スポーツ|thể thao|9|n|hobby skill
野球|やきゅう|bóng chày|9|n|hobby skill sport
ダンス|ダンス|nhảy|9|n|hobby skill
カラオケ|カラオケ|karaoke|9|n|hobby
歌|うた|bài hát|9|n|hobby skill
絵|え|tranh|9|n|hobby skill
漢字|かんじ|chữ Hán|9|n|study-thing
時間|じかん|thời gian|9|n|have
用事|ようじ|việc bận|9|n|have
約束|やくそく|cuộc hẹn|9|n|have
コンサート|コンサート|buổi hòa nhạc|9|n|fun-event
チケット|チケット|vé|9|n|buy
分かる|わかる|hiểu|9|v1|know
男の人|おとこのひと|người đàn ông|10|n|being
女の人|おんなのひと|người phụ nữ|10|n|being
男の子|おとこのこ|cậu bé|10|n|being
女の子|おんなのこ|cô bé|10|n|being
犬|いぬ|con chó|10|n|being animal
猫|ねこ|con mèo|10|n|being animal
箱|はこ|cái hộp|10|n|container
冷蔵庫|れいぞうこ|tủ lạnh|10|n|furniture container
テーブル|テーブル|cái bàn|10|n|furniture
ベッド|ベッド|giường|10|n|furniture
公園|こうえん|công viên|10|n|town fun
本屋|ほんや|hiệu sách|10|n|town shop
上|うえ|trên|10|n|pos-rel
下|した|dưới|10|n|pos-rel
前|まえ|trước|10|n|pos-rel pos-town
後ろ|うしろ|sau|10|n|pos-rel
中|なか|trong|10|n|pos-rel
隣|となり|bên cạnh|10|n|pos-rel pos-town
近く|ちかく|gần|10|n|pos-town
いる|いる|có (người, vật)|10|v2|exist
ある|ある|có (đồ vật)|10|v1|exist
兄|あに|anh trai tôi|11|n|fam-own sib
姉|あね|chị gái tôi|11|n|fam-own sib
弟|おとうと|em trai tôi|11|n|fam-own sib
妹|いもうと|em gái tôi|11|n|fam-own sib
お兄さん|おにいさん|anh trai bạn|11|n|fam-other
お姉さん|おねえさん|chị gái bạn|11|n|fam-other
子供|こども|con cái|11|n|kid
兄弟|きょうだい|anh chị em|11|n|sibs
アイスクリーム|アイスクリーム|kem|11|n|food sweet buy
葉書|はがき|bưu thiếp|11|n|send buy
寮|りょう|ký túc xá|11|n|home
田舎|いなか|quê|11|n|dest home
外国|がいこく|nước ngoài|11|n|dest
簡単|かんたん|dễ|12|ana|a-study pos
近い|ちかい|gần|12|ai|a-dist
遠い|とおい|xa|12|ai|a-dist
速い|はやい|nhanh|12|ai|a-speed
遅い|おそい|chậm|12|ai|a-speed
暖かい|あたたかい|ấm áp|12|ai|a-weather pos
涼しい|すずしい|mát mẻ|12|ai|a-weather pos
甘い|あまい|ngọt|12|ai|a-food
辛い|からい|cay|12|ai|a-food
重い|おもい|nặng|12|ai|a-weight
軽い|かるい|nhẹ|12|ai|a-weight
春|はる|mùa xuân|12|n|season
夏|なつ|mùa hè|12|n|season
秋|あき|mùa thu|12|n|season
冬|ふゆ|mùa đông|12|n|season
天気|てんき|thời tiết|12|n|weatherword
雨|あめ|mưa|12|n|weather
雪|ゆき|tuyết|12|n|weather
海|うみ|biển|12|n|nature dest
祭り|まつり|lễ hội|12|n|fun-event
パーティー|パーティー|bữa tiệc|12|n|fun-event
テスト|テスト|bài kiểm tra|12|n|event
遊ぶ|あそぶ|đi chơi|13|v1|act0
泳ぐ|およぐ|bơi|13|v1|act0
迎える|むかえる|đón|13|v2|pick
疲れる|つかれる|mệt|13|v2|state
入る|はいる|vào|13|v1|enter
出る|でる|ra khỏi|13|v2|leave
結婚する|けっこんする|kết hôn|13|v3|life-ev
買い物する|かいものする|mua sắm|13|v3|act0
食事する|しょくじする|dùng bữa|13|v3|act0
散歩する|さんぽする|đi dạo|13|v3|act0
大変|たいへん|vất vả|13|ana|a-exp neg
欲しい|ほしい|muốn có|13|ai|want
広い|ひろい|rộng|13|ai|a-place a-room pos
狭い|せまい|chật|13|ai|a-place a-room neg
市役所|しやくしょ|tòa thị chính|13|n|town
プール|プール|hồ bơi|13|n|town fun
川|かわ|sông|13|n|nature
釣り|つり|câu cá|13|n|hobby
スキー|スキー|trượt tuyết|13|n|hobby sport
週末|しゅうまつ|cuối tuần|13|n|day-fut
つける|つける|bật|14|v2|switch obj=switchable
消す|けす|tắt|14|v1|switch obj=switchable
開ける|あける|mở|14|v2|door obj=openable
閉める|しめる|đóng|14|v2|door obj=openable
急ぐ|いそぐ|vội|14|v1|hurry
待つ|まつ|đợi|14|v1|wait
止める|とめる|dừng, đỗ|14|v2|stop
曲がる|まがる|rẽ|14|v1|turn
持つ|もつ|cầm, mang|14|v1|carry
取る|とる|lấy|14|v1|take obj=pass
手伝う|てつだう|giúp|14|v1|help
呼ぶ|よぶ|gọi|14|v1|call
話す|はなす|nói chuyện|14|v1|talk
見せる|みせる|cho xem|14|v2|show obj=item
始める|はじめる|bắt đầu|14|v2|start
コピーする|コピーする|photo|14|v3|copy
エアコン|エアコン|điều hòa|14|n|switchable
パスポート|パスポート|hộ chiếu|14|n|item doc
名前|なまえ|tên|14|n|info
住所|じゅうしょ|địa chỉ|14|n|info
地図|ちず|bản đồ|14|n|item doc
塩|しお|muối|14|n|pass seasoning
砂糖|さとう|đường|14|n|pass seasoning
立つ|たつ|đứng|15|v1|posture
座る|すわる|ngồi|15|v1|posture
使う|つかう|dùng|15|v1|use obj=item
置く|おく|đặt, để|15|v1|put obj=item
作る|つくる|làm, nấu|15|v1|make obj=cookable
売る|うる|bán|15|v1|sell obj=buy
知る|しる|biết|15|v1|know
住む|すむ|sống|15|v1|live
研究する|けんきゅうする|nghiên cứu|15|v3|study2
資料|しりょう|tài liệu|15|n|doc read
カタログ|カタログ|ca-ta-lô|15|n|doc read
時刻表|じこくひょう|bảng giờ tàu|15|n|doc read
服|ふく|quần áo|15|n|clothes buy
製品|せいひん|sản phẩm|15|n|product
ソフト|ソフト|phần mềm|15|n|product
専門|せんもん|chuyên môn|15|n|major
床屋|とこや|tiệm cắt tóc|15|n|town
独身|どくしん|độc thân|15|n|status
乗る|のる|lên (xe)|16|v1|ride
降りる|おりる|xuống (xe)|16|v2|ride
乗り換える|のりかえる|đổi tàu|16|v2|ride
浴びる|あびる|tắm (vòi sen)|16|v2|routine
入れる|いれる|cho vào|16|v2|put-in
出す|だす|rút ra|16|v1|take-out
やめる|やめる|bỏ, thôi|16|v2|quit
押す|おす|ấn|16|v1|press
若い|わかい|trẻ|16|ai|a-person
長い|ながい|dài|16|ai|a-hair
短い|みじかい|ngắn|16|ai|a-hair
明るい|あかるい|sáng sủa|16|ai|a-room a-person pos
暗い|くらい|tối|16|ai|a-room neg
頭|あたま|đầu|16|n|body
髪|かみ|tóc|16|n|body hair
目|め|mắt|16|n|body
耳|みみ|tai|16|n|body
口|くち|miệng|16|n|body
歯|は|răng|16|n|body
おなか|おなか|bụng|16|n|body
足|あし|chân|16|n|body
ジョギング|ジョギング|chạy bộ|16|n|exercise
シャワー|シャワー|vòi sen|16|n|routine-n
お寺|おてら|chùa|16|n|town sight
神社|じんじゃ|đền|16|n|town sight
覚える|おぼえる|nhớ, thuộc|17|v2|memo obj=study-thing
忘れる|わすれる|quên|17|v2|forget obj=item
なくす|なくす|làm mất|17|v1|lose obj=item
払う|はらう|trả tiền|17|v1|pay
返す|かえす|trả lại|17|v1|return obj=item
出かける|でかける|ra ngoài|17|v2|goout
持って行く|もっていく|mang đi|17|v1|bring obj=item
持って来る|もってくる|mang đến|17|v3|bring obj=item
心配する|しんぱいする|lo lắng|17|v3|worry
残業する|ざんぎょうする|làm thêm giờ|17|v3|work2
出張する|しゅっちょうする|đi công tác|17|v3|work2
大丈夫|だいじょうぶ|không sao|17|ana|ok
危ない|あぶない|nguy hiểm|17|ai|danger
問題|もんだい|vấn đề|17|n|problem
答え|こたえ|câu trả lời|17|n|answer
保険証|ほけんしょう|thẻ bảo hiểm|17|n|item doc
熱|ねつ|sốt|17|n|symptom
病気|びょうき|bệnh|17|n|illness
薬|くすり|thuốc|17|n|medicine
おふろ|おふろ|bồn tắm|17|n|bath
上着|うわぎ|áo khoác|17|n|clothes
のど|のど|họng|17|n|body
できる|できる|có thể|18|v2|can
洗う|あらう|rửa|18|v1|wash
弾く|ひく|chơi (đàn)|18|v1|play obj=instrument
歌う|うたう|hát|18|v1|sing
集める|あつめる|sưu tầm|18|v2|collect
捨てる|すてる|vứt|18|v2|throw
運転する|うんてんする|lái xe|18|v3|drive skill-v
予約する|よやくする|đặt chỗ|18|v3|reserve
見学する|けんがくする|tham quan|18|v3|visit
ピアノ|ピアノ|đàn piano|18|n|instrument hobby skill
現金|げんきん|tiền mặt|18|n|money
趣味|しゅみ|sở thích|18|n|hobbyword
日記|にっき|nhật ký|18|n|write
鳥|とり|chim|18|n|animal
牧場|ぼくじょう|trang trại|18|n|dest
登る|のぼる|leo|19|v1|climb
泊まる|とまる|trọ lại|19|v1|stay
掃除する|そうじする|dọn dẹp|19|v3|chore act0
洗濯する|せんたくする|giặt đồ|19|v3|chore act0
練習する|れんしゅうする|luyện tập|19|v3|practice
なる|なる|trở nên|19|v1|become
眠い|ねむい|buồn ngủ|19|ai|a-state
強い|つよい|mạnh|19|ai|a-team
弱い|よわい|yếu|19|ai|a-team
ゴルフ|ゴルフ|golf|19|n|hobby sport skill
相撲|すもう|sumo|19|n|sport watch
ケーキ|ケーキ|bánh ngọt|19|n|food sweet buy cookable gift
ダイエット|ダイエット|ăn kiêng|19|n|diet
要る|いる|cần|20|v1|need
調べる|しらべる|tra cứu|20|v2|research
直す|なおす|sửa|20|v1|fix
修理する|しゅうりする|sửa chữa|20|v3|fix
電話する|でんわする|gọi điện|20|v3|phone
ビザ|ビザ|visa|20|n|doc
着物|きもの|kimono|20|n|clothes wear-body
思う|おもう|nghĩ|21|v1|think
言う|いう|nói|21|v1|say
足りる|たりる|đủ|21|v2|enough
勝つ|かつ|thắng|21|v1|win
負ける|まける|thua|21|v2|lose-game
役に立つ|やくにたつ|có ích|21|v1|useful
不便|ふべん|bất tiện|21|ana|a-place neg
同じ|おなじ|giống nhau|21|ana|same
試合|しあい|trận đấu|21|n|fun-event
アルバイト|アルバイト|việc làm thêm|21|n|job2
意見|いけん|ý kiến|21|n|opinion
ニュース|ニュース|tin tức|21|n|watch listen
交通|こうつう|giao thông|21|n|topic
デザイン|デザイン|thiết kế|21|n|topic
着る|きる|mặc (áo)|22|v2|wear obj=wear-body
はく|はく|đi, mặc (giày, quần)|22|v1|wear obj=wear-foot
かぶる|かぶる|đội (mũ)|22|v1|wear obj=wear-head
かける|かける|đeo (kính)|22|v2|wear obj=wear-face
生まれる|うまれる|được sinh ra|22|v2|born
コート|コート|áo khoác|22|n|clothes wear-body buy
スーツ|スーツ|com-lê|22|n|clothes wear-body buy
セーター|セーター|áo len|22|n|clothes wear-body buy gift
眼鏡|めがね|kính|22|n|item wear-face buy
家賃|やちん|tiền thuê nhà|22|n|rent
アパート|アパート|căn hộ|22|n|home
和室|わしつ|phòng kiểu Nhật|22|n|roomtype
回す|まわす|vặn|23|v1|machine
引く|ひく|kéo|23|v1|machine
変える|かえる|thay đổi|23|v2|change
触る|さわる|chạm vào|23|v1|touch
動く|うごく|chạy, hoạt động|23|v1|work-machine
歩く|あるく|đi bộ|23|v1|walk
渡る|わたる|băng qua|23|v1|cross obj=crossable
気をつける|きをつける|cẩn thận|23|v2|careful
引っ越す|ひっこす|chuyển nhà|23|v1|move-house
道|みち|đường|23|n|crossable
交差点|こうさてん|ngã tư|23|n|landmark crossable
信号|しんごう|đèn giao thông|23|n|landmark
角|かど|góc phố|23|n|landmark
橋|はし|cây cầu|23|n|landmark crossable
駐車場|ちゅうしゃじょう|bãi đỗ xe|23|n|town
建物|たてもの|tòa nhà|23|n|building
音|おと|âm thanh|23|n|sound
サイズ|サイズ|kích cỡ|23|n|size
故障|こしょう|hỏng hóc|23|n|broken
くれる|くれる|cho (tôi)|24|v2|give
連れて行く|つれていく|dẫn đi|24|v1|take-person
連れて来る|つれてくる|dẫn đến|24|v3|take-person
紹介する|しょうかいする|giới thiệu|24|v3|favor
案内する|あんないする|hướng dẫn|24|v3|favor
説明する|せつめいする|giải thích|24|v3|favor
準備|じゅんび|chuẩn bị|24|n|prep
意味|いみ|ý nghĩa|24|n|meaning
お菓子|おかし|bánh kẹo|24|n|food sweet gift buy
お弁当|おべんとう|cơm hộp|24|n|food cookable
考える|かんがえる|suy nghĩ|25|v2|think2
着く|つく|đến nơi|25|v1|arrive
留学する|りゅうがくする|đi du học|25|v3|abroad
頑張る|がんばる|cố gắng|25|v1|try
大使館|たいしかん|đại sứ quán|25|n|town
チャンス|チャンス|cơ hội|25|n|chance
転勤|てんきん|chuyển công tác|25|n|transfer
`;

export type WordKind = "n" | "v1" | "v2" | "v3" | "ai" | "ana";

export interface Word {
  /** Stable id: the Japanese spelling (unique in this table). */
  id: string;
  ja: string;
  kana: string;
  vi: string;
  lesson: number;
  kind: WordKind;
  tags: string[];
  /** Tag the object of this verb must have, when it takes one. */
  obj?: string;
}

export const LEXICON: Word[] = TABLE.trim()
  .split("\n")
  .map((row) => {
    const [ja, kana, vi, lesson, kind, tags = ""] = row.split("|");
    const list = tags.split(/\s+/).filter(Boolean);
    const obj = list.find((t) => t.startsWith("obj="))?.slice(4);
    return {
      id: ja,
      ja,
      kana,
      vi,
      lesson: Number(lesson),
      kind: kind as WordKind,
      tags: list.filter((t) => !t.startsWith("obj=")),
      obj,
    };
  });

export const WORD_BY_ID = new Map(LEXICON.map((w) => [w.id, w]));

/**
 * Words the conversations use freely whatever the chosen lessons: names,
 * わたし, greetings, はい/いいえ and the like. They are written into the
 * conversation templates directly, not taken from this table.
 */
export const BASE_WORDS = ["わたし", "ベトナム", "はい", "いいえ", "どうぞ", "すみません", "ありがとうございます"];
