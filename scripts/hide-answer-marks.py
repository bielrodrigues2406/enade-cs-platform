"""Grava uma cópia de renderização sem a marcação de gabarito.

As cópias dos cadernos do POSCOMP 2011–2014 publicadas pela SBC trazem a
alternativa correta de cada questão pintada de vermelho puro (operadores
"1 0 0 rg" e "1 0 0 RG"). Recortar dessas páginas entregaria a resposta ao
estudante. Este script troca só esses operadores por preto ("0 g" e "0 G") nas
páginas e nos formulários (Form XObjects) e grava, ao lado da cópia, um recibo
JSON com a contagem de trocas por página.

A cópia serve somente para renderizar recortes. Texto, páginas e procedência
continuam vindo do PDF original catalogado, que não é alterado. O script
recusa um PDF sem nenhuma marcação vermelha e confere que nenhuma cor vermelha
sobrou na cópia.

Requer pypdf==6.10.0 (ambiente isolado):
  python3 -m venv .local/venv
  .local/venv/bin/pip install --require-hashes -r scripts/requirements-pdf.txt
Uso:
  .local/venv/bin/python -I scripts/hide-answer-marks.py ORIGINAL.pdf SAIDA.pdf
"""

import argparse
import hashlib
import io
import json
import re
import sys
from pathlib import Path

import pypdf
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject, StreamObject

ALGORITHM = "RED_ANSWER_MARKS_TO_BLACK_V1"
MAX_PDF_BYTES = 10 * 1024 * 1024
# Operador de cor isolado: nenhum número, ponto ou letra colado antes ou depois.
FILL = re.compile(rb"(?<![\w.\-])1 0 0 rg(?![\w])")
STROKE = re.compile(rb"(?<![\w.\-])1 0 0 RG(?![\w])")
ANY_RED = re.compile(rb"(?<![\w.\-])1 0 0 (?:rg|RG|sc|SC|scn|SCN)(?![\w])")


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def read_pdf(path):
    path = Path(path)
    if not path.is_file() or path.is_symlink() or path.stat().st_size > MAX_PDF_BYTES:
        raise ValueError("PDF ausente, irregular ou acima de 10 MiB.")
    data = path.read_bytes()
    if not data.startswith(b"%PDF-"):
        raise ValueError("O arquivo de entrada não é PDF.")
    return data


def new_output(path):
    path = Path(path)
    if path.exists() or path.is_symlink():
        raise ValueError("A saída já existe; escolha um caminho novo. Nenhum arquivo foi sobrescrito.")
    return path


def recolor(stream):
    """Troca o vermelho por preto num content stream; devolve (preenchimento, traço)."""
    data = stream.get_data()
    data, fill = FILL.subn(b"0 g", data)
    data, stroke = STROKE.subn(b"0 G", data)
    if fill or stroke:
        stream.set_data(data)
    return fill, stroke


def form_streams(resources, seen):
    """Form XObjects alcançáveis pelos recursos, sem repetir objetos."""
    if resources is None:
        return
    xobjects = resources.get_object().get("/XObject")
    if xobjects is None:
        return
    for ref in xobjects.get_object().values():
        key = getattr(ref, "idnum", None)
        if key in seen:
            continue
        seen.add(key)
        form = ref.get_object()
        if isinstance(form, StreamObject) and form.get("/Subtype") == "/Form":
            yield form
            yield from form_streams(form.get("/Resources"), seen)


def page_streams(writer, page):
    contents = page.get_contents()
    if contents is not None:
        # Um único stream simplifica a troca e mantém a ordem de desenho.
        page[NameObject("/Contents")] = writer._add_object(contents)
        yield page["/Contents"].get_object()


def hide(args):
    output = new_output(args.output)
    receipt_path = new_output(f"{args.output}.json")
    original = read_pdf(args.input)
    writer = PdfWriter(clone_from=PdfReader(io.BytesIO(original)))
    pages, seen = [], set()
    for number, page in enumerate(writer.pages, start=1):
        fill = stroke = 0
        streams = list(page_streams(writer, page)) + list(form_streams(page.get("/Resources"), seen))
        for stream in streams:
            f, s = recolor(stream)
            fill, stroke = fill + f, stroke + s
        for stream in streams:
            if ANY_RED.search(stream.get_data()):
                raise ValueError(f"Página {number}: ainda há cor vermelha depois da troca.")
        if fill or stroke:
            pages.append({"page": number, "fill": fill, "stroke": stroke})
    if not pages:
        sys.exit("Nenhuma marcação vermelha encontrada; cópia não gerada.")
    # Os streams originais ficaram sem referência; não podem seguir no arquivo.
    writer.compress_identical_objects(remove_duplicates=False, remove_unreferenced=True)
    buffer = io.BytesIO()
    writer.write(buffer)
    generated = buffer.getvalue()
    if sha256(read_pdf(args.input)) != sha256(original):
        raise ValueError("O original mudou durante a geração; cópia descartada.")
    receipt = {
        "schemaVersion": 1,
        "algorithm": ALGORITHM,
        "generatorSha256": sha256(Path(__file__).read_bytes()),
        "pypdfVersion": pypdf.__version__,
        "derivedFrom": {"file": Path(args.input).name, "sha256": sha256(original)},
        "output": {"file": output.name, "sha256": sha256(generated)},
        "pages": pages,
        "tool": f"scripts/hide-answer-marks.py com pypdf {pypdf.__version__}",
        "purpose": "Somente recortes; texto, páginas e procedência vêm do PDF original.",
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("xb") as stream:
        stream.write(generated)
    try:
        with receipt_path.open("x") as stream:
            stream.write(json.dumps(receipt, ensure_ascii=False, indent=1) + "\n")
    except Exception:
        output.unlink()
        raise
    total = sum(p["fill"] for p in pages)
    print(f"Cópia de renderização: {args.output} ({total} marcações em {len(pages)} páginas).")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("input")
    parser.add_argument("output")
    args = parser.parse_args()
    try:
        if pypdf.__version__ != "6.10.0":
            raise ValueError("Exige pypdf==6.10.0; use scripts/requirements-pdf.txt.")
        hide(args)
    except (ValueError, OSError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
