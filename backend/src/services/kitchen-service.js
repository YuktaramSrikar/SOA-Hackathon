const { startService } = require('../service-app');
const { createOrdersRouter } = require('../routes/orders');

startService({
  serviceName: 'KITCHEN-SERVICE',
  port: process.env.KITCHEN_PORT || 8085,
  router: createOrdersRouter()
});
