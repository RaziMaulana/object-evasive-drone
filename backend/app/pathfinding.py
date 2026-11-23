
import heapq
import time

from collections import deque
from itertools import count
from typing import Literal


Difficulty = Literal["easy", "normal", "hard", "expert"]
DIFFICULTY_MAX_DEPTH = {
    "easy": 40,
    "normal": 60,
    "hard": 80,
    "expert": 100,
}


DIRECTIONS = [
    (0, -1),
    (1, 0),
    (0, 1),
    (-1, 0),
]


def get_neighbors(position, width, height, obstacles):
    x, y = position
    neighbors = []

    for dx, dy in DIRECTIONS:
        next_position = (x + dx, y + dy)
        nx, ny = next_position

        if (
            0 <= nx < width
            and 0 <= ny < height
            and next_position not in obstacles
        ):
            neighbors.append(next_position)

    return neighbors


def reconstruct_path(parent, start, goal):
    if goal != start and goal not in parent:
        return []

    path = []
    current = goal

    while current is not None:
        path.append(current)
        current = parent.get(current)

    path.reverse()

    return path if path[0] == start else []


def manhattan_distance(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def bfs(start, goal, width, height, obstacles, *, max_depth=None):
    queue = deque([(start, 0)])
    parent = {start: None}
    visited = []

    while queue:
        current, depth = queue.popleft()
        visited.append(current)

        if current == goal:
            break
        if max_depth is not None and depth >= max_depth:
            continue

        for neighbor in get_neighbors(
            current, width, height, obstacles
        ):
            if neighbor not in parent:
                parent[neighbor] = current
                queue.append((neighbor, depth + 1))

    path = reconstruct_path(parent, start, goal)

    return path, visited


def dfs(start, goal, width, height, obstacles, *, max_depth=None):
    stack = [(start, 0)]
    parent = {start: None}
    depths = {start: 0}
    visited = {}

    while stack:
        current, depth = stack.pop()
        if depth != depths[current]:
            continue
        visited[current] = None

        if current == goal:
            break
        if max_depth is not None and depth >= max_depth:
            continue

        for neighbor in get_neighbors(
            current, width, height, obstacles
        ):
            next_depth = depth + 1
            # A shorter route can leave more depth for exploring this node.
            if neighbor not in depths or (
                max_depth is not None and next_depth < depths[neighbor]
            ):
                parent[neighbor] = current
                depths[neighbor] = next_depth
                stack.append((neighbor, next_depth))

    path = reconstruct_path(parent, start, goal)

    return path, list(visited)


def astar(start, goal, width, height, obstacles, *, max_depth=None):
    sequence = count()

    priority_queue = [
        (manhattan_distance(start, goal), next(sequence), start)
    ]

    parent = {start: None}
    g_score = {start: 0}

    visited = []
    closed = set()

    while priority_queue:
        _, _, current = heapq.heappop(priority_queue)

        if current in closed:
            continue

        closed.add(current)
        visited.append(current)

        if current == goal:
            break
        if max_depth is not None and g_score[current] >= max_depth:
            continue

        for neighbor in get_neighbors(
            current, width, height, obstacles
        ):
            tentative_g = g_score[current] + 1

            if tentative_g < g_score.get(
                neighbor, float("inf")
            ):
                parent[neighbor] = current
                g_score[neighbor] = tentative_g

                f_score = (
                    tentative_g
                    + manhattan_distance(neighbor, goal)
                )

                heapq.heappush(
                    priority_queue,
                    (f_score, next(sequence), neighbor)
                )

    path = reconstruct_path(parent, start, goal)

    return path, visited


def run_pathfinding(
    algorithm,
    start,
    goal,
    width,
    height,
    obstacles,
    *,
    difficulty: Difficulty | None = None,
):
    algorithms = {
        "astar": astar,
        "bfs": bfs,
        "dfs": dfs,
    }

    if algorithm not in algorithms:
        raise ValueError("Unsupported algorithm")
    max_depth = (
        DIFFICULTY_MAX_DEPTH[difficulty] if difficulty is not None else None
    )

    start_time = time.perf_counter()

    path, visited = algorithms[algorithm](
        start,
        goal,
        width,
        height,
        obstacles,
        max_depth=max_depth,
    )

    computation_time = (
        time.perf_counter() - start_time
    ) * 1000

    return {
        "algorithm": algorithm,
        "found": len(path) > 0,
        "path": path,
        "visited": visited,
        "path_length": len(path) - 1 if path else 0,
        "visited_nodes": len(visited),
        "computation_time_ms": round(computation_time, 4),
    }
