import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import cors from 'cors';
import { GoogleGenAI } from "@google/genai";

const getDirname = () => {
  if (typeof __dirname !== "undefined") {
    return __dirname;
  }
  return path.dirname(fileURLToPath(import.meta.url));
};

const serverDirname = getDirname();

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));
  app.use(express.json());

  // Simple connectivity check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Backend is reachable" });
  });

  // API Route for sending approval email via Gmail SMTP
  app.post("/api/send-approval-email", async (req, res) => {
    console.log(`[Server] Received email request for: ${req.body?.email}`);
    const { email, name, studentId, type, baseUrl: clientBaseUrl } = req.body;

    if (!email || !name || !studentId) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_APP_PASS;

    // Use priority: 1. Client provided baseUrl, 2. Env Var, 3. Host header, 4. Hardcoded Fallback
    let baseUrl = clientBaseUrl || process.env.APP_URL;
    
    if (!baseUrl) {
      const host = req.headers.host;
      const protocol = req.headers['x-forwarded-proto'] || 'https';
      if (host) {
        baseUrl = `${protocol}://${host}`;
      } else {
        baseUrl = 'https://ecu-tracker.run.app'; // Final fallback
      }
    }
    
    // Safety check: Avoid pointing to aistudio.google.com if possible
    if (baseUrl.includes('aistudio.google.com')) {
      baseUrl = 'https://ecu-tracker.run.app';
    }

    console.log(`[SMTP] Final baseUrl for email: ${baseUrl}`);

    if (!gmailUser || !gmailPass) {
      console.error("Email credentials missing in environment");
      return res.status(500).json({ 
        error: "Email service not configured", 
        message: "Please add GMAIL_USER and GMAIL_APP_PASS to Settings" 
      });
    }

    try {
      console.log(`[SMTP] Attempting to send ${type} email to ${email}...`);
      
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: { user: gmailUser, pass: gmailPass },
        tls: { rejectUnauthorized: false }
      } as any);

      await transporter.verify();
      
      const isApproval = type === 'approval';
      const subject = isApproval ? 'Registration Approved - ECU Tracker' : 'Registration Received - ECU Tracker';
      
      const htmlContent = `
        <!DOCTYPE html>
        <html lang="en" dir="ltr">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); overflow: hidden; }
            .header { background-color: #3b82f6; padding: 20px; text-align: center; color: white; }
            .content { padding: 40px; text-align: left; direction: ltr; }
            .greeting { color: #2563eb; font-size: 24px; font-weight: bold; margin-bottom: 20px; }
            .message { color: #475569; font-size: 16px; line-height: 1.6; margin-bottom: 30px; }
            .footer { background-color: #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin:0; font-size: 20px;">ECU Tracker</h1>
            </div>
            <div class="content">
              <div class="greeting">Hello ${name}!</div>
              <div class="message">
                ${isApproval 
                  ? 'Your registration request has been successfully approved. You can now log in and follow your grades and academic reports with ease.' 
                  : 'Your registration request has been received successfully. We will review the data and activate your account as soon as possible. You will receive an email once the review is complete.'}
              </div>
            </div>
            <div class="footer">
              This is an automated email from the ECU Tracker system. Feel free to contact the administration if you encounter any issues.
            </div>
          </div>
        </body>
        </html>
      `;

      await transporter.sendMail({
        from: `"ECU Tracker" <${gmailUser}>`,
        to: email,
        subject: subject,
        html: htmlContent
      });

      console.log("[SMTP] Success sending to", email);
      return res.status(200).json({ success: true });
    } catch (err: any) {
      console.error("[SMTP] Failed:", err.message);
      return res.status(500).json({ error: "Email failed", message: err.message });
    }
  });

  // API Route for sending the generated password via Gmail SMTP
  app.post("/api/send-password-email", async (req, res) => {
    console.log(`[Server] Received password email request for: ${req.body?.email}`);
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_APP_PASS;

    if (!gmailUser || !gmailPass) {
      console.error("Email credentials missing in environment");
      return res.status(500).json({ 
        error: "Email service not configured", 
        message: "Please add GMAIL_USER and GMAIL_APP_PASS to Settings" 
      });
    }

    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: { user: gmailUser, pass: gmailPass },
        tls: { rejectUnauthorized: false }
      } as any);
      
      await transporter.verify();

      const htmlContent = `
        <!DOCTYPE html>
        <html lang="en" dir="ltr">
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); overflow: hidden; }
            .header { background-color: #3b82f6; padding: 20px; text-align: center; color: white; }
            .content { padding: 40px; text-align: center; }
            .message { color: #475569; font-size: 16px; line-height: 1.6; margin-bottom: 30px; }
            .password-box { background-color: #f1f5f9; padding: 15px 25px; border-radius: 8px; font-size: 24px; font-weight: bold; color: #0f172a; letter-spacing: 2px; display: inline-block; border: 1px dashed #cbd5e1; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin:0; font-size: 20px;">ECU Tracker - Your Account Details</h1>
            </div>
            <div class="content">
              <div class="message">
                Welcome! Your account has been created successfully. Please use the password below to log in to your account. You can change this password later from your profile.
              </div>
              <div class="password-box">
                ${password}
              </div>
            </div>
          </div>
        </body>
        </html>
      `;

      await transporter.sendMail({
        from: `"ECU Tracker" <${gmailUser}>`,
        to: email,
        subject: "Your Account Password - ECU Tracker",
        html: htmlContent
      });

      console.log("[SMTP] Password email sent to", email);
      return res.status(200).json({ success: true });
    } catch (err: any) {
      console.error("[SMTP] Failed to send password email:", err.message);
      return res.status(500).json({ error: "Email failed", message: err.message });
    }
  });

  // AI Analysis Route (Server-Side to access GEMINI_API_KEY)
  app.post("/api/analyze-performance", async (req, res) => {
    const { studentData } = req.body;
    let apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey.trim() === "") {
      console.error("[AI] GEMINI_API_KEY not found or empty in environment");
      return res.status(500).json({ error: "AI is not enabled in server settings (Missing API Key)." });
    }

    // Clean the API key from any accidental whitespace
    apiKey = apiKey.trim();

    try {
      const ai = new GoogleGenAI({ apiKey });
      
      const prompt = `
        You are an expert Academic Advisor at the Egyptian Chinese University (ECU).
        Analyze the following academic performance for student ${studentData.name}. 
        Data: ${JSON.stringify(studentData.subjects, null, 2)}
        
        Please provide a detailed yet concise analysis in English.
        The response MUST include:
        1. 🌟 **Overall Status** (Excellent, Good, Needs Improvement, or At Risk).
        2. ✅ **Strongest Subject**: Identify it and explain why.
        3. ⚠️ **Areas for Improvement**: Identify the weakest subject and provide actionable advice.
        4. 💡 **Personalized Advice**: Specific steps the student should take (e.g., "Focus on Physics quizzes").
        5. 🚀 **Motivational Closing**: A short inspiring sentence.

        Format with emojis and bold text.
      `;

      console.log("[AI] Requesting analysis from Gemini...");
      const response = await ai.models.generateContent({
        model: "gemini-1.5-flash-latest",
        contents: prompt,
      });

      const text = response.text || "We could not generate the analysis at this time.";
      res.json({ analysis: text });
    } catch (error: any) {
      console.error("[AI] Gemini Error:", error);
      res.status(500).json({ error: "Failed to connect to AI service", details: error.message });
    }
  });

  // Vite middleware for development
  const isProd = process.env.NODE_ENV === "production";
  console.log(`[Server] Detected mode: ${isProd ? "PRODUCTION" : "DEVELOPMENT"}`);

  if (!isProd) {
    console.log("[Server] Mounting Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production, server.js runs from inside dist/ so __dirname is the dist/ directory.
    const distPath = typeof __dirname !== 'undefined' && __dirname.endsWith('dist') 
      ? __dirname 
      : path.join(process.cwd(), 'dist');
    
    console.log(`[Server] Serving static files from: ${distPath}`);
    app.use(express.static(distPath));
    // Support Express 4 wildcard fallback
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
