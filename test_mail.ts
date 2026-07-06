import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

async function testGmail() {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASS;

  console.log("Checking credentials...");
  console.log("GMAIL_USER:", gmailUser ? "SET" : "MISSING");
  console.log("GMAIL_APP_PASS:", gmailPass ? "SET" : "MISSING");

  if (!gmailUser || !gmailPass) {
    console.error("Credentials missing!");
    process.exit(1);
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailPass,
    },
    tls: {
      rejectUnauthorized: false
    }
  });

  try {
    console.log("Verifying connection...");
    await transporter.verify();
    console.log("Connection Verified!");

    console.log("Sending test mail...");
    const info = await transporter.sendMail({
      from: `"ECU Test" <${gmailUser}>`,
      to: gmailUser,
      subject: "Final Server-Side Test",
      text: "If you see this, the API is 100% fine. The issue is in the frontend/domain connection."
    });
    console.log("Mail sent successfully!", info.messageId);
  } catch (err: any) {
    console.error("Test Failed!");
    console.error("Error Code:", err.code);
    console.error("Error Message:", err.message);
  }
}

testGmail();
