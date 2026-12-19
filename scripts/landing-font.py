"""Gera só a frase fixa da entrada. Python 3.12, fonttools 4.61.1, Brotli 1.2.0."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[1]
source = root / "node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-opsz-normal.woff2"
font = TTFont(source, recalcTimestamp=False)
instantiateVariableFont(font, {"wght": 470}, inplace=True)
letters = subset.Subsetter()
letters.populate(text="você vai fazer?")
letters.subset(font)

# OFL: “Source” é nome reservado. Mantemos o crédito original (nameID 0).
for record in font["name"].names:
    if record.nameID in (1, 3, 4, 6, 16, 25):
        record.string = "CadernoAbertura".encode(record.getEncoding())
font.save(root / "apps/web/public/fonts/abertura.woff2")
