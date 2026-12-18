const mysql = require('mysql2/promise');

/**
 * Creates and returns a MySQL connection pool configuration.
 * Currently prepared as a structural placeholder for upcoming modules.
 */
function createPool() {
  return mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'campusconnect_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

module.exports = { createPool };
