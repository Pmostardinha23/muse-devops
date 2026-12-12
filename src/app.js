import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { runChecks } from './checks.js';

const VERSION = '1.0.0';

export function validatePayload(payload) {
  const errors = [];
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return ['body must be a JSON object'];
  }
  if (typeof payload.name !== 'string' || payload.name.trim().length < 2) {
    errors.push('name is required and must have at least 2 characters');
  }
  if (
    payload.email !== undefined &&
    (typeof payload.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email))
  ) {
    errors.push('email must be a valid email address');
  }
  if (
    payload.age !== undefined &&
    (!Number.isInteger(payload.age) || payload.age < 0 || payload.age > 150)
  ) {
    errors.push('age must be an integer between 0 and 150');
  }
  return errors;
}

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(data),
    'x-content-type-options': 'nosniff',
    'cache-control': 'no-store',
  });
  res.end(data);
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16 * 1024) throw new Error('payload too large');
    chunks.push(chunk);
  }
  if (chunks.length === 0) return null;
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function createApp(env = process.env) {
  let requestsTotal = 0;

  return http.createServer(async (req, res) => {
    requestsTotal += 1;
    const requestId = req.headers['x-request-id'] || randomUUID();
    res.setHeader('x-request-id', requestId);
    const url = new URL(req.url, 'http://localhost');
    const route = `${req.method} ${url.pathname}`;

    try {
      if (route === 'GET /') {
        return sendJson(res, 200, {
          service: 'muse-devops',
          version: VERSION,
          description: 'Backend checks API for a DevOps portfolio',
          endpoints: ['/health', '/ready', '/api/checks', '/metrics', 'POST /api/validate'],
        });
      }

      if (route === 'GET /health') {
        return sendJson(res, 200, {
          status: 'ok',
          version: VERSION,
          uptimeSeconds: Math.round(process.uptime()),
          timestamp: new Date().toISOString(),
        });
      }

      if (route === 'GET /ready') {
        const result = await runChecks(env);
        return sendJson(res, result.ready ? 200 : 503, {
          status: result.ready ? 'ready' : 'not_ready',
          checks: result.checks.map(({ name, status }) => ({ name, status })),
          timestamp: result.timestamp,
        });
      }

      if (route === 'GET /api/checks') {
        const result = await runChecks(env);
        return sendJson(res, result.ready ? 200 : 503, result);
      }

      if (route === 'GET /metrics') {
        const memory = process.memoryUsage();
        const body = [
          '# HELP muse_devops_uptime_seconds Process uptime in seconds',
          '# TYPE muse_devops_uptime_seconds gauge',
          `muse_devops_uptime_seconds ${process.uptime().toFixed(3)}`,
          '# HELP muse_devops_requests_total Total HTTP requests received',
          '# TYPE muse_devops_requests_total counter',
          `muse_devops_requests_total ${requestsTotal}`,
          '# HELP muse_devops_memory_rss_bytes Resident set size in bytes',
          '# TYPE muse_devops_memory_rss_bytes gauge',
          `muse_devops_memory_rss_bytes ${memory.rss}`,
          '',
        ].join('\n');
        res.writeHead(200, { 'content-type': 'text/plain; version=0.0.4; charset=utf-8' });
        return res.end(body);
      }

      if (route === 'POST /api/validate') {
        let payload;
        try {
          payload = await readJson(req);
        } catch {
          return sendJson(res, 400, { valid: false, errors: ['body must be valid JSON'] });
        }
        const errors = validatePayload(payload);
        return sendJson(res, errors.length === 0 ? 200 : 400, {
          valid: errors.length === 0,
          errors,
          data: errors.length === 0 ? payload : undefined,
        });
      }

      const knownPaths = ['/', '/health', '/ready', '/api/checks', '/metrics', '/api/validate'];
      if (knownPaths.includes(url.pathname)) {
        return sendJson(res, 405, { error: 'method_not_allowed', route });
      }
      return sendJson(res, 404, { error: 'not_found', path: url.pathname });
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', requestId, route, error: error.message }));
      return sendJson(res, 500, { error: 'internal_error', requestId });
    }
  });
}
