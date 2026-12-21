#!/usr/bin/env python3
"""Agregação dos microdados oficiais do ENADE para o recorte do ENADE 2027.

Processa exclusivamente agregados por questão (sem armazenar nem emitir registros
individuais de estudantes) a partir dos arquivos oficiais do Inep para as 34 provas
do recorte (17 cursos x 2 edições mais recentes: 2018, 2019, 2021, 2022 e 2023) e,
opcionalmente, verifica a Formação Geral do modelo novo na edição 2025.

Dependências: apenas biblioteca padrão do Python 3.10+.
Nota sobre 2022: o Inep distribui `microdados_enade_2022_LGPD.rar` em formato RAR;
extraia o arquivo localmente (ex.: `unar` ou `7z`) e informe o diretório via `--dir-2022`.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import pathlib
import sys
import zipfile
from collections import Counter
from dataclasses import asdict, dataclass
from typing import Dict, Iterable, List, Optional, Sequence, TextIO, Tuple

# 17 áreas do ENADE 2027 (Edital Inep nº 160/2026) e suas duas edições mais recentes
# mapeadas para o código CO_GRUPO nos microdados oficiais do Inep.
TARGET_COURSES: Tuple[Tuple[str, str, int, Tuple[int, int]], ...] = (
    ("agronomia", "Agronomia", 17, (2023, 2019)),
    ("biomedicina", "Biomedicina", 55, (2023, 2019)),
    ("educacao-fisica", "Educação Física (Bacharelado)", 3501, (2021, 2019)),
    ("enfermagem", "Enfermagem", 23, (2023, 2019)),
    ("engenharia-florestal", "Engenharia Florestal", 6405, (2023, 2019)),
    ("estetica-e-cosmetica", "Estética e Cosmética (CST)", 95, (2023, 2019)),
    ("farmacia", "Farmácia", 19, (2023, 2019)),
    ("fisioterapia", "Fisioterapia", 36, (2023, 2019)),
    ("fonoaudiologia", "Fonoaudiologia", 27, (2023, 2019)),
    ("gastronomia", "Gastronomia (CST)", 88, (2022, 2018)),
    ("medicina-veterinaria", "Medicina Veterinária", 5, (2023, 2019)),
    ("nutricao", "Nutrição", 28, (2023, 2019)),
    ("odontologia", "Odontologia", 6, (2023, 2019)),
    ("radiologia", "Radiologia (CST)", 69, (2023, 2019)),
    ("servico-social", "Serviço Social", 38, (2022, 2018)),
    ("turismo", "Turismo", 29, (2022, 2018)),
    ("zootecnia", "Zootecnia", 51, (2023, 2019)),
)

# Códigos de gabarito final usados pelo Inep nos microdados:
# 2018-2022: 'Z' (anulada) e 'X' (excluída por ponto-bisserial < 0,20).
# 2023:      '8' (anulada) e '9' (excluída por ponto-bisserial < 0,20).
ANNULLED_KEY_CODES = frozenset({"Z", "8"})
DISREGARDED_KEY_CODES = frozenset({"X", "9"})
VALID_ANSWER_LETTERS = ("A", "B", "C", "D", "E")


@dataclass(frozen=True)
class QuestionStats:
    """Estatísticas agregadas de uma única questão objetiva."""

    question_number: int
    component: str  # "FG" ou "CE"
    final_key_code: str
    status: str  # "valida", "anulada", "desconsiderada_pb"
    n_valid_participants: int
    hit_rate_pct: Optional[float]
    most_marked_choice: str
    most_marked_pct: float
    choice_pct: Dict[str, float]


@dataclass(frozen=True)
class ExamSummary:
    """Resumo agregado de uma prova (curso x edição) nos microdados."""

    slug: str
    course_name: str
    co_grupo: int
    year: int
    n_total_rows: int
    n_ce_valid_555: int
    n_ce_blank_333: int
    n_fg_valid_555: int
    fg_items_total: int
    fg_annulled_count: int
    fg_disregarded_pb_count: int
    ce_items_total: int
    ce_annulled_count: int
    ce_disregarded_pb_count: int
    ce_valid_scored_count: int
    ce_mean_hit_rate_valid_pct: Optional[float]
    fg_key_vector: str
    ce_key_vector: str
    fg_questions: List[QuestionStats]
    ce_questions: List[QuestionStats]


class MicrodataSource:
    """Leitor uniforme para arquivos arq1/arq3 em ZIP ou diretório extraído."""

    def __init__(self, path: pathlib.Path) -> None:
        self.path = path
        self._zip: Optional[zipfile.ZipFile] = None
        if path.is_file() and path.suffix.lower() == ".zip":
            self._zip = zipfile.ZipFile(path)
        elif not path.is_dir():
            raise FileNotFoundError(
                f"Fonte de microdados inválida (esperado .zip ou diretório): {path}"
            )

    def __enter__(self) -> "MicrodataSource":
        return self

    def __exit__(self, *_: object) -> None:
        if self._zip is not None:
            self._zip.close()

    def open_member_ending_with(self, suffix: str) -> TextIO:
        """Abre o primeiro arquivo cujo nome termina com `suffix` (case-insensitive)."""
        suffix_low = suffix.lower()
        if self._zip is not None:
            matches = [
                name
                for name in self._zip.namelist()
                if name.lower().endswith(suffix_low) and not name.endswith("/")
            ]
            if not matches:
                raise FileNotFoundError(f"Arquivo *{suffix} não encontrado em {self.path}")
            raw = self._zip.open(matches[0], "r")
            return io.TextIOWrapper(raw, encoding="latin-1", newline="")

        matches = [
            p for p in self.path.rglob("*") if p.is_file() and p.name.lower().endswith(suffix_low)
        ]
        if not matches:
            raise FileNotFoundError(f"Arquivo *{suffix} não encontrado em {self.path}")
        return matches[0].open("r", encoding="latin-1", newline="")


def load_course_to_group(source: MicrodataSource, year: int) -> Dict[str, int]:
    """Lê arq1 e retorna o mapa CO_CURSO -> CO_GRUPO para a edição."""
    mapping: Dict[str, int] = {}
    with source.open_member_ending_with(f"microdados{year}_arq1.txt") as handle:
        reader = csv.DictReader(handle, delimiter=";")
        for row in reader:
            co_curso = (row.get("CO_CURSO") or "").strip()
            co_grupo_raw = (row.get("CO_GRUPO") or "").strip()
            if co_curso and co_grupo_raw.isdigit():
                mapping[co_curso] = int(co_grupo_raw)
    return mapping


def classify_item_status(
    key_code: str,
    ace_counter: Counter,
) -> Tuple[str, bool]:
    """Classifica o item combinando DS_VT_GAB_*_FIN e DS_VT_ACE_*.

    Retorna `(status, gab_unmasked_in_microdata)`. Em 2022, o Inep manteve a letra
    original em `DS_VT_GAB_OCE_FIN` mesmo em questões marcadas com `'9'` (exclusão por
    ponto-bisserial < 0,20) em `DS_VT_ACE_OCE`; por isso ambos os vetores precisam ser
    verificados.
    """
    if key_code in ANNULLED_KEY_CODES:
        return "anulada", False
    if key_code in DISREGARDED_KEY_CODES:
        return "desconsiderada_pb", False
    if ace_counter["8"] > 0 and ace_counter["0"] == 0 and ace_counter["1"] == 0:
        return "anulada", True
    if ace_counter["9"] > 0 and ace_counter["0"] == 0 and ace_counter["1"] == 0:
        return "desconsiderada_pb", True
    if key_code in VALID_ANSWER_LETTERS:
        return "valida", False
    return f"outro({key_code})", False


def build_question_stats(
    key_vector: str,
    choice_counters: Sequence[Counter],
    ace_counters: Sequence[Counter],
    n_valid: int,
    component: str,
    first_question_number: int,
) -> List[QuestionStats]:
    """Converte contadores acumulados em estatísticas agregadas por questão."""
    stats: List[QuestionStats] = []
    for idx, key_code in enumerate(key_vector):
        qnum = first_question_number + idx
        status, _ = classify_item_status(key_code, ace_counters[idx])
        counter = choice_counters[idx]
        choice_pct: Dict[str, float] = {}
        for symbol in ("A", "B", "C", "D", "E", ".", "*"):
            pct = (counter[symbol] / n_valid * 100.0) if n_valid > 0 else 0.0
            choice_pct[symbol] = round(pct, 2)

        # Alternativa mais marcada entre A-E (exclui branco/múltipla marcação).
        best_letter = max(VALID_ANSWER_LETTERS, key=lambda letter: counter[letter])
        best_pct = choice_pct[best_letter]

        hit_rate: Optional[float] = None
        if status == "valida" and n_valid > 0:
            hit_rate = round(ace_counters[idx]["1"] / n_valid * 100.0, 2)

        stats.append(
            QuestionStats(
                question_number=qnum,
                component=component,
                final_key_code=key_code,
                status=status,
                n_valid_participants=n_valid,
                hit_rate_pct=hit_rate,
                most_marked_choice=best_letter,
                most_marked_pct=best_pct,
                choice_pct=choice_pct,
            )
        )
    return stats


def analyze_year(
    source_path: pathlib.Path,
    year: int,
    target_groups: Dict[int, Tuple[str, str]],
) -> List[ExamSummary]:
    """Processa arq1 e arq3 de um ano (2018-2023) para os grupos-alvo informados."""
    with MicrodataSource(source_path) as source:
        course_to_group = load_course_to_group(source, year)

        # Acumuladores por CO_GRUPO (zero armazenamento em nível de estudante).
        total_rows: Dict[int, int] = {g: 0 for g in target_groups}
        ce_valid_555: Dict[int, int] = {g: 0 for g in target_groups}
        ce_blank_333: Dict[int, int] = {g: 0 for g in target_groups}
        fg_valid_555: Dict[int, int] = {g: 0 for g in target_groups}
        fg_key_vec: Dict[int, str] = {}
        ce_key_vec: Dict[int, str] = {}
        fg_choices: Dict[int, List[Counter]] = {}
        fg_aces: Dict[int, List[Counter]] = {}
        ce_choices: Dict[int, List[Counter]] = {}
        ce_aces: Dict[int, List[Counter]] = {}
        ce_score_sum: Dict[int, float] = {g: 0.0 for g in target_groups}

        with source.open_member_ending_with(f"microdados{year}_arq3.txt") as handle:
            reader = csv.DictReader(handle, delimiter=";")
            for row in reader:
                co_curso = (row.get("CO_CURSO") or "").strip()
                co_grupo = course_to_group.get(co_curso)
                if co_grupo is None or co_grupo not in target_groups:
                    continue

                total_rows[co_grupo] += 1

                gab_fg = (row.get("DS_VT_GAB_OFG_FIN") or "").strip()
                gab_ce = (row.get("DS_VT_GAB_OCE_FIN") or "").strip()
                if gab_fg and co_grupo not in fg_key_vec:
                    fg_key_vec[co_grupo] = gab_fg
                    fg_choices[co_grupo] = [Counter() for _ in range(len(gab_fg))]
                    fg_aces[co_grupo] = [Counter() for _ in range(len(gab_fg))]
                if gab_ce and co_grupo not in ce_key_vec:
                    ce_key_vec[co_grupo] = gab_ce
                    ce_choices[co_grupo] = [Counter() for _ in range(len(gab_ce))]
                    ce_aces[co_grupo] = [Counter() for _ in range(len(gab_ce))]

                tp_fg = (row.get("TP_PR_OB_FG") or "").strip()
                if tp_fg == "555" and co_grupo in fg_key_vec:
                    esc_fg = (row.get("DS_VT_ESC_OFG") or "").strip()
                    ace_fg = (row.get("DS_VT_ACE_OFG") or "").strip()
                    expected_len = len(fg_key_vec[co_grupo])
                    if len(esc_fg) == expected_len and len(ace_fg) == expected_len:
                        fg_valid_555[co_grupo] += 1
                        counters = fg_choices[co_grupo]
                        aces = fg_aces[co_grupo]
                        for idx in range(expected_len):
                            counters[idx][esc_fg[idx]] += 1
                            aces[idx][ace_fg[idx]] += 1

                tp_ce = (row.get("TP_PR_OB_CE") or "").strip()
                if tp_ce == "333":
                    ce_blank_333[co_grupo] += 1
                elif tp_ce == "555" and co_grupo in ce_key_vec:
                    esc_ce = (row.get("DS_VT_ESC_OCE") or "").strip()
                    ace_ce = (row.get("DS_VT_ACE_OCE") or "").strip()
                    expected_len = len(ce_key_vec[co_grupo])
                    if len(esc_ce) == expected_len and len(ace_ce) == expected_len:
                        ce_valid_555[co_grupo] += 1
                        counters = ce_choices[co_grupo]
                        aces = ce_aces[co_grupo]
                        valid_scored_here = 0
                        correct_here = 0
                        for idx in range(expected_len):
                            counters[idx][esc_ce[idx]] += 1
                            a = ace_ce[idx]
                            aces[idx][a] += 1
                            if a == "1":
                                correct_here += 1
                                valid_scored_here += 1
                            elif a == "0":
                                valid_scored_here += 1
                        if valid_scored_here > 0:
                            ce_score_sum[co_grupo] += correct_here / valid_scored_here * 100.0

    summaries: List[ExamSummary] = []
    for co_grupo, (slug, course_name) in sorted(target_groups.items(), key=lambda kv: kv[1][0]):
        fg_vec = fg_key_vec.get(co_grupo, "")
        ce_vec = ce_key_vec.get(co_grupo, "")

        fg_stats = (
            build_question_stats(
                fg_vec, fg_choices[co_grupo], fg_aces[co_grupo], fg_valid_555[co_grupo], "FG", 1
            )
            if fg_vec
            else []
        )
        ce_stats = (
            build_question_stats(
                ce_vec,
                ce_choices[co_grupo],
                ce_aces[co_grupo],
                ce_valid_555[co_grupo],
                "CE",
                len(fg_vec) + 1,
            )
            if ce_vec
            else []
        )

        fg_ann = sum(1 for q in fg_stats if q.status == "anulada")
        fg_dis = sum(1 for q in fg_stats if q.status == "desconsiderada_pb")
        ce_ann = sum(1 for q in ce_stats if q.status == "anulada")
        ce_dis = sum(1 for q in ce_stats if q.status == "desconsiderada_pb")
        ce_valid_items = sum(1 for q in ce_stats if q.status == "valida")
        mean_pct = (
            round(ce_score_sum[co_grupo] / ce_valid_555[co_grupo], 2)
            if ce_valid_555[co_grupo] > 0
            else None
        )

        summaries.append(
            ExamSummary(
                slug=slug,
                course_name=course_name,
                co_grupo=co_grupo,
                year=year,
                n_total_rows=total_rows[co_grupo],
                n_ce_valid_555=ce_valid_555[co_grupo],
                n_ce_blank_333=ce_blank_333[co_grupo],
                n_fg_valid_555=fg_valid_555[co_grupo],
                fg_items_total=len(fg_vec),
                fg_annulled_count=fg_ann,
                fg_disregarded_pb_count=fg_dis,
                ce_items_total=len(ce_vec),
                ce_annulled_count=ce_ann,
                ce_disregarded_pb_count=ce_dis,
                ce_valid_scored_count=ce_valid_items,
                ce_mean_hit_rate_valid_pct=mean_pct,
                fg_key_vector=fg_vec,
                ce_key_vector=ce_vec,
                fg_questions=fg_stats,
                ce_questions=ce_stats,
            )
        )
    return summaries


def analyze_2025_formacao_geral(source_path: pathlib.Path) -> Dict[str, object]:
    """Verifica a estrutura e estatísticas da Formação Geral 2025 (Bacharelado vs CST).

    Usa o Caderno 1 de cada área (CO_CADERNO terminando em '01'), que é o caderno de
    referência publicado como `PV_1` / `GB_1`, para inspecionar os 15 primeiros itens (FG)
    e confirmar se Bacharelado e CST têm provas de Formação Geral distintas e 4 alternativas.
    """
    with MicrodataSource(source_path) as source:
        course_to_group = load_course_to_group(source, 2025)
        # Grupos de referência em 2025: Bacharelados (ex.: 1=Administração, 2=Direito) vs
        # CSTs (ex.: 84=Marketing, 85=Processos Gerenciais, 93=Gestão Comercial).
        bach_groups = {1, 2, 13, 18, 22, 26, 81, 803, 804}
        cst_groups = {84, 85, 86, 87, 93, 94, 104, 106}

        acc = {
            "bacharelado_cad1": {
                "n_valid": 0,
                "gab_fg_samples": Counter(),
                "ace_fg_codes": Counter(),
                "choice_counters": [Counter() for _ in range(15)],
                "hits": [0] * 15,
            },
            "cst_cad1": {
                "n_valid": 0,
                "gab_fg_samples": Counter(),
                "ace_fg_codes": Counter(),
                "choice_counters": [Counter() for _ in range(15)],
                "hits": [0] * 15,
            },
        }
        distinct_vector_lengths = Counter()

        with source.open_member_ending_with("microdados2025_arq3.txt") as handle:
            reader = csv.DictReader(handle, delimiter=";")
            for row in reader:
                tp_pres = (row.get("TP_PRES") or "").strip()
                if tp_pres != "555":
                    continue
                caderno = (row.get("CO_CADERNO") or "").strip()
                if not caderno.endswith("01"):
                    continue
                co_curso = (row.get("CO_CURSO") or "").strip()
                co_grupo = course_to_group.get(co_curso)
                if co_grupo in bach_groups:
                    bucket_name = "bacharelado_cad1"
                elif co_grupo in cst_groups:
                    bucket_name = "cst_cad1"
                else:
                    continue

                gab = (row.get("DS_VT_GAB_OBJ") or "").strip()
                esc = (row.get("DS_VT_ESC_OBJ") or "").strip()
                ace = (row.get("DS_VT_ACE_OBJ") or "").strip()
                distinct_vector_lengths[(bucket_name, len(gab), len(esc), len(ace))] += 1
                if len(gab) < 15 or len(esc) < 15 or len(ace) < 15:
                    continue

                bucket = acc[bucket_name]
                bucket["n_valid"] += 1
                bucket["gab_fg_samples"][gab[:15]] += 1
                for idx in range(15):
                    bucket["choice_counters"][idx][esc[idx]] += 1
                    bucket["ace_fg_codes"][ace[idx]] += 1
                    if ace[idx] == "1":
                        bucket["hits"][idx] += 1

    result: Dict[str, object] = {
        "vector_lengths_sample": {
            f"{k[0]}:gab={k[1]},esc={k[2]},ace={k[3]}": v
            for k, v in distinct_vector_lengths.most_common(10)
        }
    }
    for name, bucket in acc.items():
        n = bucket["n_valid"]
        top_gab = bucket["gab_fg_samples"].most_common(3)
        per_q = []
        if top_gab and n > 0:
            fg_vec = top_gab[0][0]
            for idx in range(15):
                c = bucket["choice_counters"][idx]
                best = max(("A", "B", "C", "D"), key=lambda l: c[l])
                per_q.append(
                    {
                        "q": idx + 1,
                        "key": fg_vec[idx],
                        "hit_rate_pct": round(bucket["hits"][idx] / n * 100.0, 2),
                        "most_marked": best,
                        "most_marked_pct": round(c[best] / n * 100.0, 2),
                        "has_E": c["E"],
                    }
                )
        result[name] = {
            "n_valid_cad1": n,
            "top_fg_keys": top_gab,
            "ace_codes_in_fg": dict(bucket["ace_fg_codes"]),
            "questions": per_q,
        }
    return result


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Calcula estatísticas agregadas por questão dos microdados do ENADE "
            "(2018, 2019, 2021, 2022, 2023 e opcionalmente 2025) para o recorte ENADE 2027."
        )
    )
    parser.add_argument(
        "--microdados-dir",
        type=pathlib.Path,
        required=True,
        help=(
            "Diretório com microdados_enade_2018_LGPD.zip, microdados_enade_2019_LGPD.zip, "
            "microdados_enade_2021.zip, extracted_2022/ (ou --dir-2022), microdados_enade_2023.zip "
            "e opcionalmente microdados_enade_bacharelado_CST_2025.zip."
        ),
    )
    parser.add_argument(
        "--dir-2022",
        type=pathlib.Path,
        default=None,
        help="Diretório extraído de microdados_enade_2022_LGPD.rar (padrão: <microdados-dir>/extracted_2022).",
    )
    parser.add_argument(
        "--include-2025-fg",
        action="store_true",
        help="Analisa também a Formação Geral (Bacharelado vs CST) nos microdados de 2025.",
    )
    parser.add_argument(
        "--json-out",
        type=pathlib.Path,
        default=None,
        help="Caminho opcional para gravar o resultado completo em JSON.",
    )
    return parser.parse_args(argv)


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    base: pathlib.Path = args.microdados_dir
    dir_2022 = args.dir_2022 or (base / "extracted_2022")

    year_sources: Dict[int, pathlib.Path] = {
        2018: base / "microdados_enade_2018_LGPD.zip",
        2019: base / "microdados_enade_2019_LGPD.zip",
        2021: base / "microdados_enade_2021.zip",
        2022: dir_2022,
        2023: base / "microdados_enade_2023.zip",
    }

    groups_by_year: Dict[int, Dict[int, Tuple[str, str]]] = {}
    for slug, name, co_grupo, years in TARGET_COURSES:
        for yr in years:
            groups_by_year.setdefault(yr, {})[co_grupo] = (slug, name)

    all_summaries: List[ExamSummary] = []
    for yr in sorted(groups_by_year):
        src = year_sources[yr]
        print(f"Processando {yr} ({len(groups_by_year[yr])} áreas) a partir de {src.name}...", file=sys.stderr)
        all_summaries.extend(analyze_year(src, yr, groups_by_year[yr]))

    all_summaries.sort(key=lambda s: (s.slug, -s.year))

    # Totais do recorte de 34 provas
    total_ce_items = sum(s.ce_items_total for s in all_summaries)
    total_ce_ann = sum(s.ce_annulled_count for s in all_summaries)
    total_ce_dis = sum(s.ce_disregarded_pb_count for s in all_summaries)
    total_fg_positions = sum(s.fg_items_total for s in all_summaries)
    total_fg_ann_positions = sum(s.fg_annulled_count for s in all_summaries)
    total_fg_dis_positions = sum(s.fg_disregarded_pb_count for s in all_summaries)

    # Formação Geral única por ano (uma mesma FG para todos os cursos daquela edição)
    fg_by_year: Dict[int, ExamSummary] = {}
    for s in all_summaries:
        if s.year not in fg_by_year:
            fg_by_year[s.year] = s

    print("\n=== RESUMO DAS 34 PROVAS DO RECORTE ENADE 2027 (CE + FG) ===")
    header = (
        f"{'Curso':32} {'Ano':>4} {'Grp':>4} {'N(555)':>7} {'MédiaCE':>8} "
        f"{'CE':>3} {'CE_An':>5} {'CE_PB':>5} {'CE_Val':>6} {'FG':>3} {'FG_An':>5} {'FG_PB':>5}"
    )
    print(header)
    print("-" * len(header))
    for s in all_summaries:
        mean_str = f"{s.ce_mean_hit_rate_valid_pct:6.2f}%" if s.ce_mean_hit_rate_valid_pct is not None else "    N/A"
        print(
            f"{s.course_name:32} {s.year:4d} {s.co_grupo:4d} {s.n_ce_valid_555:7d} {mean_str:>8} "
            f"{s.ce_items_total:3d} {s.ce_annulled_count:5d} {s.ce_disregarded_pb_count:5d} "
            f"{s.ce_valid_scored_count:6d} {s.fg_items_total:3d} {s.fg_annulled_count:5d} {s.fg_disregarded_pb_count:5d}"
        )

    print("-" * len(header))
    print(
        f"TOTAIS CE (34 provas): {total_ce_items} itens | "
        f"Anuladas={total_ce_ann} | Desconsideradas(PB<0,20)={total_ce_dis} | "
        f"Total excluídas CE={total_ce_ann + total_ce_dis} "
        f"({(total_ce_ann + total_ce_dis) / total_ce_items * 100:.2f}%)"
    )
    print(
        f"TOTAIS POSIÇÕES FG (34 provas, com repetição entre cursos do mesmo ano): "
        f"{total_fg_positions} posições | Anuladas={total_fg_ann_positions} | "
        f"Desconsideradas(PB<0,20)={total_fg_dis_positions}"
    )
    fg_u_total = sum(s.fg_items_total for s in fg_by_year.values())
    fg_u_ann = sum(s.fg_annulled_count for s in fg_by_year.values())
    fg_u_dis = sum(s.fg_disregarded_pb_count for s in fg_by_year.values())
    print(
        f"TOTAIS FG ÚNICAS (5 edições 2018/19/21/22/23): {fg_u_total} itens | "
        f"Anuladas={fg_u_ann} | Desconsideradas(PB<0,20)={fg_u_dis}"
    )
    for yr in sorted(fg_by_year):
        s = fg_by_year[yr]
        print(
            f"  FG {yr}: len={s.fg_items_total}, gab={s.fg_key_vector}, "
            f"anuladas={s.fg_annulled_count}, pb={s.fg_disregarded_pb_count}"
        )

    # Detalhe de Enfermagem 2023 e 2019
    for target_yr in (2023, 2019):
        enf = next(s for s in all_summaries if s.slug == "enfermagem" and s.year == target_yr)
        print(
            f"\n=== ENFERMAGEM {target_yr} (CO_GRUPO=23, N_555={enf.n_ce_valid_555}, "
            f"N_333={enf.n_ce_blank_333}, média CE válida={enf.ce_mean_hit_rate_valid_pct}%) ==="
        )
        for q in enf.ce_questions:
            hr = f"{q.hit_rate_pct:5.2f}%" if q.hit_rate_pct is not None else "  N/A "
            print(
                f"  Q{q.question_number:02d} [{q.final_key_code}:{q.status:17}] "
                f"acerto={hr} | mais_marcada={q.most_marked_choice} ({q.most_marked_pct:5.2f}%) | "
                f"A={q.choice_pct['A']:5.1f} B={q.choice_pct['B']:5.1f} C={q.choice_pct['C']:5.1f} "
                f"D={q.choice_pct['D']:5.1f} E={q.choice_pct['E']:5.1f}"
            )

    payload: Dict[str, object] = {
        "exams_count": len(all_summaries),
        "totals": {
            "ce_items": total_ce_items,
            "ce_annulled": total_ce_ann,
            "ce_disregarded_pb": total_ce_dis,
            "ce_excluded_total": total_ce_ann + total_ce_dis,
            "fg_positions_across_34_exams": total_fg_positions,
            "fg_annulled_positions_across_34_exams": total_fg_ann_positions,
            "fg_disregarded_pb_positions_across_34_exams": total_fg_dis_positions,
            "fg_unique_items_5_years": fg_u_total,
            "fg_unique_annulled_5_years": fg_u_ann,
            "fg_unique_disregarded_pb_5_years": fg_u_dis,
        },
        "exams": [asdict(s) for s in all_summaries],
    }

    if args.include_2025_fg:
        src_2025 = base / "microdados_enade_bacharelado_CST_2025.zip"
        print(f"\nProcessando Formação Geral 2025 (Caderno 1) a partir de {src_2025.name}...", file=sys.stderr)
        fg2025 = analyze_2025_formacao_geral(src_2025)
        payload["fg_2025_cad1"] = fg2025
        print("\n=== FORMAÇÃO GERAL 2025 (MODELO NOVO, CADERNO 1) ===")
        for label in ("bacharelado_cad1", "cst_cad1"):
            info = fg2025[label]
            print(
                f"  {label}: N_cad1={info['n_valid_cad1']} | "
                f"gabarito_FG={info['top_fg_keys']} | ace_codes={info['ace_codes_in_fg']}"
            )

    if args.json_out is not None:
        args.json_out.parent.mkdir(parents=True, exist_ok=True)
        args.json_out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\nJSON gravado em {args.json_out}", file=sys.stderr)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
