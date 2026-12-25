import { BadRequestException } from '@nestjs/common';
import type { CreateRecordDto } from './dto/records.dto.js';

export function recordRange(dto: CreateRecordDto) {
  const pages = () => {
    if (dto.pageFrom == null || dto.pageTo == null || dto.pageTo < dto.pageFrom)
      throw new BadRequestException('Rentang halaman tidak valid');
    return { pageFrom: dto.pageFrom, pageTo: dto.pageTo };
  };
  switch (dto.kind) {
    case 'TAHSIN':
      if (!dto.volume?.trim()) throw new BadRequestException('Jilid Ummi wajib diisi');
      return { ...pages(), volume: dto.volume.trim() };
    case 'ZIYADAH': {
      const range = pages();
      if (dto.blockFrom == null || dto.blockTo == null)
        throw new BadRequestException('Blok awal dan akhir wajib diisi');
      const startBlock = (range.pageFrom - 1) * 4 + dto.blockFrom;
      const endBlock = (range.pageTo - 1) * 4 + dto.blockTo;
      if (endBlock < startBlock) throw new BadRequestException('Rentang blok tidak valid');
      return { ...range, blockFrom: dto.blockFrom, blockTo: dto.blockTo, startBlock, endBlock };
    }
    case 'MUROJAAH_BAID':
      return pages();
    case 'MUROJAAH_QARIB':
      if (!dto.surah?.trim() || dto.ayahFrom == null || dto.ayahTo == null || dto.ayahTo < dto.ayahFrom)
        throw new BadRequestException('Surah dan rentang ayat wajib diisi dengan benar');
      return { surah: dto.surah.trim(), ayahFrom: dto.ayahFrom, ayahTo: dto.ayahTo };
  }
}
