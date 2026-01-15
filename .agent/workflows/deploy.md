---
description: Steps to deploy the Fillrite Packaging Solutions website
---

# Deployment Guide

Follow these steps to deploy your application to a production environment (like Render, Railway, or Heroku).

## 1. Prerequisites
- A GitHub repository with your code committed.
- A PostgreSQL database (e.g., using Aiven, Supabase, or Render's Managed DB).
- A Google AI Studio account for the `GEMINI_API_KEY`.

## 2. Environment Configuration
Set up the following environment variables in your deployment platform's dashboard:

| Variable | Description |
|----------|-------------|
| `PORT` | Set to `3000` (or the default provided by the platform) |
| `PG_HOST` | Your production database host |
| `PG_USER` | Your production database user |
| `PG_PASSWORD` | Your production database password |
| `PG_DATABASE` | Your production database name |
| `PG_PORT` | Usually `5432` |
| `GEMINI_API_KEY` | Your Google API Key (from AI Studio) |
| `ADMIN_SECRET_KEY` | A strong password for your admin dashboard |

## 3. Deployment Steps

1. **Push to GitHub**:
   Ensure your `.gitignore` is working so `.env` is NOT uploaded.
   ```bash
   git add .
   git commit -m "Prepare for deployment"
   git push origin main
   ```

2. **Connect to Platform**:
   - Link your GitHub repo to your chosen platform (e.g., Render.com).
   - Set the Build Command: `npm install`
   - Set the Start Command: `npm start`

3. **Initialize Database**:
   - Once the app is live, you may need to run the database initialization script.
   - You can do this via the platform's terminal/shell:
   ```bash
   node init_db.js
   ```

## 4. Verification
- Visit your production URL.
- Test the contact form across different devices.
- Verify that the AI Chatbot responds correctly.
