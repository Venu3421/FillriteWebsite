// init_db.js
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    user: process.env.PG_USER,
    host: process.env.PG_HOST,
    database: process.env.PG_DATABASE,
    password: process.env.PG_PASSWORD,
    port: process.env.PG_PORT,
});

// Mock data (matches the structure required by script.js)
const mockProducts = [
    { name: 'VFFS Machines', description: 'High-speed, precision weighing – perfect for powders, granules & liquids.', image_url: 'images/vffs-machine.webp', badge_icon: 'fas fa-box-open', learn_more_url: 'https://spackmachine.com/vffs-vertical-form-fill-seal-machine-benefits/' },
    { name: 'Auger Fillers', description: 'Specialized for accurate and dust-free filling of powders and fine granular products.', image_url: 'images/auger-filler.webp', badge_icon: 'fas fa-seedling', learn_more_url: 'https://spackmachine.com/auger-filler/' },
    { name: 'Liquid Fillers', description: 'Designed for efficient and precise filling of a wide range of liquids, from thin oils to viscous sauces.', image_url: 'images/liquid-filler.webp', badge_icon: 'fas fa-tint', learn_more_url: 'https://www.kinsunpack.com/liquid-filling-machine-guide/' },
    { name: 'Check Weigher', description: 'Ensures product weight accuracy and rejects non-conforming items for quality control.', image_url: 'images/check-weigher.webp', badge_icon: 'fas fa-balance-scale', learn_more_url: 'https://www.eaglescales.in/what-is-the-purpose-of-the-checkweigher-in-a-production-line/' },
    { name: 'Cup Fillers', description: 'Ideal for filling granular products into cups or containers, perfect for snacks and dry fruits.', image_url: 'images/cup-filler.webp', badge_icon: 'fas fa-utensils', learn_more_url: 'https://www.hnunmachinery.com/cup-filling-and-sealing-machine-complete-guide/' },
    { name: 'Sachet Packers', description: 'High-speed machine for packaging products in small sachets or pouches.', image_url: 'images/sachet-packer.webp', badge_icon: 'fas fa-cookie-bite', learn_more_url: 'https://www.senieer.com/sachet-packaging-machine/' },
];

const mockTestimonials = [
    { quote: "Fillrite's VFFS machine increased our production output by 30% with zero downtime. Their support is exceptional.", author: 'Rahul Sharma, Production Head, SpiceCo Foods', approved: true },
    { quote: "We've been using Fillrite's liquid fillers for years. The machines are reliable and the after-sales service is prompt and professional.", author: 'Priya Singh, Operations Manager, PureVita Organics', approved: true },
];

async function initDB() {
    try {
        await client.connect();
        console.log("Connected to PostgreSQL.");

        // 1. Create Products Table
        await client.query(`
            CREATE TABLE IF NOT EXISTS products (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                description TEXT,
                image_url VARCHAR(255),
                badge_icon VARCHAR(50),
                learn_more_url VARCHAR(255)
            );
        `);
        console.log("Table 'products' created or already exists.");

        // 2. Create Testimonials Table
        await client.query(`
            CREATE TABLE IF NOT EXISTS testimonials (
                id SERIAL PRIMARY KEY,
                quote TEXT NOT NULL,
                author VARCHAR(150) NOT NULL,
                approved BOOLEAN DEFAULT FALSE
            );
        `);
        console.log("Table 'testimonials' created or already exists.");

        // 3. Create Contacts Table
        await client.query(`
            CREATE TABLE IF NOT EXISTS contacts (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                company VARCHAR(100),
                email VARCHAR(100) NOT NULL,
                phone VARCHAR(20),
                message TEXT NOT NULL,
                timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log("Table 'contacts' created or already exists.");

        // 4. Insert Mock Data (Only if tables are empty)
        const productCount = (await client.query('SELECT COUNT(*) FROM products')).rows[0].count;
        if (productCount == 0) {
            for (const p of mockProducts) {
                await client.query(
                    'INSERT INTO products (name, description, image_url, badge_icon, learn_more_url) VALUES ($1, $2, $3, $4, $5)',
                    [p.name, p.description, p.image_url, p.badge_icon, p.learn_more_url]
                );
            }
            console.log('Mock products inserted.');
        } else {
            console.log('Products table already populated. Skipping insert.');
        }

        const testimonialCount = (await client.query('SELECT COUNT(*) FROM testimonials')).rows[0].count;
        if (testimonialCount == 0) {
            for (const t of mockTestimonials) {
                await client.query(
                    'INSERT INTO testimonials (quote, author, approved) VALUES ($1, $2, $3)',
                    [t.quote, t.author, t.approved]
                );
            }
            console.log('Mock testimonials inserted.');
        } else {
            console.log('Testimonials table already populated. Skipping insert.');
        }


    } catch (err) {
        console.error("Database initialization failed:", err);
    } finally {
        await client.end();
        console.log("PostgreSQL client disconnected.");
    }
}

initDB();