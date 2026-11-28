const bcrypt = require('bcryptjs');
require('dotenv').config();
const db = require('./db');

(async () => {
  try {
    const users = [
      ['DineFlow Customer','customer@dineflow.com','9000000001','Customer@123','CUSTOMER'],
      ['DineFlow Staff','staff@dineflow.com','9000000002','Staff@123','STAFF'],
      ['DineFlow Kitchen','kitchen@dineflow.com','9000000003','Kitchen@123','KITCHEN'],
      ['DineFlow Admin','admin@dineflow.com','9000000004','Admin@123','ADMIN']
    ];
    for (const [name,email,phone,password,role] of users) {
      const hash = await bcrypt.hash(password, 10);
      await db.query(
        `INSERT INTO users (name,email,phone,password_hash,role) VALUES (?,?,?,?,?)
         ON DUPLICATE KEY UPDATE name=VALUES(name), phone=VALUES(phone), password_hash=VALUES(password_hash), role=VALUES(role), active=1`,
        [name,email,phone,hash,role]
      );
    }
    console.log('Demo users seeded successfully.');
    console.log('Customer@123 | Staff@123 | Kitchen@123 | Admin@123');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
})();
