
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator
from typing import Literal

from app.pathfinding import Difficulty, run_pathfinding


app = FastAPI(
    title="Drone Object Evasive API",
    description="Pathfinding comparison API for drone simulation",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4321",
        "http://127.0.0.1:4321"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Position(BaseModel):
    x: int = Field(ge=0)
    y: int = Field(ge=0)


class SimulationRequest(BaseModel):
    width: int = Field(gt=0, le=100)
    height: int = Field(gt=0, le=100)

    start: Position
    goal: Position

    obstacles: list[Position] = Field(default_factory=list)

    drone2_algorithm: Literal["bfs", "dfs"] = "bfs"
    difficulty: Difficulty | None = None

    @model_validator(mode="after")
    def validate_environment(self):
        start = (self.start.x, self.start.y)
        goal = (self.goal.x, self.goal.y)

        for position in [start, goal]:
            x, y = position

            if x >= self.width or y >= self.height:
                raise ValueError(
                    "Start or goal is outside the grid"
                )

        obstacle_positions = {
            (obstacle.x, obstacle.y)
            for obstacle in self.obstacles
        }

        for x, y in obstacle_positions:
            if x >= self.width or y >= self.height:
                raise ValueError(
                    "Obstacle is outside the grid"
                )

        if start in obstacle_positions:
            raise ValueError(
                "Start cannot be an obstacle"
            )

        if goal in obstacle_positions:
            raise ValueError(
                "Goal cannot be an obstacle"
            )

        return self


@app.get("/")
def root():
    return {
        "message": "Drone Object Evasive API is running",
        "version": "1.0.0"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.post("/api/compare")
def compare_algorithms(request: SimulationRequest):
    width = request.width
    height = request.height

    start = (request.start.x, request.start.y)
    goal = (request.goal.x, request.goal.y)

    obstacles = {
        (obstacle.x, obstacle.y)
        for obstacle in request.obstacles
    }

    drone1 = run_pathfinding(
        "astar",
        start,
        goal,
        width,
        height,
        obstacles,
        difficulty=request.difficulty,
    )

    drone2 = run_pathfinding(
        request.drone2_algorithm,
        start,
        goal,
        width,
        height,
        obstacles,
        difficulty=request.difficulty,
    )

    return {
        "environment": {
            "width": width,
            "height": height,
            "start": start,
            "goal": goal,
            "obstacles": sorted(obstacles),
        },
        "results": {
            "drone1": drone1,
            "drone2": drone2,
        }
    }
