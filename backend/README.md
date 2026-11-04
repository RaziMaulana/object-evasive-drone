# Drone Object Evasive Simulator — Backend

Backend untuk Drone Object Evasive Simulator menggunakan **Python, FastAPI, dan Pydantic**. Backend bertanggung jawab menghitung jalur pergerakan dua drone menggunakan algoritma pathfinding yang berbeda.

- **Drone 1:** A* (A-Star)
- **Drone 2:** BFS (Breadth-First Search) atau DFS (Depth-First Search)

Kedua drone menggunakan lingkungan simulasi yang sama, termasuk ukuran grid, posisi awal, posisi tujuan, dan obstacle.

## 1. Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming language |
| FastAPI | REST API framework |
| Uvicorn | ASGI server |
| Pydantic | Request validation |
| Pytest | Automated testing |

## 2. Project Structure

```text
backend/
├── app/
│   ├── __init__.py
│   ├── main.py
│   └── pathfinding.py
├── .venv/
├── benchmark.py
├── benchmark_results.csv
├── test_api.py
├── test_pathfinding.py
└── requirements.txt
```

## 3. Installation

Pastikan Python sudah terpasang.

Masuk ke direktori backend:

```bash
cd backend
```

Buat virtual environment:

```bash
python -m venv .venv
```

Aktifkan virtual environment menggunakan Git Bash:

```bash
source .venv/Scripts/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

## 4. Running the Backend

Jalankan FastAPI menggunakan Uvicorn:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend berjalan pada:

```text
http://127.0.0.1:8000
```

Dokumentasi interaktif API:

```text
http://127.0.0.1:8000/docs
```

Health check:

```text
GET /health
```

## 5. Pathfinding Algorithms

### A* (A-Star)

A* mencari jalur berdasarkan kombinasi biaya perjalanan aktual dan estimasi jarak menuju tujuan.

Rumus:

\[
f(n) = g(n) + h(n)
\]

Keterangan:

- \(g(n)\): biaya perjalanan dari titik awal ke node saat ini.
- \(h(n)\): estimasi jarak dari node saat ini menuju tujuan.
- \(f(n)\): total estimasi biaya perjalanan.

Pada proyek ini, heuristic menggunakan Manhattan Distance:

\[
h(n) = |x_1-x_2| + |y_1-y_2|
\]

### BFS (Breadth-First Search)

BFS mengeksplorasi node berdasarkan urutan tingkat kedalaman. Pada grid dengan biaya pergerakan seragam, BFS dapat menemukan jalur terpendek.

### DFS (Depth-First Search)

DFS mengeksplorasi satu jalur sedalam mungkin sebelum melakukan backtracking. DFS tidak menjamin jalur terpendek.

## 6. API Endpoints

### GET /

Memeriksa apakah backend berjalan.

### GET /health

Memeriksa status kesehatan backend.

### POST /api/compare

Menjalankan algoritma A* untuk Drone 1 dan algoritma yang dipilih untuk Drone 2.

**Request Body:**

```json
{
    "width": 24,
    "height": 16,
    "start": {
        "x": 0,
        "y": 0
    },
    "goal": {
        "x": 23,
        "y": 15
    },
    "obstacles": [
        {
            "x": 5,
            "y": 4
        },
        {
            "x": 5,
            "y": 5
        }
    ],
    "drone2_algorithm": "bfs"
}
```

`drone2_algorithm` menerima dua pilihan:

- `bfs`
- `dfs`

**Response Structure:**

```json
{
    "environment": {
        "width": 24,
        "height": 16,
        "start": [0, 0],
        "goal": [23, 15],
        "obstacles": [[5, 4], [5, 5]]
    },
    "results": {
        "drone1": {
            "algorithm": "astar",
            "found": true,
            "path": [],
            "visited": [],
            "path_length": 0,
            "visited_nodes": 0,
            "computation_time_ms": 0.0
        },
        "drone2": {
            "algorithm": "bfs",
            "found": true,
            "path": [],
            "visited": [],
            "path_length": 0,
            "visited_nodes": 0,
            "computation_time_ms": 0.0
        }
    }
}
```

Nilai di atas menunjukkan struktur response, bukan hasil perhitungan aktual.

## 7. Performance Metrics

Backend menghasilkan tiga metrik utama:

| Metric | Description |
|---|---|
| Path Length | Jumlah langkah dari start hingga goal |
| Visited Nodes | Jumlah node yang dikunjungi algoritma |
| Computation Time | Waktu komputasi algoritma dalam milidetik |

Path length dihitung berdasarkan jumlah perpindahan, sehingga jumlah titik dalam path dikurangi satu.

## 8. Running Automated Tests

Jalankan seluruh pengujian:

```bash
pytest -v
```

Pengujian mencakup:

- Algoritma A*, BFS, dan DFS.
- Perbandingan jalur terpendek A* dan BFS.
- Validitas pergerakan dan jalur terhadap obstacle.
- Kondisi start sama dengan goal.
- Kondisi tidak tersedia jalur.
- Validasi input API.
- Kesamaan lingkungan kedua drone.

## 9. Running Performance Benchmark

Jalankan:

```bash
python benchmark.py
```

Benchmark menggunakan empat skenario:

| Scenario | Obstacle Density |
|---|---:|
| Open Grid | 0% |
| Sparse Obstacles | 8% |
| Medium Obstacles | 18% |
| Dense Obstacles | 28% |

Setiap algoritma diuji sebanyak 50 kali pada setiap skenario.

Hasil benchmark disimpan dalam:

```text
benchmark_results.csv
```

File CSV berisi informasi skenario, jumlah obstacle, algoritma, keberhasilan pencarian, path length, visited nodes, rata-rata waktu, median waktu, dan standar deviasi waktu.

## 10. Important Notes

- Kedua drone menggunakan ukuran grid dan konfigurasi obstacle yang sama.
- Pergerakan hanya diperbolehkan dalam empat arah: atas, kanan, bawah, dan kiri.
- Setiap perpindahan memiliki biaya sebesar 1.
- Posisi start dan goal tidak boleh berada pada obstacle.
- Posisi di luar ukuran grid akan ditolak oleh validasi API.
- Waktu komputasi tidak mencakup animasi pergerakan drone pada frontend.
