import { createApp } from './app.js';
import { checkConfig } from './checks.js';

const config = checkConfig();
if (config.status === 'fail') {
  console.error(JSON.stringify({ level: 'error', msg: 'invalid configuration', ...config.details }));
  process.exit(1);
}

const port = config.details.port;
const server = createApp();

server.listen(port, () => {
  console.log(
    JSON.stringify({
      level: 'info',
      msg: 'muse-devops listening',
      port,
      nodeEnv: config.details.nodeEnv,
    }),
  );
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    console.log(JSON.stringify({ level: 'info', msg: 'shutting down', signal }));
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  });
}
