const { startService } = require('../service-app');
const { createMenuRouter } = require('../routes/menu');

startService({
  serviceName: 'MENU-SERVICE',
  port: process.env.MENU_PORT || 8082,
  router: createMenuRouter()
});
