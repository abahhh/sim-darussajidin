import { daysAgoDate, type DemoSeedContext } from './context.js';

export async function seedTahfizh(ctx: DemoSeedContext) {
  const { prisma, schoolId, adminUserId, students } = ctx;
  const student = students[0];
  if (!student) return;
  const enabled = await prisma.schoolModule.findFirst({ where: { schoolId, moduleKey: 'tahfizh', enabled: true } });
  if (!enabled) return;
  const note = 'Contoh setoran Tahfizh (data demo)';
  if (await prisma.tahfizhRecord.findFirst({ where: { schoolId, note } })) return;
  await prisma.tahfizhRecord.create({
    data: { schoolId, studentId: student.id, recordedById: adminUserId, date: daysAgoDate(1), kind: 'MUROJAAH_BAID', grade: 'MUMTAZ', pageFrom: 1, pageTo: 4, note },
  });
}
