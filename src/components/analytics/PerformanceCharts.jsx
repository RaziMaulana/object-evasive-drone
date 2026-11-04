
import { useEffect, useRef } from "react";
import * as d3 from "d3";

function drawComparisonChart(element, data, metric, title, unit) {
    const svg = d3.select(element);
    svg.selectAll("*").remove();

    const width = 700;
    const height = 350;
    const margin = { top: 35, right: 25, bottom: 55, left: 65 };

    svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("preserveAspectRatio", "xMidYMid meet");

    if (data.length === 0) {
        svg
            .append("text")
            .attr("x", width / 2)
            .attr("y", height / 2)
            .attr("text-anchor", "middle")
            .attr("fill", "#94a3b8")
            .text("No evaluation data available");

        return;
    }

    const algorithms = ["A*", "Drone 02"];
    const runs = data.map(item => item.run);

    const x0 = d3
        .scaleBand()
        .domain(runs)
        .range([margin.left, width - margin.right])
        .padding(0.25);

    const x1 = d3
        .scaleBand()
        .domain(algorithms)
        .range([0, x0.bandwidth()])
        .padding(0.08);

    const maxValue = d3.max(data, item =>
        Math.max(item.drone1[metric], item.drone2[metric])
    ) ?? 0;

    const y = d3
        .scaleLinear()
        .domain([0, maxValue > 0 ? maxValue * 1.2 : 1])
        .nice()
        .range([height - margin.bottom, margin.top]);

    const color = d3
        .scaleOrdinal()
        .domain(algorithms)
        .range(["#38bdf8", "#a78bfa"]);

    svg
        .append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x0))
        .call(axis => axis.selectAll("text").attr("fill", "#cbd5e1"))
        .call(axis => axis.select(".domain").attr("stroke", "#64748b"));

    svg
        .append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(6))
        .call(axis => axis.selectAll("text").attr("fill", "#cbd5e1"))
        .call(axis => axis.selectAll("line").attr("stroke", "#475569"))
        .call(axis => axis.select(".domain").attr("stroke", "#64748b"));

    svg
        .append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(
            d3.axisLeft(y)
                .ticks(6)
                .tickSize(-(width - margin.left - margin.right))
                .tickFormat("")
        )
        .call(axis => axis.select(".domain").remove())
        .call(axis => axis.selectAll("line")
            .attr("stroke", "#334155")
            .attr("stroke-dasharray", "3,3"));

    const groups = svg
        .selectAll(".run-group")
        .data(data)
        .join("g")
        .attr("class", "run-group")
        .attr("transform", item => `translate(${x0(item.run)},0)`);

    groups
        .selectAll("rect")
        .data(item => [
            { name: "A*", value: item.drone1[metric] },
            { name: "Drone 02", value: item.drone2[metric] },
        ])
        .join("rect")
        .attr("x", item => x1(item.name))
        .attr("y", item => y(item.value))
        .attr("width", x1.bandwidth())
        .attr("height", item => y(0) - y(item.value))
        .attr("fill", item => color(item.name))
        .attr("rx", 4)
        .append("title")
        .text(item => `${item.name}: ${item.value} ${unit}`);

    svg
        .append("text")
        .attr("x", width / 2)
        .attr("y", height - 10)
        .attr("text-anchor", "middle")
        .attr("fill", "#cbd5e1")
        .text("Evaluation Run");

    svg
        .append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -(height / 2))
        .attr("y", 18)
        .attr("text-anchor", "middle")
        .attr("fill", "#cbd5e1")
        .text(`${title} (${unit})`);

    const legend = svg
        .append("g")
        .attr("transform", `translate(${width - 220}, 10)`);

    algorithms.forEach((algorithm, index) => {
        const item = legend
            .append("g")
            .attr("transform", `translate(${index * 105}, 0)`);

        item
            .append("rect")
            .attr("width", 12)
            .attr("height", 12)
            .attr("rx", 2)
            .attr("fill", color(algorithm));

        item
            .append("text")
            .attr("x", 18)
            .attr("y", 10)
            .attr("fill", "#cbd5e1")
            .attr("font-size", 12)
            .text(algorithm);
    });
}

export default function PerformanceCharts({ history = [] }) {
    const visitedNodesRef = useRef(null);
    const computationTimeRef = useRef(null);

    useEffect(() => {
        const data = history.map((item, index) => ({
            run: `Run ${index + 1}`,
            drone1: {
                visitedNodes: Number(item.drone1?.visitedNodes ?? 0),
                computationTime: Number(item.drone1?.computationTime ?? 0),
            },
            drone2: {
                visitedNodes: Number(item.drone2?.visitedNodes ?? 0),
                computationTime: Number(item.drone2?.computationTime ?? 0),
            },
        })).filter(item =>
            Number.isFinite(item.drone1.visitedNodes) &&
            Number.isFinite(item.drone2.visitedNodes) &&
            Number.isFinite(item.drone1.computationTime) &&
            Number.isFinite(item.drone2.computationTime)
        );

        drawComparisonChart(
            visitedNodesRef.current,
            data,
            "visitedNodes",
            "Visited Nodes",
            "nodes"
        );

        drawComparisonChart(
            computationTimeRef.current,
            data,
            "computationTime",
            "Computation Time",
            "ms"
        );
    }, [history]);

    return (
        <div className="grid grid-cols-1 gap-6">
            <div className="w-full rounded-xl border border-slate-700 bg-slate-900 p-4">
                <h3 className="text-lg font-semibold text-white">
                    Visited Nodes Comparison
                </h3>
                <p className="mb-4 text-sm text-slate-400">
                    Number of nodes explored by each drone.
                </p>
                <svg
                    ref={visitedNodesRef}
                    className="h-auto w-full"
                    role="img"
                    aria-label="Comparison of visited nodes"
                />
            </div>

            <div className="w-full rounded-xl border border-slate-700 bg-slate-900 p-4">
                <h3 className="text-lg font-semibold text-white">
                    Computation Time Comparison
                </h3>
                <p className="mb-4 text-sm text-slate-400">
                    Algorithm execution time for each evaluation.
                </p>
                <svg
                    ref={computationTimeRef}
                    className="h-auto w-full"
                    role="img"
                    aria-label="Comparison of computation time"
                />
            </div>
        </div>
    );
}
