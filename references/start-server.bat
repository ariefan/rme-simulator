@echo off
echo Starting HTTP server for RME Lite...
echo.
echo Server will run at: http://localhost:8888
echo Open your browser and navigate to: http://localhost:8888/rme_simulator2.html
echo.
echo Press Ctrl+C to stop the server
echo.
python -m http.server 8888
