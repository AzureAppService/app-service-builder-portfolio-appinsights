import { createPortfolioServer } from './site.js';
import { startTelemetry } from './telemetry.js';

const telemetry = await startTelemetry(process.env);
const server = createPortfolioServer(telemetry?.track);
server.listen(Number(process.env.PORT ?? 8080), process.env.HOST ?? '0.0.0.0');

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(async () => {
      try {
        await telemetry?.shutdown();
      } catch {
        console.error('Application Insights did not finish shutting down.');
        process.exitCode = 1;
      }
    });
  });
}
