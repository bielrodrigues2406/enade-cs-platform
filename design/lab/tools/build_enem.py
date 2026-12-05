"""Gera os dados e as capas do ENEM para o laboratório, a partir da listagem oficial do Inep.

Uso:
  python3 -I design/lab/tools/build_enem.py --cafile <autoridades.pem> [--site design/lab/site]

Lê a página "Provas e Gabaritos" do ENEM no portal do Inep, ano a ano, e escolhe os cadernos
de referência da aplicação regular: caderno 1 (azul) no 1º dia e caderno 7 (azul) no 2º dia,
de 2009 em diante; a prova única de 1998 a 2008; e os quatro primeiros cadernos do 1º dia do
ano do exemplo das cores. Baixa cada PDF, tira a página 1 como capa, lê nela as áreas de
conhecimento do caderno (a divisão por dia mudou ao longo dos anos) e apaga o PDF. Nos dois
cadernos do exemplo, recorta também o começo da questão.

Saídas, fora do git: site/data/enem.js e site/covers/enem-*.webp.

`--cafile` precisa conter o intermediário "RNP ICPEdu GR46 OV TLS CA 2025", que
download.inep.gov.br não envia (ADR-020). A verificação do certificado nunca é desligada.
"""
import argparse
import datetime
import html
import json
import pathlib
import re
import shutil
import ssl
import subprocess
import tempfile
import urllib.request

LISTING = "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos"
# Só endereços de PDF do Inep, com caracteres que não precisam de escape em HTML.
PDF_URL = re.compile(r"https://download\.inep\.gov\.br/[A-Za-z0-9_./%-]+\.pdf")
FIRST_YEAR, SPLIT_YEAR = 1998, 2009
REFERENCE = {1: 1, 2: 7}  # dia → caderno de referência (os dois azuis)
COLOR_DEMO = (1, 2, 3, 4)  # cadernos do 1º dia mostrados na seção das cores
# Exemplo da seção das cores, conferido em 05/12/2026 nos microdados de 2025 (ITENS_PROVA_2025:
# provas 1447, azul, e 1448, amarela, de Ciências Humanas, reconhecidas por baterem item a item
# com o gabarito oficial de cada caderno) e no texto dos dois PDFs: a questão 70 do caderno 1
# (azul) é a questão 85 do caderno 2 (amarelo). Das 85 questões fora da língua estrangeira
# (6 a 90), nenhuma tem o mesmo número nos dois cadernos. `opening` é a primeira frase da
# questão, o texto alternativo dos recortes; o recorte só é gerado se o PDF começar por ela.
COLOR_EXAMPLE = {"year": 2025, "day": 1, "questions": {1: 70, 2: 85}, "compared": 85, "renumbered": 85,
                 "opening": "Nos Estados Unidos, um hotel perto de um parque foi engolido por uma enorme cratera."}
# Recorte do começo de uma questão, em pontos: a largura da coluna e o título com seis linhas,
# a partir de um pouco acima e à esquerda do título (sem a faixa de microtexto da página).
SNIPPET_PT, SNIPPET_MARGIN, SNIPPET_DPI = (260, 86), (6, 3), 200
WORD = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="[\d.]+" yMax="[\d.]+">([^<]*)</word>')
SPECIAL = re.compile(r"ampliad|ledor|libras|braile|digital|reaplica|ppl|adaptad|nvda|leitor", re.I)
HEADING = re.compile(r"Caderno\s*(\d+)\s*[-–]\s*([A-Za-zÀ-ú]+)", re.I)
DAY = re.compile(r"(\d)º\s*Dia|Dia\s*(\d)", re.I)
TOKEN = re.compile(r'<a[^>]+href="([^"]+\.pdf)"[^>]*>(.*?)</a>|<(?:h[2-6]|strong|p|span)[^>]*>(.*?)</(?:h[2-6]|strong|p|span)>', re.S | re.I)
MAX_PDF_BYTES = 80 * 1024 * 1024
# Áreas como aparecem impressas na capa ("PROVA DE CIÊNCIAS HUMANAS E SUAS TECNOLOGIAS").
AREAS = {"LINGUAGENS": "Linguagens", "HUMANAS": "Ciências Humanas", "NATUREZA": "Ciências da Natureza",
         "MATEMÁTICA": "Matemática", "REDAÇÃO": "Redação"}
# Títulos de seção no miolo do caderno, para capas sem texto das áreas (2020, 1º dia).
SECTION = re.compile(r"(LINGUAGENS, CÓDIGOS E SUAS TECNOLOGIAS|CIÊNCIAS HUMANAS E SUAS TECNOLOGIAS|"
                     r"CIÊNCIAS DA NATUREZA E SUAS TECNOLOGIAS|MATEMÁTICA E SUAS TECNOLOGIAS|PROPOSTA DE REDAÇÃO)")


def text_of(fragment: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", fragment))).strip()


def fetch(url: str, context: ssl.SSLContext) -> bytes:
    with urllib.request.urlopen(url, context=context, timeout=120) as response:
        return response.read(MAX_PDF_BYTES + 1)


def regular_cadernos(page: str) -> dict:
    """{(dia, caderno): {cor, prova, gabarito}} da aplicação regular, na ordem da página."""
    found, current = {}, None
    for href, link_text, block in TOKEN.findall(page[page.find("documentFirstHeading"):]):
        if not href:
            label = text_of(block)
            match = HEADING.search(label) if len(label) < 140 else None
            if match:
                day = DAY.search(label)
                key = (int(day.group(1) or day.group(2)) if day else 0, int(match.group(1)))
                current = None if SPECIAL.search(label) or key in found else key
                if current:
                    found[key] = {"color": match.group(2).capitalize(), "prova": None, "gabarito": None}
            continue
        if current is None or not PDF_URL.fullmatch(href):
            continue
        kind = "gabarito" if text_of(link_text).lower().startswith("gabarito") else "prova"
        if text_of(link_text).lower() in ("prova", "gabarito") and found[current][kind] is None:
            found[current][kind] = href
    return found


def single_prova(page: str) -> str | None:
    """A prova única de 1998 a 2008: o primeiro PDF oficial da página do ano."""
    for href, _link, _block in TOKEN.findall(page[page.find("documentFirstHeading"):]):
        if PDF_URL.fullmatch(href):
            return href
    return None


def run(command: list) -> str:
    return subprocess.run([str(part) for part in command], check=True, capture_output=True, text=True).stdout


def render_cover(pdf: pathlib.Path, out: pathlib.Path) -> None:
    """Página 1 na caixa de corte (sem marcas de impressão), 600 px de largura, WebP."""
    with tempfile.TemporaryDirectory() as tmp:
        png = pathlib.Path(tmp) / "cover"
        run(["pdftoppm", "-f", "1", "-l", "1", "-cropbox", "-r", "150", "-singlefile", "-png", pdf, png])
        run(["convert", f"{png}.png", "-resize", "600x", "-quality", "80", out])


def crop_offset(pdf: pathlib.Path, page: int) -> tuple[float, float]:
    """Distância da área de corte à borda da página, à esquerda e no alto, em pontos.

    `pdftotext -bbox` mede a partir da página inteira (MediaBox); `pdftoppm -cropbox`
    desenha a partir da área de corte. O recorte desconta a diferença.
    """
    boxes = run(["pdfinfo", "-box", "-f", page, "-l", page, pdf])
    media, crop = (list(map(float, re.search(rf"{name}:\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)", boxes).groups()))
                   for name in ("MediaBox", "CropBox"))
    return crop[0] - media[0], media[3] - crop[3]


def column_start(words: list, left: float, top: float, count: int) -> str:
    """As `count` primeiras palavras abaixo do título, na coluna dele (a outra coluna tem o seu título na mesma linha)."""
    column = [text for x, y, text in words if float(y) > top and left - 1 <= float(x) < left + SNIPPET_PT[0]]
    return " ".join(column[:count])


def render_question_start(pdf: pathlib.Path, number: int, opening: str, out: pathlib.Path) -> None:
    """Recorta o título "Questão N" e as primeiras linhas da coluna, na página onde ela está.

    Confere antes que o texto da questão no PDF começa por `opening`.
    """
    pages = int(re.search(r"^Pages:\s+(\d+)", run(["pdfinfo", pdf]), re.M).group(1))
    scale = SNIPPET_DPI / 72
    width, height = (round(side * scale) for side in SNIPPET_PT)
    for page in range(1, pages + 1):
        words = WORD.findall(run(["pdftotext", "-f", page, "-l", page, "-bbox", pdf, "-"]))
        for index, ((x, y, word), (_x, next_y, following)) in enumerate(zip(words, words[1:])):
            if word == "Questão" and following == str(number) and y == next_y:
                start = column_start(words[index + 2:], float(x), float(y), len(opening.split()))
                if start != opening:
                    raise SystemExit(f"questão {number} de {pdf.name} começa por {start!r}, não pela frase do exemplo")
                left, top = crop_offset(pdf, page)
                left, top = left + SNIPPET_MARGIN[0], top + SNIPPET_MARGIN[1]
                with tempfile.TemporaryDirectory() as tmp:
                    png = pathlib.Path(tmp) / "start"
                    run(["pdftoppm", "-f", page, "-l", page, "-cropbox", "-r", SNIPPET_DPI, "-x", round((float(x) - left) * scale),
                         "-y", round((float(y) - top) * scale), "-W", width, "-H", height, "-singlefile", "-png", pdf, png])
                    run(["convert", f"{png}.png", "-quality", "85", out])
                return
    raise SystemExit(f"questão {number} não encontrada em {pdf}")


def cover_areas(pdf: pathlib.Path) -> list[str]:
    """Áreas do caderno, na ordem em que a capa as imprime.

    O texto da página 1 traz camadas ocultas da diagramação (um "1º Dia" na capa do
    2º dia, por exemplo). Por isso só valem os títulos "PROVA DE …" e, na falta deles,
    as instruções "relativas à área de …". Se a capa não tiver texto das áreas, valem
    os títulos de seção do miolo.
    """
    text = run(["pdftotext", "-f", "1", "-l", "1", pdf, "-"]).upper()
    lines = [line for line in text.splitlines() if line.strip().startswith("PROVA DE ")]
    lines = lines or [line for line in text.splitlines() if "RELATIVAS À ÁREA DE" in line or "PROPOSTA DE REDAÇÃO" in line]
    found = {}
    for index, line in enumerate(lines):
        for key, name in AREAS.items():
            if key in line and name not in found:
                found[name] = (index, line.find(key))
    return sorted(found, key=found.get) or section_areas(pdf)


def section_areas(pdf: pathlib.Path) -> list[str]:
    """Áreas na ordem em que os títulos de seção aparecem no caderno."""
    found = []
    for line in run(["pdftotext", pdf, "-"]).splitlines():
        heading = SECTION.fullmatch(line.strip())
        name = heading and next(name for key, name in AREAS.items() if key in heading.group(1))
        if name and name not in found:
            found.append(name)
    return found


def previous_areas(data_file: pathlib.Path) -> dict:
    """Áreas já lidas numa execução anterior, por capa, para não baixar o PDF de novo."""
    if not data_file.exists():
        return {}
    payload = json.loads(data_file.read_text().removeprefix("window.ENEM = ").rstrip().rstrip(";"))
    return {item["cover"]: item["areas"] for item in payload["cadernos"] if "areas" in item}


def entries(years: dict) -> list[dict]:
    """Cadernos escolhidos, com a capa e, nos do exemplo das cores, o recorte da questão."""
    chosen = []
    for year, page in sorted(years.items(), reverse=True):
        if year < SPLIT_YEAR:
            url = single_prova(page)
            if url:
                chosen.append({"year": year, "day": 0, "caderno": 0, "color": "Amarela", "prova": url, "gabarito": None})
            continue
        cadernos = regular_cadernos(page)
        wanted = set(REFERENCE.items()) | ({(1, n) for n in COLOR_DEMO} if year == COLOR_EXAMPLE["year"] else set())
        for day, number in sorted(wanted):
            item = cadernos.get((day, number))
            if item and item["prova"]:
                chosen.append({"year": year, "day": day, "caderno": number, **item})
    for item in chosen:
        item["cover"] = f"covers/enem-{item['year']}-d{item['day']}-c{item['caderno']}.webp"
        item["reference"] = item["day"] == 0 or REFERENCE.get(item["day"]) == item["caderno"]
        number = COLOR_EXAMPLE["questions"].get(item["caderno"])
        if (item["year"], item["day"]) == (COLOR_EXAMPLE["year"], COLOR_EXAMPLE["day"]) and number:
            item["example"] = {"number": number, "image": f"covers/enem-{item['year']}-d{item['day']}-c{item['caderno']}-q{number}.webp"}
    return chosen


def fetch_listings(context: ssl.SSLContext) -> dict[int, str]:
    years = {}
    for year in range(FIRST_YEAR, datetime.date.today().year + 1):
        try:
            years[year] = fetch(f"{LISTING}/{year}", context).decode("utf-8", "replace")
        except OSError as error:
            print(f"{year}: listagem indisponível ({error})")
    return years


def build_images(chosen: list[dict], site: pathlib.Path, known: dict, context: ssl.SSLContext) -> None:
    """Baixa só os PDFs cujas imagens ou áreas ainda faltam; cada PDF é apagado em seguida."""
    (site / "covers").mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for item in chosen:
            cover = site / item["cover"]
            example = site / item["example"]["image"] if "example" in item else None
            areas = known.get(item["cover"]) if item["day"] else []
            if cover.exists() and areas is not None and (areas or not item["day"]) and (example is None or example.exists()):
                item["areas"] = areas
                continue
            pdf = pathlib.Path(tmp) / "caderno.pdf"
            data = fetch(item["prova"], context)
            if len(data) > MAX_PDF_BYTES or not data.startswith(b"%PDF"):
                raise SystemExit(f"{item['prova']}: não é um PDF dentro do limite")
            pdf.write_bytes(data)
            render_cover(pdf, cover)
            # A prova única de 1998 a 2008 não era dividida nas quatro áreas.
            item["areas"] = cover_areas(pdf) if item["day"] else []
            if example:
                render_question_start(pdf, item["example"]["number"], COLOR_EXAMPLE["opening"], example)
            print(f"capa {cover.name}: {', '.join(item['areas']) or 'sem áreas na capa'}", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--cafile", required=True)
    parser.add_argument("--site", default=str(pathlib.Path(__file__).resolve().parent.parent / "site"))
    args = parser.parse_args()
    context = ssl.create_default_context(cafile=args.cafile)
    site = pathlib.Path(args.site)
    data_file = site / "data" / "enem.js"

    chosen = entries(fetch_listings(context))
    build_images(chosen, site, previous_areas(data_file), context)

    data_file.parent.mkdir(parents=True, exist_ok=True)
    example = {key: COLOR_EXAMPLE[key] for key in ("year", "day", "compared", "renumbered", "opening")}
    payload = {"source": LISTING, "fetched": datetime.date.today().isoformat(), "colorExample": example, "cadernos": chosen}
    data_file.write_text("window.ENEM = " + json.dumps(payload, ensure_ascii=False) + ";\n")
    print(f"{len(chosen)} cadernos em {data_file}")


if __name__ == "__main__":
    if not all(shutil.which(tool) for tool in ("pdfinfo", "pdftoppm", "pdftotext", "convert")):
        raise SystemExit("precisa de pdfinfo, pdftoppm, pdftotext e convert")
    main()
