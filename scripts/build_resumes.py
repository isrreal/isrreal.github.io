#!/usr/bin/env python3
"""Generate one-column ATS-friendly PDF, text and LaTeX variants.

PDFs contain selectable text in standard Helvetica fonts and are rejected if
they exceed two pages. LaTeX and text use the same ordered content. Never edit
generated assets directly.
"""
import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess
import zlib

ROOT = Path(__file__).resolve().parent.parent
PROFILE = json.loads((ROOT / 'data/profile.json').read_text())
VARIANTS = [('ml', 'pt'), ('ds', 'pt'), ('ml', 'en'), ('ds', 'en'), ('applied-ai', 'en')]
ACADEMIC = {
    'pt': {
        'entry': 'Monitor PID · Algoritmos e Complexidade Computacional · UFC',
        'bullet': 'Docência acadêmica em algoritmos; coautor de artigo sobre 2-aproximação para Vertex Cover nos Encontros Universitários da UFC (2023).',
    },
    'en': {
        'entry': 'PID Teaching Assistant · Algorithms and Computational Complexity · UFC',
        'bullet': 'Academic teaching in algorithms; co-authored a Vertex Cover 2-approximation paper for UFC’s 2023 Encontros Universitários.',
    },
}
SYSTEMS_SKILLS = {
    'pt': 'FastAPI, PostgreSQL/pgvector, Docker, ONNX Runtime; Git, GitLab: documentação de problemas, organização e rastreamento de issues; GitHub Actions, pytest, SQL, Pandas, NumPy.',
    'en': 'FastAPI, PostgreSQL/pgvector, Docker, ONNX Runtime; Git, GitLab: problem documentation and issue organization/tracking; GitHub Actions, pytest, SQL, Pandas, NumPy.',
}


def paragraphs(role, lang):
    pt = lang == 'pt'
    title = {'ml': 'Machine Learning Engineer / Applied ML', 'ds': 'Data Scientist',
             'applied-ai': 'Applied AI / Research Engineer'}[role]
    rows = [('name', PROFILE['name']), ('headline', title),
            ('body', 'Fortaleza, CE, Brasil · Remoto' if pt else 'Fortaleza, Brazil · Remote'),
            ('body', ('E-mail: ' if pt else 'Email: ') + PROFILE['email'] +
             (' | Telefone: ' if pt else ' | Phone: ') + PROFILE['phone']),
            ('body', 'LinkedIn: ' + PROFILE['linkedin'] + ' | GitHub: ' + PROFILE['github']),
            ('body', ('Portfólio: ' if pt else 'Portfolio: ') + PROFILE['portfolio'] + ('en/' if not pt else ''))]
    summaries = {
        ('ml', 'pt'): 'Bacharel em Ciência da Computação com experiência em engenharia e P&D de Machine Learning multimodal. Atuação com representation learning, embeddings, busca vetorial, deep learning multitarefa e APIs; colaboração em componentes com LLMs e DSPy e avaliação com métricas e baselines.',
        ('ml', 'en'): 'Computer Science graduate with multimodal Machine Learning engineering and R&D experience. Works with representation learning, embeddings, vector search, multi-task deep learning, and APIs; contributes to LLM and DSPy components and evaluates approaches with metrics and baselines.',
        ('ds', 'pt'): 'Bacharel em Ciência da Computação com experiência em modelagem multimodal, classificação documental e análise experimental. Investigo hipóteses com baselines, métricas e literatura científica; também desenvolvo pipelines de dados com Python, Pandas e PostgreSQL.',
        ('ds', 'en'): 'Computer Science graduate with experience in multimodal modeling, document classification, and experimental analysis. Uses baselines, metrics, and scientific literature to evaluate hypotheses; also builds data pipelines with Python, Pandas, and PostgreSQL.',
        ('applied-ai', 'en'): 'Computer Science graduate contributing to multimodal Machine Learning R&D, representation learning, vector retrieval, multi-task deep learning, and LLM components with DSPy. Implements research ideas and compares approaches with metrics and baselines.'
    }
    rows += [('section', 'Resumo Profissional' if pt else 'Professional Summary'), ('body', summaries[(role, lang)]),
             ('section', 'Experiência Profissional' if pt else 'Professional Experience'),
             ('entry', 'Tieta.ai · P&D em Machine Learning · Remoto' if pt else 'Tieta.ai · Machine Learning R&D · Remote'),
             ('body', 'Pesquisador de P&D · 07/2026–presente' if pt else 'R&D Researcher · Jul 2026–present'),
             ('entry', 'Pesquisador de ML · Bolsista CNPq RHAE (meio período) · 04/2025–06/2026' if pt else 'ML Researcher · CNPq RHAE Fellow (part-time) · Apr 2025–Jun 2026')]
    bullets = PROFILE['tieta']['bullets_' + lang]
    order = [3, 1, 0, 2] if role == 'ds' else ([1, 0, 2, 3] if role == 'applied-ai' else [0, 1, 2, 3])
    rows += [('bullet', bullets[i]) for i in order]
    rows += [('entry', 'Consultoria autônoma · Instituição de ensino · 03/2026–presente' if pt else 'Independent consulting · Educational institution · Mar 2026–present'),
             ('body', 'Desenvolvedor Full Stack e Engenheiro de ML · Face Clock Evoluir' if pt else 'Full Stack Developer and ML Engineer · Face Clock Evoluir'),
             ('body', 'Sistema REP-P em homologação. Versão v1.3.0-rc.3 implantada em ambiente de testes.' if pt else 'REP-P system undergoing homologation. Version v1.3.0-rc.3 deployed to a test environment.')]
    if role == 'ds':
        rows += [('bullet', 'Triagem de atestados médicos: embeddings EfficientNet-B0 + regressão logística; OCR complementa com revisão por regras. F1 0,778, acurácia 0,875 em 64 documentos; amostra pequena limita generalização.' if pt else 'Medical-certificate classification: EfficientNet-B0 embeddings + logistic regression; OCR adds rule-based review. F1 0.778, accuracy 0.875 on 64 documents; small sample limits generalization.')]
        rows += [('bullet', 'MLOps CPU: ONNX Runtime sem CUDA/PyTorch no runtime e Docker multi-stage. Imagem combinada de 8,06 GB para 423 MB (94,8%); ganho isolado do multi-stage: 32,9 MiB (7,4%), runtime fixo.' if pt else 'MLOps for CPU inference: ONNX Runtime without CUDA/PyTorch runtime dependencies and multi-stage Docker. Combined image fell from 8.06 GB to 423 MB (94.8%); isolated multi-stage gain: 32.9 MiB (7.4%), runtime fixed.')]
    else:
        rows += [('bullet', 'Atuei na avaliação de reconhecimento facial 1:N e na integração do fluxo com APIs FastAPI e PostgreSQL/pgvector para servidor CPU-only.' if pt else 'Worked on 1:N facial-recognition evaluation and integrated the inference flow with FastAPI APIs and PostgreSQL/pgvector for a CPU-only server.')]
        rows += [('bullet', 'Triagem de atestados médicos: embeddings EfficientNet-B0 + regressão logística; OCR complementa com revisão por regras. F1 0,778, acurácia 0,875 em 64 documentos; amostra pequena limita generalização.' if pt else 'Medical-certificate classification: EfficientNet-B0 embeddings + logistic regression; OCR adds rule-based review. F1 0.778, accuracy 0.875 on 64 documents; small sample limits generalization.')]
    rows += [('bullet', 'Modelei a revisão de atestados com máquina de estados finitos: transições explícitas tornam os caminhos de classificação e revisão testáveis e auditáveis; regras if/else ficam como condições das transições, sem codificar o ciclo em ramificações aninhadas.' if pt else 'Modeled certificate review as a finite-state machine: explicit transitions make classification and review paths testable and auditable; if/else rules act as transition guards instead of encoding the workflow in nested branches.')]
    rows += [('bullet', 'Benchmark público: aceitação de desconhecidos de 45,4% em 0,363 para 0,2% em 0,50. Não mede falsas rejeições; calibração com a população institucional segue pendente.' if pt else 'Public benchmark: unknown-person acceptance was 45.4% at 0.363 and 0.2% at 0.50. It does not measure false rejections; calibration with the institution’s population remains pending.')]
    if role != 'ds':
        rows += [('bullet', 'Busca exata pgvector mantida: custo irrelevante no fluxo medido; HNSW economizou 0,036 ms/1.000 vetores, mas perdeu 8,5% de recall@1.' if pt else 'Retained exact pgvector search: negligible cost in the measured flow; HNSW saved 0.036 ms per 1,000 vectors but lost 8.5% recall@1.')]
        rows += [('bullet', 'MLOps CPU: removi CUDA/PyTorch do runtime, exportei para ONNX Runtime e usei Docker multi-stage. Imagem de 8,06 GB para 423 MB (94,8%); multi-stage isolado: 32,9 MiB (7,4%), runtime fixo.' if pt else 'MLOps for CPU inference: removed CUDA/PyTorch from runtime, exported to ONNX Runtime, and used multi-stage Docker. Image fell from 8.06 GB to 423 MB (94.8%); multi-stage alone: 32.9 MiB (7.4%), runtime fixed.')]
        rows += [('bullet', 'Paridade PyTorch/ONNX em 44 imagens: mesmo pré-processamento, diferença máx. 9,4e-05 e zero decisões alteradas; resultado restrito ao conjunto.' if pt else 'PyTorch/ONNX parity on 44 images: identical preprocessing, max difference 9.4e-05, and zero changed decisions; result limited to this set.')]
    rows += [('section', 'Experiência Acadêmica, Pesquisa e Projetos' if pt else 'Academic Experience & Projects'),
             ('entry', ACADEMIC[lang]['entry']),
             ('bullet', ACADEMIC[lang]['bullet']),
             ('entry', 'Dominação Romana Tripla em Grafos · TCC · 2024–2025' if pt else 'Triple Roman Domination in Graphs · Undergraduate thesis · 2024–2025'),
             ('bullet', 'Identifiquei contraexemplo de uma formulação PLI publicada e implementei formulação corrigida, GA e ACO (C++, Python/Pyomo). Avaliei 362 grafos; uma execução por instância limita as conclusões.' if pt else 'Identified a counterexample to a published ILP formulation; implemented a corrected model, GA, and ACO (C++, Python/Pyomo). Evaluated 362 graphs; one run per instance limits conclusions.')]
    if role == 'ds':
        rows += [('entry', 'Auxílio Emergencial · Em desenvolvimento' if pt else 'Brazilian Emergency Aid · In development'),
                 ('bullet', 'Implementei ingestão em blocos com Pandas e PostgreSQL COPY. Profiling em recortes de até 5 milhões de linhas mostrou memória crescente; a correção por staging ainda não foi validada.' if pt else 'Implemented chunked Pandas and PostgreSQL COPY ingestion. Profiling on subsets up to 5 million rows exposed growing memory use; the staging-based fix remains unvalidated.')]
    rows += [('section', 'Competências Técnicas' if pt else 'Technical Skills')]
    skill_labels = {
        'ml': 'Aprendizado de Máquina' if pt else 'Machine Learning',
        'systems': 'MLOps, Software e Dados' if pt else 'MLOps, Software and Data',
        'evaluation': 'Avaliação e Otimização' if pt else 'Evaluation and Optimization',
    }
    for key in ('ml', 'systems', 'evaluation'):
        value = SYSTEMS_SKILLS[lang] if key == 'systems' else PROFILE['skills'][key][lang]
        rows.append(('body', skill_labels[key] + ': ' + value))
    rows += [('section', 'Formação Acadêmica' if pt else 'Education'),
             ('entry', 'Bacharelado em Ciência da Computação · Universidade Federal do Ceará (UFC), Quixadá' if pt else 'B.Sc. in Computer Science · Federal University of Ceará (UFC), Quixadá, Brazil'),
             ('body', '2021–19/08/2026 · TCC defendido em 02/2025.' if pt else '2021–19 Aug 2026 · Thesis defended in Feb 2025.'),
             ('body', 'Idiomas: Português nativo; inglês com boa comunicação e leitura técnica fluente.' if pt else 'Languages: Native Portuguese; English with good communication and fluent technical reading.')]
    return rows


def tex_escape(text):
    return ''.join({'\\': r'\textbackslash{}', '&': r'\&', '%': r'\%', '$': r'\$',
                    '#': r'\#', '_': r'\_', '{': r'\{', '}': r'\}'}.get(c, c) for c in text)


def pdf_page_count(path):
    pdfinfo = shutil.which('pdfinfo')
    if not pdfinfo:
        raise RuntimeError('pdfinfo is required to enforce the two-page PDF limit')
    result = subprocess.run([pdfinfo, str(path)], check=True, text=True, capture_output=True)
    match = re.search(r'^Pages:\s+(\d+)', result.stdout, re.MULTILINE)
    if not match:
        raise RuntimeError(f'Could not read PDF page count for {path}')
    return int(match.group(1))


def pdf_literal(text):
    try:
        raw = text.encode('cp1252')
    except UnicodeEncodeError as exc:
        raise ValueError(f'PDF text contains a character unsupported by WinAnsi: {text}') from exc
    escaped = []
    for byte in raw:
        if byte in (ord('('), ord(')'), ord('\\')):
            escaped.append('\\' + chr(byte))
        elif 32 <= byte <= 126:
            escaped.append(chr(byte))
        else:
            escaped.append(f'\\{byte:03o}')
    return '(' + ''.join(escaped) + ')'


def estimated_width(text, size):
    width = 0.0
    for char in text:
        if char in 'ilI.,:;!|\'`':
            factor = 0.28
        elif char in 'mwMW@%&':
            factor = 0.82
        elif char.isspace():
            factor = 0.30
        elif char.isupper():
            factor = 0.62
        elif char.isdigit():
            factor = 0.55
        else:
            factor = 0.51
        width += factor * size
    return width


def wrap_line(text, size, width):
    words = text.split()
    if not words:
        return ['']
    lines, current = [], words[0]
    for word in words[1:]:
        candidate = current + ' ' + word
        if estimated_width(candidate, size) <= width:
            current = candidate
        else:
            lines.append(current)
            current = word
    lines.append(current)
    return lines


def make_pdf(rows, title, author):
    page_width, page_height = 595.28, 841.89
    left, right = 42.0, 42.0
    top, bottom = 34.0, 30.0
    usable = page_width - left - right
    pages, current = [[]], []
    y = page_height - top

    def new_page():
        nonlocal current, y
        pages[-1] = current
        current = []
        pages.append(current)
        y = page_height - top

    def add_text(text, font, size, leading, indent=0):
        nonlocal y
        lines = wrap_line(text, size, usable - indent)
        needed = len(lines) * leading
        if y - needed < bottom:
            new_page()
        for index, line in enumerate(lines):
            x = left + (indent if index else 0)
            current.append((font, size, x, y, line))
            y -= leading
        return y

    for index, (kind, text) in enumerate(rows):
        if kind == 'name':
            add_text(text, 'F2', 18, 21)
        elif kind == 'headline':
            y -= 1
            add_text(text, 'F2', 11.5, 15)
            y -= 3
        elif kind == 'section':
            next_kind, next_text = rows[index + 1] if index + 1 < len(rows) else ('body', '')
            next_indent = 11 if next_kind == 'bullet' else 0
            if next_kind == 'bullet':
                next_text = '- ' + next_text
            next_size, next_leading = (10, 12) if next_kind == 'entry' else (9.7, 11.7)
            next_height = len(wrap_line(next_text, next_size, usable - next_indent)) * next_leading
            if y - (4 + 13 + 2 + next_height + 2) < bottom:
                new_page()
            y -= 4
            add_text(text, 'F2', 10.5, 13)
            y -= 2
        elif kind == 'entry':
            add_text(text, 'F2', 10, 12)
            y -= 1
        elif kind == 'bullet':
            text = '- ' + text
            add_text(text, 'F1', 9.7, 11.7, indent=11)
            y -= 1
        else:
            add_text(text, 'F1', 9.7, 11.7)
            y -= 1
    pages[-1] = current
    pages = [page for page in pages if page]
    if not pages or len(pages) > 2:
        raise RuntimeError(f'CV layout needs {len(pages)} pages; maximum is two')

    objects = [
        b'<< /Type /Catalog /Pages 2 0 R >>',
        None,
        b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
        b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    ]
    page_ids = [6 + 2 * i for i in range(len(pages))]
    objects[1] = f'<< /Type /Pages /Kids [{" ".join(f"{pid} 0 R" for pid in page_ids)}] /Count {len(pages)} >>'.encode('ascii')

    for index, page in enumerate(pages):
        commands = []
        for font, size, x, y_pos, line in page:
            commands.append(f'BT /{font} {size:.1f} Tf 1 0 0 1 {x:.2f} {y_pos:.2f} Tm {pdf_literal(line)} Tj ET')
        stream = zlib.compress(('\n'.join(commands) + '\n').encode('ascii'))
        content_id = 5 + 2 * index
        page_id = 6 + 2 * index
        objects.append(f'<< /Length {len(stream)} /Filter /FlateDecode >>\nstream\n'.encode('ascii') + stream + b'endstream')
        objects.append(
            f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {page_width:.2f} {page_height:.2f}] '
            f'/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents {content_id} 0 R >>'
        .encode('ascii'))
    objects.append(f'<< /Type /Info /Title {pdf_literal(title)} /Author {pdf_literal(author)} /Creator (build_resumes.py) >>'.encode('ascii'))
    info_id = len(objects)

    output = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
    offsets = [0]
    for object_id, value in enumerate(objects, start=1):
        offsets.append(len(output))
        output.extend(f'{object_id} 0 obj\n'.encode('ascii'))
        output.extend(value)
        output.extend(b'\nendobj\n')
    xref_offset = len(output)
    output.extend(f'xref\n0 {len(objects) + 1}\n'.encode('ascii'))
    output.extend(b'0000000000 65535 f \n')
    for offset in offsets[1:]:
        output.extend(f'{offset:010d} 00000 n \n'.encode('ascii'))
    output.extend(
        f'trailer\n<< /Size {len(objects) + 1} /Root 1 0 R /Info {info_id} 0 R >>\n'
        f'startxref\n{xref_offset}\n%%EOF\n'.encode('ascii')
    )
    return bytes(output)


def build_pdf(rows, lang, destination):
    title = PROFILE['name'] + ' — ' + rows[1][1]
    temporary = destination.with_name(destination.name + '.tmp')
    temporary.write_bytes(make_pdf(rows, title, PROFILE['name']))
    try:
        pages = pdf_page_count(temporary)
        if pages > 2:
            raise RuntimeError(f'{destination.name} is {pages} pages; the limit is two')
        temporary.replace(destination)
        return pages
    finally:
        temporary.unlink(missing_ok=True)


def build(role, lang, pdf=True):
    rows = paragraphs(role, lang)
    stem = ROOT / f'assets/israel-cv-{role}-{lang}'
    stem.with_suffix('.txt').write_text('\n'.join(('- ' if k == 'bullet' else '') + t for k, t in rows) + '\n')
    tex = [r'\documentclass[a4paper,10pt]{article}', r'\usepackage[margin=1.2cm]{geometry}',
           r'\usepackage[T1]{fontenc}', r'\usepackage[utf8]{inputenc}', r'\usepackage{lmodern}',
           r'\usepackage[hidelinks]{hyperref}', r'\pagestyle{empty}', r'\setlength{\parindent}{0pt}',
           r'\setlength{\parskip}{2pt}', r'\begin{document}']
    for kind, text in rows:
        value = tex_escape(text)
        if kind == 'section': value = r'\vspace{5pt}\textbf{' + value + '}'
        elif kind in ('name', 'headline', 'entry'): value = r'\textbf{' + value + '}'
        elif kind == 'bullet': value = r'\hangindent=1em\textbullet\ ' + value
        tex.append(value + r'\par')
    stem.with_suffix('.tex').write_text('\n'.join(tex + [r'\end{document}', '']))
    if not pdf:
        return None
    return build_pdf(rows, lang, stem.with_suffix('.pdf'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--text-only', action='store_true')
    args = parser.parse_args()
    page_counts = {}
    for role, lang in VARIANTS:
        page_counts[(role, lang)] = build(role, lang, not args.text_only)
    for lang, old in [('pt', 'portugues'), ('en', 'english')]:
        for suffix in ('.tex', '.txt', '.pdf'):
            if suffix == '.pdf' and args.text_only: continue
            source = ROOT / f'assets/israel-cv-ml-{lang}{suffix}'
            target = ROOT / f'assets/israel-cv-{old}{suffix}'
            if lang == 'pt' and suffix == '.pdf': target = ROOT / 'assets/israel_cv_pt.pdf'
            shutil.copyfile(source, target)
        if not args.text_only:
            shutil.copyfile(ROOT / 'assets/israel-cv-ml-en.pdf', ROOT / 'assets/israel_cv_en.pdf')
    if args.text_only:
        print(f'Generated {len(VARIANTS)} résumé variants and compatibility aliases (text/LaTeX only)')
    else:
        print(f'Generated {len(VARIANTS)} résumé variants and compatibility aliases; PDF pages: {page_counts}')


if __name__ == '__main__':
    main()
