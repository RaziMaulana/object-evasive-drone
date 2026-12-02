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
  "width": 24,
  "height": 16,
  "start": {"x": 1, "y": 1},
  "goal": {"x": 22, "y": 14},
  "obstacles": [],
  "drone2_algorithm": "bfs",
  "difficulty": "normal"
}
```

This request uses the simulator's empty grid and matches the `open_grid` benchmark at Normal difficulty. Both algorithms find a route of 34 steps. A* visits 308 cells and BFS visits 380. The response includes the shared `environment` and separate results for each drone. Here is an excerpt from `results.drone2`.

```json
{
  "algorithm": "bfs",
  "found": true,
  "path_length": 34,
  "visited_nodes": 380
}
```

Each result also includes `path` (the route coordinates), `visited` (the cells recorded during search), and `computation_time_ms` (the time spent inside the search).

### Request rules

- `width` and `height` must each be between 1 and 100. Column `x` and row `y` are zero-based.
- Start, goal, and obstacles must lie inside the grid. Start and goal must be clear. The obstacle list defaults to empty.
- `drone2_algorithm` accepts `bfs` or `dfs` and defaults to `bfs`.
- `difficulty` accepts `easy`, `normal`, `hard`, or `expert`, with depth limits of 40, 60, 80, and 100 moves respectively. Omit the field or pass `null` to search without a depth limit.
- An invalid request returns HTTP 422. A valid request can return HTTP 200 with `found: false` and an empty path when a search cannot reach the goal. Use `found` to distinguish that case from a valid zero-step route.
