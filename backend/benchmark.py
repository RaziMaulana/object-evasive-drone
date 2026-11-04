
import csv
import random
import statistics

from app.pathfinding import run_pathfinding


WIDTH = 24
HEIGHT = 16

START = (0, 0)
GOAL = (WIDTH - 1, HEIGHT - 1)

REPEAT = 50

ALGORITHMS = ["astar", "bfs", "dfs"]


def generate_obstacles(density, seed=42):
    rng = random.Random(seed)
    obstacles = set()

    for y in range(1, HEIGHT):
        for x in range(WIDTH - 1):
            if rng.random() < density:
                obstacles.add((x, y))

    return obstacles


SCENARIOS = {
    "open_grid": set(),
    "sparse_obstacles": generate_obstacles(0.08),
    "medium_obstacles": generate_obstacles(0.18),
    "dense_obstacles": generate_obstacles(0.28),
}


def benchmark_algorithm(algorithm, obstacles):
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
            obstacles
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


def main():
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

            print(
                f"{algorithm.upper():<8} | "
                f"Found: {str(result['found']):<5} | "
                f"Path: {result['path_length']:<8.2f} | "
                f"Visited: {result['visited_nodes']:<8.2f} | "
                f"Mean: {result['mean_time_ms']:.4f} ms | "
                f"Median: {result['median_time_ms']:.4f} ms"
            )

    filename = "benchmark_results.csv"

    with open(filename, "w", newline="") as file:
        writer = csv.DictWriter(
            file,
            fieldnames=all_results[0].keys()
        )

        writer.writeheader()
        writer.writerows(all_results)

    print("\n" + "=" * 75)
    print(f"Benchmark completed. Results saved to {filename}")


if __name__ == "__main__":
    main()
