#!/usr/bin/env bash
# StoreManagement v2.0 - Linux/macOS runner
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"
DIST="$FRONTEND/dist"
DB="$BACKEND/store.db"
PID_FILE="$ROOT/.run.pids"
mkdir -p "$ROOT/logs"

echo "=========================================="
echo "  StoreManagement v2.0"
echo "=========================================="
echo ""

# Detect Python
PYTHON=""
for cmd in python3 python; do
    if command -v $cmd >/dev/null 2>&1; then
        PYTHON=$cmd
        break
    fi
done
if [ -z "$PYTHON" ]; then
    echo "[ERROR] Python not found! Install Python 3.10+"
    exit 1
fi
echo "[OK] Python: $PYTHON ($($PYTHON --version 2>&1))"

# Install packages if missing
if ! $PYTHON -c "import fastapi, sqlalchemy, jwt" 2>/dev/null; then
    echo ""
    echo "[INFO] Installing Python packages (offline)..."
    cd "$BACKEND"
    $PYTHON install_offline.py
fi
echo "[OK] Python dependencies ready"

# Seed DB if missing
if [ ! -f "$DB" ]; then
    echo ""
    echo "[INFO] Creating database..."
    cd "$BACKEND"
    $PYTHON seed.py
fi
echo "[OK] Database ready"

# Stop existing
echo ""
echo "[INFO] Stopping any existing server..."
if [ -f "$PID_FILE" ]; then
    while read -r pid; do kill "$pid" 2>/dev/null || true; done < "$PID_FILE"
    rm -f "$PID_FILE"
fi
pkill -f "uvicorn main:app" 2>/dev/null || true
sleep 1

case "${1:-start}" in
    stop)
        echo "[OK] Stopped"
        exit 0
        ;;
    seed|reseed)
        cd "$BACKEND"
        rm -f store.db
        $PYTHON seed.py
        echo "[OK] Database reseeded. Run ./run.sh to start."
        exit 0
        ;;
    start|"")
        # Start server
        echo ""
        echo "[INFO] Starting server..."
        cd "$BACKEND"
        nohup $PYTHON -m uvicorn main:app --host 0.0.0.0 --port 8000 > "$ROOT/logs/backend.log" 2>&1 &
        SERVER_PID=$!
        echo $SERVER_PID > "$PID_FILE"
        
        # Wait for server
        echo "[INFO] Waiting for server..."
        for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
            sleep 1
            if curl -s -o /dev/null http://localhost:8000/api 2>/dev/null; then
                break
            fi
            if [ $i -eq 15 ]; then
                echo "[ERROR] Server failed to start"
                echo "Check log: $ROOT/logs/backend.log"
                exit 1
            fi
        done
        
        echo "[OK] Server is running!"
        echo ""
        echo "=========================================="
        echo "  SUCCESS! StoreManagement v2.0 is running"
        echo "=========================================="
        echo ""
        echo "  Store:     http://localhost:8000"
        echo "  Admin:     http://localhost:8000/admin"
        echo "  Delivery:  http://localhost:8000/delivery"
        echo "  API Docs:  http://localhost:8000/docs"
        echo ""
        echo "  Login:"
        echo "    Customer: 09120000002 / 123456"
        echo "    Admin:    09120000001 / 123456"
        echo "    Courier:  09120000004 / 123456"
        echo ""
        echo "  Stop:    ./run.sh stop"
        echo "  Reseed: ./run.sh seed"
        echo ""
        
        # Try to open browser
        if command -v xdg-open >/dev/null 2>&1; then
            xdg-open http://localhost:8000 >/dev/null 2>&1 || true
        elif command -v open >/dev/null 2>&1; then
            open http://localhost:8000 >/dev/null 2>&1 || true
        fi
        ;;
    *)
        echo "Usage: ./run.sh [start|stop|seed]"
        exit 1
        ;;
esac
