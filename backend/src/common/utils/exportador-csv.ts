export class ExportadorCSV {
  static gerarCsv(rows: Record<string, string | number | null | undefined>[]): string {
    if (rows.length === 0) return '';
    const headers = Object.keys(rows[0]);
    const escape = (val: string | number | null | undefined) =>
      `"${String(val ?? '').replaceAll('"', '""')}"`;

    const lines = [
      headers.join(';'),
      ...rows.map((row) => headers.map((h) => escape(row[h])).join(';')),
    ];
    return '\uFEFF' + lines.join('\n');
  }
}
