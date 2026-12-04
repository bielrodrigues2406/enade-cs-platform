import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { hashPassword, verifyPassword } from "./password.js";
import { PASSWORD_MAX, PASSWORD_MIN, requireNewPassword } from "./password-policy.js";
import { applyInvitations } from "./roles.js";
import { logActivity, recordActivity, requestIp } from "./activity.js";
import type { ApiRequest, ApiResponse } from "./http-request.js";
import {
  createGuest,
  digest,
  identity,
  issueSession,
  normalizeIpForLimit,
  requireIdentity,
  sessionHash,
  sessionView,
  setSessionCookie,
} from "./session.js";

function evictIfNeeded(map: Map<string, unknown>, maxEntries: number) {
  while (map.size >= maxEntries) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

// Proteção por processo: em rede de câmpus (NAT compartilhado), logins corretos
// devolvem o crédito do IP para não bloquear uma turma inteira, mantendo o
// limite estrito de 10 falhas por e-mail e 150 tentativas não confirmadas por IP.
export class AuthThrottle {
  private windows = new Map<string, { count: number; end: number; logged?: boolean }>();
  private ipKey(req: ApiRequest) {
    return `ip:${digest(normalizeIpForLimit(req?.ip || req?.socket?.remoteAddress))}`;
  }
  check(req: ApiRequest, res: ApiResponse, email: string) {
    const now = Date.now();
    for (const [key, value] of this.windows)
      if (value.end <= now) this.windows.delete(key);
    const keys = [
      [this.ipKey(req), 150],
      [`email:${digest(email)}`, 10],
    ] as const;
    for (const [key, max] of keys) {
      const current = this.windows.get(key);
      if (current && current.count >= max) {
        // Um registro por janela bloqueada, para o ataque não inundar o log.
        if (!current.logged) {
          current.logged = true;
          logActivity({ category: "SECURITY", action: "LOGIN_BLOCKED", subject: key.startsWith("email:") ? email : null,
            detail: key.startsWith("email:") ? `${max} tentativas para o e-mail em 15 min` : `${max} tentativas do IP em 15 min`, ip: requestIp(req) });
        }
        res.setHeader("Retry-After", Math.ceil((current.end - now) / 1000));
        fail(
          "Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.",
          429,
        );
      }
    }
    for (const [key] of keys) {
      const existing = this.windows.get(key);
      if (existing) {
        existing.count++;
      } else {
        evictIfNeeded(this.windows, 10000);
        this.windows.set(key, { count: 1, end: now + 15 * 60000 });
      }
    }
  }
  /** Devolve o crédito do IP quando a senha conferida estava correta (evita bloqueio por NAT do câmpus). */
  refund(req: ApiRequest, email?: string) {
    for (const key of [this.ipKey(req), ...(email ? [`email:${digest(email)}`] : [])]) {
      const current = this.windows.get(key);
      if (!current) continue;
      if (current.count <= 1) this.windows.delete(key);
      else current.count--;
    }
  }
}
// Sessões de visitante: limite por IP contra encher o banco com identidades
// vazias (auditoria de 31/10, C3). Generoso porque um laboratório do câmpus
// inteiro sai por um IP só; um navegador reaproveita a própria sessão.
const GUEST_SESSIONS_PER_IP = 600;
const GUEST_WINDOW_MS = 15 * 60000;
class GuestThrottle {
  private windows = new Map<string, { count: number; end: number; logged?: boolean }>();
  check(req: ApiRequest, res: ApiResponse) {
    const now = Date.now();
    for (const [key, value] of this.windows) if (value.end <= now) this.windows.delete(key);
    const key = digest(normalizeIpForLimit(req?.ip || req?.socket?.remoteAddress));
    const current = this.windows.get(key);
    if (current && current.count >= GUEST_SESSIONS_PER_IP) {
      if (!current.logged) {
        current.logged = true;
        logActivity({ category: "SECURITY", action: "GUEST_LIMITED", detail: `${GUEST_SESSIONS_PER_IP} sessões novas do IP em 15 min`, ip: requestIp(req) });
      }
      res.setHeader("Retry-After", Math.ceil((current.end - now) / 1000));
      fail("Muitas sessões novas a partir desta rede. Aguarde alguns minutos.", 429);
    }
    if (current) {
      current.count++;
    } else {
      evictIfNeeded(this.windows, 10000);
      this.windows.set(key, { count: 1, end: now + GUEST_WINDOW_MS });
    }
  }
}
/** E-mail normalizado (minúsculas, sem espaços) ou erro 400. */
export function emailAddress(input: unknown) {
  const email = typeof input === "string" ? input.trim().toLowerCase() : "";
  if (
    email.length > 254 ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(
      email,
    )
  )
    fail("Informe um e-mail válido.", 400);
  return email;
}
export function credentials(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    fail("Informe e-mail e senha.", 400);
  const { email: input, password } = body as Record<string, unknown>;
  const email = emailAddress(input);
  if (
    typeof password !== "string" ||
    [...password].length < PASSWORD_MIN ||
    [...password].length > PASSWORD_MAX
  )
    fail(`A senha deve ter de ${PASSWORD_MIN} a ${PASSWORD_MAX} caracteres.`, 400);
  return { email, password: password as string };
}
// O nome é obrigatório: aparece no topo, na turma e para quem corrige.
// A matrícula é opcional e liga a conta à lista da turma (D13).
export function profile(body: unknown) {
  const { name, enrollment } = (body ?? {}) as Record<string, unknown>;
  const cleanName = typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  const cleanEnrollment = typeof enrollment === "string" ? enrollment.trim().toUpperCase() : "";
  if (cleanName.length < 2 || cleanName.length > 120)
    fail("Informe seu nome, com 2 a 120 caracteres.", 400);
  if (enrollment !== undefined && (typeof enrollment !== "string" || (cleanEnrollment && !/^[A-Z]{2}[0-9]{6,8}X?$/.test(cleanEnrollment))))
    fail("Matrícula inválida. Use duas letras e os números, por exemplo PE3012345.", 400);
  return { name: cleanName, enrollment: cleanEnrollment || null };
}
@Controller("api")
export class AuthController {
  private throttle = new AuthThrottle();
  private guests = new GuestThrottle();

  @Post("session") async session(
    @Req() req: ApiRequest,
    @Res({ passthrough: true }) res: ApiResponse,
  ) {
    const existing = await identity(req);
    if (existing) return sessionView(existing);
    this.guests.check(req, res);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const token = await createGuest(client);
      await client.query("COMMIT");
      setSessionCookie(res, token);
      return { mode: "guest" };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  @Get("auth/me") async me(@Req() req: ApiRequest) {
    return sessionView(await requireIdentity(req));
  }

  @Post("auth/register") async register(
    @Req() req: ApiRequest,
    @Res({ passthrough: true }) res: ApiResponse,
    @Body() body: unknown,
  ) {
    const { email, password } = credentials(body);
    const { name, enrollment } = profile(body);
    requireNewPassword(password, { email, name, enrollment });
    this.throttle.check(req, res, email);
    const current = await requireIdentity(req);
    if (current.email)
      fail("Você já está em uma conta. Saia antes de criar outra.", 409);
    const encoded = await hashPassword(password);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const guest = await requireIdentity(req, client, true);
      if (guest.email) fail("Você já está em uma conta.", 409);
      await client.query(
        "SELECT id FROM study_identity WHERE id=$1 FOR UPDATE",
        [guest.id],
      );
      if (enrollment && (await client.query("SELECT 1 FROM account WHERE enrollment=$1", [enrollment])).rowCount)
        fail("Essa matrícula já está ligada a outra conta.", 409);
      const created = await client.query(
        "INSERT INTO account(identity_id,email,password_hash,display_name,enrollment) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING identity_id",
        [guest.id, email, encoded, name, enrollment],
      );
      if (!created.rowCount)
        fail(
          "Não foi possível cadastrar esse e-mail. Se você já tem conta, entre com sua senha.",
          409,
        );
      await applyInvitations(client, guest.id, email);
      await recordActivity(client, { category: "ACCESS", action: "REGISTER", actorId: guest.id, subject: email, ip: requestIp(req) });
      // Rotate all guest credentials. A leaked anonymous token must not gain account access.
      await client.query("DELETE FROM browser_session WHERE identity_id=$1", [
        guest.id,
      ]);
      const token = await issueSession(client, guest.id);
      await client.query("COMMIT");
      setSessionCookie(res, token);
      return { mode: "account", email, name };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  @Post("auth/login") @HttpCode(200) async login(
    @Req() req: ApiRequest,
    @Res({ passthrough: true }) res: ApiResponse,
    @Body() body: unknown,
  ) {
    const { email, password } = credentials(body);
    this.throttle.check(req, res, email);
    const current = await requireIdentity(req);
    if (current.email)
      fail("Você já está em uma conta. Saia antes de entrar em outra.", 409);
    const account = (
      await db.query<{ identity_id: string; password_hash: string; display_name: string | null }>(
        "SELECT identity_id,password_hash,display_name FROM account WHERE email=$1",
        [email],
      )
    ).rows[0];
    if (!(await verifyPassword(password, account?.password_hash)) || !account) {
      logActivity({ category: "ACCESS", action: "LOGIN_FAILED", actorId: account?.identity_id, subject: email, ip: requestIp(req) });
      fail("E-mail ou senha incorretos.", 401);
    }
    this.throttle.refund(req, email);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const guest = await requireIdentity(req, client, true);
      if (guest.email) fail("Você já está em uma conta.", 409);
      await client.query("DELETE FROM browser_session WHERE token_hash=$1", [
        guest.tokenHash,
      ]);
      const token = await issueSession(client, account.identity_id);
      await recordActivity(client, { category: "ACCESS", action: "LOGIN", actorId: account.identity_id, subject: email, ip: requestIp(req) });
      await client.query("COMMIT");
      setSessionCookie(res, token);
      return { mode: "account", email, name: account.display_name };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  @Post("auth/logout") @HttpCode(200) async logout(
    @Req() req: ApiRequest,
    @Res({ passthrough: true }) res: ApiResponse,
  ) {
    const tokenHash = sessionHash(req);
    if (!tokenHash) return { mode: "guest" };
    this.guests.check(req, res);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      // DELETE locks the current session, serializing with in-flight answer saves.
      const deleted = await client.query(
        "DELETE FROM browser_session WHERE token_hash=$1",
        [tokenHash],
      );
      if (!deleted.rowCount) {
        await client.query("ROLLBACK");
        return { mode: "guest" };
      }
      const token = await createGuest(client);
      await client.query("COMMIT");
      if (process.env.NODE_ENV === "production") {
        res.setHeader("Clear-Site-Data", '"cache"');
      }
      setSessionCookie(res, token);
      return { mode: "guest" };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
