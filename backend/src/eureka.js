const HEARTBEAT_INTERVAL_MS = 30_000;
const RETRY_INTERVAL_MS = 10_000;
const REQUEST_TIMEOUT_MS = 5_000;

function createEurekaRegistration({ serverUrl, instance, logger = console }) {
  const registryUrl = new URL(serverUrl);
  if (!['http:', 'https:'].includes(registryUrl.protocol)) {
    throw new Error('EUREKA_URL must use HTTP or HTTPS');
  }
  if (registryUrl.username || registryUrl.password || registryUrl.search || registryUrl.hash) {
    throw new Error('EUREKA_URL must not contain credentials, query parameters, or a fragment');
  }

  const appUrl = new URL(
    `${registryUrl.pathname.replace(/\/+$/, '')}/apps/${encodeURIComponent(instance.app)}`,
    registryUrl.origin
  );
  const instanceUrl = new URL(`${appUrl.pathname}/${encodeURIComponent(instance.instanceId)}`, registryUrl.origin);
  let registered = false;
  let stopping = false;
  let retryTimer;
  let heartbeatTimer;

  async function request(method, url, body) {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });

    if (!response.ok) {
      const details = (await response.text()).slice(0, 500);
      throw new Error(`Eureka ${method} ${url} returned ${response.status}${details ? `: ${details}` : ''}`);
    }

    return response;
  }

  function scheduleRetry() {
    if (!stopping && !retryTimer) {
      retryTimer = setTimeout(() => {
        retryTimer = undefined;
        register();
      }, RETRY_INTERVAL_MS);
      retryTimer.unref();
    }
  }

  async function register() {
    if (stopping || registered) return;

    try {
      await request('POST', appUrl, { instance: { ...instance, status: 'UP' } });
      if (stopping) {
        await request('DELETE', instanceUrl);
        return;
      }

      registered = true;
      logger.log(`Registered ${instance.app}/${instance.instanceId} with Eureka`);
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = undefined;
      }
      heartbeatTimer = setInterval(heartbeat, HEARTBEAT_INTERVAL_MS);
      heartbeatTimer.unref();
    } catch (error) {
      logger.error(`Eureka registration failed: ${error.message}`);
      scheduleRetry();
    }
  }

  async function heartbeat() {
    if (stopping || !registered) return;

    try {
      await request('PUT', instanceUrl);
      logger.log(`Renewed Eureka lease for ${instance.app}/${instance.instanceId}`);
    } catch (error) {
      if (error.message.includes('returned 404')) {
        registered = false;
        clearInterval(heartbeatTimer);
        heartbeatTimer = undefined;
        await register();
      } else {
        logger.error(`Eureka heartbeat failed: ${error.message}`);
      }
    }
  }

  return {
    start: register,
    async stop() {
      stopping = true;
      clearTimeout(retryTimer);
      clearInterval(heartbeatTimer);
      retryTimer = undefined;
      heartbeatTimer = undefined;

      if (registered) {
        registered = false;
        try {
          await request('DELETE', instanceUrl);
          logger.log(`Deregistered ${instance.app}/${instance.instanceId} from Eureka`);
        } catch (error) {
          logger.error(`Eureka deregistration failed: ${error.message}`);
        }
      }
    }
  };
}

function createEurekaDiscovery({ serverUrl, timeoutMs = REQUEST_TIMEOUT_MS }) {
  const registryUrl = new URL(serverUrl);
  if (!['http:', 'https:'].includes(registryUrl.protocol)) {
    throw new Error('EUREKA_URL must use HTTP or HTTPS');
  }
  if (registryUrl.username || registryUrl.password || registryUrl.search || registryUrl.hash) {
    throw new Error('EUREKA_URL must not contain credentials, query parameters, or a fragment');
  }

  const registryPath = registryUrl.pathname.replace(/\/+$/, '');
  const nextInstanceByService = new Map();

  return {
    async resolve(serviceName) {
      const appUrl = new URL(
        `${registryPath}/apps/${encodeURIComponent(serviceName)}`,
        registryUrl.origin
      );
      const response = await fetch(appUrl, {
        headers: { Accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs)
      });

      if (response.status === 404) {
        throw new Error(`Service ${serviceName} is not registered with Eureka`);
      }
      if (!response.ok) {
        throw new Error(`Eureka discovery for ${serviceName} returned ${response.status}`);
      }

      const application = (await response.json()).application;
      const instances = application?.instance
        ? Array.isArray(application.instance) ? application.instance : [application.instance]
        : [];
      const healthyInstances = instances.filter((candidate) =>
        candidate.status === 'UP' && candidate.port?.['@enabled'] !== 'false'
      );
      if (!healthyInstances.length) {
        throw new Error(`No UP instance of ${serviceName} is registered with Eureka`);
      }

      const index = nextInstanceByService.get(serviceName) || 0;
      nextInstanceByService.set(serviceName, (index + 1) % healthyInstances.length);
      const instance = healthyInstances[index % healthyInstances.length];

      const host = instance.ipAddr || instance.hostName;
      const port = Number(instance.port?.['$']);
      if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`Eureka returned an invalid address for ${serviceName}`);
      }

      return new URL(`http://${host}:${port}`);
    }
  };
}

function createServiceRegistration(options) {
  if (process.env.EUREKA_ENABLED === 'false') {
    console.log(`Eureka registration disabled for ${options.instance.app}`);
    return { start() {}, async stop() {} };
  }
  return createEurekaRegistration(options);
}

module.exports = {
  createEurekaRegistration,
  createEurekaDiscovery,
  createServiceRegistration
};
