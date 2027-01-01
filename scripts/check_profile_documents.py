"""Compare the content and link destinations of the four profile PDFs to HTML.

Run with Python 3, lxml and Poppler (pdftotext, pdftohtml). No network access.
This content check does not assess reading order or PDF/UA conformance.
"""
from pathlib import Path
import re
import subprocess
import sys
import unicodedata
from urllib.parse import urljoin

from lxml import etree, html

ROOT = Path(__file__).resolve().parents[1]
PAGES = ("cv.html", "en/cv.html", "biographie.html", "en/biography.html")


def normalized(text):
    # Ignore line wrapping, typographical quotes and list markers.
    return "".join(c for c in unicodedata.normalize("NFKC", text).casefold() if c.isalnum())


def compare(root, page):
    url = urljoin("https://anisrojbi.fr/", page)
    source = html.fromstring((root / page).read_text(encoding="utf-8"))
    body, = source.find_class("document-prose")
    download, = body.xpath('.//a[substring(@href, string-length(@href) - 3) = ".pdf"]')
    pdf = (root / page).parent.joinpath(download.get("href")).resolve()
    if pdf.parent != (root / "assets/docs").resolve():
        raise ValueError(f"{page}: unexpected PDF location")
    download.drop_tree()
    targets = {urljoin(url, a.get("href")) for a in body.xpath(".//a[@href]")}
    targets.update((url, urljoin(url, "contact.html")))

    text = subprocess.check_output(
        ["pdftotext", "-layout", "-enc", "UTF-8", str(pdf), "-"], encoding="utf-8")
    # The exporter adds a title, running footers, and links back to the site.
    text = re.sub(r"(?m)^ *Anis Rojbi · [^\n]+ · \d{4}-\d\d-\d\d · \d+ / \d+ *$", "", text)
    text = re.sub(r"\s*(?:Version en ligne|Online version) · Contact\s*\Z", "", text)
    contents = text.partition("\n")[2]
    xml = subprocess.check_output(["pdftohtml", "-xml", "-stdout", "-i", str(pdf)])
    pdf_targets = set(etree.fromstring(xml).xpath("//a/@href"))
    issues = []
    if not contents.strip() or normalized(body.text_content()) != normalized(contents):
        issues.append("body text differs from the HTML source")
    for href in sorted(targets - pdf_targets):
        issues.append(f"missing link to {href}")
    for href in sorted(pdf_targets - targets):
        issues.append(f"unexpected link to {href}")
    return pdf.name, len(targets), issues


def main():
    failed = False
    for page in PAGES:
        name, links, issues = compare(ROOT, page)
        if issues:
            failed = True
            for issue in issues:
                print(f"{page} / {name}: {issue}", file=sys.stderr)
        else:
            print(f"{page} / {name}: text and {links} distinct destinations match")
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
