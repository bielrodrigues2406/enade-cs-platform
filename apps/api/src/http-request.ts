/**
 * Contratos estruturais mínimos de requisição e resposta HTTP da API (CQ2-API3).
 * Compatíveis com Express/NestJS em execução e com dublês enxutos nos testes
 * unitários, sem acoplar controladores e middlewares a `any`.
 */

export type CookieOptions = {
  httpOnly?: boolean;
  sameSite?: "strict" | "lax" | "none" | boolean;
  secure?: boolean;
  maxAge?: number;
  path?: string;
};

export interface ApiRequest {
  headers: {
    cookie?: string;
    [name: string]: string | string[] | undefined;
  };
  ip?: string;
  path?: string;
  method?: string;
  query?: Record<string, unknown>;
  socket?: {
    remoteAddress?: string;
  };
}

export interface ApiResponse {
  cookie: (name: string, value: string, options: CookieOptions) => unknown;
  clearCookie?: (name: string, options?: CookieOptions) => unknown;
  setHeader: (name: string, value: string | number | readonly string[]) => unknown;
  status: (code: number) => ApiResponse;
  json: (body: unknown) => unknown;
  send: (body?: unknown) => unknown;
  end?: (body?: unknown) => unknown;
}

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function pgErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object" || !("code" in error)) return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}
