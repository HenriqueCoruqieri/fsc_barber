import { BarbershopRole, PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { randomBytes } from "node:crypto";
import { readdir, unlink } from "node:fs/promises";
import path from "node:path";
import { encode } from "next-auth/jwt";

try {
  process.loadEnvFile();
} catch {}

const QA_USERS: { email: string; name: string; role?: BarbershopRole }[] = [
  { email: "qa1@fsc-barber.test", name: "QA Tester 1" },
  { email: "qa2@fsc-barber.test", name: "QA Tester 2" },
  {
    email: "qa-owner@fsc-barber.test",
    name: "QA Owner",
    role: "OWNER",
  },
  {
    email: "qa-barber@fsc-barber.test",
    name: "QA Barber",
    role: "BARBER",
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
const EMAIL_DOMAIN = "@fsc-barber.test";
const SESSION_MAX_AGE_SECONDS = 24 * 60 * 60;
const BCRYPT_COST = 10;
const BARBERSHOP_TIMEZONE = "America/Sao_Paulo";
const BARBERSHOP_UTC_OFFSET = "-03:00";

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
    const qaBarbershop = await prisma.barbershop.findFirst({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true },
    });
    if (!qaBarbershop) {
      console.error(
        "Nenhuma barbearia encontrada: rode o seed antes do qa:session.",
      );
      process.exit(1);
    }

    const users = [];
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
          update: { barbershopId: qaBarbershop.id, role: qa.role },
          create: {
            userId: user.id,
            barbershopId: qaBarbershop.id,
            role: qa.role,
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

      const { count } = await prisma.booking.deleteMany({
        where: { userId: { in: [...qaUserIds, ...signupIds] } },
      });
      console.error(`Reservas dos usuários QA removidas: ${count}`);

      const { count: removedUsers } = await prisma.user.deleteMany({
        where: { id: { in: signupIds } },
      });
      console.error(`Usuários qa-signup removidos: ${removedUsers}`);

      const { count: removedTokens } =
        await prisma.verificationToken.deleteMany({
          where: { identifier: { endsWith: EMAIL_DOMAIN } },
        });
      console.error(`Tokens de e-mail de teste removidos: ${removedTokens}`);

      const removedMails = await clearMailOutbox();
      console.error(`E-mails de teste removidos do outbox: ${removedMails}`);
    }

    if (panelFixtures) {
      const qa2 = users.find((user) => user.email === "qa2@fsc-barber.test");
      const services = await prisma.barbershopService.findMany({
        where: { barbershopId: qaBarbershop.id },
        orderBy: { name: "asc" },
        select: { id: true, price: true },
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
              barbershopId: qaBarbershop.id,
              serviceId: service.id,
              date,
              priceAtBooking: service.price,
            };
          }),
          skipDuplicates: true,
        });
        console.error(
          `Fixtures do painel: ${count} criadas, ${slots.length - count} puladas`,
        );
      }
    }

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
          qaBarbershopId: qaBarbershop.id,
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
  console.error("Erro ao criar sessões de teste:", error);
  process.exit(1);
});
