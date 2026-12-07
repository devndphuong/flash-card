"""
Builds the static study data in public/data from open datasets.

Usage:
    python -I -X utf8 scripts/build_data.py <source-dir>

<source-dir> must contain (see README "Nguồn dữ liệu" for the download links):
    kanji.json                      davidluzgouveia/kanji-data (MIT, from KANJIDIC2)
    n1.csv ... n5.csv               jamsinclair/open-anki-jlpt-decks (MIT, from tanos.co.uk)
    unihan/Unihan_*.txt             Unicode Unihan database (Unicode License)
    hwja/data/<kanji>.json          mnako/hanzi-writer-data-ja (Arphic Public License, from AnimCJK)
    thieuchuu.txt, phienam.txt      Hán Việt readings (Thiều Chửu dictionary, public domain; community list)
                                    from ryanphung/chinese-hanviet-cognates/inputs
    jpn_sentences.tsv.bz2, jpn-eng_links.tsv.bz2, jpn-vie_links.tsv.bz2,
    eng_sentences.tsv.bz2, vie_sentences.tsv.bz2      Tatoeba (CC BY 2.0 FR)

Inputs that live in the repository:
    src/data/flashcard.ts           lesson vocabulary (gives Vietnamese meanings to JLPT words)
    scripts/data/radicals.tsv       214 Kangxi radicals with Vietnamese names
    scripts/data/jlpt-vi.tsv        Vietnamese meanings for JLPT words (word, reading, meaning)
"""

import bz2
import csv
import json
import re
import shutil
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "data"
STROKES_OUT = ROOT / "public" / "strokes"

KANJI_RE = re.compile(r"[㐀-䶿一-鿿豈-﫿]")
KANA = "ぁ-んァ-ヶー"


def is_kanji(ch: str) -> bool:
    return bool(KANJI_RE.fullmatch(ch))


def cp(ch: str) -> str:
    return f"U+{ord(ch):04X}"


def from_cp(code: str) -> str:
    return chr(int(code[2:], 16))


# ---------- Unihan ----------

def load_unihan(src: Path):
    viet, radical, strokes, variants = {}, {}, {}, defaultdict(list)
    wanted = {"kVietnamese", "kRSUnicode", "kTotalStrokes", "kTraditionalVariant",
              "kSemanticVariant", "kZVariant", "kSpecializedSemanticVariant", "kSimplifiedVariant",
              "kJapaneseOldVariant"}
    for f in (src / "unihan").glob("Unihan_*.txt"):
        with f.open(encoding="utf8") as h:
            for line in h:
                if line.startswith("#") or not line.strip():
                    continue
                code, field, value = line.rstrip("\n").split("\t", 2)
                if field not in wanted:
                    continue
                ch = from_cp(code)
                if field == "kVietnamese":
                    viet[ch] = value.split()
                elif field == "kRSUnicode":
                    radical[ch] = int(value.split()[0].split(".")[0].rstrip("'"))
                elif field == "kTotalStrokes":
                    strokes[ch] = int(value.split()[0])
                else:
                    for v in value.split():
                        variants[ch].append(from_cp(v.split("<")[0]))
    return viet, radical, strokes, variants


CROSS_REF = re.compile(r"^(cũng như|tục dùng|tục viết|giản thể|chữ cổ|cổ văn|dạng cổ|cũng dùng như|cùng nghĩa)", re.I)


def load_thieu_chuu(src: Path):
    """
    Thiều Chửu, Hán Việt tự điển (1942, public domain), as text lines
    "字=reading, reading [pinyin]\n\t1. meaning…". Returns readings and the first meaning.
    """
    readings, meanings = {}, {}
    with (src / "thieuchuu.txt").open(encoding="utf-8-sig") as h:
        for line in h:
            if "=" not in line:
                continue
            ch, rest = line.rstrip("\n").split("=", 1)
            if len(ch) != 1:
                continue
            # Line breaks inside an entry are written as the two characters "\n".
            head, _, body = rest.partition("\\n")
            names = re.sub(r"\[.*?\]", "", head)
            readings[ch] = [r.strip().lower() for r in names.split(",") if r.strip()]
            senses = [s.strip() for s in body.replace("\\t", "").split("\\n") if s.strip()]
            if senses:
                text = re.sub(r"^\d+\.\s*", "", senses[0])
                text = re.split(r"[.;]", text)[0]
                text = re.sub(r"[㐀-鿿]+", "", text).strip(" ,")
                text = text.split(",")[0].strip()  # the short gloss before the explanation
                if len(text) > 40:
                    text = text[:40].rsplit(" ", 1)[0] + "…"
                # "Cũng như chữ X", "Tục dùng như chữ X": a cross-reference, not a meaning.
                if text and not CROSS_REF.search(text):
                    meanings[ch] = text
    return readings, meanings


def load_phien_am(src: Path):
    """Community list of single-character Hán Việt readings, used when Thiều Chửu lacks a character."""
    result = {}
    with (src / "phienam.txt").open(encoding="utf-8-sig") as h:
        for line in h:
            ch, _, reading = line.strip().partition("=")
            if len(ch) == 1 and reading:
                result.setdefault(ch, [reading.strip().lower()])
    return result


def lookup_variant(ch, table, variants):
    """Value for a character or, for Japanese shinjitai, for one of its variants."""
    if ch in table:
        return table[ch]
    for v in variants.get(ch, []):
        if v in table:
            return table[v]
    for v in variants.get(ch, []):  # two steps: 発 → 發 → …
        for w in variants.get(v, []):
            if w in table:
                return table[w]
    return None


def han_viet(ch, sources, variants):
    """Up to two readings, merged from the sources in order (e.g. "chánh" and "chính")."""
    result = []
    for table in sources:
        for reading in lookup_variant(ch, table, variants) or []:
            if reading not in result:
                result.append(reading)
    return result[:2]


# ---------- Lessons (Vietnamese meanings already written by the owner) ----------

def load_lesson_words():
    text = (ROOT / "src" / "data" / "flashcard.ts").read_text(encoding="utf8")
    words = []
    for m in re.finditer(r'word:\s*"([^"]*)".*?reading:\s*"([^"]*)".*?meaning:\s*"([^"]*)"', text, re.S):
        words.append({"w": m.group(1), "r": m.group(2), "m": m.group(3)})
    return words


# ---------- JLPT vocabulary ----------

def clean_meaning(text: str) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    return text[:160]


def load_jlpt(src: Path, lesson_vi, extra_vi):
    seen, levels = set(), {}
    for level in [5, 4, 3, 2, 1]:  # easiest first: a word keeps its easiest level
        rows = []
        with (src / f"n{level}.csv").open(encoding="utf8", newline="") as h:
            for row in csv.DictReader(h):
                w, r = row["expression"].strip(), row["reading"].strip()
                key = (w, r)
                if not w or key in seen:
                    continue
                seen.add(key)
                item = {"w": w, "r": r, "m": clean_meaning(row["meaning"])}
                vi = extra_vi.get(key) or lesson_vi.get(key) or lesson_vi.get((w, ""))
                if vi:
                    item["vi"] = vi
                rows.append(item)
        levels[level] = rows
    return levels


def load_extra_vi():
    path = ROOT / "scripts" / "data" / "jlpt-vi.tsv"
    result = {}
    if path.exists():
        for line in path.read_text(encoding="utf8").splitlines():
            if not line.strip() or line.startswith("#"):
                continue
            parts = line.split("\t")
            if len(parts) >= 3 and parts[2].strip():
                result[(parts[0].strip(), parts[1].strip())] = parts[2].strip()
    return result


# ---------- Example sentences (Tatoeba) ----------

def read_tsv_bz2(path: Path):
    with bz2.open(path, "rt", encoding="utf8") as h:
        for line in h:
            yield line.rstrip("\n").split("\t")


def word_pattern(word: str):
    """Regex matching the word, and conjugated forms of verbs / i-adjectives."""
    if not KANJI_RE.search(word) and len(word) < 3:
        return None  # short kana words match too many unrelated sentences
    if KANJI_RE.search(word) and re.search(r"[うくぐすつぬぶむるい]$", word) and len(word) >= 2:
        stem = re.escape(word[:-1])
        return re.compile(stem + f"[{KANA}]")
    return re.compile(re.escape(word))


def build_examples(src: Path, words):
    print("  reading Japanese sentences…")
    jpn = {}
    for parts in read_tsv_bz2(src / "jpn_sentences.tsv.bz2"):
        if len(parts) >= 3 and 5 <= len(parts[2]) <= 30:
            jpn[parts[0]] = parts[2]
    links = defaultdict(list)
    for lang in ["vie", "eng"]:
        for a, b in read_tsv_bz2(src / f"jpn-{lang}_links.tsv.bz2"):
            if a in jpn:
                links[a].append((lang, b))
    needed = {b for pairs in links.values() for _, b in pairs}
    print(f"  {len(links)} translated sentences, loading {len(needed)} translations…")
    trans = {}
    for lang in ["vie", "eng"]:
        for parts in read_tsv_bz2(src / f"{lang}_sentences.tsv.bz2"):
            if parts[0] in needed and len(parts) >= 3:
                trans[parts[0]] = (lang, parts[2])
    sentences = []
    for sid, pairs in links.items():
        best = None
        for lang, tid in pairs:
            if tid in trans and (best is None or (lang == "vie" and best[0] != "vie")):
                best = trans[tid]
        if best:
            sentences.append((jpn[sid], best[1], best[0]))
    sentences.sort(key=lambda s: (s[2] != "vie", len(s[0])))  # Vietnamese first, then short

    print(f"  matching {len(words)} words against {len(sentences)} sentences…")
    # Index by kanji character to avoid scanning every sentence for every word.
    by_char = defaultdict(list)
    for i, (ja, _, _) in enumerate(sentences):
        for ch in set(ja):
            by_char[ch].append(i)
    examples = {}
    for word in words:
        pattern = word_pattern(word)
        if pattern is None:
            continue
        anchor = next((c for c in word if is_kanji(c)), word[0])
        found = []
        for i in by_char.get(anchor, []):
            ja, tr, lang = sentences[i]
            if pattern.search(ja):
                found.append([ja, tr, lang])
                if len(found) == 2:
                    break
        if found:
            examples[word] = found
    return examples


# ---------- Main ----------

def main():
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    src = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)

    print("Unihan…")
    viet, radical_of, total_strokes, variants = load_unihan(src)
    tc_readings, tc_meanings = load_thieu_chuu(src)
    hv_sources = [viet, tc_readings, load_phien_am(src)]  # Unihan first: its first reading is the modern one

    print("Lessons and JLPT vocabulary…")
    lesson_words = load_lesson_words()
    lesson_vi = {}
    for w in lesson_words:
        lesson_vi.setdefault((w["w"], w["r"]), w["m"])
        lesson_vi.setdefault((w["w"], ""), w["m"])
        if w["r"]:
            lesson_vi.setdefault((w["r"], w["r"]), w["m"])
    levels = load_jlpt(src, lesson_vi, load_extra_vi())
    for level, rows in levels.items():
        (OUT / f"jlpt-n{level}.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
        print(f"  N{level}: {len(rows)} words, {sum(1 for r in rows if 'vi' in r)} with Vietnamese")

    print("Kanji…")
    kanjidic = json.loads((src / "kanji.json").read_text(encoding="utf8"))
    in_scope = {k for k, v in kanjidic.items() if v.get("jlpt_new")}
    for w in lesson_words:
        in_scope.update(c for c in w["w"] if is_kanji(c) and c in kanjidic)
    for rows in levels.values():
        for r in rows:
            in_scope.update(c for c in r["w"] if is_kanji(c) and c in kanjidic)
    kanji = {}
    missing_hv = []
    for ch in sorted(in_scope, key=lambda c: (kanjidic[c].get("freq") or 9999, c)):
        d = kanjidic[ch]
        hv = han_viet(ch, hv_sources, variants)
        if not hv:
            missing_hv.append(ch)
        kanji[ch] = {
            "s": d.get("strokes") or total_strokes.get(ch, 0),
            "j": d.get("jlpt_new"),
            "f": d.get("freq"),
            "on": d.get("readings_on") or [],
            "kun": d.get("readings_kun") or [],
            "m": d.get("meanings") or [],
            "hv": hv,
            "mv": lookup_variant(ch, tc_meanings, variants) or "",
            "r": radical_of.get(ch),
        }
    (OUT / "kanji.json").write_text(json.dumps(kanji, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(f"  {len(kanji)} kanji, {len(missing_hv)} without Hán Việt reading")

    print("Radicals…")
    members = defaultdict(list)
    for ch, info in kanji.items():
        if info["r"]:
            members[info["r"]].append(ch)
    radicals = []
    with (ROOT / "scripts" / "data" / "radicals.tsv").open(encoding="utf8") as h:
        for line in h:
            if line.startswith("#") or not line.strip():
                continue
            n, char, forms, name, meaning = line.rstrip("\n").split("\t")
            n = int(n)
            radicals.append({
                "n": n, "c": char, "forms": [f for f in forms.split(",") if f],
                "name": name, "meaning": meaning,
                "s": total_strokes.get(char, 0),
                "k": members.get(n, []),
            })
    assert len(radicals) == 214, len(radicals)
    (OUT / "radicals.json").write_text(json.dumps(radicals, ensure_ascii=False, separators=(",", ":")), encoding="utf8")

    print("Stroke order data…")
    if STROKES_OUT.exists():
        shutil.rmtree(STROKES_OUT)
    STROKES_OUT.mkdir(parents=True)
    copied = 0
    for ch in list(kanji) + [chr(c) for c in range(0x3041, 0x3097)] + [chr(c) for c in range(0x30A1, 0x30F7)]:
        f = src / "hwja" / "data" / f"{ch}.json"
        if f.exists():
            data = json.loads(f.read_text(encoding="utf8"))
            (STROKES_OUT / f"{ord(ch):x}.json").write_text(json.dumps(data, separators=(",", ":")), encoding="utf8")
            copied += 1
    print(f"  {copied} characters")

    print("Example sentences…")
    targets = {w["w"] for w in lesson_words if w["w"]}
    for rows in levels.values():
        targets.update(r["w"] for r in rows)
    examples = build_examples(src, sorted(targets))
    (OUT / "examples.json").write_text(json.dumps(examples, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(f"  examples for {len(examples)} of {len(targets)} words")

    for f in sorted(OUT.iterdir()):
        print(f"  {f.name}: {f.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
