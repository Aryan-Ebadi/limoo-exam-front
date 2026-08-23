/**
 * Node-only: shared axios keep-alive agents for all route → backend calls.
 * Kept out of instrumentation.ts so Edge never sees node:http / node:https.
 */
import http from "node:http";
import https from "node:https";
import axios from "axios";

const agentOptions = {
  keepAlive: true,
  keepAliveMsecs: 30_000,
  maxSockets: 256,
  maxFreeSockets: 64,
  timeout: 60_000,
};

axios.defaults.httpAgent = new http.Agent(agentOptions);
axios.defaults.httpsAgent = new https.Agent(agentOptions);

// سقف پیش‌فرض axios برای بدنهٔ پاسخ کافی نیست؛ payload سوالات آزمون بزرگ است
axios.defaults.maxContentLength = 32 * 1024 * 1024;
axios.defaults.maxBodyLength = 32 * 1024 * 1024;
