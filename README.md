# ECU Academic Tracker

A professional, full-stack academic monitoring system designed for the Egyptian Chinese University. This platform allows students to track their academic progress, including assignments, quizzes, and midterm scores, while providing administrators with powerful tools for student management and data analysis.

## 🚀 Live Preview
You can access the live version of the application here:
[https://ais-pre-a22ewobr6nl3vrwi3lan4f-133935172476.europe-west2.run.app](https://ais-pre-a22ewobr6nl3vrwi3lan4f-133935172476.europe-west2.run.app)

## ✨ Key Features
- **Student Dashboard:** Real-time tracking of grades across multiple subjects.
- **Admin Panel:** Comprehensive management of student records, approvals, and logs.
- **AI Academic Advisor:** Built-in AI analysis to provide personalized study insights and performance feedback.
- **Data Export:** Export student records to CSV format for external database integration (SQL compatible).
- **Bulletin System:** Broadcast important notifications and updates to all students.
- **Secure Authentication:** Integrated with Google Authentication for a seamless and secure login experience.

## 🛠️ Technology Stack
- **Frontend:** React 19, TypeScript, Tailwind CSS, Lucide Icons, Recharts, Framer Motion.
- **Backend:** Node.js, Express (API Proxy Layer).
- **Database:** Firebase Firestore (NoSQL).
- **Authentication:** Firebase Auth (Google Provider).
- **AI Engine:** Advanced LLM for academic performance analysis.

## 📦 How to Run Locally
1. Clone or extract this repository.
2. Ensure you have Node.js installed.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   ```

## 🌐 Custom Domain Deployment (ecutracker.online)
This project is pre-configured to work with the domain **ecutracker.online** through Firebase Hosting and Cloud Run.

To deploy to your custom domain:
1. Ensure `firebase-tools` is installed: `npm install -g firebase-tools`.
2. Login to Firebase: `firebase login`.
3. Deploy the project:
   ```bash
   npm run build
   firebase deploy --only hosting
   ```

---
© 2026 ECU Tracker - Developed by Mahmoud Dawood.
