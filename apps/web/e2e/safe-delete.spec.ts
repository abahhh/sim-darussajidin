import { expect, test } from '@playwright/test';

import { loginAs } from './helpers.ts';

const ADMIN = 'admin@e2e.test';

test.describe.serial('Safe Delete & Bulk Delete UI (Playwright E2E)', () => {
  test('admin dapat menghapus banyak siswa sekaligus (bulk delete) dan menghapus wali murid & jenis biaya', async ({
    page,
  }) => {
    await loginAs(page, ADMIN);

    // 1. Students Bulk Delete
    await page.goto('/core/students');
    await expect(page.getByRole('heading', { name: 'Siswa' })).toBeVisible();

    for (const [nis, name] of [
      ['990001', 'Siswa Hapus Satu'],
      ['990002', 'Siswa Hapus Dua'],
    ] as const) {
      await page.getByRole('button', { name: 'Tambah siswa' }).first().click();
      await page.getByLabel('NIS', { exact: true }).fill(nis);
      await page.getByLabel('Nama lengkap').fill(name);
      await page.getByRole('button', { name: 'Simpan siswa' }).click();
      await expect(page.getByRole('cell', { name, exact: true })).toBeVisible();
    }

    // Select both rows via checkbox
    const row1 = page.getByRole('row', { name: /Siswa Hapus Satu/ });
    const row2 = page.getByRole('row', { name: /Siswa Hapus Dua/ });
    await row1.getByRole('checkbox').click();
    await row2.getByRole('checkbox').click();

    await page.getByRole('button', { name: /Hapus Terpilih \(2\)/ }).click();
    await page.getByRole('button', { name: 'Hapus 2 Siswa' }).click();

    await expect(page.getByRole('cell', { name: 'Siswa Hapus Satu', exact: true })).toHaveCount(0);
    await expect(page.getByRole('cell', { name: 'Siswa Hapus Dua', exact: true })).toHaveCount(0);

    // 2. Guardian Safe Delete
    await page.goto('/core/guardians');
    await expect(page.getByRole('heading', { name: 'Wali murid' })).toBeVisible();

    await page.getByRole('button', { name: 'Tambah wali' }).first().click();
    await page.getByLabel('Nama lengkap').fill('Wali Hapus Uji');
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByRole('cell', { name: 'Wali Hapus Uji', exact: true })).toBeVisible();

    const guardianRow = page.getByRole('row', { name: /Wali Hapus Uji/ });
    await guardianRow.getByRole('button', { name: /Aksi lain untuk Wali Hapus Uji/ }).click();
    await page.getByRole('menuitem', { name: 'Hapus' }).click();
    await page.getByRole('button', { name: 'Hapus', exact: true }).click();
    await expect(page.getByRole('cell', { name: 'Wali Hapus Uji', exact: true })).toHaveCount(0);

    // 3. Finance Fee Type Safe Delete
    await page.goto('/finance/fee-types');
    await expect(page.getByRole('heading', { name: 'Jenis biaya' })).toBeVisible();

    await page.getByRole('button', { name: 'Tambah jenis biaya' }).first().click();
    await page.getByLabel('Kode').fill('UJI99');
    await page.getByLabel('Nama').fill('Biaya Uji Hapus');
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByRole('cell', { name: 'Biaya Uji Hapus', exact: true })).toBeVisible();

    const feeRow = page.getByRole('row', { name: /Biaya Uji Hapus/ });
    await feeRow.getByRole('button', { name: /Aksi lain untuk Biaya Uji Hapus/ }).click();
    await page.getByRole('menuitem', { name: 'Hapus' }).click();
    await page.getByRole('button', { name: 'Hapus', exact: true }).click();
    await expect(page.getByRole('cell', { name: 'Biaya Uji Hapus', exact: true })).toHaveCount(0);
  });
});
