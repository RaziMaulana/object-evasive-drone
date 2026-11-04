import pytest
from app.pathfinding import run_pathfinding

WIDTH = 8
HEIGHT = 6

START = (0, 0)
GOAL = (7, 5)

OBSTACLES = {
    (2, 0),
    (2, 1),
    (2, 2),
    (4, 3),
    (5, 3),
    (6, 3),
}


def test_astar():
    result = run_pathfinding(
        "astar", START, GOAL, WIDTH, HEIGHT, OBSTACLES
    )

    assert result["found"] is True
    assert result["path"][0] == START
    assert result["path"][-1] == GOAL
    assert result["path_length"] == len(result["path"]) - 1


def test_bfs():
    result = run_pathfinding(
        "bfs", START, GOAL, WIDTH, HEIGHT, OBSTACLES
    )

    assert result["found"] is True
    assert result["path"][0] == START
    assert result["path"][-1] == GOAL


def test_dfs():
    result = run_pathfinding(
        "dfs", START, GOAL, WIDTH, HEIGHT, OBSTACLES
    )

    assert result["found"] is True
    assert result["path"][0] == START
    assert result["path"][-1] == GOAL


def test_astar_and_bfs_find_shortest_path():
    astar_result = run_pathfinding(
        "astar", START, GOAL, WIDTH, HEIGHT, OBSTACLES
    )

    bfs_result = run_pathfinding(
        "bfs", START, GOAL, WIDTH, HEIGHT, OBSTACLES
    )

    assert astar_result["path_length"] == bfs_result["path_length"]


def test_path_does_not_cross_obstacles():
    for algorithm in ["astar", "bfs", "dfs"]:
        result = run_pathfinding(
            algorithm, START, GOAL, WIDTH, HEIGHT, OBSTACLES
        )

        for position in result["path"]:
            assert position not in OBSTACLES

def test_start_equals_goal():
    for algorithm in ["astar", "bfs", "dfs"]:
        result = run_pathfinding(
            algorithm,
            (2, 2),
            (2, 2),
            5,
            5,
            set()
        )

        assert result["found"] is True
        assert result["path"] == [(2, 2)]
        assert result["path_length"] == 0


def test_no_path_available():
    obstacles = {
        (1, 0),
        (1, 1),
        (1, 2),
    }

    for algorithm in ["astar", "bfs", "dfs"]:
        result = run_pathfinding(
            algorithm,
            (0, 1),
            (2, 1),
            3,
            3,
            obstacles
        )

        assert result["found"] is False
        assert result["path"] == []
        assert result["path_length"] == 0


def test_grid_without_obstacles():
    for algorithm in ["astar", "bfs", "dfs"]:
        result = run_pathfinding(
            algorithm,
            (0, 0),
            (4, 4),
            5,
            5,
            set()
        )

        assert result["found"] is True
        assert result["path_length"] == 8


def test_path_has_valid_movements():
    for algorithm in ["astar", "bfs", "dfs"]:
        result = run_pathfinding(
            algorithm,
            START,
            GOAL,
            WIDTH,
            HEIGHT,
            OBSTACLES
        )

        path = result["path"]

        for current, next_position in zip(path, path[1:]):
            distance = (
                abs(current[0] - next_position[0])
                + abs(current[1] - next_position[1])
            )

            assert distance == 1


def test_path_stays_inside_grid():
    for algorithm in ["astar", "bfs", "dfs"]:
        result = run_pathfinding(
            algorithm,
            START,
            GOAL,
            WIDTH,
            HEIGHT,
            OBSTACLES
        )

        for x, y in result["path"]:
            assert 0 <= x < WIDTH
            assert 0 <= y < HEIGHT


def test_invalid_algorithm():
    with pytest.raises(ValueError):
        run_pathfinding(
            "invalid",
            START,
            GOAL,
            WIDTH,
            HEIGHT,
            OBSTACLES
        )