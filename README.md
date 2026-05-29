# 🗄️ Job Vault

An AI-powered job application tracker that tailors your resume to specific job descriptions using Google Gemini. Upload your base resume, paste a job description, and let Gemini generate a tailored version — then track all your applications in one place.

---

## ✨ Features

- **AI Resume Tailoring** — Uses Google Gemini to customize your resume for each job description
- **PDF Generation** — Automatically compiles tailored resumes into downloadable PDFs
- **Application Tracker** — Track status (Applied, Interviewing, Offered, Rejected) across all applications
- **Resume Storage** — Keeps both your original and tailored resumes organized

---

## 🛠️ Tech Stack

| Layer    | Technology                                      |
| -------- | ----------------------------------------------- |
| Frontend | React 19, Vite, Tailwind CSS v4, Axios, Lucide  |
| Backend  | FastAPI, Uvicorn, SQLAlchemy, SQLite             |
| AI       | Google Gemini API (`google-generativeai`)         |
| PDF      | xhtml2pdf, ReportLab, PyPDF                      |

---

## 📋 Prerequisites

- **Python 3.12+** — [Download](https://www.python.org/downloads/)
- **Node.js 18+** — [Download](https://nodejs.org/)
- **Google Gemini API Key** — [Get one here](https://aistudio.google.com/apikey)

---

## 🚀 Getting Started



###  Backend Setup

Open a terminal and run:

```bash
# Navigate to backend
cd backend

# Create a virtual environment
python -m venv venv

# Activate virtual environment
# Windows (PowerShell)
.\venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

#### Configure Environment Variables

Create a `.env` file in the `backend/` directory (or edit the existing one):

```env
# Database URI (defaults to SQLite in project root)
DATABASE_URL=sqlite:///./job_vault.db

# Gemini API Key (required)
GEMINI_API_KEY=your_gemini_api_key_here

# Backend logging (optional)
LOG_LEVEL=INFO
LOG_DIR=logs
```

> ⚠️ **Important:** The app will not work without a valid `GEMINI_API_KEY`. Get one from [Google AI Studio](https://aistudio.google.com/apikey).

#### Start the Backend Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at **http://localhost:8000**. You can view the interactive API docs at **http://localhost:8000/docs**.

---

###  Frontend Setup

Open a **new terminal** and run:

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend will be available at **http://localhost:5173** (default Vite port).

---

## 📂 Project Structure

```
job-vault/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app & API routes
│   │   ├── config.py            # App settings & env variables
│   │   ├── database.py          # SQLAlchemy database setup
│   │   ├── models.py            # Database models
│   │   ├── schemas.py           # Pydantic request/response schemas
│   │   └── services/
│   │       ├── gemini_service.py  # Gemini API integration
│   │       └── pdf_service.py     # PDF extraction & generation
│   ├── .env                     # Environment variables
│   ├── requirements.txt         # Python dependencies
│   └── job_vault.db             # SQLite database (auto-created)
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Root component
│   │   ├── main.jsx             # Entry point
│   │   ├── pages/               # Page components
│   │   ├── index.css            # Global styles
│   │   └── assets/              # Static assets
│   ├── package.json             # Node dependencies
│   └── vite.config.js           # Vite configuration
│
└── README.md
```

---

## 📡 API Endpoints

| Method   | Endpoint                                 | Description                        |
| -------- | ---------------------------------------- | ---------------------------------- |
| `POST`   | `/api/tailor`                            | Upload resume & get tailored JSON  |
| `POST`   | `/api/applications`                      | Save application & generate PDF    |
| `GET`    | `/api/applications`                      | List all applications              |
| `GET`    | `/api/applications/{id}`                 | Get application by ID              |
| `PUT`    | `/api/applications/{id}/status`          | Update application status          |
| `DELETE` | `/api/applications/{id}`                 | Delete application & its files     |
| `GET`    | `/api/applications/{id}/download-base`   | Download original resume PDF       |
| `GET`    | `/api/applications/{id}/download-tailored` | Download tailored resume PDF     |

---

## 🧪 Quick Test

Once both servers are running:

1. Open **http://localhost:5173** in your browser
2. Upload a PDF resume
3. Enter the company name, job title, and paste the job description
4. Click **Tailor** and let Gemini work its magic
5. Review, save, and track your application

---

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

.env set up 

MONGODB_URI=mappName=Cluster0
MONGODB_DB_NAME=jv

# Gemini API Key (Enter your Google Gemini API key here)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash

# Ollama Settings (Optional, for local model execution)
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gpt-oss:20b-cloud
DEFAULT_PROVIDER=gemini