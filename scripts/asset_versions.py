"""Keep a single content-based URL per local CSS/JS asset, across languages."""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSET = re.compile(r'((?:href|src)="(?:\.\./|/)?(assets/(?:css|js)/[\w.-]+\.(?:css|js)))(?:\?v=[\w.-]+)?(")')


def versions():
    return {f.relative_to(ROOT).as_posix(): hashlib.sha256(f.read_bytes()).hexdigest()[:12]
            for group in ('css/*.css', 'js/*.js') for f in (ROOT / 'assets').glob(group)}


def versioned(text, fingerprints):
    def replace(match):
        path, asset, end = match.groups()
        if asset not in fingerprints:  # qa.py reports missing resources separately
            return match.group()
        return f'{path}?v={fingerprints[asset]}{end}'
    return ASSET.sub(replace, text)


if __name__ == '__main__':
    hashes = versions()
    for page in [*ROOT.glob('*.html'), *ROOT.glob('en/*.html')]:
        original = page.read_text(encoding='utf-8')
        updated = versioned(original, hashes)
        if updated != original:
            page.write_text(updated, encoding='utf-8')
            print(page.relative_to(ROOT))
