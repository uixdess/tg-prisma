// Экранирует спецсимволы для сообщений Telegram с parse_mode: "HTML"
const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

module.exports = { escapeHtml };
