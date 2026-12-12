import fs from 'node:fs';
import os from 'node:os';

const startedAt = Date.now();

function mb(bytes) {
  return Math.round((bytes / 1024 / 1024) * 100) / 100;
}

export function checkProcess() {
  const memory = process.memoryUsage();
  return {
    name: 'process',
    status: 'pass',
    details: {
      pid: process.pid,
      node: process.version,
      platform: process.platform,
      uptimeSeconds: Math.round(process.uptime()),
      memoryMb: {
        rss: mb(memory.rss),
        heapUsed: mb(memory.heapUsed),
        heapTotal: mb(memory.heapTotal),
      },
    },
  };
}

export function checkSystem() {
  const total = os.totalmem();
  const free = os.freemem();
  const usedRatio = total === 0 ? 0 : (total - free) / total;
  return {
    name: 'system',
    status: usedRatio > 0.95 ? 'warn' : 'pass',
    details: {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      cpuCount: os.cpus().length,
      loadAverage: os.loadavg().map((value) => Math.round(value * 100) / 100),
      memoryMb: { total: mb(total), free: mb(free) },
    },
  };
}

export async function checkDisk(path = '.') {
  try {
    const stats = await fs.promises.statfs(path);
    const total = stats.blocks * stats.bsize;
    const free = stats.bavail * stats.bsize;
    const usedRatio = total === 0 ? 0 : (total - free) / total;
    return {
      name: 'disk',
      status: usedRatio > 0.95 ? 'warn' : 'pass',
      details: { path, totalMb: mb(total), freeMb: mb(free) },
    };
  } catch (error) {
    return { name: 'disk', status: 'warn', details: { path, error: error.message } };
  }
}

export function checkConfig(env = process.env) {
  const errors = [];
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push('PORT must be an integer between 1 and 65535');
  }
  const nodeEnv = env.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    errors.push('NODE_ENV must be development, test or production');
  }
  if (env.DEPENDENCY_URL) {
    try {
      new URL(env.DEPENDENCY_URL);
    } catch {
      errors.push('DEPENDENCY_URL must be a valid URL');
    }
  }
  return {
    name: 'config',
    status: errors.length === 0 ? 'pass' : 'fail',
    details: { port, nodeEnv, errors },
  };
}

export async function checkDependency(env = process.env, fetchFn = fetch) {
  if (!env.DEPENDENCY_URL) {
    return {
      name: 'dependency',
      status: 'skipped',
      details: { reason: 'DEPENDENCY_URL is not set' },
    };
  }
  const started = Date.now();
  try {
    const response = await fetchFn(env.DEPENDENCY_URL, {
      signal: AbortSignal.timeout(2000),
    });
    return {
      name: 'dependency',
      status: response.ok ? 'pass' : 'fail',
      details: {
        url: env.DEPENDENCY_URL,
        httpStatus: response.status,
        latencyMs: Date.now() - started,
      },
    };
  } catch (error) {
    return {
      name: 'dependency',
      status: 'fail',
      details: { url: env.DEPENDENCY_URL, error: error.message, latencyMs: Date.now() - started },
    };
  }
}

export async function runChecks(env = process.env) {
  const checks = [
    checkProcess(),
    checkSystem(),
    checkConfig(env),
    await checkDisk(),
    await checkDependency(env),
  ];
  const failed = checks.some((check) => check.status === 'fail');
  const warned = checks.some((check) => check.status === 'warn');
  return {
    status: failed ? 'fail' : warned ? 'warn' : 'pass',
    ready: !failed,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    checks,
  };
}
