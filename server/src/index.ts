import { createApp } from './app.js';
import { config } from './config.js';
import { logger } from './logging/logger.js';
import { getProvider } from './providers/providerFactory.js';

const app = createApp();

// Build the provider once at startup so misconfiguration fails fast and loudly.
getProvider();

app.listen(config.port, () => {
  logger.info(
    { event: 'server_started', port: config.port, provider: config.restaurantProvider },
    `API listening on http://localhost:${config.port}`,
  );
});
