import { ExportadorCSV } from './exportador-csv';
import { ValidadorCNPJ } from './validador-cnpj';

describe('Utilitários de domínio GV360', () => {
  it('valida CNPJs válidos e rejeita inválidos', () => {
    expect(ValidadorCNPJ.validar('47.926.144/0001-37')).toBe(true);
    expect(ValidadorCNPJ.validar('11222333000181')).toBe(true);
    expect(ValidadorCNPJ.validar('11.111.111/1111-11')).toBe(false);
    expect(ValidadorCNPJ.validar('47.926.144/0001-99')).toBe(false);
  });

  it('gera CSV com BOM UTF-8 e separador ponto-e-vírgula', () => {
    const csv = ExportadorCSV.gerarCsv([
      { Campanha: 'Captação', Cliques: 3248, ROAS: 5.42 },
    ]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Campanha;Cliques;ROAS');
    expect(csv).toContain('"Captação";"3248";"5.42"');
  });
});
