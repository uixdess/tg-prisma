const fs = require("fs");
const { XMLParser } = require("fast-xml-parser");
const { USERS_FILE } = require("./userlist");

const { LOGIN, PASS } = process.env;

const EXPORT_URL =
  "https://pult.well-telecom.ru/?mod=reports&type=export&subtype=1s_v1";

// "3ka Leti" в выпадающем списке сегментов на pult.well-telecom.ru
const EXPORT_SEGMENT = "7";

async function updateUsersDb() {
  const params = new URLSearchParams();
  params.set("segment", EXPORT_SEGMENT);
  params.set("what", "users");
  params.set("whatdate", "pay_savetime");
  params.set("datestart", "");
  params.set("dateend", "");
  params.set("doit", "Выгрузить файл");
  params.set("show", "dl");

  const auth = Buffer.from(`${LOGIN}:${PASS}`).toString("base64");

  const resp = await fetch(EXPORT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${auth}`,
    },
    body: params.toString(),
  });

  if (!resp.ok) {
    throw new Error(`Экспорт вернул ${resp.status}`);
  }

  const xml = await resp.text();

  const parser = new XMLParser({ parseTagValue: false });
  const parsed = parser.parse(xml);

  let items = parsed?.users?.item ?? [];
  if (!Array.isArray(items)) {
    items = [items];
  }

  // Например, вместо выгрузки пришла страница входа
  if (!items.length || !items.every((item) => item?.uid && item?.fullname)) {
    throw new Error("в выгрузке нет корректного списка абонентов");
  }

  fs.writeFileSync(
    USERS_FILE,
    JSON.stringify({ users: { item: items } }, null, 2)
  );

  return items.length;
}

module.exports = { updateUsersDb };
