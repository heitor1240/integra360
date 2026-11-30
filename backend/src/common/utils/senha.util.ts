import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

export class SenhaUtil {
  static gerarSenhaProvisoria(tamanho = 10): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$';
    const bytes = randomBytes(tamanho);
    let senha = '';
    for (let i = 0; i < tamanho; i++) {
      senha += chars[bytes[i] % chars.length];
    }
    return senha;
  }

  static async hash(senha: string): Promise<string> {
    return bcrypt.hash(senha, 10);
  }

  static async comparar(senha: string, hash: string): Promise<boolean> {
    return bcrypt.compare(senha, hash);
  }
}
