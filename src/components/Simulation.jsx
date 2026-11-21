
import { useState } from "react";
import DroneEnvironment from "./DroneEnvironment";
import EvaluationGrid from "./analytics/EvaluationGrid";
import D3TestChart from "./analytics/D3TestChart";
import PathLengthChart from "./analytics/PathLengthChart";
import PerformanceCharts from "./analytics/PerformanceCharts";
import AnalyticsDashboard from "./analytics/AnalyticsDashboard";

const API_URL = "http://127.0.0.1:8000";

const GRID_WIDTH = 24;
const GRID_HEIGHT = 16;

const START = { x: 1, y: 1 };
const GOAL = { x: 22, y: 14 };

const DIFFICULTY_PRESETS = {
    easy: {
        label: "Easy",
        density: 10,
    },
    normal: {
        label: "Normal",
        density: 20,
    },
    hard: {
        label: "Hard",
        density: 30,
    },
    expert: {
        label: "Expert",
        density: 40,
    },
};

export default function Simulation() {

    const [evaluationHistory, setEvaluationHistory] = useState([]);

    const [generationAttempts, setGenerationAttempts] = useState(0);

    const [difficulty, setDifficulty] = useState("normal");

    const [collision, setCollision] = useState(null);

    const [collisionTestTarget, setCollisionTestTarget] = useState(null);

    const [obstacles, setObstacles] = useState([]);

    const [algorithm, setAlgorithm] = useState("bfs");

    const [results, setResults] = useState(null);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    const [isPlaying, setIsPlaying] = useState(false);

    const [speed, setSpeed] = useState(1);

    const [animationKey, setAnimationKey] = useState(0);

    const [completed, setCompleted] = useState(false);

    const obstacleDensity =
        DIFFICULTY_PRESETS[difficulty].density;

    const recordEvaluation = (data, obstacleCount) => {
        const record = {
            id: Date.now(),
            date: new Date().toLocaleString(),

            difficulty,
            obstacleCount,
            drone2Algorithm: algorithm.toUpperCase(),

            drone1: {
                found: data.drone1?.found ?? false,
                pathLength: data.drone1?.path_length ?? null,
                visitedNodes: data.drone1?.visited_nodes ?? 0,
                computationTime:
                    data.drone1?.computation_time_ms ?? 0,
            },

            drone2: {
                found: data.drone2?.found ?? false,
                pathLength: data.drone2?.path_length ?? null,
                visitedNodes: data.drone2?.visited_nodes ?? 0,
                computationTime:
                    data.drone2?.computation_time_ms ?? 0,
            },
        };

        setEvaluationHistory((previous) => [
            ...previous,
            record,
        ]);
    };

    const calculateDroneStats = (
        droneKey,
        algorithmFilter = null
    ) => {
        const filteredHistory = algorithmFilter
            ? evaluationHistory.filter(
                (item) => item.drone2Algorithm === algorithmFilter
            )
            : evaluationHistory;

        const total = filteredHistory.length;

        if (total === 0) {
            return {
                successRate: 0,
                averagePathLength: 0,
                averageVisitedNodes: 0,
                averageComputationTime: 0,
            };
        }

        const successfulRuns = filteredHistory.filter(
            (item) => item[droneKey].found
        );

        const average = (values) => {
            if (values.length === 0) return 0;

            return values.reduce((sum, value) => sum + value, 0)
                / values.length;
        };

        return {
            successRate: (successfulRuns.length / total) * 100,

            averagePathLength: average(
                successfulRuns
                    .map((item) => item[droneKey].pathLength)
                    .filter((value) => value !== null)
            ),

            averageVisitedNodes: average(
                filteredHistory.map(
                    (item) => item[droneKey].visitedNodes
                )
            ),

            averageComputationTime: average(
                filteredHistory.map(
                    (item) => item[droneKey].computationTime
                )
            ),
        };
    };

    const drone1Stats = calculateDroneStats("drone1");

    const drone2Stats = calculateDroneStats(
        "drone2",
        algorithm.toUpperCase()
    );

    const generateRandomObstacles = async () => {
        if (loading) return;

        setGenerationAttempts(0);

        setIsPlaying(false);
        setCompleted(false);
        setLoading(true);
        setError("");
        setResults(null);
        setCollision(null);
        setCollisionTestTarget(null);

        const totalCells = GRID_WIDTH * GRID_HEIGHT - 2;

        const obstacleCount = Math.round(
            totalCells * obstacleDensity / 100
        );

        const maxAttempts = 30;

        try {
            for (let attempt = 1; attempt <= maxAttempts; attempt++) {
                // Generate seluruh koordinat yang tersedia.

                setGenerationAttempts(attempt);

                const cells = [];

                for (let y = 0; y < GRID_HEIGHT; y++) {
                    for (let x = 0; x < GRID_WIDTH; x++) {
                        if (
                            (x === START.x && y === START.y) ||
                            (x === GOAL.x && y === GOAL.y)
                        ) {
                            continue;
                        }

                        cells.push({ x, y });
                    }
                }

                // Acak posisi obstacle menggunakan Fisher-Yates.
                for (let i = cells.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));

                    [cells[i], cells[j]] = [
                        cells[j],
                        cells[i]
                    ];
                }

                const candidate = cells.slice(0, obstacleCount);

                // Validasi menggunakan backend.
                const response = await fetch(
                    `${API_URL}/api/compare`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            width: GRID_WIDTH,
                            height: GRID_HEIGHT,
                            start: START,
                            goal: GOAL,
                            obstacles: candidate,
                            difficulty,
                            drone2_algorithm: algorithm
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.detail?.[0]?.msg ||
                        "Failed to validate generated environment."
                    );
                }

                const drone1Found = data.results?.drone1?.found;
                const drone2Found = data.results?.drone2?.found;

                if (drone1Found && drone2Found) {
                    setObstacles(candidate);
                    setResults(data.results);

                    setAnimationKey((previous) => previous + 1);

                    setCompleted(false);
                    setCollision(null);
                    setCollisionTestTarget(null);

                    return;
                }
            }

            setError(
                "Unable to generate a valid environment after 30 attempts. Try reducing obstacle density."
            );
        } catch (err) {
            setError(
                err.message ||
                "Unable to generate random obstacles."
            );
        } finally {
            setLoading(false);
        }
    };

    const runCollisionTest = () => {
        if (obstacles.length === 0) return;

        const target = obstacles[0];

        setIsPlaying(false);
        setCompleted(false);
        setCollision(null);

        setCollisionTestTarget(target);

        setAnimationKey((previous) => previous + 1);

        setIsPlaying(true);
    };

    const handleCollision = (data) => {
        setIsPlaying(false);
        setCollision(data);
    };

    const hasPath =
        results &&
        (results.drone1?.found || results.drone2?.found);

    const startAnimation = () => {
        if (!hasPath || collision || collisionTestTarget) return;

        if (completed) {
            setAnimationKey((previous) => previous + 1);
            setCompleted(false);
        }

        setIsPlaying(true);
    };

    const pauseAnimation = () => {
        setIsPlaying(false);
    };

    const resetAnimation = () => {
        setIsPlaying(false);
        setCompleted(false);
        setCollision(null);
        setCollisionTestTarget(null);

        setAnimationKey((previous) => previous + 1);
    };

    const handleAnimationComplete = () => {
        setIsPlaying(false);
        setCompleted(true);
    };

    const toggleObstacle = (x, y) => {
        setIsPlaying(false);
        setCompleted(false);
        setCollisionTestTarget(null);

        setObstacles((previous) => {
            const exists = previous.some(
                (item) => item.x === x && item.y === y
            );

            if (exists) {
                return previous.filter(
                    (item) => item.x !== x || item.y !== y
                );
            }

            return [...previous, { x, y }];
        });

        setResults(null);
        setError("");
        setCollision(null);
    };

    const calculatePath = async () => {
        setIsPlaying(false);
        setCompleted(false);
        setLoading(true);
        setError("");
        setResults(null);
        setCollision(null);
        setCollisionTestTarget(null);

        const payload = {
            width: GRID_WIDTH,
            height: GRID_HEIGHT,
            start: START,
            goal: GOAL,
            obstacles: obstacles,
            difficulty,
            drone2_algorithm: algorithm
        };

        try {
            const response = await fetch(
                `${API_URL}/api/compare`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail?.[0]?.msg ||
                    "Failed to calculate path."
                );
            }

            setResults(data.results);

            recordEvaluation(data.results, obstacles.length);
        } catch (err) {
            setError(
                err.message ||
                "Unable to connect to the backend."
            );
        } finally {
            setLoading(false);
        }
    };

    const resetEnvironment = () => {
        setIsPlaying(false);
        setCompleted(false);
        setAnimationKey((previous) => previous + 1);

        setObstacles([]);
        setResults(null);
        setError("");
        setCollision(null);
        setCollisionTestTarget(null);
    };

    const droneResults = [
        {
            name: "Drone 01",
            algorithm: "A* Search",
            color: "text-sky-400",
            result: results?.drone1
        },
        {
            name: "Drone 02",
            algorithm: algorithm.toUpperCase(),
            color: "text-amber-400",
            result: results?.drone2
        }
    ];

    return (
        <main className="min-h-screen bg-[#080e19] px-5 py-10 text-slate-100 md:px-10">
            <div className="mx-auto max-w-[1400px]">

                <header className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
                    <div>
                        <p className="text-xs font-bold tracking-[2px] text-slate-500">
                            AUTONOMOUS NAVIGATION SYSTEM
                        </p>

                        <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
                            Drone Object{" "}
                            <span className="text-sky-400">
                                Evasive.
                            </span>
                        </h1>

                        <p className="mt-2 text-sm text-slate-400">
                            Dual algorithm navigation simulation.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold text-green-400">
                        <span className="h-2 w-2 rounded-full bg-green-400" />
                        ENVIRONMENT READY
                    </div>
                </header>

                <section className="mb-5 flex flex-wrap items-center gap-8 rounded-xl border border-slate-800 bg-[#101a2a] p-5">

                    <div className="flex items-center gap-3">
                        <span className="h-3 w-3 rounded-full bg-sky-400" />

                        <div>
                            <h3 className="font-semibold">
                                Drone 01
                            </h3>

                            <p className="text-xs text-slate-400">
                                A* Search
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="h-3 w-3 rounded-full bg-amber-400" />

                        <div>
                            <h3 className="font-semibold">
                                Drone 02
                            </h3>

                            <p className="text-xs text-slate-400">
                                BFS / DFS
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 md:ml-auto">

                        <select
                            value={algorithm}
                            onChange={(event) => {
                                setAlgorithm(event.target.value);
                                setResults(null);
                            }}
                            disabled={loading}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-white outline-none focus:border-sky-500"
                        >
                            <option value="bfs">BFS</option>
                            <option value="dfs">DFS</option>
                        </select>

                        <button
                            onClick={calculatePath}
                            disabled={loading}
                            className="rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {loading ? "Calculating..." : "Calculate Path"}
                        </button>

                        <button
                            onClick={resetEnvironment}
                            disabled={loading}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold transition hover:bg-slate-700 disabled:opacity-50"
                        >
                            Reset Environment
                        </button>
                    </div>
                </section>

                <section className="rounded-xl border border-slate-800 bg-[#101a2a] p-5">

                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-bold tracking-widest text-slate-500">
                                SIMULATION FIELD
                            </p>

                            <h2 className="mt-2 text-xl font-semibold">
                                Navigation Environment
                            </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-purple-500/10 px-3 py-2 text-xs font-semibold text-purple-400">
                                {DIFFICULTY_PRESETS[difficulty].label}
                            </span>

                            <span className="rounded-md bg-slate-800 px-3 py-2 text-xs text-slate-400">
                                Density: {obstacleDensity}%
                            </span>

                            <span className="rounded-md bg-slate-800 px-3 py-2 text-xs text-slate-400">
                                {obstacles.length} Obstacles
                            </span>
                        </div>
                    </div>

                    <DroneEnvironment
                        obstacles={obstacles}
                        onToggleObstacle={toggleObstacle}
                        results={results}
                        isPlaying={isPlaying}
                        speed={speed}
                        animationKey={animationKey}
                        onAnimationComplete={handleAnimationComplete}
                        onCollision={handleCollision}
                        collisionTestTarget={collisionTestTarget}
                    />

                    {collision && (
                        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-5">
                            <div className="flex items-start gap-3">
                                <div className="rounded-lg bg-red-500/20 p-3">
                                    <span className="text-xl">⚠️</span>
                                </div>

                                <div>
                                    <h3 className="font-semibold text-red-400">
                                        Collision Detected!
                                    </h3>

                                    <p className="mt-1 text-sm text-slate-300">
                                        {collision.drone} collided with an obstacle.
                                    </p>

                                    <p className="mt-2 text-xs text-slate-400">
                                        Obstacle position: X: {collision.obstacle.x},
                                        Y: {collision.obstacle.y}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="mt-6 rounded-xl border border-slate-800 bg-[#0b1423] p-5">

                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="font-semibold">
                                    Simulation Controls
                                </h3>

                                <p className="mt-1 text-xs text-slate-400">
                                    Control both drones simultaneously.
                                </p>
                            </div>

                            <span
                                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${collision
                                    ? "bg-red-500/10 text-red-400"
                                    : completed
                                        ? "bg-green-500/10 text-green-400"
                                        : isPlaying
                                            ? "bg-sky-500/10 text-sky-400"
                                            : "bg-slate-700/50 text-slate-400"
                                    }`}
                            >
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">

                            <button
                                onClick={startAnimation}
                                disabled={!hasPath || isPlaying || loading}
                                className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {completed ? "Replay" : isPlaying ? "Running..." : "Start / Resume"}
                            </button>

                            <button
                                onClick={pauseAnimation}
                                disabled={!isPlaying}
                                className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Pause
                            </button>

                            <button
                                onClick={resetAnimation}
                                disabled={
                                    (!results && !collisionTestTarget) ||
                                    loading
                                }
                                className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Reset Animation
                            </button>

                            <button
                                onClick={runCollisionTest}
                                disabled={
                                    obstacles.length === 0 ||
                                    isPlaying ||
                                    loading ||
                                    collisionTestTarget !== null
                                }
                                className="rounded-lg border border-red-500/40 bg-red-500/10 px-5 py-2.5 text-sm font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {collision
                                    ? "Collision Detected"
                                    : collisionTestTarget
                                        ? "Testing Collision..."
                                        : "Run Collision Test"}
                            </button>

                            <div className="flex items-center gap-2">
                                <label
                                    htmlFor="difficulty"
                                    className="text-xs text-slate-400"
                                >
                                    Difficulty
                                </label>

                                <select
                                    id="difficulty"
                                    value={difficulty}
                                    onChange={(event) => {
                                        setDifficulty(event.target.value);
                                        setResults(null);
                                    }}
                                    disabled={loading}
                                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-500"
                                >
                                    <option value="easy">Easy (10%)</option>
                                    <option value="normal">Normal (20%)</option>
                                    <option value="hard">Hard (30%)</option>
                                    <option value="expert">Expert (40%)</option>
                                </select>
                            </div>

                            <button
                                onClick={generateRandomObstacles}
                                disabled={loading}
                                className="rounded-lg border border-purple-500/40 bg-purple-500/10 px-5 py-2.5 text-sm font-semibold text-purple-400 transition hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading ? "Generating..." : "Generate Obstacles"}
                            </button>

                        </div>
                    </div>


                    <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                        {[
                            ["bg-green-600", "Start"],
                            ["bg-red-500", "Goal"],
                            ["bg-slate-500", "Obstacle"],
                            ["bg-sky-400", "Drone 01 / A*"],
                            ["bg-amber-400", "Drone 02 / BFS-DFS"],
                            ["bg-sky-800", "A* Visited Nodes"],
                            ["bg-amber-700", "BFS/DFS Visited Nodes"]
                        ].map(([color, label]) => (
                            <div
                                key={label}
                                className="flex items-center gap-2 text-xs text-slate-400"
                            >
                                <span
                                    className={`h-2.5 w-2.5 rounded-sm ${color}`}
                                />
                                {label}
                            </div>
                        ))}
                    </div>

                    <p className="mt-6 text-xs text-slate-500">
                        Click on any grid cell to add or remove an obstacle.
                    </p>
                </section>

                {error && (
                    <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
                        {error}
                    </div>
                )}

                {results && (
                    <section className="mt-6 grid gap-5 md:grid-cols-2">

                        {droneResults.map((drone) => (
                            <div
                                key={drone.name}
                                className="rounded-xl border border-slate-800 bg-[#101a2a] p-5"
                            >
                                <div className="mb-5">
                                    <h3 className={`font-semibold ${drone.color}`}>
                                        {drone.name}
                                    </h3>

                                    <p className="mt-1 text-xs text-slate-400">
                                        {drone.algorithm}
                                    </p>
                                </div>

                                {drone.result.found ? (
                                    <div className="grid grid-cols-2 gap-4">

                                        <div className="rounded-lg bg-slate-800/70 p-4">
                                            <p className="text-xs text-slate-400">
                                                Path Length
                                            </p>

                                            <p className="mt-2 text-2xl font-bold">
                                                {drone.result.path_length}
                                            </p>
                                        </div>

                                        <div className="rounded-lg bg-slate-800/70 p-4">
                                            <p className="text-xs text-slate-400">
                                                Visited Nodes
                                            </p>

                                            <p className="mt-2 text-2xl font-bold">
                                                {drone.result.visited_nodes}
                                            </p>
                                        </div>

                                        <div className="col-span-2 rounded-lg bg-slate-800/70 p-4">
                                            <p className="text-xs text-slate-400">
                                                Computation Time
                                            </p>

                                            <p className="mt-2 text-2xl font-bold">
                                                {drone.result.computation_time_ms} ms
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="rounded-lg bg-red-500/10 p-4 text-sm text-red-400">
                                        No available path found.
                                    </p>
                                )}
                            </div>
                        ))}

                    </section>
                )}

                {evaluationHistory.length > 0 && (
                    <section className="mt-6">

                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="text-xs font-bold tracking-widest text-slate-500">
                                    PERFORMANCE ANALYTICS
                                </p>

                                <h2 className="mt-2 text-xl font-semibold">
                                    Performance Summary
                                </h2>

                                <p className="mt-1 text-sm text-slate-400">
                                    Evaluation based on {evaluationHistory.length} simulation runs.
                                </p>
                            </div>

                            <button
                                onClick={() => setEvaluationHistory([])}
                                className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-400 transition hover:bg-red-500/20"
                            >
                                Clear History
                            </button>
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">

                            {[
                                {
                                    name: "Drone 01",
                                    algorithm: "A* Search",
                                    color: "text-sky-400",
                                    stats: drone1Stats,
                                },
                                {
                                    name: "Drone 02",
                                    algorithm: algorithm.toUpperCase(),
                                    color: "text-amber-400",
                                    stats: drone2Stats,
                                },
                            ].map((drone) => (
                                <div
                                    key={drone.name}
                                    className="rounded-xl border border-slate-800 bg-[#101a2a] p-5"
                                >
                                    <h3 className={`font-semibold ${drone.color}`}>
                                        {drone.name}
                                    </h3>

                                    <p className="mt-1 text-xs text-slate-400">
                                        {drone.algorithm}
                                    </p>

                                    <div className="mt-5 grid grid-cols-2 gap-3">

                                        <div className="rounded-lg bg-slate-800/70 p-4">
                                            <p className="text-xs text-slate-400">
                                                Success Rate
                                            </p>

                                            <p className="mt-2 text-2xl font-bold">
                                                {drone.stats.successRate.toFixed(1)}%
                                            </p>
                                        </div>

                                        <div className="rounded-lg bg-slate-800/70 p-4">
                                            <p className="text-xs text-slate-400">
                                                Avg. Path Length
                                            </p>

                                            <p className="mt-2 text-2xl font-bold">
                                                {drone.stats.averagePathLength.toFixed(2)}
                                            </p>
                                        </div>

                                        <div className="rounded-lg bg-slate-800/70 p-4">
                                            <p className="text-xs text-slate-400">
                                                Avg. Visited Nodes
                                            </p>

                                            <p className="mt-2 text-2xl font-bold">
                                                {drone.stats.averageVisitedNodes.toFixed(2)}
                                            </p>
                                        </div>

                                        <div className="rounded-lg bg-slate-800/70 p-4">
                                            <p className="text-xs text-slate-400">
                                                Avg. Computation Time
                                            </p>

                                            <p className="mt-2 text-2xl font-bold">
                                                {drone.stats.averageComputationTime.toFixed(4)} ms
                                            </p>
                                        </div>

                                    </div>
                                </div>
                            ))}

                        </div>
                    </section>
                )}

                {evaluationHistory.length > 0 && (
                    <section className="mt-6 rounded-xl border border-slate-800 bg-[#101a2a] p-5">

                        <div className="mb-5">
                            <p className="text-xs font-bold tracking-widest text-slate-500">
                                SIMULATION RECORDS
                            </p>

                            <h2 className="mt-2 text-xl font-semibold">
                                Evaluation History
                            </h2>
                        </div>

                        <div className="overflow-x-auto">
                            <AnalyticsDashboard history={evaluationHistory} />
                        </div>
                    </section>
                )}

            </div>
        </main>
    );
}
