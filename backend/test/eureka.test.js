const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const test = require('node:test');

const { createEurekaRegistration } = require('../src/eureka');

test('registers the backend with Eureka and deregisters it on shutdown', async (t) => {
  const requests = [];
  const registry = createServer((request, response) => {
    requests.push({ method: request.method, url: request.url });
    response.writeHead(request.method === 'POST' ? 204 : 200);
    response.end();
  });
  registry.listen(0, '127.0.0.1');
  await once(registry, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    registry.close((error) => error ? reject(error) : resolve());
  }));

  const { port } = registry.address();
  const registration = createEurekaRegistration({
    serverUrl: `http://127.0.0.1:${port}/eureka/`,
    instance: {
      app: 'DINEFLOW-MENU-SERVICE',
      instanceId: 'localhost:8082',
      status: 'UP'
    },
    logger: { log() {}, error: assert.fail }
  });

  await registration.start();
  await registration.stop();

  assert.deepEqual(requests, [
    { method: 'POST', url: '/eureka/apps/DINEFLOW-MENU-SERVICE' },
    { method: 'DELETE', url: '/eureka/apps/DINEFLOW-MENU-SERVICE/localhost%3A8082' }
  ]);
});

test('rejects Eureka URLs that contain credentials', () => {
  assert.throws(
    () => createEurekaRegistration({
      serverUrl: 'http://user:password@localhost:8761/eureka/',
      instance: { app: 'DINEFLOW-MENU-SERVICE', instanceId: 'localhost:8082' }
    }),
    /must not contain credentials/
  );
});
