const mysql = require('mysql2/promise');
const dns = require('dns');
require('dotenv').config();

const host = (process.env.DB_HOST || '').trim();
const port = Number((process.env.DB_PORT || '3306').trim());
const user = (process.env.DB_USER || '').trim();
const password = (process.env.DB_PASSWORD || '').trim();
const database = (process.env.DB_NAME || '').trim();

console.log('Intentando conectar a MySQL:', { host, port, user, database, largoHost: host.length });

dns.lookup(host, (err, address) => {
    if (err) {
        console.error('DNS lookup falló:', err.code, JSON.stringify(host));
    } else {
        console.log('DNS resolvió correctamente a IP:', address);
    }
});

const pool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    ssl: { rejectUnauthorized: false },
    allowPublicKeyRetrieval: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

pool.getConnection()
    .then(connection => {
        console.log('✅ Conectado exitosamente a MySQL');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Error conectando a MySQL:', err.message);
    });

module.exports = pool;
