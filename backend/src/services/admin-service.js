const express = require('express');
const { startService } = require('../service-app');
const { createAuthRouter } = require('../routes/auth');
const { createMenuRouter } = require('../routes/menu');
const { createOrdersRouter } = require('../routes/orders');

// Auth endpoints are hosted by Admin Service so Eureka lists only the four
// requested business microservices (Menu, Staff, Kitchen, Admin).
const router = express.Router();
router.use(createAuthRouter());
router.use(createMenuRouter());
router.use(createOrdersRouter());

startService({
  serviceName: 'ADMIN-SERVICE',
  port: process.env.ADMIN_PORT || 8086,
  router
});
