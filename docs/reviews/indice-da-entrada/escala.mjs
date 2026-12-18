// Depois de npm run build, rode com node --expose-gc. Sem banco ou rede.
// Projeções reais da API sobre dados sintéticos. Não mede a consulta SQL ou o navegador.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import { gzipSync } from "node:zlib";
import { collectionView, shelfIndex } from "../../../dist/api/public-pages.js";

const hash = value => createHash("sha256").update(value).digest("hex");
const covers = { byExam: new Map() };
const tracks = Array.from({ length: 200 }, (_, t) => {
  const id = "curso-" + String(t).padStart(3, "0");
  const editions = Array.from({ length: 10 }, (_, e) => {
    const year = 2025 - e;
    const path = `/enade/${id}/${year}-bacharelado`;
    const examSha256 = hash(path);
    const images = [300, 600].map(width => ({
      width, height: Math.round(width * 1.414), url: "/api/exam-covers/" + hash(path + width) + ".webp",
    }));
    covers.byExam.set(examSha256, { titlePage: true, images });
    const questions = Array.from({ length: 40 }, (_, pos) => {
      const number = pos + 1;
      const address = path + "/q" + number;
      return {
        versionId: hash(address).slice(0, 36), path: address, number, hasResolution: pos % 2 === 0,
        subject: "Assunto de exemplo " + number, topic: "Área " + (pos % 6),
      };
    });
    return { path, shortLabel: year + " · Bacharelado", year, questionCount: 40, examSha256, questions };
  });
  return { id, editions };
});
const catalog = { tracks };
const summary = shelfIndex(catalog, covers);
assert.equal(summary.tracks.length, 200);
for (const [i, track] of summary.tracks.entries()) {
  for (const [j, book] of track.editions.entries()) {
    const source = tracks[i].editions[j];
    assert.deepEqual(book.numbers, source.questions.map(q => q.number));
    assert.equal(book.firstPath, source.questions[0].path);
    assert.equal(book.cover, covers.byExam.get(source.examSha256));
  }
}

function stats(label, view) {
  const json = JSON.stringify(view());
  const samples = [];
  for (let i = 0; i < 23; i++) {
    global.gc();
    const start = performance.now();
    const serialized = JSON.stringify(view());
    const duration = performance.now() - start;
    assert.equal(serialized.length, json.length);
    if (i >= 3) samples.push(duration);
  }
  samples.sort((a, b) => a - b);
  console.log(label, {
    bytes: Buffer.byteLength(json), gzip: gzipSync(json).length,
    p50ms: samples[9].toFixed(1), p95ms: samples[18].toFixed(1),
  });
}
stats("Completo", () => collectionView(catalog, covers));
stats("Estante", () => shelfIndex(catalog, covers));
stats("Recorte hipotético de 20 edições", () => shelfIndex({ tracks: tracks.slice(0, 2) }, covers));
