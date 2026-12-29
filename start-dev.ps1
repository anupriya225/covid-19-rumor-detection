Write-Host "Starting VeroScope FastAPI backend (port 8000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "backend\.venv\Scripts\python -m uvicorn main:app --app-dir backend --reload --port 8000"

Start-Sleep -Seconds 2

Write-Host "Starting VeroScope React frontend (port 5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm --prefix frontend run dev"

Write-Host "`nOpen http://localhost:5173 once both servers start." -ForegroundColor Yellow
