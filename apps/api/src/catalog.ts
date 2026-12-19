import { Controller, Get, Query, Req } from "@nestjs/common";
import { fail } from "./api-error.js";
import { catalogPage, disciplinePage } from "./catalog-page.js";
import { practicePlan } from "./catalog-practice.js";
import { catalogSelection, type QueryParams } from "./catalog-selection.js";
import { disciplineIndex } from "./disciplines.js";
import type { ApiRequest } from "./http-request.js";

function integer(value: unknown, fallback: number, min: number, max: number) {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^(0|[1-9]\d{0,6})$/.test(value))
    fail("Página ou quantidade inválida.", 400);
  const parsed = Number(value);
  if (parsed < min || parsed > max)
    fail("Página ou quantidade inválida.", 400);
  return parsed;
}

@Controller("api/catalog")
export class CatalogController {
  @Get()
  async catalog(@Req() req: ApiRequest, @Query() query: QueryParams) {
    const filters = await catalogSelection(req, query);
    const limit = integer(query.limit, 20, 1, 50);
    const offset = integer(query.offset, 0, 0, 1000000);
    const page = { filters, limit, offset };
    const { discipline, track, search, area, topic, year } = filters;
    if (discipline && !track && !offset && !search && !area && !topic && !year) {
      return disciplinePage(page, discipline.name);
    }
    return catalogPage(page);
  }

  @Get("disciplines")
  index() { return disciplineIndex(); }

  @Get("practice")
  async practice(@Req() req: ApiRequest, @Query() query: QueryParams) {
    const filters = await catalogSelection(req, query);
    if (filters.origin || query.limit !== undefined || query.offset !== undefined)
      fail("Use a busca inteira de questões oficiais.", 400);
    return practicePlan(filters);
  }
}
