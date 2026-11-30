import { Perfil, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const existingUsers = await prisma.usuario.count();
  if (existingUsers > 0) {
    console.log('Seed já aplicado anteriormente. Pulando...');
    return;
  }

  const defaultHash = await bcrypt.hash('Gv360@2026', 10);

  const gessica = await prisma.usuario.create({
    data: {
      nome: 'Géssica Pessoa',
      email: 'gessica@gv360.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.GESTAO,
      senhaProvisoria: true,
    },
  });

  console.log(`Seed concluído! Usuário inicial da Gestão: ${gessica.email} (senha provisória: Gv360@2026)`);
}

main()
  .catch((err) => {
    console.error('Erro ao executar seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
