"""Document intake. Each extracted row keeps a page, evidence and normalised position."""

import base64, io, re, threading, hashlib
from functools import lru_cache
import numpy as np
import pdfplumber
import pypdfium2 as pdfium
from PIL import Image, ImageOps
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

FINISHES = {
    "Oak": "oak veneer natural oak crown cut oak",
    "White": "white painted white paint white lacquer",
    "Walnut": "walnut american black walnut veneer",
    "Laminate": "laminate HPL high pressure laminate",
}
model = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5))
basis = model.fit_transform(FINISHES.values())
tag = re.compile(r"(?<![A-Z0-9])D[-.]?(?:O(?=\d)|\d)\d{0,4}[A-Z]?(?![A-Z0-9])", re.I)
lock = threading.Lock()


def extract(text):
    data = {}

    def one(key, pattern, convert=int):
        hits = re.findall(pattern, text, re.I)
        if len(set(hits)) == 1:
            data[key] = convert(hits[0])

    dims = re.findall(r"\b(\d{3,4})\s*(?:mm)?\s*[x×*]\s*(\d{3,4})\b", text, re.I)
    if len(dims) == 1:
        data["width"], data["height"] = map(int, dims[0])
    one("fire", r"\bFD\s*(\d{2,3}S?)\b", lambda s: "FD" + s.upper())
    one("db", r"\b(\d{2})\s*dB\b")
    one("qty", r"(?:qty|quantity|count)\s*[:=]?\s*(\d+)\b")
    one("hand", r"\b(LH|RH)\b", str.upper)
    one(
        "leaves",
        r"\b(single|double|pair)\b",
        lambda s: 1 if s.lower() == "single" else 2,
    )
    one("hardware", r"\b(lever|access|panic)\b", str.title)
    sims = cosine_similarity(model.transform([text]), basis)[0]
    explicit = [k for k in FINISHES if re.search(r"\b" + k + r"\b", text, re.I)]
    if len(explicit) == 1 and not re.search(
        r"\b(?:no|not|exclude|except)\b", text, re.I
    ):
        data["finish"] = explicit[0]
    elif (
        not explicit
        and max(sims) > 0.22
        and sorted(sims)[-2] < 0.2
        and not re.search(r"\b(?:no|not|exclude|except)\b", text, re.I)
    ):
        data["finish"] = list(FINISHES)[int(sims.argmax())]
    return data


def parse(lines):
    out = []
    for p, x, y, raw, confidence in lines:
        original = raw
        if confidence < 1:
            raw = re.sub(r"^D[Oo][lI](?=\s)", "D01", raw)
            raw = re.sub(r"^(D\d{2,4})(?=[A-Z][a-z])", r"\1 ", raw)
        matches = list(tag.finditer(raw))
        for i, m in enumerate(matches):
            text = raw[
                m.start() : matches[i + 1].start() if i + 1 < len(matches) else None
            ].strip()
            key = re.sub("[-.]", "", m[0].upper()).replace("DO", "D0", 1)
            out.append(
                dict(
                    id=key,
                    page=p,
                    x=x,
                    y=y,
                    raw=(original if raw != original else text)[:600],
                    confidence=confidence,
                    fields=extract(text),
                )
            )
            if len(out) > 120:
                raise ValueError(
                    "Split this file into sets of up to 120 tagged records."
                )
    return out


@lru_cache(maxsize=1)
def reader():
    from rapidocr_onnxruntime import RapidOCR

    return RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1)


def preview(im):
    im.thumbnail((1600, 1400))
    buf = io.BytesIO()
    im.convert("RGB").save(buf, "JPEG", quality=87)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


def scan(im, page):
    im.thumbnail((1900, 1900))
    boxes, _ = reader()(np.asarray(im.convert("RGB")))
    words = [(box[0][1], box[0][0], s, score) for box, s, score in boxes or []]
    return group(words, page, im.width, im.height, 12)


def group(words, page, width, height, tol):
    rows = []
    for w in sorted(words):
        if not rows or w[0] - rows[-1][0][0] > tol:
            rows.append([])
        rows[-1].append(w)
    out = []
    for row in rows:
        line = []
        for w in sorted(row, key=lambda v: v[1]):
            if line and tag.match(w[2]):
                out.append(line)
                line = []
            line.append(w)
        if line:
            out.append(line)
    return [
        (
            page,
            round(r[0][1] / width, 4),
            round(r[0][0] / height, 4),
            " ".join(w[2] for w in r),
            round(min(w[3] for w in r), 3),
        )
        for r in out
    ]


def read(data, ext):
    pages = []
    lines = []
    methods = []
    records = None
    if ext in ("csv", "txt"):
        raw = data.decode("utf-8-sig")
        if len(raw) > 90000:
            raise ValueError("Text limit is 90,000 characters.")
        lines = [(1, None, None, l, 1) for l in raw.splitlines() if l.strip()]
        methods.append("Text")
        if ext == "csv":
            records = csv_rows(raw)
    elif ext == "pdf":
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            if not 1 <= len(pdf.pages) <= 5:
                raise ValueError("Use PDFs with 1 to 5 pages.")
            doc = pdfium.PdfDocument(data)
            for i, p in enumerate(pdf.pages, 1):
                page = doc[i - 1]
                img = page.render(scale=1800 / max(page.get_size())).to_pil().copy()
                words = [(w["top"], w["x0"], w["text"], 1) for w in p.extract_words()]
                if any(tag.search(w[2]) for w in words):
                    lines += group(words, i, p.width, p.height, 3)
                    methods.append("PDF text")
                else:
                    lines += scan(img, i)
                    methods.append("OCR")
                pages.append(preview(img))
            doc.close()
    else:
        with Image.open(io.BytesIO(data)) as im:
            if im.width * im.height > 14000000:
                raise ValueError("Please reduce the image to 14 MP or less.")
            img = ImageOps.exif_transpose(im).convert("RGB")
        lines = scan(img, 1)
        pages.append(preview(img))
        methods.append("OCR")
    return dict(
        records=parse(lines) if records is None else records,
        pages=pages,
        methods=methods,
        hash=hashlib.sha256(data).hexdigest(),
        text="\n".join(l[3] for l in lines)[:12000],
    )


import csv


def csv_rows(raw):
    rows = list(csv.reader(io.StringIO(raw)))
    if not rows:
        return None
    names = [re.sub("[^a-z0-9]", "", s.lower()) for s in rows[0]]

    def lookup(row, *keys):
        return next(
            (
                row[names.index(k)].strip()
                for k in keys
                if k in names and names.index(k) < len(row)
            ),
            "",
        )

    if not lookup(
        names, "id", "doorid", "doortag", "doorref", "doornumber", "tag", "mark"
    ):
        return None
    records = []
    for i, row in enumerate(rows[1:], 2):
        if not any(c.strip() for c in row):
            continue
        value = lambda *keys: lookup(row, *keys)
        key = value("id", "doorid", "doortag", "doorref", "doornumber", "tag", "mark")
        if not tag.fullmatch(key):
            raise ValueError("Check CSV door ID on row " + str(i))
        w = value("width", "widthmm", "w")
        h = value("height", "heightmm", "h")
        fire = value("fire", "firerating", "firelabel")
        qty = value("qty", "quantity", "count")
        pairs = [
            key,
            value("room", "location"),
            w + " x " + h if w and h else value("size", "dimensions"),
            "FD" + fire if fire.isdigit() else fire,
            value("hand", "handing"),
            {"1": "single", "2": "double"}.get(
                value("leaves", "leafcount"), value("leaves", "leafcount")
            ),
            value("finish"),
            value("hardware", "ironmongery"),
            value("description", "notes"),
        ]
        db = value("db", "acoustic", "acousticdb", "acousticrating")
        if db:
            pairs.append(db + " dB" if db.isdigit() else db)
        if qty:
            pairs.append("qty " + qty)
        line = ", ".join(x for x in pairs if x)
        rec = parse([(1, None, None, line, 1)])[0]
        rec["sourceRow"] = i
        rec["original"] = ", ".join(row)[:600]
        records.append(rec)
        if len(records) > 120:
            raise ValueError("Split this file into sets of up to 120 tagged records.")
    return records
