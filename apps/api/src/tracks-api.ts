import { Controller, Get, Param } from "@nestjs/common";
import { fail } from "./api-error.js";
import { listTracks, trackDossier } from "./track-catalog.js";

// Trilhas para o seletor de exame e para a página de cada trilha (ADR-018).
// Públicas: só acervo publicado e contagens, sem dado de conta.
@Controller("api/tracks")
export class TracksController {
  @Get() async list() {
    return { tracks: await listTracks() };
  }

  @Get(":id") async dossier(@Param("id") id: string) {
    if (!/^[a-z][a-z0-9-]{1,59}$/.test(id)) fail("Trilha não encontrada.", 404);
    return trackDossier(id);
  }
}
