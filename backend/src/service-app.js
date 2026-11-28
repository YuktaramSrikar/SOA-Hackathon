require('dotenv').config();

const express = require('express');
const { createServiceRegistration } = require('./eureka');
const db = require('./db');

function startService({ serviceName, port, router }) {
  const app = express();
  const servicePort = Number(port);
  if (!Number.isInteger(servicePort) || servicePort < 1 || servicePort > 65535) {
    throw new Error(`Invalid port configured for ${serviceName}`);
  }

  app.use(express.json({ limit: '1mb' }));
  app.get('/api/health', async (req, res) => {
    try {
      await db.query('SELECT 1');
      res.json({ status: 'UP', database: true, service: serviceName });
    } catch (error) {
      console.error(`${serviceName} database health check failed:`, error.message);
      res.status(503).json({ status: 'DOWN', database: false, service: serviceName });
    }
  });
  app.use('/api', router);
  app.use((err, req, res, next) => {
    console.error(`${serviceName} request failed:`, err);
    res.status(500).json({ message: 'Internal server error' });
  });

  const server = app.listen(servicePort, () => {
    console.log(`${serviceName} running at http://localhost:${servicePort}`);
  });
  const hostname = process.env.EUREKA_INSTANCE_HOSTNAME || 'localhost';
  const eurekaRegistration = createServiceRegistration({
    serverUrl: process.env.EUREKA_URL || 'http://localhost:8761/eureka/',
    instance: {
      app: `DINEFLOW-${serviceName}`,
      instanceId: `${hostname}:${servicePort}`,
      hostName: hostname,
      ipAddr: process.env.EUREKA_INSTANCE_IP || '127.0.0.1',
      statusPageUrl: `http://localhost:${servicePort}/api/health`,
      healthCheckUrl: `http://localhost:${servicePort}/api/health`,
      homePageUrl: `http://localhost:${servicePort}/`,
      port: { '$': servicePort, '@enabled': 'true' },
      vipAddress: serviceName.toLowerCase().replace(/_/g, '-'),
      dataCenterInfo: {
        '@class': 'com.netflix.appinfo.InstanceInfo$DefaultDataCenterInfo',
        name: 'MyOwn'
      }
    }
  });

  eurekaRegistration.start();

  function shutdown() {
    const deregister = eurekaRegistration.stop();
    server.close(() => {
      Promise.all([deregister, db.end()]).catch((error) => {
        console.error(`${serviceName} failed to shut down cleanly:`, error);
        process.exitCode = 1;
      });
    });
  }

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  return server;
}

module.exports = { startService };
