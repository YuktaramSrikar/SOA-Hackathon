const { startService } = require('../service-app');
const { createOrdersRouter } = require('../routes/orders');

startService({
  serviceName: 'STAFF-SERVICE',
  port: process.env.STAFF_PORT || 8084,
  router: createOrdersRouter()
});
