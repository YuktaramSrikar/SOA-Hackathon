require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { createEurekaDiscovery } = require('./eureka');

const PORT = Number(process.env.PORT || 8080);
const serviceNames = {
  auth: 'DINEFLOW-ADMIN-SERVICE',
  menu: 'DINEFLOW-MENU-SERVICE',
  orders: 'DINEFLOW-STAFF-SERVICE'
};

function createGatewayApp({ discovery, fetchImpl = fetch }) {
  const app = express();
  const allowedOrigins = (process.env.FRONTEND_ORIGIN || '*')
    .split(',').map((origin) => origin.trim()).filter(Boolean);

  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    }
  }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (req, res) => {
    const services = {};
    for (const [name, serviceName] of Object.entries(serviceNames)) {
      try {
        const serviceUrl = await discovery.resolve(serviceName);
        const response = await fetchImpl(new URL('/api/health', serviceUrl), {
          signal: AbortSignal.timeout(5000)
        });
        services[name] = response.ok ? 'UP' : 'DOWN';
      } catch {
        services[name] = 'DOWN';
      }
    }
    const healthy = Object.values(services).every((status) => status === 'UP');
    return res.status(healthy ? 200 : 503).json({
      status: healthy ? 'UP' : 'DOWN', service: 'DineFlow API Gateway', services
    });
  });

  async function proxyTo(serviceName, req, res) {
    try {
      const baseUrl = await discovery.resolve(serviceName);
      const url = new URL(req.originalUrl, baseUrl);
      const headers = {};
      for (const name of ['accept', 'authorization', 'content-type', 'x-request-id']) {
        if (req.headers[name]) headers[name] = req.headers[name];
      }
      const response = await fetchImpl(url, {
        method: req.method,
        headers,
        body: ['GET', 'HEAD'].includes(req.method) || req.body === undefined
          ? undefined : JSON.stringify(req.body),
        redirect: 'manual',
        signal: AbortSignal.timeout(15000)
      });
      res.status(response.status);
      const contentType = response.headers.get('content-type');
      if (contentType) res.setHeader('content-type', contentType);
      return res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      console.error(`Gateway could not reach ${serviceName}:`, error.message);
      return res.status(503).json({ message: `Service temporarily unavailable: ${serviceName}` });
    }
  }

  app.use('/api/auth', (req, res) => proxyTo(serviceNames.auth, req, res));
  app.use('/api/menu', (req, res) => proxyTo(serviceNames.menu, req, res));
  app.use('/api/orders', (req, res) => proxyTo(serviceNames.orders, req, res));
  app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
  return app;
}

if (require.main === module) {
  const registryUrl = process.env.EUREKA_URL || 'http://localhost:8761/eureka/';
  const discovery = createEurekaDiscovery({ serverUrl: registryUrl });
  const app = createGatewayApp({ discovery });
  app.listen(PORT, () => {
    // Gateway deliberately does not register with Eureka; only the four
    // requested business microservices appear on the Eureka dashboard.
    console.log(`DineFlow API Gateway running at http://localhost:${PORT}`);
  });
}

module.exports = { createGatewayApp, serviceNames };
