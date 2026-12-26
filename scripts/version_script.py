#!/usr/bin/env python3
"""Versiona o JavaScript e os PDFs dos currículos para invalidar caches antigos."""

import argparse
import hashlib
from pathlib import Path
import re


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Verifica sem alterar arquivos')
    args = parser.parse_args()
    root = Path(__file__).resolve().parent.parent
    version = hashlib.sha256((root / 'script.js').read_bytes()).hexdigest()[:12]
    styles_version = hashlib.sha256((root / 'styles.css').read_bytes()).hexdigest()[:12]
    resume_urls = {}
    for language, code in [('portugues', 'pt'), ('english', 'en')]:
        path = f'assets/israel-cv-ds-{code}.pdf'
        pdf = (root / path).read_bytes()
        resume_urls[code] = f'{path}?v={hashlib.sha256(pdf).hexdigest()[:12]}'
    pages = [root / 'index.html', root / '404.html', *sorted((root / 'projetos').rglob('*.html')), *sorted((root / 'en').rglob('*.html'))]
    pattern = re.compile(r'(src="(?:(?:\.\./)+|/)?script\.js)(?:\?v=[a-f0-9]+)?(")')
    styles_pattern = re.compile(r'(href="[^"]*styles\.css)(?:\?v=[a-f0-9]+)?(")')
    outdated = []
    for page in pages:
        content = page.read_text()
        updated, count = pattern.subn(lambda m: f'{m[1]}?v={version}{m[2]}', content)
        if count != 1:
            raise SystemExit(f'{page.relative_to(root)}: esperado um carregamento de script.js')
        updated, styles_count = styles_pattern.subn(
            lambda m: f'{m[1]}?v={styles_version}{m[2]}', updated
        )
        if styles_count != 1:
            raise SystemExit(f'{page.relative_to(root)}: esperado um carregamento de styles.css')
        if page == root / 'index.html':
            for code, url in resume_urls.items():
                attribute = f'data-resume-pdf-{code}'
                updated = re.sub(rf'\s{attribute}="[^"]*"', '', updated)
                updated = updated.replace('data-page="home"', f'data-page="home" {attribute}="/{url}"', 1)
            updated = re.sub(r'href="assets/(?:israel_cv_pt|israel-cv-portugues)\.pdf(?:\?v=[a-f0-9]+)?"',
                             lambda _: f'href="{resume_urls["pt"]}"', updated)
        if page == root / 'en/index.html':
            for code, url in resume_urls.items():
                attribute = f'data-resume-pdf-{code}'
                updated = re.sub(rf'{attribute}="[^"]*"', f'{attribute}="/{url}"', updated)
        # Version every résumé variant, including the generated English pages.
        def version_pdf(match):
            path = root / match[1].lstrip('/')
            digest = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
            return f'href="{match[1]}?v={digest}"'
        updated = re.sub(r'href="(/?assets/israel[^"?]+\.pdf)(?:\?v=[a-f0-9]+)?"', version_pdf, updated)
        if updated != content:
            outdated.append(str(page.relative_to(root)))
            if not args.check:
                page.write_text(updated)
    if args.check and outdated:
        raise SystemExit('Versão desatualizada: ' + ', '.join(outdated) + '\nExecute python3 scripts/version_script.py')
    print(f'JavaScript {version}: {len(pages)} páginas verificadas' if args.check else f'JavaScript {version}: {len(outdated)} páginas atualizadas')


if __name__ == '__main__':
    main()
