import { describe, expect, it } from "vitest";
import { conjugate, conjugateAdj, conjugateReading } from "./conjugate";
import { annotate, rubyToKana, stripRuby } from "./ruby";
import { age, clock, numberJa, people, price } from "./numbers";

const v = (ja: string, kana: string, group: 1 | 2 | 3) => ({ ja, kana, group });
const both = (s: string) => [stripRuby(s), rubyToKana(s)];

describe("ruby", () => {
  it("annotates each kanji run", () => {
    expect(annotate("乗り換える", "のりかえる")).toBe("｜乗《の》り｜換《か》える");
    expect(annotate("お茶", "おちゃ")).toBe("お｜茶《ちゃ》");
    expect(annotate("消しゴム", "けしゴム")).toBe("｜消《け》しゴム");
    expect(annotate("コーヒー", "コーヒー")).toBe("コーヒー");
    expect(stripRuby("｜映画《えいが》を｜見《み》ます")).toBe("映画を見ます");
    expect(rubyToKana("映画《えいが》を見《み》ます")).toBe("えいがをみます");
  });
});

describe("verbs", () => {
  const cases: [ReturnType<typeof v>, string, string, string, string][] = [
    // verb, masu, nai, te, ta
    [v("書く", "かく", 1), "書きます", "書かない", "書いて", "書いた"],
    [v("行く", "いく", 1), "行きます", "行かない", "行って", "行った"],
    [v("泳ぐ", "およぐ", 1), "泳ぎます", "泳がない", "泳いで", "泳いだ"],
    [v("話す", "はなす", 1), "話します", "話さない", "話して", "話した"],
    [v("待つ", "まつ", 1), "待ちます", "待たない", "待って", "待った"],
    [v("死ぬ", "しぬ", 1), "死にます", "死なない", "死んで", "死んだ"],
    [v("遊ぶ", "あそぶ", 1), "遊びます", "遊ばない", "遊んで", "遊んだ"],
    [v("飲む", "のむ", 1), "飲みます", "飲まない", "飲んで", "飲んだ"],
    [v("帰る", "かえる", 1), "帰ります", "帰らない", "帰って", "帰った"],
    [v("買う", "かう", 1), "買います", "買わない", "買って", "買った"],
    [v("ある", "ある", 1), "あります", "ない", "あって", "あった"],
    [v("食べる", "たべる", 2), "食べます", "食べない", "食べて", "食べた"],
    [v("見る", "みる", 2), "見ます", "見ない", "見て", "見た"],
    [v("する", "する", 3), "します", "しない", "して", "した"],
    [v("勉強する", "べんきょうする", 3), "勉強します", "勉強しない", "勉強して", "勉強した"],
    [v("来る", "くる", 3), "来ます", "来ない", "来て", "来た"],
    [v("持って来る", "もってくる", 3), "持って来ます", "持って来ない", "持って来て", "持って来た"],
  ];
  it.each(cases)("%o", (verb, masu, nai, te, ta) => {
    expect(stripRuby(conjugate(verb, "masu"))).toBe(masu);
    expect(stripRuby(conjugate(verb, "nai"))).toBe(nai);
    expect(stripRuby(conjugate(verb, "te"))).toBe(te);
    expect(stripRuby(conjugate(verb, "ta"))).toBe(ta);
  });

  it("gives the right readings, also for 来る", () => {
    expect(both(conjugate(v("来る", "くる", 3), "nai"))).toEqual(["来ない", "こない"]);
    expect(both(conjugate(v("来る", "くる", 3), "masu"))).toEqual(["来ます", "きます"]);
    expect(both(conjugate(v("来る", "くる", 3), "dict"))).toEqual(["来る", "くる"]);
    expect(both(conjugate(v("行く", "いく", 1), "tara"))).toEqual(["行ったら", "いったら"]);
    expect(conjugateReading(v("勉強する", "べんきょうする", 3), "temo")).toBe("べんきょうしても");
  });
});

describe("adjectives", () => {
  it("conjugates い and な adjectives, including いい", () => {
    const takai = { ja: "高い", kana: "たかい", adj: "i" as const };
    const ii = { ja: "いい", kana: "いい", adj: "i" as const };
    const shizuka = { ja: "静か", kana: "しずか", adj: "na" as const };
    expect(stripRuby(conjugateAdj(takai, "negp"))).toBe("高くないです");
    expect(stripRuby(conjugateAdj(takai, "pastp"))).toBe("高かったです");
    expect(stripRuby(conjugateAdj(ii, "pastp"))).toBe("よかったです");
    expect(stripRuby(conjugateAdj(ii, "te"))).toBe("よくて");
    expect(stripRuby(conjugateAdj(shizuka, "attr"))).toBe("静かな");
    expect(stripRuby(conjugateAdj(shizuka, "negpastp"))).toBe("静かじゃありませんでした");
  });
});

describe("numbers", () => {
  it("reads numbers with sound changes", () => {
    expect(numberJa(300)).toEqual({ kanji: "三百", kana: "さんびゃく" });
    expect(numberJa(8000)).toEqual({ kanji: "八千", kana: "はっせん" });
    expect(numberJa(1200)).toEqual({ kanji: "千二百", kana: "せんにひゃく" });
    expect(numberJa(10000)).toEqual({ kanji: "一万", kana: "いちまん" });
    expect(both(price(600).ja)).toEqual(["六百円", "ろっぴゃくえん"]);
    expect(both(clock(4, 30).ja)).toEqual(["四時半", "よじはん"]);
    expect(both(clock(9, 10).ja)).toEqual(["九時十分", "くじじゅっぷん"]);
    expect(both(people(2).ja)).toEqual(["二人", "ふたり"]);
    expect(both(age(20).ja)).toEqual(["二十歳", "はたち"]);
    expect(both(age(18).ja)).toEqual(["十八歳", "じゅうはっさい"]);
  });
});
