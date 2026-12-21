import { publicCatalog } from "./public-catalog.js";
import { programList, programSources } from "./study-program.js";
import { Controller, Get, Param, Query } from "@nestjs/common";
import { fail } from "./api-error.js";
import { listTracks, trackDossier } from "./track-catalog.js";

// Trilhas para o seletor de exame e para a página de cada trilha (ADR-018).
// Públicas: só acervo publicado e contagens, sem dado de conta.
@Controller("api/tracks")
export class TracksController {
  @Get() async list() {
    const [tracks, catalog] = await Promise.all([listTracks(), publicCatalog()]);
    return { tracks: tracks.map(track => {
      const editions = catalog.tracks.find(t => t.id === track.id)?.editions ?? [];
      const programs = programList(editions);
      return programs.length > 1 ? { ...track, programs } : track;
    }) };
  }

  @Get(":id") async dossier(@Param("id") id: string, @Query("program") program?: unknown) {
    if (!/^[a-z][a-z0-9-]{1,59}$/.test(id)) fail("Trilha não encontrada.", 404);
    return trackDossier(id, await programSources(id, program));
  }
}
