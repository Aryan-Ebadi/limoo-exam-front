import http from "node:http";
import https from "node:https";
import axios from "axios";

/**
 * کلاینت مشترک برای فراخوانی بک‌اند از route handlerهای Next.
 *
 * نکتهٔ مهم keepAlive: بدون agent با keep-alive، برای هر درخواست یک TCP
 * handshake تازه بین کانتینر Next و بک‌اند برقرار می‌شود. زیر بار چند هزار
 * درخواست بر ثانیه، پورت‌های ephemeral تمام می‌شوند و خطای EADDRNOTAVAIL
 * می‌گیریم — خطایی که فقط زیر بار واقعی خودش را نشان می‌دهد.
 */
const agentOptions = {
  keepAlive: true,
  keepAliveMsecs: 30_000,
  maxSockets: 256,
  maxFreeSockets: 64,
  timeout: 60_000,
};

const httpAgent = new http.Agent(agentOptions);
const httpsAgent = new https.Agent(agentOptions);

export const upstreamBaseUrl = process.env.API_BASE_URL;

export const upstream = axios.create({
  timeout: 20_000,
  httpAgent,
  httpsAgent,
  validateStatus: () => true,
  // پاسخ سوالات آزمون می‌تواند چند مگابایت باشد
  maxContentLength: 32 * 1024 * 1024,
  maxBodyLength: 32 * 1024 * 1024,
});

/** فقط کوکی را عبور می‌دهیم؛ بقیهٔ هدرهای کلاینت به بک‌اند مربوط نیستند */
export function forwardHeaders(request: Request) {
  const cookie = request.headers.get("cookie");
  return cookie ? { cookie } : undefined;
}
