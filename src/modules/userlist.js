const fs = require("fs");
const path = require("path");

const USERS_FILE = path.resolve(__dirname, "..", "users.json");

function getUsers() {
  const raw = fs.readFileSync(USERS_FILE, "utf8");
  return JSON.parse(raw).users.item;
}

module.exports = { getUsers, USERS_FILE };
