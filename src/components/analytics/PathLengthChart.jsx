
import { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function PathLengthChart({ history = [] }) {
    const chartRef = useRef(null);

    useEffect(() => {
        const svg = d3.select(chartRef.current);
        svg.selectAll("*").remove();

        const data = history.map((item, index) => ({
            run: `Run ${index + 1}`,
            difficulty: item.difficulty,
            drone1: Number(item.drone1?.pathLength ?? 0),
            drone2: Number(item.drone2?.pathLength ?? 0),
            algorithm: item.drone2Algorithm ?? "BFS",
        })).filter(item =>
            Number.isFinite(item.drone1) &&
            Number.isFinite(item.drone2)
        );

        const width = 700;
        const height = 380;
        const margin = { top: 35, right: 30, bottom: 65, left: 55 };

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

        const runs = data.map(item => item.run);
        const algorithms = ["A*", "Drone 02"];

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
            Math.max(item.drone1, item.drone2)
        ) ?? 0;

        const y = d3
            .scaleLinear()
            .domain([0, maxValue * 1.2 || 1])
            .nice()
            .range([height - margin.bottom, margin.top]);

        const color = d3
            .scaleOrdinal()
            .domain(algorithms)
            .range(["#38bdf8", "#a78bfa"]);

        const xAxis = d3.axisBottom(x0);
        const yAxis = d3.axisLeft(y).ticks(6);

        svg
            .append("g")
            .attr("transform", `translate(0,${height - margin.bottom})`)
            .call(xAxis)
            .selectAll("text")
            .attr("fill", "#cbd5e1")
            .attr("font-size", 11);

        svg
            .append("g")
            .attr("transform", `translate(${margin.left},0)`)
            .call(yAxis)
            .call(axis => axis.selectAll("text").attr("fill", "#cbd5e1"))
            .call(axis => axis.selectAll("line").attr("stroke", "#475569"))
            .call(axis => axis.select(".domain").attr("stroke", "#64748b"));

        svg
            .append("g")
            .attr("class", "grid")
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
                { name: "A*", value: item.drone1 },
                {
                    name: item.algorithm,
                    value: item.drone2,
                },
            ])
            .join("rect")
            .attr("x", item => x1(item.name === "A*" ? "A*" : "Drone 02"))
            .attr("y", item => y(item.value))
            .attr("width", x1.bandwidth())
            .attr("height", item => y(0) - y(item.value))
            .attr("fill", item => color(
                item.name === "A*" ? "A*" : "Drone 02"
            ))
            .attr("rx", 4)
            .append("title")
            .text(item => `${item.name}: ${item.value} nodes`);

        svg
            .append("text")
            .attr("x", width / 2)
            .attr("y", height - 15)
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
            .text("Path Length (nodes)");

        const legend = svg
            .append("g")
            .attr("transform", `translate(${width - 230}, 12)`);

        algorithms.forEach((algorithm, index) => {
            const item = legend
                .append("g")
                .attr("transform", `translate(${index * 110}, 0)`);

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

    }, [history]);

    return (
        <div className="w-full rounded-xl border border-slate-700 bg-slate-900 p-4">
            <div className="mb-4">
                <h3 className="text-lg font-semibold text-white">
                    Path Length Comparison
                </h3>
                <p className="text-sm text-slate-400">
                    Comparison of path length for each evaluation run.
                </p>
            </div>

            <svg
                ref={chartRef}
                className="h-auto w-full"
                role="img"
                aria-label="Grouped bar chart comparing drone path lengths"
            />
        </div>
    );
}
