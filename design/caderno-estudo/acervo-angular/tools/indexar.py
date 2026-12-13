"""Cria um índice local de referências. Não extrai gabaritos ou publica respostas."""
import argparse
import hashlib
import json
import re
from pathlib import Path
import fitz

cli=argparse.ArgumentParser()
cli.add_argument('pdfs',type=Path)
cli.add_argument('data',type=Path)
args=cli.parse_args()
out=Path(__file__).resolve().parents[1]/'src'
def load(file):
    return json.loads((args.data/file).read_text(encoding='utf-8'))
def clean(s):
    return re.sub(r'\s+',' ',s).strip()
def clip(s):
    if len(s)<=150: return s
    return s[:151].rsplit(' ',1)[0].rstrip('.,;:')+'…'

refs=[]
books=[]
def add(book,number,page,area,excerpt,lang=''):
    refs.append([book,number,page,area,clip(clean(excerpt)),lang])

for y in [2024,2023,2021]:
    for day in [1,2]:
        file=args.pdfs/f'{y}-{day}.pdf'
        doc=fitz.open(file)
        pdf=f'https://download.inep.gov.br/enem/provas_e_gabaritos/{y}_PV_impresso_D{day}_CD{1 if day==1 else 7}.pdf'
        key=f'enem-{y}-{day}'
        books.append([key,0,y,f'{day}º dia',pdf,file.stem+'.webp',hashlib.sha256(file.read_bytes()).hexdigest()])
        seen=[]
        for p in doc:
            raw=p.get_text()
            matches=list(re.finditer(r'(?im)^questão[ \t]+(\d{1,3})\b',raw))
            for j,m in enumerate(matches):
                number=int(m[1])
                area=['Linguagens','Ciências Humanas','Ciências da Natureza','Matemática'][(number-1)//45]
                lang=('Espanhol' if number in seen else 'Inglês') if number<=5 else ''
                excerpt=raw[m.end():matches[j+1].start() if j+1<len(matches) else len(raw)]
                if y==2021 or any(ord(x)<9 for x in excerpt[:100]):excerpt=''
                if y==2023 and number==46:excerpt='Sertão é a avó bordando caminhos com linhas coloridas.'
                if y==2023 and number==47:excerpt='Felizes tempos eram esses! As moças iam à missa de madrugada. De dia ninguém as via…'
                if y==2023 and number==48:excerpt='No Cerrado, o conhecimento local está sendo cada vez mais subordinado à lógica do agronegócio…'
                add(key,number,p.number+1,area,excerpt,lang)
                seen.append(number)
        assert sorted(seen)==sorted(list(range(1,91))+list(range(1,6)) if day==1 else list(range(91,181))),key

courses={'bacharelado':'Ciência da Computação','licenciatura':'Computação · Licenciatura','si':'Sistemas de Informação','ads':'Análise e Desenvolvimento de Sistemas','redes':'Redes de Computadores','gti':'Gestão da Tecnologia da Informação','engcomp':'Engenharia da Computação'}
sources={i['id']:i for f in ['official','poscomp'] for i in load(f+'-sources.json')['documents']}
for code in [f'enade-{y}-{course}-exam' for course in courses for y in ([2021,2017] if course in ['bacharelado','licenciatura'] else [2023] if course=='engcomp' else [2021])] + [f'poscomp-{y}-exam' for y in [2025,2024,2023]]:
    doc=sources[code]
    pos=code.startswith('poscomp')
    year=doc['year']
    course=code.split('-')[2]
    book=f'{year-2013}.webp' if pos else ({2021:'7.webp',2017:'5.webp'}[year] if course=='bacharelado' else '')
    url=doc.get('officialUrl') or doc.get('mirrorUrl')
    books.append([code,2 if pos else 1,year,'Computação' if pos else courses[course],url,book,doc.get('sha256','')])
    for it in load('question-reports/'+code+'.json')['items']:
        if it["kind"]!='OBJECTIVE':continue
        area={'COMPONENTE_ESPECIFICO':'Componente específico','FORMACAO_GERAL':'Formação geral'}.get(it['block'],it['block'])
        excerpt=it['prompt'] or ''
        if pos and year==2024 and it['number']==5:excerpt='Em um grafo simples não direcionado com n vértices, a quantidade máxima de arestas é dada por n.(n−1)/2.'
        add(code,it['number'],it['pages'][0],area,excerpt)
for c in load('enade-2027-sources.json')['courses']:
    for d in c['documents']:
        if d['kind']=='EXAM' and d['officialUrl']:
            books.append(['pdf-'+c['slug']+'-'+str(d['year']),1,d['year'],c['name'],d['officialUrl'],'',d.get('sha256','')])
assert len(set((b,n,l) for b,n,p,a,e,l in refs))==len(refs)
assert len(set(b[0] for b in books))==len(books)
assert all(b[4].startswith('https://') for b in books)
print(len(books),'volumes,',len(refs),'referências,',len(set(b[3] for b in books if b[1]==1)),'cursos')
for field,items in [('volumes',books),('referencias',refs)]:
    text=json.dumps(items,ensure_ascii=False,separators=(',',':')).replace('],[','],\n[')
    (out/(field+'.json')).write_text(text+'\n',encoding='utf-8')
