
import argparse
import csv
import random
import statistics

from app.pathfinding import DIFFICULTY_MAX_DEPTH, Difficulty, run_pathfinding


WIDTH = 24
HEIGHT = 16

START = (1, 1)
GOAL = (22, 14)

REPEAT = 50

ALGORITHMS = ["astar", "bfs", "dfs"]


def generate_obstacles(density, seed=42):
    rng = random.Random(seed)
    obstacles = set()

    for y in range(1, HEIGHT):
        for x in range(WIDTH - 1):
            if rng.random() < density:
                obstacles.add((x, y))

    return obstacles - {START, GOAL}


SCENARIOS = {
    "open_grid": set(),
    "sparse_obstacles": generate_obstacles(0.08),
    "medium_obstacles": generate_obstacles(0.18),
    "dense_obstacles": generate_obstacles(0.28),
}


def benchmark_algorithm(algorithm, obstacles, *, difficulty: Difficulty | None = None):
    execution_times = []
    path_lengths = []
    visited_counts = []
    found_results = []

    for _ in range(REPEAT):
        result = run_pathfinding(
            algorithm,
            START,
            GOAL,
            WIDTH,
            HEIGHT,
            obstacles,
            difficulty=difficulty,
        )

        execution_times.append(
            result["computation_time_ms"]
        )

        path_lengths.append(result["path_length"])
        visited_counts.append(result["visited_nodes"])
        found_results.append(result["found"])

    return {
        "algorithm": algorithm,
        "found": all(found_results),
        "path_length": statistics.mean(path_lengths),
        "visited_nodes": statistics.mean(visited_counts),
        "mean_time_ms": statistics.mean(execution_times),
        "median_time_ms": statistics.median(execution_times),
        "std_time_ms": (
            statistics.stdev(execution_times)
            if len(execution_times) > 1
            else 0
        ),
    }


def write_results(filename, rows):
    with open(filename, "w", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)

    print(f"Benchmark completed. Results saved to {filename}")


def print_result(result):
    path_length = result["path_length"]
    path = "-" if path_length is None else f"{path_length:.2f}"
    print(
        f"{result['algorithm'].upper():<8} | "
        f"Found: {str(result['found']):<5} | "
        f"Path: {path:<8} | "
        f"Visited: {result['visited_nodes']:<8.2f} | "
        f"Mean: {result['mean_time_ms']:.4f} ms | "
        f"Median: {result['median_time_ms']:.4f} ms"
    )


def benchmark_difficulty():
    # Each wall has one gap. Alternating the gap rows forces a detour.
    gap_rows = {
        "open_grid": (),
        "detour_58": (10, 0),
        "detour_78": (15, 0, 10, 5),
        "detour_98": (15, 0, 15, 0),
    }
    rows = []
    print("\nDRONE PATHFINDING BENCHMARK BY DIFFICULTY")
    print("=" * 75)
    print(f"Grid       : {WIDTH} x {HEIGHT}")
    print(f"Start      : {START}")
    print(f"Goal       : {GOAL}")
    print(f"Repetitions: {REPEAT}")

    for scenario, gaps in gap_rows.items():
        obstacles = {
            (4 + 4 * wall, y)
            for wall, gap in enumerate(gaps)
            for y in range(HEIGHT)
            if y != gap
        }
        print(f"\nSCENARIO: {scenario}")
        print(f"Obstacle count: {len(obstacles)}")
        for difficulty, max_depth in DIFFICULTY_MAX_DEPTH.items():
            print(f"\n{difficulty.title()} (max depth: {max_depth} steps)")
            print("-" * 75)
            for algorithm in ALGORITHMS:
                result = benchmark_algorithm(algorithm, obstacles, difficulty=difficulty)
                if not result["found"]:
                    result["path_length"] = None
                rows.append({
                    "scenario": scenario,
                    "obstacle_count": len(obstacles),
                    "difficulty": difficulty,
                    "max_depth": max_depth,
                    **result,
                })
                print_result(result)

    print("\n" + "=" * 75)
    write_results("benchmark_difficulty_results.csv", rows)


def benchmark_baseline():
    all_results = []

    print("\nDRONE PATHFINDING BENCHMARK")
    print("=" * 75)
    print(f"Grid       : {WIDTH} x {HEIGHT}")
    print(f"Start      : {START}")
    print(f"Goal       : {GOAL}")
    print(f"Repetitions: {REPEAT}")

    for scenario, obstacles in SCENARIOS.items():
        print(f"\nSCENARIO: {scenario}")
        print(f"Obstacle count: {len(obstacles)}")
        print("-" * 75)

        for algorithm in ALGORITHMS:
            result = benchmark_algorithm(
                algorithm,
                obstacles
            )

            row = {
                "scenario": scenario,
                "obstacle_count": len(obstacles),
                **result
            }

            all_results.append(row)

            print_result(result)

    print("\n" + "=" * 75)
    write_results("benchmark_results.csv", all_results)


def main():
    parser = argparse.ArgumentParser(description="Benchmark drone pathfinding.")
    parser.add_argument(
        "--difficulty",
        action="store_true",
        help="Compare all difficulty levels on fixed maps that require detours.",
    )
    if parser.parse_args().difficulty:
        benchmark_difficulty()
    else:
        benchmark_baseline()


if __name__ == "__main__":
    main()
