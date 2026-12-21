import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  mkdtemp,
  readFile,
  writeFile,
  readdir,
  rm,
  mkdir,
  symlink,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { X509Certificate } from "node:crypto";
import {
  downloadPdf,
  INEP_INTERMEDIATE,
  systemCaBundle,
} from "../scripts/lib/source-download.mjs";
import {
  downloadCatalog,
  validateDownloadUrl,
} from "../scripts/download-sources.mjs";
const url = "https://download.inep.gov.br/enade/test-only.pdf";
const mirror =
  "https://raw.githubusercontent.com/test/fixture/" +
  "a".repeat(40) +
  "/test-only.pdf";
const bytes = Buffer.from(
  "%PDF-1.7\nSYNTHETIC TEST BYTES; not an official document\n",
);
const sha256 = createHash("sha256").update(bytes).digest("hex");

test("PDF downloading enforces HTTPS and validates each redirect before requesting it", async () => {
  let calls = 0;
  await assert.rejects(
    downloadPdf(url, "unused", validateDownloadUrl, {
      run: async (_command, args) => {
        calls++;
        assert.equal(args[0], "--disable");
        assert.equal(args.includes("--insecure"), false);
        assert.equal(args.includes("--location"), false);
        assert.equal(args[args.indexOf("--proto") + 1], "=https");
        return { stdout: "302\nhttps://127.0.0.1/private.pdf" };
      },
    }),
    /não permitido/,
  );
  assert.equal(calls, 1);
  for (const bad of [
    url.replace("https:", "http:"),
    mirror.replace("a".repeat(40), "main"),
    mirror + "?token=x",
    "https://evil.example/enade/a.pdf",
  ])
    assert.throws(() => validateDownloadUrl(bad));
  assert.equal(
    validateDownloadUrl(
      "https://download.inep.gov.br/download/Enade2008_RNP/COMPUTACAO.pdf",
    ),
    "https://download.inep.gov.br/download/Enade2008_RNP/COMPUTACAO.pdf",
  );
});

test("the pinned Inep intermediate is the public RNP certificate issued by GlobalSign R46", async () => {
  const certificate = new X509Certificate(await readFile(INEP_INTERMEDIATE));
  assert.match(certificate.subject, /CN=RNP ICPEdu GR46 OV TLS CA 2025/);
  assert.match(certificate.issuer, /CN=GlobalSign Root R46/);
  assert.equal(certificate.ca, true);
  assert.equal(
    certificate.fingerprint256,
    "E1:07:47:D4:DA:7B:AB:09:CB:A9:95:2F:01:9D:35:34:CB:9F:BA:07:0B:F1:3D:87:91:B1:69:9C:D2:FF:59:DD",
  );
});

test("only Inep downloads add the intermediate, and verification stays on", async () => {
  const seen: string[][] = [];
  const run = async (_command: string, args: string[]) => {
    seen.push(args);
    return { stdout: "200\n" };
  };
  const inepBundleFile = async () => "/tmp/test-only-inep-bundle.pem";
  await downloadPdf(url, "unused", validateDownloadUrl, { run, inepBundleFile });
  await downloadPdf(mirror, "unused", validateDownloadUrl, { run, inepBundleFile });
  assert.equal(seen[0][seen[0].indexOf("--cacert") + 1], "/tmp/test-only-inep-bundle.pem");
  assert.equal(seen[1].includes("--cacert"), false);
  for (const args of seen) assert.equal(args.includes("--insecure") || args.includes("-k"), false);
});

test("the Inep bundle starts from the authorities curl would use by default", () => {
  assert.equal(systemCaBundle({ CURL_CA_BUNDLE: "/a.pem", SSL_CERT_FILE: "/b.pem" }), "/a.pem");
  assert.equal(systemCaBundle({ SSL_CERT_FILE: "/b.pem" }), "/b.pem");
  assert.equal(
    systemCaBundle({}, (file: string) => file === "/etc/ssl/cert.pem"),
    "/etc/ssl/cert.pem",
  );
  assert.throws(() => systemCaBundle({}, () => false), /não encontrado/);
});

test("redirect bounds and HTTP failures cannot produce successful download receipts", async () => {
  let calls = 0;
  await assert.rejects(
    downloadPdf(url, "unused", validateDownloadUrl, {
      run: async () => {
        calls++;
        return { stdout: "302\n" + url };
      },
    }),
    /Limite/,
  );
  assert.equal(calls, 4);
  await assert.rejects(
    downloadPdf(url, "unused", validateDownloadUrl, {
      run: async () => ({ stdout: "503\n" }),
    }),
    /HTTP 503/,
  );
});

test("catalog downloads resume known and unreviewed files without replacing existing bytes", async () => {
  const output = await mkdtemp(join(tmpdir(), "source-download-test-"));
  const docs = [
    {
      id: "known-fixture",
      year: 2021,
      officialUrl: url,
      mirrorUrl: mirror,
      sha256,
      byteSize: bytes.length,
    },
    { id: "unknown-fixture", year: 2024, officialUrl: url, sha256: null },
  ];
  let calls = 0;
  const download = async (_url, file) => {
    calls++;
    await writeFile(file, bytes);
    return _url;
  };
  try {
    const first = await downloadCatalog({ output, source: "official" }, docs, {
      download,
    });
    assert.deepEqual(
      first.map((r) => r.status),
      ["DOWNLOADED_MATCHED_COPY", "DOWNLOADED_UNREVIEWED"],
    );
    const second = await downloadCatalog({ output, source: "official" }, docs, {
      download,
    });
    assert.deepEqual(
      second.map((r) => r.status),
      ["CACHED_MATCHED_COPY", "CACHED_UNREVIEWED"],
    );
    assert.equal(calls, 2);
    assert.ok(second.every((r) => r.reviewed === false));
    const file = join(output, "2021/known-fixture.pdf");
    await writeFile(file, "user data to preserve");
    const failed = await downloadCatalog(
      { output, source: "official" },
      docs.slice(0, 1),
      { download },
    );
    assert.equal(failed[0].status, "FAILED");
    assert.equal(await readFile(file, "utf8"), "user data to preserve");
    assert.equal(calls, 2);
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

test("a mismatched downloaded hash is quarantined and never replaces the expected document", async () => {
  const output = await mkdtemp(join(tmpdir(), "source-download-test-"));
  try {
    const results = await downloadCatalog(
      { output, source: "official" },
      [
        {
          id: "changed-fixture",
          year: 2021,
          officialUrl: url,
          sha256: "0".repeat(64),
        },
      ],
      {
        download: async (_url, file) => {
          await writeFile(file, bytes);
          return _url;
        },
      },
    );
    assert.equal(results[0].status, "FAILED");
    assert.equal(results[0].quarantineFile, `quarantine/${sha256}.pdf`);
    assert.equal(
      (await readFile(join(output, results[0].quarantineFile))).equals(bytes),
      true,
    );
    await assert.rejects(readFile(join(output, "2021/changed-fixture.pdf")), {
      code: "ENOENT",
    });
    assert.equal(
      (await readdir(output)).some((name) => name.startsWith(".download-")),
      false,
    );
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

test("downloads reject symlink escapes and never follow predictable receipt temporary paths", async () => {
  const root = await mkdtemp(join(tmpdir(), "source-path-test-"));
  const output = join(root, "downloads");
  const outside = join(root, "outside");
  const document = { id: "path-fixture", year: 2021, officialUrl: url, sha256 };
  let calls = 0;
  const download = async (_url, file) => {
    calls++;
    await writeFile(file, bytes);
    return _url;
  };
  try {
    await mkdir(output);
    await mkdir(outside);
    const sentinel = join(outside, "preserve.txt");
    await writeFile(sentinel, "external user data");
    await symlink(sentinel, join(output, "download-report.json.tmp"));
    await symlink(outside, join(output, "2021"), "dir");
    const options = { output, source: "official" };
    let result = await downloadCatalog(options, [document], { download });
    assert.equal(result[0].status, "FAILED");
    assert.equal(calls, 0);
    assert.deepEqual(await readdir(outside), ["preserve.txt"]);
    assert.equal(await readFile(sentinel, "utf8"), "external user data");

    await rm(join(output, "2021"));
    await mkdir(join(output, "2021"));
    await symlink(sentinel, join(output, "2021/path-fixture.pdf"));
    result = await downloadCatalog(options, [document], { download });
    assert.equal(result[0].status, "FAILED");
    assert.equal(calls, 0);
    await rm(join(output, "2021/path-fixture.pdf"));
    await symlink(outside, join(output, "quarantine"), "dir");
    result = await downloadCatalog(
      options,
      [{ ...document, sha256: "0".repeat(64) }],
      { download },
    );
    assert.equal(result[0].status, "FAILED");
    assert.deepEqual(await readdir(outside), ["preserve.txt"]);

    await rm(join(output, "download-report.json"));
    await symlink(sentinel, join(output, "download-report.json"));
    await assert.rejects(
      downloadCatalog(options, [document], { download }), /symlink/,
    );
    assert.equal(await readFile(sentinel, "utf8"), "external user data");
    assert.equal(
      (await readdir(output)).some((name) => /^\.(download|receipt)-/.test(name)),
      false,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("failed attempts preserve successful receipts so unreviewed downloads can resume after restoration", async () => {
  const output = await mkdtemp(join(tmpdir(), "source-receipt-test-"));
  const document = {
    id: "unreviewed-fixture", year: 2024, officialUrl: url, sha256: null,
  };
  const options = { output, source: "official" };
  let calls = 0;
  const download = async (_url, file) => {
    calls++;
    await writeFile(file, bytes);
    return _url;
  };
  try {
    const first = await downloadCatalog(options, [document], { download });
    assert.equal(first[0].status, "DOWNLOADED_UNREVIEWED");
    const receiptFile = join(output, "download-report.json");
    const successful = JSON.parse(await readFile(receiptFile, "utf8")).results[0];
    const failed = await downloadCatalog(
      { ...options, source: "mirror" }, [document], { download },
    );
    assert.equal(failed[0].status, "FAILED");
    let saved = JSON.parse(await readFile(receiptFile, "utf8")).results[0];
    const { lastAttempt, ...preserved } = saved;
    assert.deepEqual(preserved, successful);
    assert.equal(lastAttempt.status, "FAILED");
    assert.equal(lastAttempt.message, failed[0].message);

    const file = join(output, "2024/unreviewed-fixture.pdf");
    await writeFile(file, "%PDF-1.7\nchanged user bytes\n");
    const corrupt = await downloadCatalog(options, [document], { download });
    assert.equal(corrupt[0].status, "FAILED");
    saved = JSON.parse(await readFile(receiptFile, "utf8")).results[0];
    assert.equal(saved.sha256, sha256);
    assert.equal(saved.status, "DOWNLOADED_UNREVIEWED");
    assert.equal(saved.lastAttempt.status, "FAILED");
    await writeFile(file, bytes);
    const resumed = await downloadCatalog(options, [document], { download });
    assert.equal(resumed[0].status, "CACHED_UNREVIEWED");
    assert.equal(resumed[0].downloadUrl, url);
    assert.equal(calls, 1);
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

test("the curated inventory distinguishes retrieved copies from pending links and uses unique safe file IDs", async () => {
  const manifest = JSON.parse(
    await readFile(
      new URL("../data/official-sources.json", import.meta.url),
      "utf8",
    ),
  );
  const ids = new Set();
  for (const document of manifest.documents) {
    assert.equal(ids.has(document.id), false);
    ids.add(document.id);
    assert.match(document.id, /^[a-z0-9-]{1,150}$/);
    assert.equal(
      validateDownloadUrl(document.officialUrl),
      document.officialUrl,
    );
    assert.equal(
      document.officialUrl,
      document.listedOfficialUrl.replace(/^http:/, "https:"),
    );
    assert.equal(document.reviewed, false);
    if (document.status === "DOWNLOADED_MIRROR") {
      assert.match(document.sha256, /^[a-f0-9]{64}$/);
      assert.ok(document.byteSize > 5 && document.pageCount > 0);
      assert.equal(validateDownloadUrl(document.mirrorUrl), document.mirrorUrl);
    } else if (document.status === "DOWNLOADED_OFFICIAL") {
      assert.match(document.sha256, /^[a-f0-9]{64}$/);
      assert.ok(document.byteSize > 5 && document.pageCount > 0);
      assert.equal(document.mirrorUrl, null);
    } else {
      assert.equal(document.sha256, null);
      assert.equal(document.pageCount, null);
    }
  }
});

test("local bundle import rejects path traversal and symlinks escaping the selected directory", async () => {
  const { bundleFile } = await import("../scripts/import-sources.mjs");
  const { mkdir, symlink } = await import("node:fs/promises");
  const root = await mkdtemp(join(tmpdir(), "source-bundle-test-"));
  try {
    const directory = join(root, "bundle");
    await mkdir(join(directory, "2021"), { recursive: true });
    const outside = join(root, "outside.pdf");
    await writeFile(outside, bytes);
    await symlink(outside, join(directory, "2021/escape-fixture.pdf"));
    await assert.rejects(
      bundleFile(directory, { id: "escape-fixture", year: 2021 }),
      /fora da pasta/,
    );
    await assert.rejects(
      bundleFile(directory, { id: "../outside", year: 2021 }),
      /inválido/,
    );
    const inside = join(directory, "2021/inside-fixture.pdf");
    await writeFile(inside, bytes);
    assert.equal(
      await bundleFile(directory, { id: "inside-fixture", year: 2021 }),
      inside,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("every catalog document declares its family and course, and the batch import passes both", async () => {
  const { importArguments } = await import("../scripts/import-sources.mjs");
  const { familyOfCatalog } = await import("../apps/api/src/exam-families.js");
  const flag = (flags: string[], name: string) => flags[flags.indexOf(name) + 1];
  const expected: Record<string, string> = { ENADE: "ENADE", ENADE_LICENCIATURAS: "ENADE", PND: "PND" };
  for (const file of ["official-sources.json", "auxiliary-sources.json"]) {
    const { documents } = JSON.parse(await readFile(new URL(`../data/${file}`, import.meta.url), "utf8"));
    for (const document of documents) {
      assert.ok(document.family in expected, `${document.id}: família ${document.family}`);
      assert.match(document.course, /^[a-z][a-z0-9-]{1,39}$/, `${document.id}: curso`);
      const flags = importArguments(document, "/pacote/prova.pdf", undefined);
      assert.equal(flag(flags, "--family"), expected[document.family], document.id);
      assert.equal(flag(flags, "--family"), familyOfCatalog(document.family).id, document.id);
      assert.equal(flag(flags, "--course"), document.course, document.id);
      assert.equal(flags.includes("--actor"), false);
    }
  }
  // Sem família e curso no documento, valem ENADE e computacao, como no acervo anterior.
  const legacy = importArguments({ id: "x", officialUrl: url, kind: "EXAM", year: 2021, area: "Computação",
    modality: "BACHARELADO", title: "x" }, "/pacote/x.pdf", "00000000-0000-4000-8000-000000000001");
  assert.deepEqual([flag(legacy, "--family"), flag(legacy, "--course"), flag(legacy, "--actor")],
    ["ENADE", "computacao", "00000000-0000-4000-8000-000000000001"]);
  assert.throws(() => importArguments({ family: "ENADE", course: "Computação" }, "/x.pdf", undefined), /Curso inválido/);
});

test("SBC uploads are accepted for POSCOMP and nothing else on its hosts", () => {
  for (const accepted of [
    "https://www.sbc.org.br/wp-content/uploads/2025/02/0905.001_Exame_POSCOMP_2024.pdf",
    "https://sbc.org.br/wp-content/uploads/2024/07/Gabarito_Definitivo_2022.pdf",
  ]) assert.equal(validateDownloadUrl(accepted), accepted);
  for (const rejected of [
    "http://www.sbc.org.br/wp-content/uploads/2025/02/prova.pdf",
    "https://www.sbc.org.br/poscomp/prova.pdf",
    "https://www.sbc.org.br/wp-content/uploads/2025/prova.pdf",
    "https://www.sbc.org.br/wp-content/uploads/2025/02/prova.pdf?download=1",
    "https://www.sbc.org.br/wp-content/uploads/2025/02/pasta/prova.pdf",
    "https://www.sbc.org.br.example.com/wp-content/uploads/2025/02/prova.pdf",
    "https://portal.sbc.org.br/wp-content/uploads/2025/02/prova.pdf",
  ]) assert.throws(() => validateDownloadUrl(rejected), /não permitido/, rejected);
});

test("the POSCOMP catalog joins the source flow with unique ids and allowed URLs", async () => {
  const { allCatalogDocuments, loadCatalog } = await import("../scripts/lib/source-catalogs.mjs");
  const { sourceCatalog } = await import("../apps/api/src/source-catalog.js");
  await assert.rejects(loadCatalog("enem"), /Catálogo desconhecido: enem/);
  const all = await allCatalogDocuments();
  assert.equal(new Set(all.map((document: { id: string }) => document.id)).size, all.length);
  const { documents } = await loadCatalog("poscomp");
  for (const document of documents) {
    assert.match(document.id, /^poscomp-[a-z0-9-]{1,140}$/);
    assert.deepEqual([document.family, document.course, document.modality], ["POSCOMP", "computacao", "POS_GRADUACAO"], document.id);
    assert.match(document.sha256, /^[a-f0-9]{64}$/, document.id);
    for (const link of [document.officialUrl, document.mirrorUrl].filter(Boolean))
      assert.equal(validateDownloadUrl(link), link, document.id);
  }
  // A API lista o que pode virar fonte: documento só de espelho entra com a
  // página oficial do POSCOMP (migration 038), sem mudar o catálogo.
  const api = new Map((await sourceCatalog()).map((document) => [document.id, document]));
  for (const document of documents)
    assert.equal(api.get(document.id)?.officialUrl, document.officialUrl ?? "https://www.sbc.org.br/poscomp/", document.id);
  assert.equal(api.get("poscomp-2024-exam")?.family, "POSCOMP");
});

test("the batch import skips a catalog document without an official URL", async () => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const directory = await mkdtemp(join(tmpdir(), "import-sources-"));
  try {
    const failure = await promisify(execFile)(process.execPath,
      ["--import", "tsx", "scripts/import-sources.mjs", "--directory", directory, "--catalog", "poscomp", "--years", "2026"],
      { encoding: "utf8" }).then(() => null, (error) => error);
    assert.equal(failure?.code, 1, "documento sem fonte oficial devolve exit 1");
    const report = JSON.parse(failure.stdout);
    assert.deepEqual([report.documents, report.imported, report.failed], [2, 0, 2]);
    for (const result of report.results) assert.match(result.error, /Sem URL oficial no catálogo/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
