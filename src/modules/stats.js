const { Composer, Markup } = require("telegraf");
const { isAdmin, isAdminctx } = require("../middlewares/isadmin");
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

const MONTHS = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

const formatRow = (name, { amount, count }) =>
  `${name}: ${amount.toLocaleString("ru-RU")} руб. (платежей: ${count})`;

// Map: год -> 12 месяцев с суммой и числом принятых платежей
async function getMonthlyStats() {
  const accepted = await prisma.user.findMany({
    where: { status: "accepted" },
  });
  const years = new Map();
  for (const payment of accepted) {
    const date = new Date(getCreatedAt(payment) + MSK_OFFSET_MS);
    const year = date.getUTCFullYear();
    if (!years.has(year)) {
      years.set(
        year,
        MONTHS.map(() => ({ amount: 0, count: 0 }))
      );
    }
    const month = years.get(year)[date.getUTCMonth()];
    month.amount += Number(payment.amount);
    month.count += 1;
  }
  return years;
}

// "months" открывает последний год, "months:2025" переключает на указанный
composer.action(/^months(?::(\d{4}))?$/, isAdminctx, async (ctx) => {
  await ctx.answerCbQuery();
  const stats = await getMonthlyStats();
  const years = [...stats.keys()].sort((a, b) => a - b);
  if (!years.length) {
    await ctx.reply("Принятых платежей пока нет");
    return;
  }

  const requested = Number(ctx.match[1]);
  const year = stats.has(requested) ? requested : years[years.length - 1];
  const months = stats.get(year);
  const total = months.reduce(
    (sum, month) => ({
      amount: sum.amount + month.amount,
      count: sum.count + month.count,
    }),
    { amount: 0, count: 0 }
  );
  const rows = months
    .map((month, i) => (month.count ? formatRow(MONTHS[i], month) : null))
    .filter(Boolean);
  const text = [
    `Принятые платежи за ${year} год`,
    "",
    ...rows,
    "",
    formatRow("Итого", total),
  ].join("\n");

  const index = years.indexOf(year);
  const buttons = [];
  if (index > 0) {
    const prev = years[index - 1];
    buttons.push(Markup.button.callback(`← ${prev}`, `months:${prev}`));
  }
  if (index < years.length - 1) {
    const next = years[index + 1];
    buttons.push(Markup.button.callback(`${next} →`, `months:${next}`));
  }
  const keyboard = Markup.inlineKeyboard([buttons]);

  if (ctx.match[1]) {
    await ctx.editMessageText(text, keyboard);
  } else {
    await ctx.reply(text, keyboard);
  }
});

module.exports = composer;
