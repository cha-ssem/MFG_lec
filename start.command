#!/bin/bash
# macOS용 로컬 서버 실행 (더블클릭으로 실행 가능)
cd "$(dirname "$0")"
PORT=3000
echo "==================================================="
echo "  Manufacture Lecture Local Server"
echo "  URL: http://localhost:${PORT}"
echo "  종료: Ctrl+C"
echo "==================================================="
(sleep 1 && open "http://localhost:${PORT}") &
python3 -m http.server "${PORT}"
