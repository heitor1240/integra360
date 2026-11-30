import { BadRequestException } from '@nestjs/common';
import { mkdirSync, writeFileSync } from 'fs';
import { extname, join } from 'path';

export interface ArquivoUpload {
  originalname: string;
  size: number;
  buffer: Buffer;
}

export class ArmazenamentoArquivos {
  static validarArquivo(
    arquivo: ArquivoUpload,
    limiteMb: number,
    formatosPermitidos?: string[],
  ): void {
    const maxBytes = limiteMb * 1024 * 1024;
    if (arquivo.size > maxBytes) {
      throw new BadRequestException(`O arquivo "${arquivo.originalname}" excede o limite de ${limiteMb} MB.`);
    }

    const ext = extname(arquivo.originalname).replace('.', '').toLowerCase();
    if (formatosPermitidos && !formatosPermitidos.includes(ext)) {
      throw new BadRequestException(
        `Formato ".${ext}" não permitido. Formatos aceitos: ${formatosPermitidos.map((f) => f.toUpperCase()).join(', ')}.`,
      );
    }
  }

  static salvarArquivo(arquivo: ArquivoUpload, subpasta: string): string {
    const baseDir = process.env.UPLOAD_DIR ?? './uploads';
    const destinoDir = join(baseDir, subpasta);
    mkdirSync(destinoDir, { recursive: true });

    const safeName = `${Date.now()}-${arquivo.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const fullPath = join(destinoDir, safeName);
    writeFileSync(fullPath, arquivo.buffer);

    return join(subpasta, safeName).replace(/\\/g, '/');
  }
}
