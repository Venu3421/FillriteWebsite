const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    user: process.env.PG_USER,
    host: process.env.PG_HOST,
    database: process.env.PG_DATABASE,
    password: process.env.PG_PASSWORD,
    port: process.env.PG_PORT,
});

async function dropTable() {
    try {
        await client.connect();
        console.log("Connected to PostgreSQL.");
        await client.query('DROP TABLE IF EXISTS products;');
        console.log("Table 'products' dropped.");
    } catch (err) {
        console.error("Drop failed:", err);
    } finally {
        await client.end();
    }
}

dropTable();
