# 🎓 SSIPMT Hybrid AI Chatbot

> **A Next-Gen RAG-Based AI Assistant for Engineering Students.**  
> *Smart, Date-Aware, and Wrapped in a Premium Glassmorphic UI.*

![Status](https://img.shields.io/badge/Status-Active-success)
![Stack](https://img.shields.io/badge/Stack-MERN-blue)
![AI](https://img.shields.io/badge/AI-Gemini%202.0-orange)

---

## 🌟 About The Project

This is an advanced **Hybrid Chatbot** designed for SSIPMT Raipur. Unlike standard bots, it uses **RAG (Retrieval-Augmented Generation)** to fetch real-time data from college notices, exam schedules, and syllabi.

It combines **Online Data** (scraped from websites) and **Offline Knowledge** (manual uploads/PDFs) to give accurate, context-aware answers.

### ✨ Key Features

#### 🎨 **Premium User Interface**
*   **Glassmorphism Design**: Frosted glass effects, ambient background blobs, and sleek translucent cards.
*   **Fluid Animations**: Powered by `framer-motion` for smooth entry, typing indicators, and transitions.
*   **Modern Typography**: Uses the geometric 'Outfit' font for a clean, high-end look.

#### 🧠 **Advanced AI Intelligence**
*   **Date Awareness**: The AI knows "Today's Date" and filters out outdated notices automatically.
*   **Gemini 2.0 Integration**: Powered by Google's latest `gemini-2.0-flash` for faster and smarter reasoning.
*   **Contextual Memory**: Uses **Pinecone Vector DB** to remember and retrieve thousands of documents instantly.

#### 🛡️ **Admin Command Center**
*   **Secure Dashboard**: A hacker-style "Sync Terminal" and glass UI for admins.
*   **Multi-Format Training**:
    *   ✍️ **Manual Entry**: Type notices directly.
    *   📄 **PDF Upload**: Automatically chunks and indexes syllabi/rules.
    *   🖼️ **Image OCR**: Upload screenshots of notices, and the bot extracts text automatically!

---

## 🛠️ Tech Stack

### **Frontend**
*   **Framework**: React.js (Vite)
*   **Styling**: Tailwind CSS + `clsx` + `tailwind-merge`
*   **Animations**: Framer Motion
*   **Icons**: Lucide React

### **Backend**
*   **Runtime**: Node.js + Express
*   **Database**: MongoDB (Metadata) + Pinecone (Vector Embeddings)
*   **AI Model**: Google Gemini API (`gemini-2.0-flash`)
*   **OCR Engine**: Tesseract.js / Gemini Vision
*   **Scraping**: Cheerio + Puppeteer

---

## 🚀 Getting Started

### Prerequisites
*   Node.js (v18+)
*   MongoDB Installed locally or Atlas URI.
*   **Google Gemini API Key**
*   **Pinecone API Key**

### 📦 Installation

1.  **Clone the Repository**
    ```bash
    git clone https://github.com/your-repo/ssipmt-chatbot.git
    cd ssipmt-chatbot
    ```

2.  **Install Backend Dependencies**
    ```bash
    npm install
    ```

3.  **Install Frontend Dependencies**
    ```bash
    cd client
    npm install
    cd ..
    ```

4.  **Configure Environment**
    Create a `.env` file in the root directory:
    ```env
    PORT=5001
    MONGO_URI=mongodb://localhost:27017/ssipmt_bot
    GEMINI_API_KEY=your_gemini_key_here
    PINECONE_API_KEY=your_pinecone_key_here
    PINECONE_INDEX_NAME=ssipmt-chatbot
    JWT_SECRET=super_secret_key
    ```

---

## 🏃‍♂️ Usage Guide

### 1. Start the Development Server
To run both Backend and Frontend simultaneously:
```bash
# In the root directory (make sure you have concurrently or run separately)
# Terminal 1:
node server.js

# Terminal 2:
cd client && npm run dev
```

### 2. Access the App
*   **Chat Interface**: `http://localhost:5173`
*   **Admin Panel**: `http://localhost:5173/admin`
    *   *Default Login setup required in DB or register endpoint.*

---

## 🔧 Troubleshooting

### ⚠️ "Rate Limit Exceeded" (429 Error)
If you see this error, you are hitting the Free Tier limits of the Gemini API.
*   **Solution**: Wait for **60 seconds** and try again.
*   **Optimization**: We have disabled `React.StrictMode` in development to prevent double API calls.

### ⚠️ "Model Not Found" (404 Error)
*   **Solution**: Ensure your API key supports the model version. We are currently using **`gemini-2.0-flash`** as the primary model.

---

## 👨‍💻 Author
**M K JAYADEEP** & Team.
*Built for the future of Student Assistance.*
