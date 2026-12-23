import { Injectable } from "@angular/core";
import { cropLayout } from "./crop-layout";
import type { PageLayout } from "./page-layout";

const REMEMBERED = 24;
/** 200 dpi ≈ 1,9 px por px CSS: a escala de impressão usada em telas largas. */
export const PRINT_SCALE = 1.9;

/** Mede cada recorte uma vez. O endereço contém o hash do arquivo, então a medida não envelhece. */
@Injectable({ providedIn: "root" })
export class CropLayoutService {
  private readonly measured = new Map<string, PageLayout | null>();

  /** Medida já feita. `undefined` enquanto o recorte não passou por aqui. */
  known(url: string): PageLayout | null | undefined {
    return this.measured.get(url);
  }

  /** Mede antes de a questão aparecer, para a folha entrar já na primeira pintura. */
  prepare(image: HTMLImageElement) {
    if (image.naturalWidth && innerWidth < image.naturalWidth / PRINT_SCALE) this.of(image);
  }

  /** Nulo quando o recorte deve ser exibido como foi impresso. */
  of(image: HTMLImageElement): PageLayout | null {
    const url = image.getAttribute("src")!;
    const known = this.measured.get(url);
    if (known !== undefined) return known;
    const layout = measure(image);
    if (this.measured.size >= REMEMBERED) this.measured.delete(this.measured.keys().next().value!);
    this.measured.set(url, layout);
    return layout;
  }
}

function measure(image: HTMLImageElement): PageLayout | null {
  const { naturalWidth: width, naturalHeight: height } = image;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0);
    return cropLayout(luminance(context.getImageData(0, 0, width, height).data), width, height);
  } catch {
    // Sem memória ou com leitura de canvas bloqueada, o original continua disponível.
    return null;
  }
}

function luminance(rgba: Uint8ClampedArray): Uint8Array {
  const gray = new Uint8Array(rgba.length / 4);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    gray[i] = (rgba[p] * 299 + rgba[p + 1] * 587 + rgba[p + 2] * 114) / 1000;
  }
  return gray;
}
