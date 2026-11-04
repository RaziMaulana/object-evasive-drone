
from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


VALID_PAYLOAD = {
    "width": 8,
    "height": 6,
    "start": {"x": 0, "y": 0},
    "goal": {"x": 7, "y": 5},
    "obstacles": [
        {"x": 2, "y": 0},
        {"x": 2, "y": 1},
        {"x": 2, "y": 2}
    ],
    "drone2_algorithm": "bfs"
}


def test_health_check():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_compare_bfs():
    response = client.post(
        "/api/compare",
        json=VALID_PAYLOAD
    )

    assert response.status_code == 200

    data = response.json()

    assert data["results"]["drone1"]["algorithm"] == "astar"
    assert data["results"]["drone2"]["algorithm"] == "bfs"


def test_compare_dfs():
    payload = {
        **VALID_PAYLOAD,
        "drone2_algorithm": "dfs"
    }

    response = client.post(
        "/api/compare",
        json=payload
    )

    assert response.status_code == 200

    data = response.json()

    assert data["results"]["drone2"]["algorithm"] == "dfs"


def test_invalid_algorithm():
    payload = {
        **VALID_PAYLOAD,
        "drone2_algorithm": "dijkstra"
    }

    response = client.post(
        "/api/compare",
        json=payload
    )

    assert response.status_code == 422


def test_start_outside_grid():
    payload = {
        **VALID_PAYLOAD,
        "start": {"x": 10, "y": 0}
    }

    response = client.post(
        "/api/compare",
        json=payload
    )

    assert response.status_code == 422


def test_goal_inside_obstacle():
    payload = {
        **VALID_PAYLOAD,
        "obstacles": [
            {"x": 7, "y": 5}
        ]
    }

    response = client.post(
        "/api/compare",
        json=payload
    )

    assert response.status_code == 422


def test_obstacle_outside_grid():
    payload = {
        **VALID_PAYLOAD,
        "obstacles": [
            {"x": 20, "y": 20}
        ]
    }

    response = client.post(
        "/api/compare",
        json=payload
    )

    assert response.status_code == 422


def test_same_environment_for_both_drones():
    response = client.post(
        "/api/compare",
        json=VALID_PAYLOAD
    )

    data = response.json()

    assert data["environment"]["start"] == [0, 0]
    assert data["environment"]["goal"] == [7, 5]

    assert data["environment"]["width"] == 8
    assert data["environment"]["height"] == 6
