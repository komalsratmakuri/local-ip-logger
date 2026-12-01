const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const HOST = "0.0.0.0";
const LOG_FILE = path.join(__dirname, "visits.log");
const TEMPLATE_FILE = path.join(__dirname, "index.html");
const CSS_FILE = path.join(__dirname, "style.css");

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

function formatIstTimestamp(dateObj) {
  const formatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(dateObj);

  return `${formatted} IST`;
}

const server = http.createServer((req, res) => {
  if (req.url === "/favicon.ico") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === "/style.css") {
    fs.readFile(CSS_FILE, "utf8", (err, css) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("style.css not found\n");
        return;
      }
      res.writeHead(200, { "Content-Type": "text/css; charset=utf-8" });
      res.end(css);
    });
    return;
  }

  const forwardedFor = req.headers["x-forwarded-for"];
  const clientIp =
    (typeof forwardedFor === "string" ? forwardedFor.split(",")[0].trim() : null) ||
    req.socket.remoteAddress ||
    "unknown";
  const userAgent = req.headers["user-agent"] || "unknown";
  const acceptLanguage = req.headers["accept-language"] || "unknown";
  const now = new Date();
  const timestampUtc = now.toISOString();
  const timestampIst = formatIstTimestamp(now);
  const { os, browser } = parseUserAgent(userAgent);

  const info = {
    ip: clientIp,
    path: req.url,
    os,
    browser,
    userAgent,
    language: acceptLanguage,
    timestampIst,
    timestampUtc,
  };

  const logEntry = `[${info.timestampIst} | ${info.timestampUtc}] IP: ${info.ip} | OS: ${info.os} | Browser: ${info.browser} | Path: ${info.path} | UA: ${info.userAgent}\n`;
  console.log(logEntry.trim());

  fs.appendFile(LOG_FILE, logEntry, (err) => {
    if (err) {
      console.error("Failed to write log:", err.message);
    }
  });

  if (req.url === "/go") {
    res.writeHead(302, { Location: "/" });
    res.end();
    return;
  }

  if (req.url === "/json") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(info, null, 2) + "\n");
    return;
  }

  fs.readFile(TEMPLATE_FILE, "utf8", (err, template) => {
    if (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Could not load index.html\n");
      return;
    }

    const html = template
      .replaceAll("{{CLIENT_IP}}", escapeHtml(info.ip))
      .replaceAll("{{OS_INFO}}", escapeHtml(info.os))
      .replaceAll("{{BROWSER_INFO}}", escapeHtml(info.browser))
      .replaceAll("{{PATH}}", escapeHtml(info.path))
      .replaceAll("{{USER_AGENT}}", escapeHtml(info.userAgent))
      .replaceAll("{{LANGUAGE}}", escapeHtml(info.language))
      .replaceAll("{{TIMESTAMP_IST}}", escapeHtml(info.timestampIst))
      .replaceAll("{{TIMESTAMP_UTC}}", escapeHtml(info.timestampUtc));

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Listening on http://${HOST}:${PORT}`);
});