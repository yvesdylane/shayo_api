import 'dotenv/config';
import { prisma } from '../auth/prismaClient';
import { AdminModel } from '../models/adminModel';
import { AdminRank } from '../types/ranks';

/** Creates the first super admin: pnpm admin:promote someone@example.com */
async function main() {
  const email = process.argv[2]?.toLowerCase();
  if (!email) throw new Error('Usage: pnpm admin:promote <email>');

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`No account has the email ${email}`);

  const admin = new AdminModel({ userId: user.id, rank: AdminRank.Super });
  await prisma.admin.upsert({
    where: { userId: admin.userId },
    create: admin,
    update: { rank: admin.rank },
  });
  await prisma.user.update({
    where: { id: user.id },
    data: { isVerified: true, verifiedAt: user.verifiedAt ?? new Date() },
  });
  console.log(`${email} is now a super admin`);
}

main()
  .catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
