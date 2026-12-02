# Drone Object Evasive Simulator

A browser-based simulator for comparing A*, breadth-first search (BFS), and depth-first search (DFS) on a grid with static obstacles. Drone 01 always uses A*. Drone 02 uses BFS or DFS. Both searches receive the same map, endpoints, and difficulty setting.

![The simulator after an A* and BFS run on an empty grid](docs/images/simulator.png)

The interface shows each route, the cells visited during search, and the computation time. The backend calculates the routes. The browser draws the routes and animates the drones.

## Run locally

Use Node.js 24 with npm and Python 3.10 or later. Run the frontend and backend in separate terminals.

### A. Get the code

```sh
git clone https://github.com/RaziMaulana/object-evasive-drone.git
cd object-evasive-drone
```

### B. Start the backend

From the repository root, create and activate a virtual environment.

**Windows PowerShell**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, invoke `.\.venv\Scripts\python.exe` in place of `python` in the backend commands below.

**macOS or Linux**

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
```

Install dependencies and start the API from `backend/`.

```sh
python -m pip install -r requirements.txt
python -B -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Open [the health endpoint](http://127.0.0.1:8000/health) to check that the API is running. [Interactive API docs](http://127.0.0.1:8000/docs) let you send requests directly to the backend.

### C. Start the frontend

In a new terminal at the repository root, run:

```sh
npm ci
npm run dev
```

Open [the simulator](http://localhost:4321/). Keep the backend running while you use it. The frontend calls port `8000` and the API allows local frontend requests from port `4321`.

## Try the simulator

1. Leave the grid empty and choose **BFS** for Drone 02. Click **Calculate Path**. A* and BFS should each find a route of **34 steps**.
2. Click **Start / Resume** to animate the computed routes.
3. Click a grid cell to add or remove an obstacle, or select a difficulty and click **Generate Obstacles** to make a new map. Click **Calculate Path** again after making changes.
4. Choose **DFS** and repeat the comparison on the same map. Use **Evaluation History** to review the results or **Export CSV** to save the displayed records.

The simulator uses a 24 × 16 grid with zero-based coordinates. The start is `(1, 1)` and the goal is `(22, 14)`. A move changes one coordinate by one cell and costs one step. A* uses Manhattan distance. A* and BFS find shortest routes on this grid when the route fits within the search limit. DFS follows the order in which it explores branches and may return a longer route.

| Difficulty | Search depth limit | Target density for generated obstacles |
| --- | ---: | ---: |
| Easy | 40 steps | 10% |
| Normal | 60 steps | 20% |
| Hard | 80 steps | 30% |
| Expert | 100 steps | 40% |

The depth limit caps the length of a candidate route. The obstacle percentage applies when generating a new map. Changing difficulty alone keeps the existing obstacle layout.

## Run tests

With the backend environment active, run these commands from `backend/`. The tests run without a live frontend or API server.

```sh
python -B -m pytest -q
python -B -m pytest -q test_pathfinding.py
python -B -m pytest -q test_api.py
```

The first command runs the full suite. The other two run the pathfinding and API suites separately. The pathfinding tests cover route lengths, legal moves, obstacles, unreachable goals, and search depth limits. The API tests cover request validation and the two-drone comparison.

Build the frontend from the repository root to check that it compiles.

```sh
npm run build
```

## Run the benchmarks

Run either command from `backend/`. Both use the simulator's 24 × 16 grid and endpoints, and both repeat each case 50 times per algorithm.

| Command | What it measures | Output in the current directory |
| --- | --- | --- |
| `python -B benchmark.py` | Empty grid and three seeded obstacle layouts without a depth limit | `benchmark_results.csv` |
| `python -B benchmark.py --difficulty` | Fixed detour maps at every difficulty | `benchmark_difficulty_results.csv` |

Each command overwrites its output CSV. Use `--difficulty` to reproduce the setup used in the presentation. The table below maps the identifiers printed by the program to the labels in the revised slides.

| Benchmark identifier | Slide label | Obstacles | Shortest route | First level that finds it |
| --- | --- | ---: | ---: | --- |
| `open_grid` | `open_grid` | 0 | 34 steps | Easy |
| `detour_58` | `detour_54` | 30 | 54 steps | Normal |
| `detour_78` | `detour_74` | 60 | 74 steps | Hard |
| `detour_98` | `detour_94` | 60 | 94 steps | Expert |

`path_length` counts moves from start to goal. `visited_nodes` counts the cells recorded during search. The CSV includes mean, median, and standard deviation for search time in milliseconds. The browser displays the time for the current run, while the benchmark averages repeated searches. Computation time excludes network requests and animation.

## Source layout

| Path | Responsibility |
| --- | --- |
| [`src/components/Simulation.jsx`](src/components/Simulation.jsx) | Simulation controls, API calls, and evaluation history |
| [`src/components/DroneEnvironment.jsx`](src/components/DroneEnvironment.jsx) | Grid rendering and drone animation |
| [`src/components/analytics/`](src/components/analytics/) | Evaluation dashboard, charts, and CSV export |
| [`backend/app/main.py`](backend/app/main.py) | FastAPI routes and input validation |
| [`backend/app/pathfinding.py`](backend/app/pathfinding.py) | Search algorithms, depth limits, and metrics |
| [`backend/benchmark.py`](backend/benchmark.py) | Benchmark scenarios and CSV generation |

See the [backend reference](backend/README.md) for a working API request and response.

## Project team

Group 9, Class A

| Name | Student ID |
| --- | --- |
| Razi Maulana | 11251007 |
| Azizah Alya | 11251011 |
| Desy Adelina R | 11251015 |
| Maelinda Safiraiidah | 11251053 |
| Nayla Fitri | 11251077 |
