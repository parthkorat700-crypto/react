# Password Security Analyzer & Generator

Full-stack project using React.js, Node.js, Express.js, Supabase PostgreSQL and Supabase Auth.

## Requirements
- Node.js 18+
- A Supabase project (free tier is sufficient)

## Setup
1. Extract this ZIP.
2. Open the extracted folder in AWMate or VS Code.
3. In the root terminal run:
   ```bash
   npm install
   npm run install:all
   ```
4. Create a Supabase project at https://supabase.com and open its SQL Editor.
5. Run the SQL in `database/schema.sql`.
6. Copy `server/.env.example` to `server/.env` and add your Supabase URL and **service role key**.
7. Copy `client/.env.example` to `client/.env` and add your Supabase URL and **anon/public key**.
8. Start both apps:
   ```bash
   npm run dev
   ```
9. Open the Vite URL shown in the terminal (normally http://localhost:5173).

## Supabase Auth
Enable Email provider in Supabase Authentication settings. Register with an email and password from the app.

## Features
- Password strength analysis (runs in the browser; passwords are not sent to the backend)
- Secure password generator using Web Crypto API
- User registration and login with Supabase Auth
- Save generator preferences in Supabase PostgreSQL
- Security recommendations

## Important
Never put the Supabase service-role key in the React client. Keep it only in `server/.env`.
This is a working project scaffold; Supabase features become active after you configure the two environment files and run the SQL schema.
