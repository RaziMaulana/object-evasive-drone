
import heapq
import time

from collections import deque
from itertools import count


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


def bfs(start, goal, width, height, obstacles):
    queue = deque([start])
    parent = {start: None}
    visited = []

    while queue:
        current = queue.popleft()
        visited.append(current)

        if current == goal:
            break

        for neighbor in get_neighbors(
            current, width, height, obstacles
        ):
            if neighbor not in parent:
                parent[neighbor] = current
                queue.append(neighbor)

    path = reconstruct_path(parent, start, goal)

    return path, visited


def dfs(start, goal, width, height, obstacles):
    stack = [start]
    parent = {start: None}
    visited = []

    while stack:
        current = stack.pop()
        visited.append(current)

        if current == goal:
            break

        for neighbor in get_neighbors(
            current, width, height, obstacles
        ):
            if neighbor not in parent:
                parent[neighbor] = current
                stack.append(neighbor)

    path = reconstruct_path(parent, start, goal)

    return path, visited


def astar(start, goal, width, height, obstacles):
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
    obstacles
):
    algorithms = {
        "astar": astar,
        "bfs": bfs,
        "dfs": dfs,
    }

    if algorithm not in algorithms:
        raise ValueError("Unsupported algorithm")

    start_time = time.perf_counter()

    path, visited = algorithms[algorithm](
        start,
        goal,
        width,
        height,
        obstacles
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
