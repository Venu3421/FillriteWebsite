# Fillrite Packaging Solutions

A premium, modern web application for an industrial packaging machinery company. Features a high-performance frontend, a PostgreSQL-backed admin dashboard, and an intelligent AI assistant powered by Google Gemini.

## 🚀 Features

- **Gemini AI Assistant**: An intelligent chatbot that provides technical machine specs and company info using `gemini-2.5-flash`.
- **Real-Time Admin Dashboard**: Monitor contact leads and manage testimonials in real-time via Socket.IO.
- **Dynamic Product Showcase**: Modern, responsive carousel for industrial machinery.
- **Lead Capture**: Secure contact forms with server-side validation and database storage.
- **Admin Authentication**: Protected dashboard with secret key authentication.

## 🛠️ Tech Stack

- **Frontend**: Vanilla JS, HTML5, CSS3 (Rich aesthetics, Grid/Flexbox).
- **Backend**: Node.js, Express.js.
- **Database**: PostgreSQL (pg-node).
- **Real-Time**: Socket.IO.
- **AI**: Google Generative AI (Gemini SDK).
- **Icons/Fonts**: FontAwesome, Google Fonts (Roboto & Open Sans).

## 📋 Prerequisites

- [Node.js](https://nodejs.org/) (v16.x or higher)
- [PostgreSQL](https://www.postgresql.org/)
- [Google AI Studio API Key](https://aistudio.google.com/)

## ⚙️ Setup & Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Venu3421/FillriteWebsite.git
   cd FillriteWebsite
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the root directory:
   ```env
   PG_USER=your_user
   PG_HOST=localhost
   PG_DATABASE=fillrite_db
   PG_PASSWORD=your_password
   PG_PORT=5432
   ADMIN_SECRET_KEY=your_admin_secret
   GEMINI_API_KEY=your_google_gemini_api_key
   ```

4. **Initialize Database**:
   ```bash
   node init_db.js
   ```

5. **Start the server**:
   ```bash
   npm start
   ```

## 🌐 Deployment

For production deployment instructions (Render, Railway, etc.), please refer to the [Deployment Guide](.agent/workflows/deploy.md).

## 🔒 Security Note

Ensure that `.env` and `node_modules` are added to your `.gitignore` before pushing to public repositories. The project is already configured with a robust `.gitignore`.

## 📄 License

This project is for demonstration purposes for Fillrite Packaging Solutions.
