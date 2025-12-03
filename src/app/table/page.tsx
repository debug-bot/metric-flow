"use client";

import React, { useState, useRef, useEffect } from "react";
import {
    createColumnHelper,
    flexRender,
    getCoreRowModel,
    useReactTable,
} from "@tanstack/react-table";
import Link from "next/link";
import styles from "./page.module.css";

// Define a flexible type for our data
type TableData = {
    id: number;
    metric: string;
    [key: string]: string | number;
};

const defaultData: TableData[] = [
    {
        id: 1,
        metric: "Revenue",
        "2021": "$1.2M",
        "2022": "$1.5M",
        TechNova: "$2.1M",
    },
    {
        id: 2,
        metric: "Net Income",
        "2021": "$200k",
        "2022": "$300k",
        TechNova: "$500k",
    },
    { id: 3, metric: "NRR", "2021": "105%", "2022": "110%", TechNova: "115%" },
];

const columnHelper = createColumnHelper<TableData>();

const AVAILABLE_YEARS = ["2021", "2022", "2023", "2024", "2025"];
const AVAILABLE_COMPANIES = [
    "TechNova",
    "GreenEnergy",
    "HealthPlus",
    "FinCorp",
];
const AVAILABLE_METRICS = [
    "Revenue",
    "Net Income",
    "NRR",
    "Gross Margin",
    "EBITDA",
    "CAC",
    "LTV",
    "Burn Rate",
    "Headcount",
];

// --- Components ---

const MultiSelectDropdown = ({
    options,
    selected,
    onToggle,
    label,
}: {
    options: string[];
    selected: string[];
    onToggle: (value: string) => void;
    label: string;
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className={styles.controlGroup} ref={dropdownRef}>
            <label className={styles.label}>{label}</label>
            <button
                className={styles.dropdownButton}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span>
                    {selected.length
                        ? `${selected.length} Selected`
                        : "Select..."}
                </span>
                <span>&#9662;</span>
            </button>

            {isOpen && (
                <div className={styles.dropdownMenu}>
                    {options.map((option) => (
                        <div
                            key={option}
                            className={styles.dropdownItem}
                            onClick={() => onToggle(option)}
                        >
                            <input
                                type="checkbox"
                                checked={selected.includes(option)}
                                readOnly
                                className={styles.checkbox}
                            />
                            <span>{option}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const CommentDialog = ({
    isOpen,
    onClose,
    onSubmit,
    initialValue = "",
}: {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (comment: string) => void;
    initialValue?: string;
}) => {
    const [comment, setComment] = useState(initialValue);

    // Reset comment when dialog opens
    useEffect(() => {
        if (isOpen) setComment("");
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className={styles.dialogOverlay}>
            <div className={styles.dialog}>
                <h3 className={styles.dialogTitle}>Add Comment / Query</h3>
                <textarea
                    className={styles.dialogTextarea}
                    placeholder="Ask a question or add context for the AI..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    autoFocus
                />
                <div className={styles.dialogActions}>
                    <button
                        className={styles.buttonSecondary}
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                    <button
                        className="button-primary"
                        onClick={() => onSubmit(comment)}
                        disabled={!comment.trim()}
                    >
                        Submit
                    </button>
                </div>
            </div>
        </div>
    );
};

// Data Cell Component
const DataCell = ({
    value,
    rowId,
    colId,
    onUpdate,
    onCommentRequest,
    isLoading,
}: {
    value: string | number;
    rowId: string;
    colId: string;
    onUpdate: (val: string) => void;
    onCommentRequest: () => void;
    isLoading: boolean;
}) => {
    if (isLoading) {
        return (
            <div className={styles.cellContent}>
                <div className={styles.loader} />
            </div>
        );
    }

    return (
        <div className={styles.cellContent}>
            <span>{value}</span>
            {value !== "-" && value !== "" && (
                <button
                    className={styles.commentBtn}
                    onClick={onCommentRequest}
                    title="Comment & Refine"
                >
                    💬
                </button>
            )}
        </div>
    );
};

// --- Main Page ---

export default function TablePage() {
    const [data, setData] = useState<TableData[]>(defaultData);
    const [loadingCells, setLoadingCells] = useState<Set<string>>(new Set());
    const [dialogState, setDialogState] = useState<{
        isOpen: boolean;
        rowId: number | null;
        colId: string | null;
    }>({ isOpen: false, rowId: null, colId: null });

    const [analysisMode, setAnalysisMode] = useState<"year" | "company">(
        "year"
    );
    const [selectedCompany, setSelectedCompany] = useState<string>("");

    // Helper to trigger loading simulation
    const simulateLLM = (
        rowIndex: number,
        colId: string,
        currentVal: string | number
    ) => {
        const cellKey = `${rowIndex}-${colId}`;
        setLoadingCells((prev) => new Set(prev).add(cellKey));

        setTimeout(() => {
            let newVal;
            // If it's an update (currentVal exists), append Updated
            if (currentVal && currentVal !== "") {
                newVal = `${currentVal} (Updated)`;
            } else {
                // New value generation
                if (colId.includes("20")) {
                    newVal = Math.floor(Math.random() * 1000) + "k";
                } else {
                    newVal = Math.floor(Math.random() * 100) + "%";
                }
            }

            setData((prevData) => {
                const newData = [...prevData];
                newData[rowIndex] = { ...newData[rowIndex], [colId]: newVal };
                return newData;
            });

            setLoadingCells((prev) => {
                const newSet = new Set(prev);
                newSet.delete(cellKey);
                return newSet;
            });
        }, 1000);
    };

    // Watch for empty cells to trigger initial load
    useEffect(() => {
        data.forEach((row, rowIndex) => {
            Object.keys(row).forEach((key) => {
                if (key !== "id" && key !== "metric" && row[key] === "") {
                    const cellKey = `${rowIndex}-${key}`;
                    // Prevent double trigger if already loading
                    if (!loadingCells.has(cellKey)) {
                        simulateLLM(rowIndex, key, "");
                    }
                }
            });
        });
    }, [data, loadingCells]);

    const [columnDefs, setColumnDefs] = useState<
        { id: string; header: string }[]
    >([
        { id: "metric", header: "Metric" },
        { id: "2021", header: "2021" },
    ]);

    // Construct columns dynamically to ensure closures have fresh state
    const columns = React.useMemo(() => {
        return columnDefs.map((colDef) => {
            if (colDef.id === "metric") {
                return columnHelper.accessor("metric", {
                    header: "Metric",
                    cell: (info) => (
                        <input
                            value={info.getValue() as string}
                            onChange={(e) => {
                                const val = e.target.value;
                                info.row.original.metric = val;
                            }}
                            className={styles.input}
                        />
                    ),
                });
            }

            return columnHelper.accessor(colDef.id, {
                header: colDef.header,
                cell: (info) => (
                    <DataCell
                        value={(info.getValue() as string) || ""}
                        rowId={info.row.id}
                        colId={colDef.id}
                        isLoading={loadingCells.has(
                            `${info.row.index}-${colDef.id}`
                        )}
                        onUpdate={(val) => {
                            const newData = [...data];
                            newData[info.row.index][colDef.id] = val;
                            setData(newData);
                        }}
                        onCommentRequest={() =>
                            setDialogState({
                                isOpen: true,
                                rowId: info.row.index,
                                colId: colDef.id,
                            })
                        }
                    />
                ),
            });
        });
    }, [columnDefs, loadingCells, data]);

    // Filter columns based on analysis mode
    const visibleColumns = React.useMemo(() => {
        return columns.filter((col) => {
            // @ts-ignore
            const key = (col.accessorKey || col.id) as string;
            if (key === "metric") return true;
            if (analysisMode === "year") {
                return AVAILABLE_YEARS.includes(key);
            } else {
                return AVAILABLE_COMPANIES.includes(key);
            }
        });
    }, [columns, analysisMode]);

    const table = useReactTable({
        data,
        columns: visibleColumns,
        getCoreRowModel: getCoreRowModel(),
    });

    const handleAddMetric = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const metricName = e.target.value;
        if (!metricName) return;

        const newId = data.length + 1;
        const newRow: TableData = { id: newId, metric: metricName };

        // Initialize potential columns with empty strings
        columnDefs.forEach((col) => {
            if (col.id !== "metric") {
                newRow[col.id] = "";
            }
        });

        setData([...data, newRow]);
        e.target.value = "";
    };

    const toggleColumn = (id: string, header: string) => {
        const exists = columnDefs.find((col) => col.id === id);

        if (exists) {
            setColumnDefs(columnDefs.filter((col) => col.id !== id));
        } else {
            setColumnDefs([...columnDefs, { id, header }]);
            // Initialize new column cells as empty to trigger the AI loader
            setData((prevData) =>
                prevData.map((row) => ({
                    ...row,
                    [id]: "",
                }))
            );
        }
    };

    const handleDialogSubmit = (comment: string) => {
        if (dialogState.rowId !== null && dialogState.colId) {
            const row = data[dialogState.rowId];
            const currentVal = row[dialogState.colId];
            simulateLLM(dialogState.rowId, dialogState.colId, currentVal);
        }
        setDialogState({ isOpen: false, rowId: null, colId: null });
    };

    const getSelectedYears = () =>
        columnDefs
            .filter((c) => AVAILABLE_YEARS.includes(c.id))
            .map((c) => c.id);
    const getSelectedCompanies = () =>
        columnDefs
            .filter((c) => AVAILABLE_COMPANIES.includes(c.id))
            .map((c) => c.id);

    return (
        <main className={styles.main}>
            <div className={styles.header}>
                <h1 className={styles.title}>
                    Metric <span className="gradient-text">Flow</span>
                </h1>
                <p style={{ color: "#888" }}>
                    Analyze metrics across years or companies with AI-powered
                    insights.
                </p>
            </div>

            <div className={`${styles.controls} glass-panel`}>
                <div className={styles.controlRow}>
                    <div className={styles.controlGroup}>
                        <label className={styles.label}>Analysis Mode</label>
                        <div className={styles.radioGroup}>
                            <label className={styles.radioLabel}>
                                <input
                                    type="radio"
                                    name="mode"
                                    value="year"
                                    checked={analysisMode === "year"}
                                    onChange={() => setAnalysisMode("year")}
                                    className={styles.radio}
                                />
                                Year
                            </label>
                            <label className={styles.radioLabel}>
                                <input
                                    type="radio"
                                    name="mode"
                                    value="company"
                                    checked={analysisMode === "company"}
                                    onChange={() => setAnalysisMode("company")}
                                    className={styles.radio}
                                />
                                Company
                            </label>
                        </div>
                    </div>
                </div>

                <div className={styles.controlRow}>
                    {analysisMode === "year" && (
                        <>
                            <div className={styles.controlGroup}>
                                <label className={styles.label}>
                                    Select Company
                                </label>
                                <select
                                    className={styles.select}
                                    value={selectedCompany}
                                    onChange={(e) =>
                                        setSelectedCompany(e.target.value)
                                    }
                                >
                                    <option value="">Select Company...</option>
                                    {AVAILABLE_COMPANIES.map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.controlGroup}>
                                <MultiSelectDropdown
                                    label="Select Years"
                                    options={AVAILABLE_YEARS}
                                    selected={getSelectedYears()}
                                    onToggle={(year) => {
                                        if (!selectedCompany) {
                                            alert(
                                                "Please select a company first."
                                            );
                                            return;
                                        }
                                        toggleColumn(year, year);
                                    }}
                                />
                                <p className={styles.helperText}>
                                    {selectedCompany
                                        ? `Showing metrics for ${selectedCompany} across selected years.`
                                        : "Select a company to enable year selection."}
                                </p>
                            </div>
                        </>
                    )}

                    {analysisMode === "company" && (
                        <div className={styles.controlGroup}>
                            <MultiSelectDropdown
                                label="Select Companies"
                                options={AVAILABLE_COMPANIES}
                                selected={getSelectedCompanies()}
                                onToggle={(company) =>
                                    toggleColumn(company, company)
                                }
                            />
                            <p className={styles.helperText}>
                                Comparing metrics across selected companies for
                                the current fiscal year.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            <div className={`${styles.tableContainer} glass-panel`}>
                <table className={styles.table}>
                    <thead>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <tr key={headerGroup.id}>
                                {headerGroup.headers.map((header) => (
                                    <th key={header.id}>
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(
                                                  header.column.columnDef
                                                      .header,
                                                  header.getContext()
                                              )}
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>
                    <tbody>
                        {table.getRowModel().rows.map((row) => (
                            <tr key={row.id}>
                                {row.getVisibleCells().map((cell) => (
                                    <td key={cell.id}>
                                        {flexRender(
                                            cell.column.columnDef.cell,
                                            cell.getContext()
                                        )}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td style={{ padding: "0.5rem" }}>
                                <select
                                    className={styles.footerSelect}
                                    onChange={handleAddMetric}
                                    defaultValue=""
                                >
                                    <option value="" disabled>
                                        + Add Metric...
                                    </option>
                                    {AVAILABLE_METRICS.map((m) => (
                                        <option key={m} value={m}>
                                            {m}
                                        </option>
                                    ))}
                                </select>
                            </td>
                            {table.getVisibleLeafColumns().length > 1 && (
                                <td
                                    colSpan={
                                        table.getVisibleLeafColumns().length - 1
                                    }
                                />
                            )}
                        </tr>
                    </tfoot>
                </table>
            </div>

            <div className={styles.infoSection}>
                <h2>About Metric Flow AI</h2>
                <p>
                    Metric Flow leverages advanced Large Language Models (LLMs)
                    to automate financial data retrieval and analysis.
                </p>
                <ul>
                    <li>
                        <strong>Automated Population:</strong> When you add a
                        new metric <em>or a new column</em> (Year/Company), the
                        system automatically queries the LLM to fetch relevant
                        data for every cell.
                    </li>
                    <li>
                        <strong>Contextual Awareness:</strong> The AI
                        understands the context of your analysis (e.g., "Revenue
                        for TechNova in 2023") to provide accurate figures.
                    </li>
                    <li>
                        <strong>Interactive Refinement:</strong> Click the
                        comment icon (💬) on any cell to ask questions or
                        provide additional context. The LLM will re-evaluate and
                        update the value based on your input.
                    </li>
                </ul>
                <p>
                    This seamless integration of structured data management and
                    generative AI empowers finance teams to build comprehensive
                    models in seconds, not hours.
                </p>
            </div>

            <CommentDialog
                isOpen={dialogState.isOpen}
                onClose={() =>
                    setDialogState({ ...dialogState, isOpen: false })
                }
                onSubmit={handleDialogSubmit}
            />
        </main>
    );
}
