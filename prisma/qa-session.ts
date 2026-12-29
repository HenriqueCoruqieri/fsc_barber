import { BarbershopRole, Prisma, PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { randomBytes } from "node:crypto";
import { readdir, unlink } from "node:fs/promises";
import path from "node:path";
import { encode } from "next-auth/jwt";

try {
  process.loadEnvFile();
} catch {}

const QA_USERS: {
  email: string;
  name: string;
  role?: BarbershopRole;
  phone?: string;
}[] = [
  { email: "qa1@fsc-barber.test", name: "QA Tester 1" },
  { email: "qa2@fsc-barber.test", name: "QA Tester 2" },
  {
    email: "qa-owner@fsc-barber.test",
    name: "QA Owner",
    role: "OWNER",
    phone: "(11) 91111-1111",
  },
  {
    email: "qa-barber@fsc-barber.test",
    name: "QA Barber",
    role: "BARBER",
    phone: "(11) 92222-2222",
  },
  {
    email: "qa-barber-2@fsc-barber.test",
    name: "QA Barber 2",
    role: "BARBER",
    phone: "(11) 93333-3333",
  },
];

interface QaOutputUser {
  email: string;
  name: string;
  userId: string;
  sessionToken?: string;
  expires?: string;
  password?: string;
}

const QA_GOOGLE = {
  email: "qa-google@fsc-barber.test",
  name: "QA Google",
  providerAccountId: "qa-google-fixture",
};

const SIGNUP_EMAIL_PREFIX = "qa-signup-";
const INVITE_EMAIL_PREFIX = "qa-invite-";
const EMAIL_DOMAIN = "@fsc-barber.test";
const SESSION_MAX_AGE_SECONDS = 24 * 60 * 60;
const BCRYPT_COST = 10;
const BARBERSHOP_TIMEZONE = "America/Sao_Paulo";
const BARBERSHOP_UTC_OFFSET = "-03:00";

const QA_BARBERSHOP_ID = "5a1c0000-0000-4000-8000-000000000000";
const QA_OPENING_MINUTES = 8 * 60;
const QA_CLOSING_MINUTES = 18 * 60;
const QA_CLOSED_WEEKDAYS = [0];

const QA_BARBERSHOP = {
  name: "Barbearia QA",
  address: "Rua do Teste, 100",
  phones: ["(11) 90000-0000"],
  description:
    "Barbearia de testes usada pelo fluxo de QA. Os dados desta barbearia são restaurados pelo qa:session --reset.",
  imageUrl: "https://utfs.io/f/c97a2dc9-cf62-468b-a851-bfd2bdde775f-16p.png",
  slotIntervalMinutes: 10,
  minBookingLeadMinutes: 60,
  bookingWindowDays: 30,
  cancellationDeadlineMinutes: 120,
};

const QA_SERVICES: {
  id: string;
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  active: boolean;
  imageUrl: string | null;
}[] = [
  {
    id: "5a1c0000-0000-4000-8000-000000000001",
    name: "Corte de Cabelo",
    description: "Estilo personalizado com as últimas tendências.",
    price: 60,
    durationMinutes: 30,
    active: true,
    imageUrl:
      "https://utfs.io/f/0ddfbd26-a424-43a0-aaf3-c3f1dc6be6d1-1kgxo7.png",
  },
  {
    id: "5a1c0000-0000-4000-8000-000000000002",
    name: "Barba",
    description: "Modelagem completa para destacar sua masculinidade.",
    price: 40,
    durationMinutes: 30,
    active: true,
    imageUrl:
      "https://utfs.io/f/e6bdffb6-24a9-455b-aba3-903c2c2b5bde-1jo6tu.png",
  },
  {
    id: "5a1c0000-0000-4000-8000-000000000003",
    name: "Pézinho",
    description: "Acabamento perfeito para um visual renovado.",
    price: 35,
    durationMinutes: 45,
    active: true,
    imageUrl:
      "https://utfs.io/f/8a457cda-f768-411d-a737-cdb23ca6b9b5-b3pegf.png",
  },
  {
    id: "5a1c0000-0000-4000-8000-000000000004",
    name: "Sobrancelha",
    description: "Expressão acentuada com modelagem precisa.",
    price: 20,
    durationMinutes: 15,
    active: true,
    imageUrl:
      "https://utfs.io/f/2118f76e-89e4-43e6-87c9-8f157500c333-b0ps0b.png",
  },
  {
    id: "5a1c0000-0000-4000-8000-000000000005",
    name: "Massagem",
    description: "Relaxe com uma massagem revigorante.",
    price: 50,
    durationMinutes: 15,
    active: true,
    imageUrl:
      "https://utfs.io/f/c4919193-a675-4c47-9f21-ebd86d1c8e6a-4oen2a.png",
  },
  {
    id: "5a1c0000-0000-4000-8000-000000000006",
    name: "Hidratação",
    description: "Hidratação profunda para cabelo e barba.",
    price: 25,
    durationMinutes: 60,
    active: true,
    imageUrl:
      "https://utfs.io/f/8a457cda-f768-411d-a737-cdb23ca6b9b5-b3pegf.png",
  },
  {
    id: "5a1c0000-0000-4000-8000-000000000007",
    name: "Relaxamento capilar",
    description: "Alisamento suave para reduzir o volume dos fios.",
    price: 70,
    durationMinutes: 60,
    active: false,
    imageUrl: null,
  },
];

const brtFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BARBERSHOP_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function getBrtDayAndTime(instant: Date) {
  const parts = brtFormatter.formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  return {
    day: `${read("year")}-${read("month")}-${read("day")}`,
    time: `${read("hour")}:${read("minute")}`,
  };
}

function getBookingTimes() {
  const times: string[] = [];
  for (let minutes = 8 * 60; minutes <= 18 * 60; minutes += 30) {
    const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
    const mm = String(minutes % 60).padStart(2, "0");
    times.push(`${hh}:${mm}`);
  }
  return times;
}

function brtToDate(day: string, time: string) {
  return new Date(`${day}T${time}:00${BARBERSHOP_UTC_OFFSET}`);
}

async function clearMailOutbox() {
  const dir = path.join(process.cwd(), ".mail-outbox");
  let files: string[];
  try {
    files = await readdir(dir);
  } catch {
    return 0;
  }
  let removed = 0;
  for (const file of files) {
    if (file.endsWith(`${EMAIL_DOMAIN}.json`)) {
      await unlink(path.join(dir, file));
      removed++;
    }
  }
  return removed;
}

function getQaOpeningHours() {
  return Array.from({ length: 7 }, (_, weekday) => {
    const closed = QA_CLOSED_WEEKDAYS.includes(weekday);
    return {
      weekday,
      opensAt: closed ? null : QA_OPENING_MINUTES,
      closesAt: closed ? null : QA_CLOSING_MINUTES,
    };
  });
}

async function ensureQaBarbershop(prisma: PrismaClient, reset: boolean) {
  await prisma.barbershop.upsert({
    where: { id: QA_BARBERSHOP_ID },
    update: reset ? QA_BARBERSHOP : {},
    create: { id: QA_BARBERSHOP_ID, ...QA_BARBERSHOP },
  });

  const hours = getQaOpeningHours();
  if (reset) {
    const { count: removedBlocks } = await prisma.barberTimeBlock.deleteMany({
      where: { barbershopId: QA_BARBERSHOP_ID },
    });
    console.error(
      `Bloqueios de horário da Barbearia QA removidos: ${removedBlocks}`,
    );
    const { count: removedClosures } =
      await prisma.barbershopClosure.deleteMany({
        where: { barbershopId: QA_BARBERSHOP_ID },
      });
    console.error(`Fechamentos da Barbearia QA removidos: ${removedClosures}`);
    for (const hour of hours) {
      await prisma.barbershopOpeningHour.upsert({
        where: {
          barbershopId_weekday: {
            barbershopId: QA_BARBERSHOP_ID,
            weekday: hour.weekday,
          },
        },
        update: { opensAt: hour.opensAt, closesAt: hour.closesAt },
        create: { barbershopId: QA_BARBERSHOP_ID, ...hour },
      });
    }
  } else {
    await prisma.barbershopOpeningHour.createMany({
      data: hours.map((hour) => ({ barbershopId: QA_BARBERSHOP_ID, ...hour })),
      skipDuplicates: true,
    });
  }

  for (const { id, ...data } of QA_SERVICES) {
    await prisma.barbershopService.upsert({
      where: { id },
      update: reset ? { ...data, barbershopId: QA_BARBERSHOP_ID } : {},
      create: { id, barbershopId: QA_BARBERSHOP_ID, ...data },
    });
  }
}

async function restoreQaCatalog(prisma: PrismaClient) {
  const baseIds = QA_SERVICES.map((service) => service.id);
  const extras = await prisma.barbershopService.findMany({
    where: { barbershopId: QA_BARBERSHOP_ID, id: { notIn: baseIds } },
    select: { id: true, _count: { select: { bookings: true } } },
  });
  const removableIds = extras
    .filter((extra) => extra._count.bookings === 0)
    .map((extra) => extra.id);
  const keptIds = extras
    .filter((extra) => extra._count.bookings > 0)
    .map((extra) => extra.id);
  const { count: removed } = await prisma.barbershopService.deleteMany({
    where: { id: { in: removableIds }, barbershopId: QA_BARBERSHOP_ID },
  });
  const { count: deactivated } = await prisma.barbershopService.updateMany({
    where: { id: { in: keptIds }, barbershopId: QA_BARBERSHOP_ID },
    data: { active: false },
  });
  console.error(
    `Catálogo da Barbearia QA restaurado: ${removed} serviços extras removidos, ${deactivated} desativados`,
  );
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error(
      "Recusado: qa:session não pode rodar com NODE_ENV=production.",
    );
    process.exit(1);
  }

  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    console.error("NEXTAUTH_SECRET ausente: defina a variável no .env.");
    process.exit(1);
  }

  const reset = process.argv.includes("--reset");
  const panelFixtures = process.argv.includes("--panel-fixtures");
  const prisma = new PrismaClient();

  try {
    await ensureQaBarbershop(prisma, false);
    console.error("Barbearia QA pronta");

    const users: {
      id: string;
      email: string;
      name: string;
      password: string;
    }[] = [];
    for (const qa of QA_USERS) {
      const password = `${randomBytes(12).toString("base64url")}a1`;
      const passwordHash = await hash(password, BCRYPT_COST);
      const user = await prisma.user.upsert({
        where: { email: qa.email },
        update: {
          name: qa.name,
          password: passwordHash,
          emailVerified: new Date(),
        },
        create: {
          email: qa.email,
          name: qa.name,
          password: passwordHash,
          emailVerified: new Date(),
        },
      });
      if (qa.role) {
        await prisma.barbershopMember.upsert({
          where: { userId: user.id },
          update: {
            barbershopId: QA_BARBERSHOP_ID,
            role: qa.role,
            ...(reset
              ? { phone: qa.phone, takesBookings: qa.role === "BARBER" }
              : {}),
          },
          create: {
            userId: user.id,
            barbershopId: QA_BARBERSHOP_ID,
            role: qa.role,
            phone: qa.phone,
            takesBookings: qa.role === "BARBER",
          },
        });
      }
      users.push({ id: user.id, email: qa.email, name: qa.name, password });
    }

    const googleUser = await prisma.user.upsert({
      where: { email: QA_GOOGLE.email },
      update: { name: QA_GOOGLE.name, password: null },
      create: { email: QA_GOOGLE.email, name: QA_GOOGLE.name },
    });
    await prisma.account.upsert({
      where: {
        provider_providerAccountId: {
          provider: "google",
          providerAccountId: QA_GOOGLE.providerAccountId,
        },
      },
      update: {},
      create: {
        userId: googleUser.id,
        type: "oauth",
        provider: "google",
        providerAccountId: QA_GOOGLE.providerAccountId,
      },
    });

    const qaUserIds = [...users.map((user) => user.id), googleUser.id];

    if (reset) {
      const signupUsers = await prisma.user.findMany({
        where: {
          email: { startsWith: SIGNUP_EMAIL_PREFIX, endsWith: EMAIL_DOMAIN },
        },
        select: { id: true },
      });
      const signupIds = signupUsers.map((user) => user.id);

      const inviteUsers = await prisma.user.findMany({
        where: {
          email: { startsWith: INVITE_EMAIL_PREFIX, endsWith: EMAIL_DOMAIN },
        },
        select: { id: true },
      });
      const inviteIds = inviteUsers.map((user) => user.id);

      const { count } = await prisma.booking.deleteMany({
        where: {
          OR: [
            { userId: { in: [...qaUserIds, ...signupIds, ...inviteIds] } },
            { barberId: { in: [...signupIds, ...inviteIds] } },
          ],
        },
      });
      console.error(`Reservas dos usuários QA removidas: ${count}`);

      const { count: removedUsers } = await prisma.user.deleteMany({
        where: { id: { in: [...signupIds, ...inviteIds] } },
      });
      console.error(
        `Usuários qa-signup e qa-invite removidos: ${removedUsers}`,
      );

      const baseMemberIds = users
        .filter((user) =>
          QA_USERS.some((qa) => qa.email === user.email && qa.role),
        )
        .map((user) => user.id);
      const { count: removedMembers } =
        await prisma.barbershopMember.deleteMany({
          where: {
            barbershopId: QA_BARBERSHOP_ID,
            userId: { notIn: baseMemberIds },
          },
        });
      console.error(
        `Vínculos extras da Barbearia QA removidos: ${removedMembers}`,
      );

      const { count: removedTokens } =
        await prisma.verificationToken.deleteMany({
          where: { identifier: { endsWith: EMAIL_DOMAIN } },
        });
      console.error(`Tokens de e-mail de teste removidos: ${removedTokens}`);

      const removedMails = await clearMailOutbox();
      console.error(`E-mails de teste removidos do outbox: ${removedMails}`);

      await ensureQaBarbershop(prisma, true);
      await restoreQaCatalog(prisma);
    }

    if (panelFixtures) {
      const qa2 = users.find((user) => user.email === "qa2@fsc-barber.test");
      const fixtureBarberIds = [
        "qa-barber@fsc-barber.test",
        "qa-barber-2@fsc-barber.test",
      ].flatMap((email) => {
        const barber = users.find((user) => user.email === email);
        return barber ? [barber.id] : [];
      });
      const services = await prisma.barbershopService.findMany({
        where: { barbershopId: QA_BARBERSHOP_ID, active: true },
        orderBy: { name: "asc" },
        select: { id: true, price: true, durationMinutes: true },
      });
      if (!qa2 || services.length === 0) {
        console.error("Fixtures do painel: 0 criadas, 0 puladas");
      } else {
        const now = new Date();
        const { day: today, time: currentTime } = getBrtDayAndTime(now);
        const times = getBookingTimes();
        let currentIndex = -1;
        times.forEach((time, index) => {
          if (time <= currentTime) currentIndex = index;
        });
        const todayTimes = times.filter(
          (_, index) => index >= currentIndex - 2 && index <= currentIndex + 2,
        );
        const tomorrow = getBrtDayAndTime(
          new Date(brtToDate(today, "12:00").getTime() + 24 * 60 * 60 * 1000),
        ).day;
        const slots = [
          ...todayTimes.map((time) => brtToDate(today, time)),
          brtToDate(tomorrow, "10:00"),
        ];
        const { count } = await prisma.booking.createMany({
          data: slots.map((date, index) => {
            const service = services[index % services.length];
            return {
              userId: qa2.id,
              barbershopId: QA_BARBERSHOP_ID,
              serviceId: service.id,
              barberId: fixtureBarberIds[index % fixtureBarberIds.length],
              date,
              priceAtBooking: service.price,
              durationAtBooking: service.durationMinutes,
            };
          }),
          skipDuplicates: true,
        });
        console.error(
          `Fixtures do painel: ${count} criadas, ${slots.length - count} puladas`,
        );
      }
    }

    const qaMembers = await prisma.barbershopMember.findMany({
      where: { barbershopId: QA_BARBERSHOP_ID },
      select: { id: true },
    });
    const qaServices = await prisma.barbershopService.findMany({
      where: { barbershopId: QA_BARBERSHOP_ID },
      select: { id: true },
    });
    await prisma.barberService.createMany({
      data: qaMembers.flatMap((member) =>
        qaServices.map((service) => ({
          memberId: member.id,
          serviceId: service.id,
          barbershopId: QA_BARBERSHOP_ID,
        })),
      ),
      skipDuplicates: true,
    });

    await prisma.session.deleteMany({ where: { userId: { in: qaUserIds } } });

    const expires = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
    const output: QaOutputUser[] = [];
    for (const user of users) {
      const sessionToken = await encode({
        token: {
          sub: user.id,
          name: user.name,
          email: user.email,
          picture: null,
          authTime: Date.now(),
        },
        secret,
        maxAge: SESSION_MAX_AGE_SECONDS,
      });
      output.push({
        email: user.email,
        name: user.name,
        userId: user.id,
        sessionToken,
        expires: expires.toISOString(),
        password: user.password,
      });
    }
    output.push({
      email: QA_GOOGLE.email,
      name: QA_GOOGLE.name,
      userId: googleUser.id,
    });

    console.error("Sessões de teste criadas.");
    console.log(
      JSON.stringify(
        {
          baseUrl: "http://localhost:3000",
          cookieName: "next-auth.session-token",
          qaBarbershopId: QA_BARBERSHOP_ID,
          users: output,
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
  const reason =
    error instanceof Prisma.PrismaClientKnownRequestError
      ? error.code
      : error instanceof Error
        ? error.name
        : "falha inesperada";
  console.error(`Erro ao criar sessões de teste (${reason}).`);
  process.exit(1);
});
