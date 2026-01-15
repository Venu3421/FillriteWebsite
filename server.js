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
        methods: ['GET', 'POST']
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
            'SELECT id, name, description, image_url, badge_icon, learn_more_url FROM products ORDER BY id'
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
// 🤖 AI CHATBOT KNOWLEDGE BASE (Broadened)
// ==================================================
const companyKnowledge = {
    // Machine Details
    "vffs machines": "Vertical Form Fill Seal (VFFS) machines are the workhorses of the packaging industry. They take a flat roll of film, form it into a tube, fill it with product (like snacks, liquids, or powders), and seal it—all in one vertical flow! They are essential for high-speed, airtight packaging that preserves freshness.",
    "auger fillers": "Auger fillers use a precision screw mechanism to dispense exact volumes of dry powders or granules. If you're packaging spices, flour, or talcum powder, this is your go-to machine. It's designed to minimize dust and ensure 99.9% weight accuracy.",
    "liquid fillers": "Fillrite Liquid Fillers are engineered for everything from water-thin oils to thick, viscous sauces. We use gravity or piston-driven systems depending on your product's viscosity. They feature anti-drip nozzles to keep your production line clean and efficient.",
    "check weigher": "The Check Weigher is the 'policeman' of your line. It automatically weighs every package in motion and rejects any that are under or over-weight. This ensures 100% compliance with industry regulations and prevents product giveaway.",
    "cup fillers": "Cup fillers are ideal for granular products like dry fruits, snacks, or pulses. They use adjustable volumetric cups to ensure consistent serving sizes. They are rugged, easy to clean, and perfect for the food industry.",
    "sachet packers": "Sachet packers create those small, single-use pouches you see for shampoo, sugar, or condiments. Our machines can produce high-speed 3-side or stick-pack sachets, giving you great portability and brand visibility.",

    // Company Info
    "about": "Fillrite Packaging Solutions has over 17 years of excellence in the packaging machinery industry. Based in Hyderabad, India, our mission is to provide robust, innovative, and cost-effective solutions that empower our clients' production lines.",
    "location": "Our physical office and factory are located at Plot No 20, Annapurna Colony, Boduppal, Hyderabad, Telangana, India. We provide pan-India sales and support.",
    "address": "You can find us at: Plot No 20, Annapurna Colony, Boduppal, Hyderabad, Telangana, India.",
    "contact": "You can reach our sales and support team directly at +91 6303642429 or email us at info@fillrite.com. We're here to help!",
    "phone": "Our contact number is +91 6303642429.",
    "email": "You can email us at info@fillrite.com for any inquiries.",
    "hours": "We are open Monday through Saturday, from 9:00 AM to 6:00 PM.",
    "expertise": "We specialize in customizable packaging solutions with 17+ years of industry expertise and dedicated pan-India support."
};

// ==================================================
// 🤖 GEMINI AI INTEGRATION
// ==================================================
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Memory storage for sessions (In-memory, cleared on restart)
const chatSessions = {};

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: `You are the official Fillrite AI Assistant. Your goal is to help users with information about Fillrite Packaging Solutions, our machinery, and our company details.
    
    Here is your core knowledge base:
    - MACHINES: ${JSON.stringify(companyKnowledge)}
    - COMPANY HISTORY: 17+ years of excellence, based in Hyderabad, India. Focused on robust, innovative, and cost-effective packaging solutions.
    - LOCATION/ADDRESS: Plot No 20, Annapurna Colony, Boduppal, Hyderabad, Telangana, India.
    - CONTACT: Phone +91 6303642429, Email info@fillrite.com.
    - OPERATING HOURS: Monday - Saturday, 9:00 AM - 6:00 PM.
    - SERVICE: Pan-India sales and support.
    
    GUIDELINES:
    1. Be professional, helpful, and concise.
    2. If a user asks about a specific machine, provide technical details based on the knowledge base.
    3. If you don't know something for sure, politely guide them to contact our sales team.
    4. Keep responses friendly and focused on packaging machinery.`
});

app.post('/api/chat', async (req, res) => {
    const { message, sessionId = 'default' } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required' });

    // Fallback logic if API key is missing
    if (!process.env.GEMINI_API_KEY) {
        console.warn("⚠️ GEMINI_API_KEY is missing. Falling back to keyword matching.");
        const lowerMsg = message.toLowerCase();
        let fallbackResponse = "I'm currently in basic mode. I know about our machines (VFFS, Auger, Liquid, Cup, Sachet, Checkweighers) and company details. What can I help you with?";

        const keywords = [
            { keys: ["vffs"], response: companyKnowledge["vffs machines"] },
            { keys: ["auger"], response: companyKnowledge["auger fillers"] },
            { keys: ["liquid"], response: companyKnowledge["liquid fillers"] },
            { keys: ["check", "weight"], response: companyKnowledge["check weigher"] },
            { keys: ["cup"], response: companyKnowledge["cup fillers"] },
            { keys: ["sachet", "pouch", "stick"], response: companyKnowledge["sachet packers"] },
            { keys: ["about", "company", "who are you", "history"], response: companyKnowledge["about"] },
            { keys: ["address", "locate", "where", "place", "city"], response: companyKnowledge["location"] },
            { keys: ["contact", "reach", "call", "email", "phone", "support"], response: companyKnowledge["contact"] },
            { keys: ["hours", "time", "open", "when"], response: companyKnowledge["hours"] },
            { keys: ["help", "expertise", "service"], response: companyKnowledge["expertise"] }
        ];

        for (const entry of keywords) {
            if (entry.keys.some(k => lowerMsg.includes(k))) {
                fallbackResponse = entry.response;
                break;
            }
        }
        return res.json({ reply: fallbackResponse });
    }

    try {
        // Initialize or retrieve session
        if (!chatSessions[sessionId]) {
            chatSessions[sessionId] = model.startChat({
                history: [],
                generationConfig: { maxOutputTokens: 500 }
            });
        }

        const chat = chatSessions[sessionId];
        const result = await chat.sendMessage(message);
        const response = await result.response;
        const text = response.text();

        res.json({ reply: text });

    } catch (error) {
        console.error("❌ Gemini API Error:", error);
        res.status(500).json({ error: "I'm having trouble thinking right now. Please try again or contact support." });
    }
});

// ==================================================
// 🚀 START SERVER
// ==================================================
server.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`🌐 Admin panel: http://localhost:${PORT}/admin.html`);
});