
import { useMemo, useState } from "react";
import EvaluationGrid from "./EvaluationGrid";
import PathLengthChart from "./PathLengthChart";
import PerformanceCharts from "./PerformanceCharts";


function calculateStats(history, droneKey) {
    const total = history.length;

    const successful = history.filter(
        item => item[droneKey]?.found === true
    );

    const averageMetric = (records, key) => {
        const values = records
            .map(item => Number(item[droneKey]?.[key]))
            .filter(value => Number.isFinite(value));

        if (values.length === 0) return 0;

        return values.reduce((sum, value) => sum + value, 0) / values.length;
    };

    return {
        total,
        successful: successful.length,
        successRate: total > 0
            ? (successful.length / total) * 100
            : 0,
        averagePathLength: averageMetric(successful, "pathLength"),
        averageVisitedNodes: averageMetric(history, "visitedNodes"),
        averageComputationTime: averageMetric(history, "computationTime"),
    };
}

function SummaryCard({ title, value, description }) {
    return (
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">{title}</p>
            <p className="mt-2 text-2xl font-bold text-white">
                {value}
            </p>
            <p className="mt-1 text-xs text-slate-500">
                {description}
            </p>
        </div>
    );
}

export default function AnalyticsDashboard({ history = [] }) {
    const [difficultyFilter, setDifficultyFilter] = useState("all");
    const [algorithmFilter, setAlgorithmFilter] = useState("all");

    const filteredHistory = useMemo(() => {
        return history.filter(item => {
            const matchesDifficulty =
                difficultyFilter === "all" ||
                item.difficulty === difficultyFilter;

            const matchesAlgorithm =
                algorithmFilter === "all" ||
                item.drone2Algorithm === algorithmFilter;

            return matchesDifficulty && matchesAlgorithm;
        });
    }, [history, difficultyFilter, algorithmFilter]);

    const drone1Stats = useMemo(
        () => calculateStats(filteredHistory, "drone1"),
        [filteredHistory]
    );

    const drone2Stats = useMemo(
        () => calculateStats(filteredHistory, "drone2"),
        [filteredHistory]
    );

    const totalDroneRuns = filteredHistory.length * 2;
    const successfulDroneRuns =
        drone1Stats.successful + drone2Stats.successful;

    const overallSuccessRate = totalDroneRuns > 0
        ? (successfulDroneRuns / totalDroneRuns) * 100
        : 0;

    const average = (first, second) => {
        const count = first.total + second.total;

        if (count === 0) return 0;

        return (
            first.averageComputationTime * first.successful +
            second.averageComputationTime * second.successful
        ) / (first.successful + second.successful || 1);
    };


    const averageAcrossDrones = (firstValue, firstCount, secondValue, secondCount) => {
        const count = firstCount + secondCount;

        if (count === 0) return 0;

        return (
            firstValue * firstCount +
            secondValue * secondCount
        ) / count;
    };

    const averagePathLength = averageAcrossDrones(
        drone1Stats.averagePathLength,
        drone1Stats.successful,
        drone2Stats.averagePathLength,
        drone2Stats.successful
    );

    const averageVisitedNodes = averageAcrossDrones(
        drone1Stats.averageVisitedNodes,
        drone1Stats.total,
        drone2Stats.averageVisitedNodes,
        drone2Stats.total
    );

    const averageComputationTime = averageAcrossDrones(
        drone1Stats.averageComputationTime,
        drone1Stats.total,
        drone2Stats.averageComputationTime,
        drone2Stats.total
    );

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-2xl font-bold text-white">
                    Analytics Dashboard
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                    Performance analysis of drone pathfinding algorithms.
                </p>
            </div>

            <section>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold text-white">
                        Performance Summary
                    </h3>

                    <div className="flex flex-wrap gap-3">
                        <select
                            value={difficultyFilter}
                            onChange={event => setDifficultyFilter(event.target.value)}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                        >
                            <option value="all">All Difficulties</option>
                            <option value="easy">Easy</option>
                            <option value="normal">Normal</option>
                            <option value="hard">Hard</option>
                            <option value="expert">Expert</option>
                        </select>

                        <select
                            value={algorithmFilter}
                            onChange={event => setAlgorithmFilter(event.target.value)}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                        >
                            <option value="all">All Algorithms</option>
                            <option value="BFS">BFS</option>
                            <option value="DFS">DFS</option>
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard
                        title="Total Evaluations"
                        value={filteredHistory.length}
                        description="Filtered simulation runs"
                    />

                    <SummaryCard
                        title="Overall Success Rate"
                        value={`${overallSuccessRate.toFixed(1)}%`}
                        description={`${successfulDroneRuns} of ${totalDroneRuns} drone runs succeeded`}
                    />

                    <SummaryCard
                        title="Average Path Length"
                        value={averagePathLength.toFixed(2)}
                        description="Nodes in successful paths"
                    />

                    <SummaryCard
                        title="Average Visited Nodes"
                        value={averageVisitedNodes.toFixed(2)}
                        description="Nodes explored by successful runs"
                    />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <SummaryCard
                        title="Average Computation Time"
                        value={`${averageComputationTime.toFixed(3)} ms`}
                        description="Successful algorithm executions"
                    />

                    <SummaryCard
                        title="Filtered Results"
                        value={filteredHistory.length}
                        description="Evaluation records matching selected filters"
                    />
                </div>
            </section>

            <section className="space-y-4">
                <h3 className="text-lg font-semibold text-white">
                    Evaluation History
                </h3>

                <EvaluationGrid history={filteredHistory} />
            </section>

            <section className="space-y-6">
                <h3 className="text-lg font-semibold text-white">
                    Performance Visualizations
                </h3>

                <PathLengthChart history={filteredHistory} />

                <PerformanceCharts history={filteredHistory} />
            </section>
        </div>
    );
}
