const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const test = require('node:test');

const { createEurekaDiscovery } = require('../src/eureka');

test('discovers a healthy registered service instance', async (t) => {
  const registry = createServer((request, response) => {
    assert.equal(request.headers.accept, 'application/json');
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({
      application: {
        instance: [{
          status: 'UP',
          hostName: 'localhost',
          ipAddr: '127.0.0.1',
          port: { '$': 8082, '@enabled': 'true' }
        }]
      }
    }));
  });
  registry.listen(0, '127.0.0.1');
  await once(registry, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    registry.close((error) => error ? reject(error) : resolve());
  }));

  const discovery = createEurekaDiscovery({
    serverUrl: `http://127.0.0.1:${registry.address().port}/eureka/`
  });
  assert.equal((await discovery.resolve('DINEFLOW-MENU-SERVICE')).href, 'http://127.0.0.1:8082/');
});

test('balances discovery requests across healthy instances', async (t) => {
  const registry = createServer((request, response) => {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({
      application: {
        instance: ['127.0.0.1', '127.0.0.2'].map((ipAddr) => ({
          status: 'UP',
          hostName: ipAddr,
          ipAddr,
          port: { '$': 8082, '@enabled': 'true' }
        }))
      }
    }));
  });
  registry.listen(0, '127.0.0.1');
  await once(registry, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    registry.close((error) => error ? reject(error) : resolve());
  }));

  const discovery = createEurekaDiscovery({
    serverUrl: `http://127.0.0.1:${registry.address().port}/eureka/`
  });
  assert.equal((await discovery.resolve('DINEFLOW-MENU-SERVICE')).hostname, '127.0.0.1');
  assert.equal((await discovery.resolve('DINEFLOW-MENU-SERVICE')).hostname, '127.0.0.2');
});

test('does not route traffic to an unhealthy service instance', async (t) => {
  const registry = createServer((request, response) => {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({
      application: {
        instance: [{
          status: 'DOWN',
          hostName: 'localhost',
          ipAddr: '127.0.0.1',
          port: { '$': 8082, '@enabled': 'true' }
        }]
      }
    }));
  });
  registry.listen(0, '127.0.0.1');
  await once(registry, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    registry.close((error) => error ? reject(error) : resolve());
  }));

  const discovery = createEurekaDiscovery({
    serverUrl: `http://127.0.0.1:${registry.address().port}/eureka/`
  });
  await assert.rejects(discovery.resolve('DINEFLOW-MENU-SERVICE'), /No UP instance/);
});
