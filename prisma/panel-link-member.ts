import { BarbershopRole, PrismaClient } from "@prisma/client";
import { z } from "zod";

try {
  process.loadEnvFile();
} catch {}

const argsSchema = z.object({
  email: z
    .string({ error: "Informe --email com um e-mail válido." })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "E-mail inválido." })),
  barbershopId: z.uuid({
    error: "Informe --barbershop-id com um id válido.",
  }),
  role: z.enum(BarbershopRole, {
    error: "Informe --role OWNER ou BARBER.",
  }),
});

const readArg = (name: string) => {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return undefined;
  return process.argv[index + 1];
};

async function main() {
  const parsed = argsSchema.safeParse({
    email: readArg("email"),
    barbershopId: readArg("barbershop-id"),
    role: readArg("role"),
  });

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      console.error(issue.message);
    }
    console.error(
      "Uso: npm run panel:link-member -- --email <e> --barbershop-id <uuid> --role OWNER|BARBER",
    );
    process.exitCode = 1;
    return;
  }

  const { email, barbershopId, role } = parsed.data;
  const prisma = new PrismaClient();

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (!user) {
      console.error("Usuário não encontrado; crie a conta pelo app antes.");
      process.exitCode = 1;
      return;
    }

    const barbershop = await prisma.barbershop.findUnique({
      where: { id: barbershopId },
      select: { id: true },
    });
    if (!barbershop) {
      console.error("Barbearia não encontrada.");
      process.exitCode = 1;
      return;
    }

    const member = await prisma.$transaction(async (tx) => {
      const current = await tx.barbershopMember.findUnique({
        where: { userId: user.id },
        select: { id: true, barbershopId: true },
      });
      if (current && current.barbershopId !== barbershop.id) {
        await tx.barberService.deleteMany({ where: { memberId: current.id } });
      }

      const linked = await tx.barbershopMember.upsert({
        where: { userId: user.id },
        update: {
          barbershopId: barbershop.id,
          role,
          takesBookings: role === "BARBER",
        },
        create: {
          userId: user.id,
          barbershopId: barbershop.id,
          role,
          takesBookings: role === "BARBER",
        },
        select: { id: true, userId: true, barbershopId: true, role: true },
      });

      const activeServices = await tx.barbershopService.findMany({
        where: { barbershopId: linked.barbershopId, active: true },
        select: { id: true },
      });
      await tx.barberService.createMany({
        data: activeServices.map((service) => ({
          memberId: linked.id,
          serviceId: service.id,
          barbershopId: linked.barbershopId,
        })),
        skipDuplicates: true,
      });
      return linked;
    });

    console.log(
      JSON.stringify(
        {
          userId: member.userId,
          barbershopId: member.barbershopId,
          role: member.role,
        },
        null,
        2,
      ),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(
    "Erro ao vincular membro:",
    error instanceof Error ? error.message : "falha inesperada.",
  );
  process.exitCode = 1;
});
