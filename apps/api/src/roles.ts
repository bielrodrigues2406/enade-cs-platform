import { Body, Controller, Get, HttpCode, Post, Query, Req } from "@nestjs/common";
import type { PoolClient } from "pg";
import { db } from "./database.js";
import { fail } from "./api-error.js";
import { requireNewPassword } from "./password-policy.js";
import { requireIdentity } from "./session.js";
import { randomUUID } from "node:crypto";
import { credentials, profile } from "./auth.js";
import { hashPassword } from "./password.js";
import { recordActivity } from "./activity.js";
import { asRecord, type ApiRequest } from "./http-request.js";

// Papéis da plataforma (ROLE-1, D14). A curadoria editorial continua em
// curator_role; aqui ficam administração e docência.
export const ROLES = ["ADMIN", "PROFESSOR"] as const;
export type Role = (typeof ROLES)[number];
type Actor = string | null; // nulo: comando administrativo no servidor

const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
const PAGE_SIZE = 25;

export function parseRole(value: unknown): Role {
  if (typeof value !== "string" || !(ROLES as readonly string[]).includes(value))
    fail("Papel inválido.", 400);
  return value as Role;
}
export function parseEmail(value: unknown) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (email.length > 254 || !EMAIL.test(email)) fail("Informe um e-mail válido.", 400);
  return email;
}

export async function rolesOf(identityId: string, client?: PoolClient): Promise<Role[]> {
  const rows = await (client ?? db).query<{ role: Role }>(
    "SELECT role FROM account_role WHERE identity_id=$1 ORDER BY role",
    [identityId],
  );
  return rows.rows.map((row) => row.role);
}

/** Exige conta com o papel; 403 para quem não tem, sem revelar mais nada. */
export async function requireRole(req: ApiRequest, role: Role) {
  const user = await requireIdentity(req);
  if (!user.email || !(await rolesOf(user.id)).includes(role))
    fail("Esta área é restrita.", 403);
  return user;
}

async function record(client: PoolClient, email: string, role: Role, action: string, actor: Actor) {
  await client.query(
    "INSERT INTO role_event(email,role,action,actor_id) VALUES($1,$2,$3,$4)",
    [email, role, action, actor],
  );
  await recordActivity(client, { category: "ROLE", action: `ROLE_${action}`, actorId: actor, subject: email, detail: ROLE_NAMES[role] });
}
const ROLE_NAMES: Record<Role, string> = { ADMIN: "Administração", PROFESSOR: "Professor" };

/**
 * Autoriza um e-mail para um papel. Se a conta já existe, o papel vale na
 * hora; senão fica um convite. Quem se cadastrar com o e-mail reivindica o
 * convite, e o papel só vale quando um administrador confirmar (chamando esta
 * função de novo, já com a conta existente).
 */
export async function authorize(client: PoolClient, email: string, role: Role, actor: Actor) {
  const account = (await client.query<{ id: string }>(
    "SELECT identity_id AS id FROM account WHERE email=$1 FOR SHARE", [email],
  )).rows[0];
  if (account) {
    const granted = await client.query(
      "INSERT INTO account_role(identity_id,role,granted_by) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
      [account.id, role, actor],
    );
    if (granted.rowCount) await record(client, email, role, "GRANTED", actor);
    // Confirmar um convite já reivindicado no cadastro encerra o convite.
    await client.query("DELETE FROM role_invitation WHERE email=$1 AND role=$2", [email, role]);
    return { status: "GRANTED" as const };
  }
  if (!actor) fail("Não há conta com esse e-mail. Crie a conta pelo site antes.", 404);
  const invited = await client.query(
    "INSERT INTO role_invitation(email,role,invited_by) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
    [email, role, actor],
  );
  if (invited.rowCount) await record(client, email, role, "INVITED", actor);
  return { status: "INVITED" as const };
}

/** Remove o papel e o convite pendente do e-mail. */
export async function revoke(client: PoolClient, email: string, role: Role, actor: Actor) {
  const removed = await client.query(
    `DELETE FROM account_role r USING account a
     WHERE a.identity_id=r.identity_id AND a.email=$1 AND r.role=$2`,
    [email, role],
  );
  if (removed.rowCount) await record(client, email, role, "REVOKED", actor);
  const cancelled = await client.query(
    "DELETE FROM role_invitation WHERE email=$1 AND role=$2", [email, role],
  );
  if (cancelled.rowCount) await record(client, email, role, "INVITATION_CANCELLED", actor);
}

/**
 * Cadastro com e-mail convidado: o convite fica "reivindicado" por essa conta e
 * o papel só vale quando um administrador confirmar (o e-mail não é
 * confirmado; auditoria de 31/10, C1).
 */
export async function applyInvitations(client: PoolClient, identityId: string, email: string) {
  const claimed = (await client.query<{ role: Role }>(
    `UPDATE role_invitation SET claimed_by=$2,claimed_at=now() WHERE email=$1 AND claimed_by IS NULL RETURNING role`,
    [email, identityId],
  )).rows;
  for (const invitation of claimed) await record(client, email, invitation.role, "CLAIMED", null);
}

async function inTransaction<T>(work: (client: PoolClient) => Promise<T>) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

@Controller("api")
export class RolesController {
  // Papéis da sessão atual, para a interface decidir o que mostrar.
  @Get("access") async access(@Req() req: ApiRequest) {
    const user = await requireIdentity(req);
    return { roles: user.email ? await rolesOf(user.id) : [] };
  }

  @Get("admin/users") async users(@Req() req: ApiRequest, @Query("q") q = "", @Query("page") page = "1") {
    await requireRole(req, "ADMIN");
    if (typeof q !== "string" || q.length > 120 || !/^[1-9]\d{0,4}$/.test(String(page)))
      fail("Filtro inválido.", 400);
    const offset = (Number(page) - 1) * PAGE_SIZE;
    const result = await db.query(
      `WITH matching AS (
         SELECT a.identity_id AS id,a.email,a.display_name AS name,a.enrollment,a.created_at AS "createdAt",
           COALESCE(array_agg(r.role ORDER BY r.role) FILTER (WHERE r.role IS NOT NULL),'{}') AS roles,
           (SELECT count(*)::int FROM answer x WHERE x.owner_id=a.identity_id) AS answers,
           (SELECT count(*)::int FROM browser_session s WHERE s.identity_id=a.identity_id AND s.expires_at>now()) AS "activeSessions"
         FROM account a LEFT JOIN account_role r ON r.identity_id=a.identity_id
         WHERE a.email NOT LIKE '%@anon.invalid'
           AND ($1='' OR strpos(lower(a.email),lower($1))>0 OR strpos(lower(COALESCE(a.display_name,'')),lower($1))>0
           OR strpos(lower(COALESCE(a.enrollment,'')),lower($1))>0)
         GROUP BY a.identity_id)
       SELECT (SELECT count(*)::int FROM matching) AS total,
         COALESCE((SELECT json_agg(m ORDER BY m."createdAt" DESC) FROM
           (SELECT * FROM matching ORDER BY "createdAt" DESC LIMIT $2 OFFSET $3) m),'[]') AS items,
         COALESCE((SELECT json_agg(i ORDER BY i."createdAt" DESC) FROM
           (SELECT v.email,v.role,v.created_at AS "createdAt",v.claimed_at AS "claimedAt",
              c.display_name AS "claimedName",c.enrollment AS "claimedEnrollment"
            FROM role_invitation v LEFT JOIN account c ON c.identity_id=v.claimed_by) i),'[]') AS invitations`,
      [q.trim(), PAGE_SIZE, offset],
    );
    return { ...result.rows[0], page: Number(page), pageSize: PAGE_SIZE };
  }

  @Post("admin/roles") @HttpCode(200) async grant(@Req() req: ApiRequest, @Body() body: unknown) {
    const payload = asRecord(body);
    const admin = await requireRole(req, "ADMIN");
    const email = parseEmail(payload.email), role = parseRole(payload.role);
    return inTransaction((client) => authorize(client, email, role, admin.id));
  }

  /**
   * Cadastro manual pelo administrador (ex.: um professor sem acesso ao site):
   * cria a conta com uma senha inicial e, se pedido, já com o papel. A pessoa
   * troca a senha em "Meu perfil".
   */
  @Post("admin/accounts") @HttpCode(201) async createAccount(@Req() req: ApiRequest, @Body() body: unknown) {
    const payload = asRecord(body);
    const admin = await requireRole(req, "ADMIN");
    const { email, password } = credentials(body);
    const { name, enrollment } = profile({ name: payload.name ?? "", enrollment: payload.enrollment ?? "" });
    requireNewPassword(password, { email, name, enrollment });
    const role = payload.role ? parseRole(payload.role) : null;
    const encoded = await hashPassword(password);
    return inTransaction(async (client) => {
      if (enrollment && (await client.query("SELECT 1 FROM account WHERE enrollment=$1", [enrollment])).rowCount)
        fail("Essa matrícula já está ligada a outra conta.", 409);
      if ((await client.query("SELECT 1 FROM account WHERE email=$1", [email])).rowCount)
        fail("Esse e-mail já tem conta. Use Autorizar e-mail para dar o papel.", 409);
      const id = randomUUID();
      await client.query("INSERT INTO study_identity(id) VALUES($1)", [id]);
      await client.query(
        "INSERT INTO account(identity_id,email,password_hash,display_name,enrollment) VALUES($1,$2,$3,$4,$5)",
        [id, email, encoded, name, enrollment]);
      await recordActivity(client, { category: "ACCOUNT", action: "ACCOUNT_CREATED", actorId: admin.id, subject: email,
        detail: "Cadastrada pela administração" });
      if (role) await authorize(client, email, role, admin.id);
      return { id, email, role };
    });
  }

  @Post("admin/roles/revoke") @HttpCode(200) async remove(@Req() req: ApiRequest, @Body() body: unknown) {
    const payload = asRecord(body);
    const admin = await requireRole(req, "ADMIN");
    const email = parseEmail(payload.email), role = parseRole(payload.role);
    if (email === admin.email && role === "ADMIN")
      fail("Você não pode remover o próprio acesso de administrador.", 409);
    await inTransaction((client) => revoke(client, email, role, admin.id));
    return { status: "REVOKED" };
  }
}
