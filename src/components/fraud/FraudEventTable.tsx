"use client";

import { type ChangeEvent } from "react";
import Link from "next/link";
import {
    Button,
    Chip,
    CircularProgress,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    TableSortLabel,
    Typography,
} from "@mui/material";
import { Eye } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { FraudEventListItem } from "@/lib/api";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import {
    type FraudListQuery,
    type FraudSortField,
} from "./fraud-list-model";
import { getPriorityColor, toMuiChipColor } from "@/components/disputes/dispute-model";
import { formatFraudRiskType, formatFraudSummary } from "@/components/fraud/fraud-labels";

interface FraudEventTableProps {
    events: FraudEventListItem[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    onRetry?: () => void;
    total?: number;
    query?: FraudListQuery;
    onQueryChange?: (next: FraudListQuery) => void;
}

export default function FraudEventTable({
    events,
    loading,
    isRefreshing = false,
    error = null,
    onRetry,
    total,
    query,
    onQueryChange,
}: FraudEventTableProps) {
    const t = useTranslations("Fraud");
    const tCommon = useTranslations("Common");
    const tDisputes = useTranslations("Disputes");
    const pageLocale = useLocale();
    const paged = query != null && onQueryChange != null && total != null;

    const { tableLoading, locale, refreshBanner } = useDashboardTableFeedback({
        loading,
        isRefreshing,
        error,
        rowCount: events.length,
        emptyDescription: t("empty"),
        onRetry,
    });

    const handleSort = (field: FraudSortField) => {
        if (!paged) return;
        const isCurrent = query.sortBy === field;
        const nextDir = isCurrent && query.sortDir === "asc" ? "desc" : "asc";
        onQueryChange({
            ...query,
            page: 0,
            sortBy: field,
            sortDir: nextDir,
        });
    };

    const renderSortHeader = (field: FraudSortField, label: string) => {
        if (!paged) return label;
        const active = query.sortBy === field;
        const direction = active && query.sortDir === "asc" ? "asc" : "desc";
        return (
            <TableSortLabel
                active={active}
                direction={direction}
                onClick={() => handleSort(field)}
            >
                {label}
            </TableSortLabel>
        );
    };

    const stickyRightCellSx = {
        position: "sticky" as const,
        right: 0,
        zIndex: 1,
        backgroundColor: "background.paper",
    };

    return (
        <Stack spacing={3} sx={{ width: "100%" }}>
            {refreshBanner}
            <TableContainer
                component={Paper}
                elevation={0}
                sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
            >
                <Table sx={{ minWidth: 1100 }} size="medium">
                    <TableHead>
                        <TableRow>
                            <TableCell>{renderSortHeader("eventType", t("headers.event_type"))}</TableCell>
                            <TableCell>{t("headers.risk_type")}</TableCell>
                            <TableCell>{t("headers.description")}</TableCell>
                            <TableCell>{renderSortHeader("severity", t("headers.severity"))}</TableCell>
                            <TableCell>{t("headers.order_id")}</TableCell>
                            <TableCell>{renderSortHeader("status", t("headers.status"))}</TableCell>
                            <TableCell sx={{ width: 180 }}>
                                {renderSortHeader("detectedAt", t("headers.detected_at"))}
                            </TableCell>
                            <TableCell align="right" sx={{ ...stickyRightCellSx, zIndex: 2, width: 100 }}>
                                {tCommon("actions")}
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {tableLoading && events.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                                    <CircularProgress size={32} />
                                </TableCell>
                            </TableRow>
                        ) : events.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                                    {locale?.emptyText ?? t("empty")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            events.map((row) => {
                                const summaryText = formatFraudSummary(t, row);
                                return (
                                    <TableRow
                                        key={row.id}
                                        hover
                                        sx={{
                                            "&:hover .fraud-sticky-cell": {
                                                backgroundColor: "#f8fafc",
                                            },
                                        }}
                                    >
                                        <TableCell>
                                            {formatFraudRiskType(t, row.riskType ?? row.eventType)}
                                        </TableCell>
                                        <TableCell>{formatFraudRiskType(t, row.riskType)}</TableCell>
                                        <TableCell sx={{ maxWidth: 260 }}>
                                            <Typography variant="body2" noWrap title={summaryText}>
                                                {summaryText}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                size="small"
                                                color={toMuiChipColor(getPriorityColor(row.severity))}
                                                label={tDisputes(`priority.${row.severity}`)}
                                            />
                                        </TableCell>
                                        <TableCell>{row.relatedOrderId ?? "-"}</TableCell>
                                        <TableCell>
                                            <Chip size="small" label={t(`status.${row.status}`)} />
                                        </TableCell>
                                        <TableCell>{new Date(row.detectedAt).toLocaleString()}</TableCell>
                                        <TableCell
                                            align="right"
                                            className="fraud-sticky-cell"
                                            sx={stickyRightCellSx}
                                        >
                                            <Button
                                                component={Link}
                                                href={`/${pageLocale}/dashboard/fraud/${row.id}`}
                                                variant="text"
                                                size="small"
                                                startIcon={<Eye size={14} strokeWidth={2} />}
                                            >
                                                {tCommon("view")}
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
                {paged ? (
                    <TablePagination
                        component="div"
                        count={total}
                        page={query.page}
                        rowsPerPage={query.size}
                        rowsPerPageOptions={[10, 20, 50, 100]}
                        onPageChange={(_: unknown, newPage: number) =>
                            onQueryChange({ ...query, page: newPage })
                        }
                        onRowsPerPageChange={(e: ChangeEvent<HTMLInputElement>) =>
                            onQueryChange({
                                ...query,
                                page: 0,
                                size: parseInt(e.target.value, 10),
                            })
                        }
                        labelDisplayedRows={({ count }) => t("table_total", { count })}
                    />
                ) : null}
            </TableContainer>
        </Stack>
    );
}
