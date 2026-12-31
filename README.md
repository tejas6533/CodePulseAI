
# CodePulse AI – Visual Code Intelligence Platform

CodePulse AI is an AI-powered code analysis platform that helps developers understand, analyze, review, and improve their source code.

It combines static code analysis with a locally running AI model to provide code explanations, code reviews, project architecture visualization, code quality insights, and an interactive AI assistant.

## 🚀 Features

### 1. Project Analysis
- Upload and analyze source code projects.
- Detect programming languages and project technologies.
- Extract project structure and source files.
- Analyze backend and frontend code.

### 2. AI Code Review
- Review source code for potential bugs.
- Identify security concerns.
- Detect performance-related issues.
- Provide code quality suggestions.
- Generate recommendations for improvement.

### 3. Visual Project Architecture
- Visualize project architecture using interactive graphs.
- Display relationships between source files.
- Identify frontend, backend, and shared components.
- Explore dependencies and project structure.

### 4. AI Code Explanation
- Understand complex source code.
- Get explanations of functions and logic.
- Ask questions about analyzed projects.

### 5. Code Quality Analysis
- Identify code quality issues.
- Display analysis results.
- Provide improvement recommendations.

### 6. AI Chat Assistant
- Ask questions about your project.
- Get context-based coding assistance.
- View previous conversations.

### 7. Authentication
- User registration and login.
- JWT-based authentication.
- Protected API endpoints.

## 🛠️ Technology Stack

### Frontend
- React.js
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Lucide React
- React Flow (@xyflow/react)
- Axios

### Backend
- Python
- Django
- Django REST Framework
- Simple JWT
- MySQL

### AI Integration
- Ollama
- Qwen 2.5 (1.5B)
- Python Requests
- Static Code Analysis

## 🏗️ Project Architecture

```text
CodePulseAI/
│
├── backend/
│   ├── accounts/
│   ├── analyzer/
│   ├── ai_engine/
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   └── frontend/
│       ├── src/
│       │   ├── api/
│       │   ├── components/
│       │   ├── pages/
│       │   └── App.tsx
│       ├── package.json
│       └── vite.config.ts
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

Install the following:

- Python 3.12+
- Node.js and npm
- MySQL
- Ollama
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/tejas6533/CodePulseAI.git
cd CodePulseAI
```

### 2. Backend Setup

Open a terminal:

```powershell
cd backend

python -m venv venv

.\venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

Configure your MySQL database and Django environment variables according to your local settings.

Run database migrations:

```powershell
python manage.py migrate
```

Start the Django server:

```powershell
python manage.py runserver
```

Backend URL:

```text
http://127.0.0.1:8000/
```

### 3. Frontend Setup

Open another terminal:

```powershell
cd frontend\frontend

npm install

npm run dev
```

Frontend URL:

```text
http://localhost:5173/
```

### 4. Local AI Setup

Install Ollama and download the Qwen model:

```powershell
ollama pull qwen2.5:1.5b
```

Start Ollama:

```powershell
ollama serve
```

The application uses the local Ollama API:

```text
http://localhost:11434/api/generate
```

Model:

```text
qwen2.5:1.5b
```

## 🔐 Security

- JWT authentication.
- Protected backend APIs.
- User-specific repository access.
- Environment variables for sensitive configuration.
- Local AI inference through Ollama.

## 🎯 Project Goal

The goal of CodePulse AI is to make software development easier by combining automated code analysis, AI-powered assistance, and interactive project visualization in one platform.

## 👨‍💻 Developer

**Tejas Tagde**

GitHub: [@tejas6533](https://github.com/tejas6533)

Project Repository: [CodePulse AI](https://github.com/tejas6533/CodePulseAI)

---

⭐ If you find this project interesting, consider giving it a star on GitHub.

**CodePulse AI – Understand Your Code. Visualize Your Architecture. Improve Your Quality.**
