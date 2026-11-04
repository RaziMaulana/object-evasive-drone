
import { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function D3TestChart() {
    const chartRef = useRef(null);

    useEffect(() => {
        const data = [
            { algorithm: "A*", value: 45 },
            { algorithm: "BFS", value: 70 },
            { algorithm: "DFS", value: 55 },
        ];

        const width = 500;
        const height = 300;
        const margin = { top: 20, right: 20, bottom: 50, left: 45 };

        const svg = d3.select(chartRef.current);
        svg.selectAll("*").remove();

        svg
            .attr("viewBox", `0 0 ${width} ${height}`)
            .attr("preserveAspectRatio", "xMidYMid meet");

        const x = d3
            .scaleBand()
            .domain(data.map(d => d.algorithm))
            .range([margin.left, width - margin.right])
            .padding(0.3);

        const y = d3
            .scaleLinear()
            .domain([0, d3.max(data, d => d.value) * 1.2])
            .nice()
            .range([height - margin.bottom, margin.top]);

        svg
            .append("g")
            .attr("transform", `translate(0,${height - margin.bottom})`)
            .call(d3.axisBottom(x));

        svg
            .append("g")
            .attr("transform", `translate(${margin.left},0)`)
            .call(d3.axisLeft(y));

        svg
            .selectAll(".bar")
            .data(data)
            .join("rect")
            .attr("class", "bar")
            .attr("x", d => x(d.algorithm))
            .attr("y", d => y(d.value))
            .attr("width", x.bandwidth())
            .attr("height", d => y(0) - y(d.value))
            .attr("fill", "#38bdf8")
            .attr("rx", 5);

    }, []);

    return (
        <div className="w-full rounded-xl border border-slate-700 bg-slate-900 p-4">
            <h3 className="mb-4 text-lg font-semibold text-white">
                D3.js Integration Test
            </h3>

            <svg
                ref={chartRef}
                className="h-auto w-full"
            />
        </div>
    );
}
