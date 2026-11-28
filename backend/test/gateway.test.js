const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const test = require('node:test');

const { createGatewayApp, serviceNames } = require('../src/gateway');

test('routes menu requests through the service discovered in Eureka', async (t) => {
  const menuService = createServer(async (request, response) => {
    assert.equal(request.url, '/api/menu?category=Drinks');
    assert.equal(request.headers.authorization, 'Bearer test-token');
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify([{ id: 1, name: 'Tea' }]));
  });
  menuService.listen(0, '127.0.0.1');
  await once(menuService, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    menuService.close((error) => error ? reject(error) : resolve());
  }));

  const app = createGatewayApp({
    discovery: {
      async resolve(serviceName) {
        assert.equal(serviceName, serviceNames.menu);
        return new URL(`http://127.0.0.1:${menuService.address().port}`);
      }
    }
  });
  const gateway = app.listen(0, '127.0.0.1');
  await once(gateway, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    gateway.close((error) => error ? reject(error) : resolve());
  }));

  const response = await fetch(
    `http://127.0.0.1:${gateway.address().port}/api/menu?category=Drinks`,
    { headers: { Authorization: 'Bearer test-token' } }
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), [{ id: 1, name: 'Tea' }]);
});
