const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const LOG_FILE = path.join(__dirname, "visits.log");
const TEMPLATE_FILE = path.join(__dirname, "index.html");

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&")
    .replaceAll("<", "<")
    .replaceAll(">", ">")
    .replace(/"/g, "&#" + "34;");
}

function parseUserAgent(ua) {
  const s = String(ua || "");

  let os = "Unknown OS";
  if (/Windows NT 10\.0|Windows NT 11\.0/i.test(s)) os = "Windows (10/11)";
  else if (/Windows/i.test(s)) os = "Windows";
  else if (/Android/i.test(s)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(s)) os = "iOS";
  else if (/Mac OS X|Macintosh/i.test(s)) os = "macOS";
  else if (/Linux/i.test(s)) os = "Linux";

  let browser = "Unknown Client";
  if (/Edg\//i.test(s)) browser = "Microsoft Edge";
  else if (/OPR\/|Opera/i.test(s)) browser = "Opera";
  else if (/Chrome\//i.test(s)) browser = "Chrome / Chromium";
  else if (/Firefox\//i.test(s)) browser = "Firefox";
  else if (/Safari\//i.test(s) && !/Chrome/i.test(s)) browser = "Safari";
  else if (/curl\//i.test(s)) browser = "curl (CLI)";

  return { os, browser };
}

const server = http.createServer((req, res) => {
  const forwardedFor = req.headers["x-forwarded-for"];
  const clientIp =
    (typeof forwardedFor === "string" ? forwardedFor.split(",")[0].trim() : null) ||
    req.socket.remoteAddress ||
    "unknown";
  const userAgent = req.headers["user-agent"] || "unknown";
  const acceptLanguage = req.headers["accept-language"] || "unknown";
  const timestamp = new Date().toISOString();
  const { os, browser } = parseUserAgent(userAgent);

  const logEntry = `[${timestamp}] IP: ${clientIp} | OS: ${os} | Browser: ${browser} | Path: ${req.url} | UA: ${userAgent}\n`;
  console.log(logEntry.trim());

  fs.appendFile(LOG_FILE, logEntry, (err) => {
    if (err) {
      console.error("Failed to write log:", err.message);
    }
  });

  if (req.url === "/go") {
    res.writeHead(302, { Location: "http://127.0.0.1:3000/" });
    res.end();
    return;
  }

  fs.readFile(TEMPLATE_FILE, "utf8", (err, template) => {
    if (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Could not load index.html\n");
      return;
    }

    const html = template
      .replaceAll("{{CLIENT_IP}}", escapeHtml(clientIp))
      .replaceAll("{{OS_INFO}}", escapeHtml(os))
      .replaceAll("{{BROWSER_INFO}}", escapeHtml(browser))
      .replaceAll("{{PATH}}", escapeHtml(req.url))
      .replaceAll("{{USER_AGENT}}", escapeHtml(userAgent))
      .replaceAll("{{LANGUAGE}}", escapeHtml(acceptLanguage))
      .replaceAll("{{TIMESTAMP}}", escapeHtml(timestamp));

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Listening on http://127.0.0.1:${PORT}`);
});