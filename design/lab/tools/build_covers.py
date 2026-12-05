"""Gera as capas da estante: a página 1 de cada caderno oficial, em WebP de 600 px.

Uso: python3 design/lab/tools/build_covers.py [--sources .local/sources]

Lê data/study-analysis/inventory.json para saber o PDF (por SHA-256) de cada caderno.
Precisa de pdftoppm (poppler-utils) e convert (ImageMagick). As capas geradas não vão
para o git: são derivadas dos PDFs oficiais, que também ficam fora dele.
"""
import argparse
import json
import pathlib
import subprocess
import tempfile

LAB = pathlib.Path(__file__).resolve().parent.parent
REPO = LAB.parent.parent
OUT = LAB / "site" / "covers"

# Documento do inventário → nome da capa usado em site/js/vitrine.js (OFFICIAL_COVERS).
COVERS = {
    "enade-2005-comum-exam": "enade-2005",
    "enade-2008-comum-exam": "enade-2008",
    "enade-2011-comum-exam": "enade-2011",
    "enade-2014-bacharelado-exam": "enade-2014-bacharelado",
    "enade-2014-licenciatura-exam": "enade-2014-licenciatura",
    "enade-2017-bacharelado-exam": "enade-2017-bacharelado",
    "enade-2017-licenciatura-exam": "enade-2017-licenciatura",
    "enade-2021-bacharelado-exam": "enade-2021-bacharelado",
    "enade-2021-licenciatura-exam": "enade-2021-licenciatura",
    "poscomp-2023-exam": "poscomp-2023",
    "poscomp-2024-exam": "poscomp-2024",
    "poscomp-2025-exam": "poscomp-2025",
    "poscomp-2026-exam": "poscomp-2026",
}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--sources", type=pathlib.Path, default=REPO / ".local" / "sources")
    args = parser.parse_args()
    inventory = json.loads((REPO / "data" / "study-analysis" / "inventory.json").read_text())
    sha_by_document = {e["document"]: e["sha256"] for e in inventory["editions"]}
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for document, name in COVERS.items():
            pdf = args.sources / f"{sha_by_document[document]}.pdf"
            if not pdf.exists():
                print(f"falta {pdf.name} ({document}); capa {name} não gerada")
                continue
            page = pathlib.Path(tmp) / name
            subprocess.run(["pdftoppm", "-f", "1", "-l", "1", "-r", "150", "-png", "-singlefile", str(pdf), str(page)], check=True)
            subprocess.run(["convert", f"{page}.png", "-resize", "600x", "-quality", "80", str(OUT / f"{name}.webp")], check=True)
            print(f"{name}.webp")


if __name__ == "__main__":
    main()
