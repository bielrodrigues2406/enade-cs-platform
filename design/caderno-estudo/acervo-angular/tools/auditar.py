"""Triagem local da amostra. Use --csv caminho.csv para revisar apenas as exceções."""
import argparse
from collections import Counter, defaultdict
import csv
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'src'


def ler(nome):
    return json.loads((ROOT / (nome + '.json')).read_text(encoding='utf-8'))


def analisar(livros, referencias):
    destinos = {l[0]: l for l in livros}
    assert len(destinos) == len(livros), 'volumes duplicados'
    vistos, por_livro, grupos, fila = set(), Counter(), defaultdict(list), []
    for nome, _, _, _, link, capa, _ in livros:
        assert link.startswith('https://'), nome
        if capa:
            assert (ROOT / 'assets' / capa).is_file(), capa
    for livro, n, pagina, area, texto, idioma in referencias:
        chave = (livro, n, idioma)
        assert livro in destinos and chave not in vistos, chave
        assert n > 0 and pagina > 0 and area.strip(), chave
        vistos.add(chave)
        por_livro[livro] += 1
        if livro.startswith('enem-') and n <= 5:
            assert idioma in ('Inglês', 'Espanhol'), chave
        else:
            assert not idioma, chave
        info = (livro, n, idioma, pagina)
        if not texto:
            fila.append(('sem trecho', '', *info))
            continue
        if len(texto) < 48:
            fila.append(('trecho curto', '', *info))
        if '�' in texto or any(ord(c) < 32 for c in texto):
            fila.append(('codificação', '', *info))
        grupos[texto].append(info)
    for livro, qtd in por_livro.items():
        if livro.startswith('enem-'):
            dia = livro[-1]
            esperado = range(1, 91) if dia == '1' else range(91, 181)
            assert qtd == (95 if dia == '1' else 90), livro
            assert {n for k, n, _ in vistos if k == livro} == set(esperado), livro
        if livro.startswith('poscomp-'):
            assert {n for k, n, _ in vistos if k == livro} == set(range(1, 71)), livro
    repetidos = 0
    for texto, grupo in grupos.items():
        if len(grupo) > 1:
            repetidos += 1
            codigo = sha256(texto.encode()).hexdigest()[:12]
            for info in grupo:
                fila.append(('prévia igual', codigo, *info))
    print(f'{len(vistos)} referências em {len(por_livro)} de {len(livros)} volumes')
    print(f'{len(grupos)} prévias distintas, {repetidos} grupos de coincidências')
    print(dict(Counter(row[0] for row in fila)))
    return fila


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--csv', type=Path)
    args = parser.parse_args()
    fila = analisar(ler('volumes'), ler('referencias'))
    if args.csv:
        with args.csv.open('w', newline='', encoding='utf-8-sig') as arquivo:
            saida = csv.writer(arquivo, delimiter=';')
            saida.writerow(['motivo', 'grupo', 'livro', 'questão', 'idioma', 'página'])
            saida.writerows(fila)


if __name__ == '__main__':
    main()
