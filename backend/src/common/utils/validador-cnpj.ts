export class ValidadorCNPJ {
  static limpar(cnpj: string): string {
    return cnpj.replace(/\D/g, '');
  }

  static validar(cnpj: string): boolean {
    const limpo = this.limpar(cnpj);
    if (limpo.length !== 14) return false;
    if (/^(\d)\1{13}$/.test(limpo)) return false;

    const calcDigito = (base: string, pesos: number[]): number => {
      const soma = base
        .split('')
        .reduce((acc, dig, idx) => acc + Number(dig) * pesos[idx], 0);
      const resto = soma % 11;
      return resto < 2 ? 0 : 11 - resto;
    };

    const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

    const d1 = calcDigito(limpo.slice(0, 12), pesos1);
    const d2 = calcDigito(limpo.slice(0, 12) + String(d1), pesos2);

    return limpo.endsWith(`${d1}${d2}`);
  }
}
