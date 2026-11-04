
import { useMemo, useState, useRef } from "react";
import {
    AllCommunityModule,
    themeQuartz,
} from "ag-grid-community";
import {
    AgGridProvider,
    AgGridReact,
} from "ag-grid-react";

const gridTheme = themeQuartz.withParams({
    backgroundColor: "#101a2a",
    foregroundColor: "#e2e8f0",
    headerBackgroundColor: "#0b1423",
    borderColor: "#334155",
    rowHoverColor: "#17263b",
    accentColor: "#38bdf8",
});

export default function EvaluationGrid({ history = [] }) {
    const [quickFilter, setQuickFilter] = useState("");
    const gridRef = useRef(null);

    const exportCSV = () => {
        gridRef.current?.api.exportDataAsCsv({
            fileName: "drone-evaluation-history.csv",
        });
    };

    const resetFilters = () => {
        setQuickFilter("");
        gridRef.current?.api.setFilterModel(null);
    };

    const rowData = useMemo(() => {
        return history.flatMap((record, index) => [
            {
                id: `${record.id}-drone1`,
                run: index + 1,
                date: record.date,
                difficulty: record.difficulty,
                obstacles: record.obstacleCount,
                drone: "Drone 01",
                algorithm: "A*",
                status: record.drone1.found ? "Success" : "Failed",
                pathLength: record.drone1.pathLength,
                visitedNodes: record.drone1.visitedNodes,
                computationTime: record.drone1.computationTime,
            },
            {
                id: `${record.id}-drone2`,
                run: index + 1,
                date: record.date,
                difficulty: record.difficulty,
                obstacles: record.obstacleCount,
                drone: "Drone 02",
                algorithm: record.drone2Algorithm,
                status: record.drone2.found ? "Success" : "Failed",
                pathLength: record.drone2.pathLength,
                visitedNodes: record.drone2.visitedNodes,
                computationTime: record.drone2.computationTime,
            },
        ]);
    }, [history]);

    const columnDefs = useMemo(() => [
        {
            field: "run",
            headerName: "Run",
            width: 85,
        },
        {
            field: "date",
            headerName: "Date",
            minWidth: 175,
        },
        {
            field: "difficulty",
            headerName: "Difficulty",
            minWidth: 120,
        },
        {
            field: "obstacles",
            headerName: "Obstacles",
            filter: "agNumberColumnFilter",
            minWidth: 110,
        },
        {
            field: "drone",
            headerName: "Drone",
            minWidth: 120,
        },
        {
            field: "algorithm",
            headerName: "Algorithm",
            minWidth: 110,
        },
        {
            field: "status",
            headerName: "Status",
            minWidth: 110,
            cellStyle: (params) => ({
                color: params.value === "Success"
                    ? "#4ade80"
                    : "#f87171",
                fontWeight: "600",
            }),
        },
        {
            field: "pathLength",
            headerName: "Path Length",
            filter: "agNumberColumnFilter",
            minWidth: 120,
            valueFormatter: (params) =>
                params.value ?? "-",
        },
        {
            field: "visitedNodes",
            headerName: "Visited Nodes",
            filter: "agNumberColumnFilter",
            minWidth: 130,
        },
        {
            field: "computationTime",
            headerName: "Time (ms)",
            filter: "agNumberColumnFilter",
            minWidth: 120,
            valueFormatter: (params) =>
                params.value == null
                    ? "-"
                    : Number(params.value).toFixed(4),
        },
    ], []);

    const defaultColDef = useMemo(() => ({
        sortable: true,
        filter: true,
        resizable: true,
        floatingFilter: true,
        flex: 1,
        minWidth: 100,
    }), []);

    const totalRuns = history.length;

    const totalDroneRuns = rowData.length;

    const successfulRuns = rowData.filter(
        (row) => row.status === "Success"
    ).length;

    const failedRuns = totalDroneRuns - successfulRuns;

    const successRate = totalDroneRuns > 0
        ? (successfulRuns / totalDroneRuns) * 100
        : 0;

    return (
        <section className="mt-6 rounded-xl border border-slate-800 bg-[#101a2a] p-5">
            <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                    <p className="text-xs font-bold tracking-widest text-slate-500">
                        SIMULATION RECORDS
                    </p>

                    <h2 className="mt-2 text-xl font-semibold">
                        Evaluation History
                    </h2>

                    <p className="mt-1 text-sm text-slate-400">
                        {totalRuns} simulation runs recorded.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <input
                        type="text"
                        value={quickFilter}
                        onChange={(event) =>
                            setQuickFilter(event.target.value)
                        }
                        placeholder="Search evaluation..."
                        className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-white outline-none focus:border-sky-500"
                    />

                    <button
                        onClick={resetFilters}
                        className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-700"
                    >
                        Reset Filters
                    </button>

                    <button
                        onClick={exportCSV}
                        disabled={rowData.length === 0}
                        className="rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-40"
                    >
                        Export CSV
                    </button>
                </div>
            </div>

            <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">

                <div className="rounded-lg border border-slate-800 bg-[#0b1423] p-4">
                    <p className="text-xs text-slate-400">
                        Total Runs
                    </p>
                    <p className="mt-2 text-2xl font-bold">
                        {totalRuns}
                    </p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#0b1423] p-4">
                    <p className="text-xs text-slate-400">
                        Successful Results
                    </p>
                    <p className="mt-2 text-2xl font-bold text-green-400">
                        {successfulRuns}
                    </p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#0b1423] p-4">
                    <p className="text-xs text-slate-400">
                        Failed Results
                    </p>
                    <p className="mt-2 text-2xl font-bold text-red-400">
                        {failedRuns}
                    </p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#0b1423] p-4">
                    <p className="text-xs text-slate-400">
                        Overall Success Rate
                    </p>
                    <p className="mt-2 text-2xl font-bold text-sky-400">
                        {successRate.toFixed(1)}%
                    </p>
                </div>

            </div>

            <AgGridProvider modules={[AllCommunityModule]}>
                <div className="w-full overflow-hidden rounded-lg">
                    <div style={{ width: "100%", height: "520px" }}>
                        <AgGridReact
                            ref={gridRef}
                            theme={gridTheme}
                            rowData={rowData}
                            columnDefs={columnDefs}
                            defaultColDef={defaultColDef}
                            quickFilterText={quickFilter}
                            getRowId={(params) => params.data.id}
                            pagination={true}
                            paginationPageSize={10}
                            paginationPageSizeSelector={[10, 20, 50]}
                            animateRows={true}
                            suppressCellFocus={true}
                        />
                    </div>
                </div>
            </AgGridProvider>
        </section>
    );
}
