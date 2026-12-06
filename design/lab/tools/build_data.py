"""Gera design/lab/site/data/data.js com o acervo real, lido da API local e do banco.

Uso:
  LAB_DATABASE_URL=postgres://... python3 design/lab/tools/build_data.py [--api http://127.0.0.1:4391]

A API precisa estar no ar com as famílias do laboratório (EXAM_FAMILIES=ENADE,PND,POSCOMP).
O banco (o mesmo da API) só fornece o texto completo do enunciado e a explicação de cada
versão, que a API pública não devolve inteiros. O arquivo gerado não vai para o git.
"""
import argparse
import json
import os
import pathlib
import re
import subprocess
import urllib.request

OUT = pathlib.Path(__file__).resolve().parent.parent / "site" / "data" / "data.js"
# Identificadores de versão, como "official-82da1e56cfc8-q1-v1": só minúsculas, dígitos e hífen,
# o que permite montá-los como literais SQL sem escapar nada.
VERSION_ID = re.compile(r"^[a-z0-9][a-z0-9-]*$")


def get(api: str, path: str):
    with urllib.request.urlopen(api + path) as response:
        return json.load(response)


def track_entry(track: dict, editions: list) -> dict:
    topics: dict[str, int] = {}
    for edition in editions:
        for question in edition["questions"]:
            topics[question["topic"]] = topics.get(question["topic"], 0) + 1
    return {
        **{key: track[key] for key in ("id", "name", "available", "counts", "years")},
        "family": track["family"]["name"],
        "fullName": track["family"]["fullName"],
        "credit": track["family"]["authorCredit"],
        "course": track["course"]["name"],
        "editions": [
            {"label": e["shortLabel"], "year": e["year"], "path": e["path"], "q": [[q["number"], q["topic"]] for q in e["questions"]]}
            for e in editions
        ],
        "topics": sorted(topics.items(), key=lambda kv: -kv[1]),
    }


def question_entry(api: str, track_id: str, edition: dict, question: dict) -> dict:
    segment = edition["path"].split("/")[-1]
    number = question["number"]
    d = get(api, f"/api/tracks/{track_id}/editions/{segment}/questions/{number}")
    image = d["images"][0] if d["images"] else None
    return {
        "track": track_id, "edition": d["edition"]["label"], "n": number, "topic": question["topic"],
        "prompt": " ".join(d["prompt"].split()), "path": d["path"], "version": d["versionId"],
        "edition_path": d["path"].rsplit("/", 1)[0],
        "image": image and {"url": api + image["url"], "w": image["width"], "h": image["height"], "page": image["page"]},
        "options": [[o["letter"], o["text"]] for o in d["options"]],
        "answer": d["officialAnswer"]["letter"] if d.get("officialAnswer") else None,
        "key": d["edition"]["answerKey"]["title"], "credit": d["family"]["authorCredit"],
    }


def full_texts(database_url: str, version_ids: list[str]) -> dict:
    """Enunciado completo e explicação de cada versão, direto do banco (só leitura)."""
    if not all(VERSION_ID.match(v) for v in version_ids):
        raise SystemExit("versionId fora do formato esperado; nada foi consultado")
    ids = ",".join(f"'{v}'" for v in version_ids)
    sql = f"select json_agg(json_build_array(id, explanation, explanation_credit, prompt)) from question_version where id in ({ids})"
    rows = subprocess.run(["psql", database_url, "-At", "-c", sql], capture_output=True, text=True, check=True).stdout
    return {vid: (text or "", credit or "", prompt or "") for vid, text, credit, prompt in json.loads(rows)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--api", default="http://127.0.0.1:4391")
    args = parser.parse_args()
    database_url = os.environ.get("LAB_DATABASE_URL")
    if not database_url:
        raise SystemExit("defina LAB_DATABASE_URL (o banco da API local)")
    api = args.api.rstrip("/")

    collection = {t["id"]: t for t in get(api, "/api/collection")["tracks"]}
    out = {"tracks": [], "search": []}
    for track in get(api, "/api/tracks")["tracks"]:
        editions = collection.get(track["id"], {"editions": []})["editions"]
        out["tracks"].append(track_entry(track, editions))
        for edition in editions:
            for question in edition["questions"]:
                out["search"].append(question_entry(api, track["id"], edition, question))

    texts = full_texts(database_url, [item["version"] for item in out["search"]])
    for item in out["search"]:
        text, credit, prompt = texts.get(item.pop("version"), ("", "", ""))
        item["text"] = [" ".join(line.split()) for line in prompt.split("\n") if line.strip()]
        item["explanation"] = [para for para in text.split("\n\n") if para.strip()]
        item["explanationCredit"] = credit

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("window.CADERNO = " + json.dumps(out, ensure_ascii=False) + ";\n")
    print(f"{len(out['search'])} questões, {OUT.stat().st_size} bytes em {OUT}")


if __name__ == "__main__":
    main()
