const { Composer } = require("telegraf");
const { isAdmin } = require("../middlewares/isadmin");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const composer = new Composer();

const DAY_MS = 24 * 60 * 60 * 1000;
const MSK_OFFSET_MS = 3 * 60 * 60 * 1000;

// Начало суток по Москве. Без года берётся ближайшая прошедшая дата.
function getDayStart(text, now = Date.now()) {
  const match = text.trim().match(/^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?$/);
  if (!match) {
    return null;
  }

  const [day, month] = [Number(match[1]), Number(match[2])];
  const currentYear = new Date(now + MSK_OFFSET_MS).getUTCFullYear();
  let year = match[3] ? Number(match[3]) : currentYear;
  if (!match[3] && Date.UTC(year, month - 1, day) - MSK_OFFSET_MS > now) {
    year -= 1;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return date.getTime() - MSK_OFFSET_MS;
}

// id платежа = время создания в мс + id пользователя (см. infoScene).
// Поле date не подходит: его формат зависит от настроек сервера.
const getCreatedAt = (payment) => Number(payment.id) - Number(payment.userid);

composer.hears(/^stats(.+)/i, isAdmin, async (ctx) => {
  try {
    const start = getDayStart(ctx.match[1]);
    if (start === null) {
      await ctx.reply("Укажите дату, например: stats 15.09 или stats 15.09.2026");
      return;
    }

    const accepted = await prisma.user.findMany({
      where: { status: "accepted" },
    });
    const amount = accepted
      .filter((payment) => {
        const createdAt = getCreatedAt(payment);
        return createdAt >= start && createdAt < start + DAY_MS;
      })
      .reduce((sum, payment) => sum + Number(payment.amount), 0);

    await ctx.reply(`${amount}`);
  } catch (e) {
    console.log(e);
  }
});

module.exports = composer;
