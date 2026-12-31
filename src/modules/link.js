require("dotenv").config();
const { LINK } = process.env;
const { Composer, Markup } = require("telegraf");
const { isAdmin } = require("../middlewares/isadmin");
const { getUsers } = require("./userlist");
const composer = new Composer();

composer.hears(/link(.+)/i, isAdmin, async (ctx) => {
  const name = ctx.match[1].trim();
  const users = getUsers();
  const f = await users.find((u) =>
    u.fullname.toLowerCase().includes(name.toLowerCase())
  )?.uid;
  if (f !== undefined) {
    ctx.reply(
      `Ссылка для ${name}`,
      Markup.inlineKeyboard([[Markup.button.url("Добавить платеж", LINK + f)]])
    );
  } else {
    ctx.reply("Пользователь не был найден");
  }
});

module.exports = composer;
