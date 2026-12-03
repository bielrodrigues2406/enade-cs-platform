import { Controller, Get } from "@nestjs/common";
import { EXAM_FAMILIES, enabledFamilies } from "./exam-families.js";

// Famílias servidas por esta instância, para o seletor de exame (PR 2b).
// Pública: só configuração, sem dado de conta.
@Controller("api/exam-families")
export class ExamFamiliesController {
  @Get() list() {
    return {
      families: enabledFamilies().map((id) => {
        const { slug, name, fullName, authorCredit } = EXAM_FAMILIES[id];
        return { id, slug, name, fullName, authorCredit };
      }),
    };
  }
}
