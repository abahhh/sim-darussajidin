import { describe, expect, it } from '@jest/globals';
import { parseAttendanceConfig } from '../../modules/attendance/settings/attendance-config.js';
import { parseWebsiteConfig } from '../../modules/blog/website/website-config.js';
import { parseFinanceConfig } from '../../modules/finance/settings/finance-config.js';
import { parseSavingsConfig } from '../../modules/savings/settings/savings-config.js';

describe('Resilient field-level config parsing', () => {
  it('preserves all valid website config fields when one field is corrupted', () => {
    const parsed = parseWebsiteConfig({
      layoutPreset: 'invalid-legacy-theme-name',
      tagline: 'Unggul & Berakhlak',
      heroTitle: 'SMK Ash Shiddiqiyah Balingasal',
      principalName: 'Drs. Ahmad',
      vision: 'Mencetak lulusan berkarakter',
      address: 'Jl. Raya Balingasal No. 1',
      latitude: 'not-a-number',
      showTeachersPublic: true,
    });

    expect(parsed.layoutPreset).toBe('classic');
    expect(parsed.latitude).toBeNull();
    expect(parsed.tagline).toBe('Unggul & Berakhlak');
    expect(parsed.heroTitle).toBe('SMK Ash Shiddiqiyah Balingasal');
    expect(parsed.principalName).toBe('Drs. Ahmad');
    expect(parsed.vision).toBe('Mencetak lulusan berkarakter');
    expect(parsed.address).toBe('Jl. Raya Balingasal No. 1');
    expect(parsed.showTeachersPublic).toBe(true);
  });

  it('preserves valid finance config fields when one field fails validation', () => {
    const parsed = parseFinanceConfig({
      dueDay: 99,
      minInstallment: '75000',
      allowInstallment: false,
      invoiceNumberFormat: 'TAG/{YYYY}/{MM}/{0001}',
    });

    expect(parsed.dueDay).toBe(10);
    expect(parsed.minInstallment).toBe('75000');
    expect(parsed.allowInstallment).toBe(false);
    expect(parsed.invoiceNumberFormat).toBe('TAG/{YYYY}/{MM}/{0001}');
  });

  it('preserves valid savings and attendance config fields when one field is invalid', () => {
    const savings = parseSavingsConfig({
      minDeposit: 'not-money',
      minBalance: '25000',
      withdrawalEnabled: false,
    });
    expect(savings.minDeposit).toBe('1000');
    expect(savings.minBalance).toBe('25000');
    expect(savings.withdrawalEnabled).toBe(false);

    const attendance = parseAttendanceConfig({
      schoolDays: [],
      correctionDays: 7,
    });
    expect(attendance.schoolDays).toEqual([1, 2, 3, 4, 5, 6]);
    expect(attendance.correctionDays).toBe(7);
  });
});
