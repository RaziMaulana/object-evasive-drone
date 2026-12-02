# Backend API

The FastAPI service calculates two routes through the same grid. It runs A* for Drone 01 and the requested BFS or DFS search for Drone 02. The [project README](../README.md#run-locally) covers installation, local startup, testing, and benchmarks.

## Endpoints

| Method and path | Purpose |
| --- | --- |
| `GET /` | Service message and version |
| `GET /health` | Health check |
| `POST /api/compare` | Run both searches on one grid |
| `GET /docs` | Interactive OpenAPI documentation |

## Compare two searches

Start the backend and open [the interactive docs](http://127.0.0.1:8000/docs). Select **POST /api/compare**, click **Try it out**, and send this body.

```json
{
  "width": 3,
  "height": 2,
  "start": {"x": 0, "y": 0},
  "goal": {"x": 2, "y": 0},
  "obstacles": [{"x": 1, "y": 0}],
  "drone2_algorithm": "bfs",
  "difficulty": "normal"
}
```

The obstacle blocks the direct route. Both searches go around it in four steps. The response includes the shared `environment` and separate entries under `results.drone1` and `results.drone2`. This excerpt shows the BFS result fields relevant to the route.

```json
{
  "algorithm": "bfs",
  "found": true,
  "path": [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0]],
  "path_length": 4
}
```

Each result also contains `visited` (the cells recorded during search), `visited_nodes` (their count), and `computation_time_ms` (the time spent inside the search).

### Request rules

- `width` and `height` must each be between 1 and 100. Column `x` and row `y` are zero-based.
- Start, goal, and obstacles must lie inside the grid. Start and goal must be clear. The obstacle list defaults to empty.
- `drone2_algorithm` accepts `bfs` or `dfs` and defaults to `bfs`.
- `difficulty` accepts `easy`, `normal`, `hard`, or `expert`, with depth limits of 40, 60, 80, and 100 moves respectively. Omit the field or pass `null` to search without a depth limit.
- An invalid request returns HTTP 422. A valid request can return HTTP 200 with `found: false` and an empty path when a search cannot reach the goal. Use `found` to distinguish that case from a valid zero-step route.
