// Adapted from Cipansor IMS permits.service.ts (Apache-2.0).
// Copyright 2025-2026 Yayasan Pesantren Cipansor. Modified for Darussajidin.
import { randomInt } from 'node:crypto';

export const TYPES = ['PULANG', 'KELUAR', 'SAKIT', 'KELUARGA', 'OTHER'] as const;
export const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED'] as const;
export const ACTIONS = ['approve', 'reject', 'cancel', 'depart', 'return', 'complete'] as const;
export type PermitType = typeof TYPES[number];
export type PermitAction = typeof ACTIONS[number];
export type PermitStatus = typeof STATUSES[number];
const PERMIT_OFF_CAMPUS_TYPES: PermitType[] = ['PULANG', 'KELUAR', 'KELUARGA'];
export function offCampusOf(type: PermitType, said: boolean | undefined, was = true): boolean {
  if (PERMIT_OFF_CAMPUS_TYPES.includes(type)) return true;
  return said ?? was;
}
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function permitCode(): string {
  let code = 'PMT-';
  for (let i = 0; i < 10; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}
export function canTransition(row: { status: PermitStatus; offCampus: boolean; startDate: Date; endDate: Date; departedAt: Date | null; returnedAt: Date | null }, action: PermitAction, now: Date): boolean {
  if (action === 'approve') return row.status === 'PENDING' && now < row.endDate;
  if (action === 'reject' || action === 'cancel') return row.status === 'PENDING';
  if (row.status !== 'APPROVED') return false;
  if (action === 'depart') return row.offCampus && !row.departedAt && now >= row.startDate && now < row.endDate;
  if (action === 'return') return row.offCampus && !!row.departedAt && !row.returnedAt && now >= row.departedAt;
  return !row.offCampus && now >= row.startDate;
}
