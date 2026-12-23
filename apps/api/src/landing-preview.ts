import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { examCovers } from "./exam-covers.js";
import { HOME_FAN } from "./home-fan.js";
import { escapeMarkup, type ServerPage } from "./page-head.js";
import type { PublicCatalog } from "./public-catalog.js";
import { programList } from "./study-program.js";
import type { Track } from "./track-catalog.js";

/** A mesma capa que abre o leque. Sem capa ou sem acervo, vale a entrada normal do app. */
export function landingPreview(root: string, origin: string) {
  const file = join(root, ".templates/landing-preview.html");
  const html = existsSync(file) ? readFileSync(file, "utf8") : null;
  return async (tracks: Track[], catalog: PublicCatalog): Promise<ServerPage | null> => {
    if (!html) return null;
    const covers = await examCovers();
    const editions = tracks.flatMap(t => catalog.tracks.find(item => item.id === t.id)?.editions ?? []);
    const covered = editions.filter(e => covers.byExam.get(e.examSha256)?.titlePage);
    const front = HOME_FAN.map(path => covered.find(e => e.path === path)).find(Boolean) ?? covered[0];
    if (!front) return null;
    const [image, large] = covers.byExam.get(front.examSha256)?.images ?? [];
    if (!image) return null;
    const active = tracks.filter(t => t.available && t.counts.official > 0);
    const course = active[0]?.course;
    const shared = course && active.every(t => t.course.slug === course.slug);
    const track = tracks.find(t => t.id === front.trackId);
    const family = track?.family;
    const program = programList(editions.filter(e => e.trackId === front.trackId)).find(p => p.paths.includes(front.path));
    const choice = program ? [program.name, program.degree].filter(Boolean).join(" · ") : track?.name ?? front.label;
    const edition = `${family?.name ?? ""} ${front.year}`.trim();
    const label = shared && family ? family.name + " " + front.shortLabel : front.label;
    const lead = shared ? `Questões oficiais de ${course.name} com gabarito. Grátis, sem cadastro.`
      : "Questões oficiais com gabarito. Grátis, sem cadastro.";
    // Um só passe sobre o modelo estático. Valores do acervo não viram marcadores.
    const fields: Record<string, string> = { lead, label, choice, edition, path: front.path, image: image.url, large: large?.url ?? image.url };
    const preview = html.replace(/<template>(.*?)<\/template>|{{(\w+)}}/gs, (_, link, name) => {
      if (!link) return escapeMarkup(fields[name]);
      return editions.map(item => link.replace(/{{(editionPath|editionLabel)}}/g,
        (_: string, key: string) => escapeMarkup(key === "editionPath" ? item.path : item.label))).join("");
    });
    return {
      head: { title: "Caderno · provas oficiais com gabarito, questão por questão", description: lead, url: origin + "/" },
      preview,
      prioritizePreview: true,
    };
  };
}
