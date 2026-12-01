const http = require("http");

const PORT = 3000;

const server = http.createServer((req, res) => {
  const clientIp =
    req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
  const userAgent = req.headers["user-agent"] || "unknown";
  const timestamp = new Date().toISOString();

  console.log(`[${timestamp}] IP: ${clientIp} | Path: ${req.url} | UA: ${userAgent}`);

  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Local test response recorded.\n");
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Listening on http://127.0.0.1:${PORT}`);
});