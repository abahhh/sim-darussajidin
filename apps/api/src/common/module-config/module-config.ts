import { BadRequestException, Logger } from '@nestjs/common';
import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client.js';
import type { Access } from '../../modules/access/permissions/access.js';
import type { ModuleKey } from '../../modules/access/permissions/permissions.js';
import type { AuditService } from '../../modules/audit/logs/audit.service.js';
import type { PrismaService } from '../../prisma/prisma.service.js';

const configLogger = new Logger('ModuleConfig');

/**
 * Mem-parse konfigurasi object berbasis Zod secara aman per-field:
 * jika 1 field korup/tidak valid, hanya field tersebut yang jatuh ke default,
 * sedangkan semua field lain yang valid tetap dipertahankan (tidak menghapus seluruh config).
 */
export function parseObjectConfigSafely<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  raw: unknown,
  label = 'module',
): z.infer<z.ZodObject<T>> {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const parsed = schema.safeParse(input);
  if (parsed.success) return parsed.data;

  const defaults = schema.parse({}) as Record<string, unknown>;
  const recovered: Record<string, unknown> = { ...defaults };
  const record = input as Record<string, unknown>;
  const droppedFields: string[] = [];

  for (const [key, fieldSchema] of Object.entries(schema.shape) as [string, z.ZodType][]) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) continue;
    const fieldResult = fieldSchema.safeParse(record[key]);
    if (fieldResult.success) {
      recovered[key] = fieldResult.data;
    } else {
      droppedFields.push(key);
    }
  }

  if (droppedFields.length > 0) {
    configLogger.warn(
      `Sebagian field config ${label} tidak valid dan dikembalikan ke default: ${droppedFields.join(', ')}`,
    );
  }

  return recovered as z.infer<z.ZodObject<T>>;
}

export function parseModuleConfig<S extends z.ZodType>(schema: S, raw: unknown): z.infer<S> {
  if (schema instanceof z.ZodObject) {
    return parseObjectConfigSafely(schema, raw) as z.infer<S>;
  }
  const parsed = schema.safeParse(raw && typeof raw === 'object' ? raw : {});
  return parsed.success ? parsed.data : schema.parse({});
}

export async function readModuleConfig<S extends z.ZodType>(
  prisma: PrismaService | Prisma.TransactionClient,
  schoolId: string,
  moduleKey: ModuleKey,
  schema: S,
): Promise<z.infer<S>> {
  const mod = await prisma.schoolModule.findUnique({
    where: { schoolId_moduleKey: { schoolId, moduleKey } },
    select: { config: true },
  });
  return parseModuleConfig(schema, mod?.config);
}

export async function writeModuleConfig<S extends z.ZodType>(
  prisma: PrismaService,
  audit: AuditService,
  access: Access,
  moduleKey: ModuleKey,
  schema: S,
  body: unknown,
  label: string,
): Promise<z.infer<S>> {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: `Pengaturan ${label} tidak valid`,
      details: parsed.error.issues.map((i) => ({
        field: i.path.join('.') || 'config',
        messages: [i.message],
      })),
    });
  }
  const before = await readModuleConfig(prisma, access.schoolId, moduleKey, schema);
  await prisma.$transaction(async (tx) => {
    await tx.schoolModule.update({
      where: { schoolId_moduleKey: { schoolId: access.schoolId, moduleKey } },
      data: { config: parsed.data as Prisma.InputJsonValue },
    });
    await audit.logAccess(tx, access, {
      action: `${moduleKey}.settings.update`,
      entity: 'school_module',
      entityId: moduleKey,
      before,
      after: parsed.data,
    });
  });
  return parsed.data;
}

export async function schoolTimezone(
  prisma: PrismaService | Prisma.TransactionClient,
  schoolId: string,
): Promise<string> {
  const school = await prisma.school.findUniqueOrThrow({
    where: { id: schoolId },
    select: { timezone: true },
  });
  return school.timezone;
}

export async function userNames(
  prisma: PrismaService | Prisma.TransactionClient,
  ids: (string | null | undefined)[],
): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((v): v is string => !!v))];
  if (unique.length === 0) return new Map();
  const rows = await prisma.user.findMany({
    where: { id: { in: unique } },
    select: { id: true, name: true },
  });
  return new Map(rows.map((r) => [r.id, r.name]));
}
