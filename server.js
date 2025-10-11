const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const { Pool } = require('pg');
const http = require('http');
const { Server } = require('socket.io');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',   // or your frontend origin
        methods: ['GET','POST']
    }
});

// ==================================================
// 🔒 CORS CONFIGURATION
// ==================================================


app.use(cors());


// ==================================================
// 🗄️ DATABASE CONNECTION
// ==================================================
const pool = new Pool({
    user: process.env.PG_USER,
    host: process.env.PG_HOST,
    database: process.env.PG_DATABASE,
    password: process.env.PG_PASSWORD,
    port: process.env.PG_PORT
});

pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('PostgreSQL Connection Error:', err.stack);
    } else {
        console.log(`✅ PostgreSQL connected at: ${res.rows[0].now}`);
    }
});

// ==================================================
// 📡 SOCKET.IO (Consolidated)
// ==================================================
io.on('connection', (socket) => {
    console.log(`📡 A client connected via Socket.IO: ${socket.id}`);
    socket.on('disconnect', () => {
        console.log('Client disconnected.');
    });
});

// ==================================================
// 🧩 MIDDLEWARE
// ==================================================
app.use(bodyParser.json());
app.use(cookieParser());
app.use(express.static(__dirname));
app.use('/images', express.static(path.join(__dirname, 'images')));

// ==================================================
// 🧱 AUTH MIDDLEWARE
// ==================================================
const adminAuth = (req, res, next) => {
    if (req.cookies.isAdmin === 'true') return next();

    // If it's an API route, return JSON (not HTML)
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({ error: 'Unauthorized: Admin login required.' });
    }

    // Otherwise serve login page
    return res.sendFile(path.join(__dirname, 'admin-login.html'));
};

// ==================================================
// 🔑 ADMIN LOGIN ROUTES
// ==================================================
app.post('/admin/login', (req, res) => {
    const { password } = req.body;

    if (password === process.env.ADMIN_SECRET_KEY) {
        // ⚠️ Adjust cookie flags depending on frontend location
        res.cookie('isAdmin', 'true', {
            maxAge: 3600000,
            httpOnly: true,
            sameSite: 'lax', // Required for cross-origin
            secure: false      // Must be true if sameSite='none'
        });
        return res.json({ success: true, redirect: '/admin.html' });
    }

    res.status(401).json({ success: false, message: 'Invalid password' });
});

app.get('/admin.html', adminAuth, (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

// ==================================================
// 🌐 PUBLIC ROUTES
// ==================================================
app.get('/api/testimonials', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT quote, author FROM testimonials WHERE approved = TRUE ORDER BY id DESC'
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching testimonials:', err);
        res.status(500).json({ error: 'Failed to retrieve testimonials.' });
    }
});

app.get('/api/products', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, name, description, image_url, badge_icon FROM products ORDER BY id'
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching products:', err);
        res.status(500).json({ error: 'Failed to retrieve products.' });
    }
});

// ==================================================
// 🧾 ADMIN-PROTECTED ROUTES
// ==================================================
app.use('/api/admin', adminAuth);

// Contacts
app.get('/api/admin/contacts', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM contacts ORDER BY timestamp DESC');
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching contacts:', err);
        res.status(500).json({ error: 'Failed to retrieve contact submissions.' });
    }
});

// Testimonials (Admin)
app.get('/api/admin/testimonials', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, quote, author, approved FROM testimonials ORDER BY id DESC'
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching admin testimonials:', err);
        res.status(500).json({ error: 'Failed to retrieve all testimonials for admin.' });
    }
});

app.put('/api/admin/testimonials/:id', async (req, res) => {
    const { id } = req.params;
    const { approved } = req.body;

    if (typeof approved !== 'boolean') {
        return res.status(400).json({ error: 'Invalid value for approved status.' });
    }

    try {
        const result = await pool.query(
            'UPDATE testimonials SET approved = $1 WHERE id = $2 RETURNING id, approved',
            [approved, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Testimonial not found.' });
        }
        
        // 💡 CRITICAL FIX: Emit a socket event to notify the public site of the change
        io.emit('testimonialsUpdated', { id: parseInt(id), approved: approved });

        res.json({
            message: 'Testimonial updated successfully.',
            testimonial: result.rows[0]
        });
    } catch (err) {
        console.error('Error updating testimonial:', err);
        res.status(500).json({ error: 'Failed to update testimonial status.' });
    }
});

app.delete('/api/admin/testimonials/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(
            'DELETE FROM testimonials WHERE id = $1 RETURNING id',
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Testimonial not found.' });
        }

        // Emit socket events for both admin panel and public site
        io.emit('testimonialDeleted', { id: parseInt(id) }); 
        io.emit('testimonialsUpdated', { id: parseInt(id), approved: false }); // Public site should remove or reload

        res.json({
            message: 'Testimonial deleted successfully.',
            deletedId: parseInt(id)
        });
    } catch (err) {
        console.error('Error deleting testimonial:', err);
        res.status(500).json({ error: 'Failed to delete testimonial.' });
    }
});

app.post('/api/admin/testimonials', async (req, res) => {
    const { quote, author } = req.body;
    if (!quote || !author) {
        return res.status(400).json({ error: 'Quote and Author are required.' });
    }

    try {
        const result = await pool.query(
            'INSERT INTO testimonials (quote, author, approved) VALUES ($1, $2, FALSE) RETURNING id, quote, author, approved',
            [quote, author]
        );

        const newTestimonial = result.rows[0];
        io.emit('newTestimonialAdded', newTestimonial);

        res.status(201).json({
            message: 'Testimonial submitted successfully, awaiting approval.',
            testimonial: newTestimonial
        });
    } catch (err) {
        console.error('Error submitting testimonial:', err);
        res.status(500).json({ error: 'Failed to submit testimonial.' });
    }
});

// ==================================================
// 💌 PUBLIC CONTACT ROUTE
// ==================================================
app.post('/api/contact', async (req, res) => {
    const { name, company, email, phone, message } = req.body;
    if (!name || !email || !message) {
        return res.status(400).json({
            errors: [{ message: 'Missing required fields: Name, Email, and Message.' }]
        });
    }

    try {
        const result = await pool.query(
            'INSERT INTO contacts (name, company, email, phone, message) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, timestamp;',
            [name, company, email, phone, message]
        );

        const newSubmission = result.rows[0];
        io.emit('newContact', newSubmission);

        res.status(200).json({
            message: 'Thank you! Your message has been sent.',
            submissionId: newSubmission.id
        });
    } catch (err) {
        console.error('Error saving contact submission:', err);
        res.status(500).json({ error: 'Oops! Something went wrong on the server.' });
    }
});

// ==================================================
// 🚀 START SERVER
// ==================================================
server.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`🌐 Admin panel: http://localhost:${PORT}/admin.html`);
});