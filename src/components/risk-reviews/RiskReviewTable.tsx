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
import type { RiskReviewListItem } from "@/lib/api";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import {
    type ReviewListQuery,
    type ReviewSortField,
} from "./risk-review-list-model";
import { getPriorityColor, toMuiChipColor } from "@/components/disputes/dispute-model";

interface RiskReviewTableProps {
    reviews: RiskReviewListItem[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    onRetry?: () => void;
    total?: number;
    query?: ReviewListQuery;
    onQueryChange?: (next: ReviewListQuery) => void;
}

export default function RiskReviewTable({
    reviews,
    loading,
    isRefreshing = false,
    error = null,
    onRetry,
    total,
    query,
    onQueryChange,
}: RiskReviewTableProps) {
    const t = useTranslations("RiskReviews");
    const tCommon = useTranslations("Common");
    const tDisputes = useTranslations("Disputes");
    const pageLocale = useLocale();
    const paged = query != null && onQueryChange != null && total != null;

    const { tableLoading, locale, refreshBanner } = useDashboardTableFeedback({
        loading,
        isRefreshing,
        error,
        rowCount: reviews.length,
        emptyDescription: t("empty"),
        onRetry,
    });

    const handleSort = (field: ReviewSortField) => {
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

    const renderSortHeader = (field: ReviewSortField, label: string) => {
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
                <Table sx={{ minWidth: 1050 }} size="medium">
                    <TableHead>
                        <TableRow>
                            <TableCell>{t("headers.resource")}</TableCell>
                            <TableCell>{t("detail.review_type")}</TableCell>
                            <TableCell>{t("headers.reason")}</TableCell>
                            <TableCell>{renderSortHeader("priority", t("headers.priority"))}</TableCell>
                            <TableCell>{renderSortHeader("status", t("headers.status"))}</TableCell>
                            <TableCell sx={{ width: 180 }}>
                                {renderSortHeader("createdAt", t("headers.created_at"))}
                            </TableCell>
                            <TableCell align="right" sx={{ ...stickyRightCellSx, zIndex: 2, width: 100 }}>
                                {tCommon("actions")}
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {tableLoading && reviews.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                                    <CircularProgress size={32} />
                                </TableCell>
                            </TableRow>
                        ) : reviews.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                                    {locale?.emptyText ?? t("empty")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            reviews.map((row) => (
                                <TableRow
                                    key={row.id}
                                    hover
                                    sx={{
                                        "&:hover .risk-review-sticky-cell": {
                                            backgroundColor: "#f8fafc",
                                        },
                                    }}
                                >
                                    <TableCell>
                                        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                                            <Chip size="small" label={t(`resource_type.${row.resourceType}`)} />
                                            <Typography variant="body2">{row.resourceId}</Typography>
                                        </Stack>
                                    </TableCell>
                                    <TableCell>{row.reviewType ?? "-"}</TableCell>
                                    <TableCell sx={{ maxWidth: 260 }}>
                                        <Typography variant="body2" noWrap title={row.reason ?? undefined}>
                                            {row.reason ?? "-"}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            size="small"
                                            color={toMuiChipColor(getPriorityColor(row.priority))}
                                            label={tDisputes(`priority.${row.priority}`)}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Chip size="small" label={t(`status.${row.status}`)} />
                                    </TableCell>
                                    <TableCell>{new Date(row.createdAt).toLocaleString()}</TableCell>
                                    <TableCell
                                        align="right"
                                        className="risk-review-sticky-cell"
                                        sx={stickyRightCellSx}
                                    >
                                        <Button
                                            component={Link}
                                            href={`/${pageLocale}/dashboard/risk-reviews/${row.id}`}
                                            variant="text"
                                            size="small"
                                            startIcon={<Eye size={14} strokeWidth={2} />}
                                        >
                                            {tCommon("view")}
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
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
