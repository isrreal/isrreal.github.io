#!/usr/bin/env python3
"""Check source-backed portfolio facts, bilingual numbers, metadata and local links.

facts.yaml is JSON-compatible YAML so this checker needs only the standard library.
"""

import collections
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://israelsouza.speculummaius.com.br"
HISTORICAL = {"entrega", "progressao", "multi-stage"}
NUMBER = re.compile(r"(?<![\w])\d+(?:[.,]\d+)*")
BANNED = re.compile(r"InsightFace|512\s+(?:dimensões|dimensions)|CUDA", re.I)
HISTORICAL_CONTEXT = re.compile(
    r"hist[oó]ric|historical|remov\w*|eliminat\w*|migrat\w*", re.I
)


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.pairs = []
        self.ids = set()
        self.links = []
        self.meta = {}
        self.legacy = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        marker = attrs.get("id", "")
        if marker:
            self.ids.add(marker)
        old = self.stack[-1]["historical"] if self.stack else False
        en = attrs.get("data-en", "")
        historical = old or marker in HISTORICAL
        if en and BANNED.search(en) and not (historical or HISTORICAL_CONTEXT.search(en)):
            self.legacy.append(en[:100])
        self.stack.append({"tag": tag, "en": en, "pt": [], "historical": historical})
        for key in ("href", "src"):
            if attrs.get(key):
                self.links.append(attrs[key])
        if tag == "meta":
            self.meta[attrs.get("property") or attrs.get("name")] = attrs.get("content", "")
        if tag == "link" and attrs.get("rel") == "canonical":
            self.meta["canonical"] = attrs.get("href", "")
        if tag in {"meta", "link", "img", "br", "hr", "input", "source"}:
            self.stack.pop()

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in {"meta", "link", "img", "br", "hr", "input", "source"}:
            self.handle_endtag(tag)

    def handle_data(self, data):
        if self.stack:
            for node in self.stack:
                if node["en"]:
                    node["pt"].append(data)
            if BANNED.search(data):
                node = self.stack[-1]
                context = data + " " + node["en"]
                if not (node["historical"] or HISTORICAL_CONTEXT.search(context)):
                    self.legacy.append(data.strip()[:100])

    def handle_endtag(self, tag):
        while self.stack:
            node = self.stack.pop()
            if node["en"]:
                self.pairs.append((" ".join(node["pt"]), node["en"]))
            if node["tag"] == tag:
                break


def numbers(value):
    return collections.Counter(token.replace(",", ".") for token in NUMBER.findall(value))


def local_target(page_path, value):
    parsed = urlsplit(value)
    if parsed.scheme or parsed.netloc:
        if parsed.scheme != "https" or parsed.netloc != urlsplit(BASE).netloc:
            return None
        path = ROOT / unquote(parsed.path.lstrip("/"))
    else:
        path = ROOT / unquote(parsed.path.lstrip("/")) if parsed.path.startswith("/") else page_path.parent / unquote(parsed.path)
    if not parsed.path:
        path = page_path
    if path.is_dir():
        path /= "index.html"
    return path.resolve(), unquote(parsed.fragment)


def visible_text(markup):
    return " ".join(re.sub(r"<[^>]+>", " ", markup).split())


def check_face_clock(facts, failures):
    # The résumé snapshot is pinned separately until its copy is approved.
    for name in ("portugues", "english"):
        path = ROOT / f"assets/israel-cv-{name}.tex"
        if facts["resume_version"] not in path.read_text(encoding="utf-8"):
            failures.append(f"{path}: version differs")

    triage = facts["triage"]
    load = facts["load"]
    split = "/".join(map(str, facts["split_train_validation_test"]))
    date = "/".join(reversed(facts["test_date"].split("-")))
    for lang, root in (("pt", ROOT), ("en", ROOT / "en")):
        face = root / "projetos/face-clock-evoluir"
        home = (root / "index.html").read_text(encoding="utf-8")
        match = re.search(r'<article [^>]*project-spotlight[^>]*>(.*?)</article>', home, re.S)
        card = visible_text(match[1]) if match else ""
        case = visible_text((face / "index.html").read_text(encoding="utf-8"))
        tech = visible_text((face / "tecnico.html").read_text(encoding="utf-8"))

        def localized(number):
            return str(number).replace(".", ",") if lang == "pt" else str(number)

        for page, content in (("card", card), ("case", case), ("technical", tech)):
            if not all(value in content for value in (str(load["people"]), localized(load["two_core_seconds"][1]))):
                failures.append(f"{lang} {page}: simultaneous clock-in result missing")
        for content in (case, tech):
            if not all(word.lower() in content.lower() for word in facts[f"status_{lang}"].split()):
                failures.append(f"{lang}: REP-P homologation status missing")
        if sum(bool(re.search(r"\w", word)) for word in card.split()) > 45:
            failures.append(f"{lang}: Face Clock card exceeds 45 words")
        if localized(facts["hybrid_f1"]) in visible_text(home) + case:
            failures.append(f"{lang}: historical F1 outside technical page")

        total = format(facts["test_count"], ",")
        positive = facts["test_positive_negative"][0]
        required = [
            total.replace(",", ".") if lang == "pt" else total, date,
            facts["version"], facts["current_model"], str(facts["embedding_dimensions"]),
            localized(triage["precision"]) + "%", localized(triage["ocr_experiment_precision"]) + "%",
            str(triage["documents"]), localized(facts["hybrid_f1"]), localized(facts["hybrid_accuracy"]),
            split, f"{facts['hybrid_tp_fp'][0]}/{positive}",
            f"{triage['found']} {'de' if lang == 'pt' else 'of'} {triage['positive']}",
        ]
        for value in required:
            if value not in tech:
                failures.append(f"{lang}: technical evidence missing: {value}")


def main():
    facts = json.loads((ROOT / "data/facts.yaml").read_text(encoding="utf-8"))
    failures = []
    pages = {}
    for path in sorted(ROOT.rglob("*.html")):
        if ".git" in path.parts:
            continue
        parser = Page()
        parser.feed(path.read_text(encoding="utf-8"))
        pages[path] = parser
        route = "/" if path == ROOT / "index.html" else "/" + str(path.relative_to(ROOT))
        if route.endswith("/index.html"):
            route = route[:-10]
        expected = BASE + route
        for key in ("canonical", "og:url"):
            if parser.meta.get(key) != expected:
                failures.append(f"{path}: {key} expected {expected}")
        image = parser.meta.get("twitter:image", "")
        if not image.startswith(BASE + "/") or not (ROOT / image[len(BASE) + 1:]).is_file():
            failures.append(f"{path}: invalid twitter:image")
        for pt, en in parser.pairs:
            if numbers(pt) != numbers(en):
                failures.append(f"{path}: PT/EN numbers differ: {pt[:55]!r} / {en[:55]!r}")
        for value in parser.legacy:
            failures.append(f"{path}: unlabelled historical technology: {value!r}")
        for link in parser.links:
            target = local_target(path, link)
            if target and not target[0].is_file():
                failures.append(f"{path}: missing local link {link}")
    for path, parser in pages.items():
        for link in parser.links:
            target = local_target(path, link)
            if target and target[1] and target[0] in pages and target[1] not in pages[target[0]].ids:
                failures.append(f"{path}: missing fragment {link}")
    check_face_clock(facts, failures)
    # Validate selector + translation together, independent of generated JS layout.
    translations = json.loads((ROOT / 'data/translations.json').read_text())
    for page_name, values in translations.items():
        for selector, text in values['content']:
            labelled = HISTORICAL_CONTEXT.search(text)
            historical = any(f"#{x}" in selector for x in HISTORICAL) or '#tabela-progressao' in selector
            if BANNED.search(text) and not (labelled or historical):
                failures.append(f"{page_name}: unlabelled historical translation at {selector}")
    if failures:
        print("\n".join(failures))
        raise SystemExit(1)
    print(f"OK: {len(pages)} pages; metadata, bilingual numbers, historical labels and links")


if __name__ == "__main__":
    main()
