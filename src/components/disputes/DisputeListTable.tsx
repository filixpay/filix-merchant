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
import type { DisputeListItem } from "@/lib/api";
import MerchantOrderLink from "@/components/orders/MerchantOrderLink";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import {
    type DisputeListQuery,
    type DisputeSortField,
} from "./dispute-list-model";
import {
    formatDisputeAmount,
    getPriorityColor,
    getStatusColor,
    toMuiChipColor,
} from "./dispute-model";
import { localizeDisputeReason } from "./dispute-labels";
import ResponseDueDisplay from "./ResponseDueDisplay";
import styles from "./DisputeOperationalKpis.module.css";

interface DisputeListTableProps {
    disputes: DisputeListItem[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    onRetry?: () => void;
    emptyText?: string;
    total: number;
    query: DisputeListQuery;
    onQueryChange: (next: DisputeListQuery) => void;
}

function ResponseDueCell({ responseDueAt }: { responseDueAt: string }) {
    return <ResponseDueDisplay responseDueAt={responseDueAt} />;
}

export default function DisputeListTable({
    disputes,
    loading,
    isRefreshing = false,
    error = null,
    onRetry,
    emptyText,
    total,
    query,
    onQueryChange,
}: DisputeListTableProps) {
    const t = useTranslations("Disputes");
    const tCommon = useTranslations("Common");
    const pageLocale = useLocale();

    const { tableLoading, locale: tableLocale, refreshBanner } = useDashboardTableFeedback({
        loading,
        isRefreshing,
        error,
        rowCount: disputes.length,
        emptyDescription: emptyText ?? t("empty"),
        onRetry,
    });

    const handleSort = (field: DisputeSortField) => {
        const isCurrent = query.sortBy === field;
        const nextDir = isCurrent && query.sortDir === "asc" ? "desc" : "asc";
        onQueryChange({
            ...query,
            page: 0,
            sortBy: field,
            sortDir: nextDir,
        });
    };

    const renderSortHeader = (field: DisputeSortField, label: string) => {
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
                <Table sx={{ minWidth: 1520 }} size="medium">
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ width: 180 }}>
                                {renderSortHeader("caseNumber", t("headers.case_number"))}
                            </TableCell>
                            <TableCell sx={{ width: 160 }}>
                                {renderSortHeader("merchantOrderId", t("headers.order_id"))}
                            </TableCell>
                            <TableCell sx={{ width: 120 }}>
                                {renderSortHeader("channelCode", t("headers.channel"))}
                            </TableCell>
                            <TableCell sx={{ width: 180 }}>
                                {renderSortHeader("createdAt", t("headers.created_at"))}
                            </TableCell>
                            <TableCell align="right" sx={{ width: 130 }}>
                                {renderSortHeader("amount", t("headers.amount"))}
                            </TableCell>
                            <TableCell>{t("headers.reason")}</TableCell>
                            <TableCell sx={{ width: 100 }}>{t("headers.priority")}</TableCell>
                            <TableCell sx={{ width: 120 }}>
                                {renderSortHeader("status", t("headers.status"))}
                            </TableCell>
                            <TableCell sx={{ width: 200 }}>
                                {renderSortHeader("responseDueAt", t("headers.response_due"))}
                            </TableCell>
                            <TableCell align="right" sx={{ ...stickyRightCellSx, zIndex: 2, width: 100 }}>
                                {tCommon("actions")}
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {tableLoading && disputes.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={10} align="center" sx={{ py: 8 }}>
                                    <CircularProgress size={32} />
                                </TableCell>
                            </TableRow>
                        ) : disputes.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                                    {tableLocale?.emptyText ?? t("empty")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            disputes.map((dispute) => {
                                const reasonText = localizeDisputeReason(dispute.reason, t);
                                return (
                                    <TableRow
                                        key={dispute.id}
                                        hover
                                        sx={{
                                            "&:hover .dispute-sticky-cell": {
                                                backgroundColor: "#f8fafc",
                                            },
                                        }}
                                    >
                                        <TableCell>
                                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                                {dispute.caseNumber}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <MerchantOrderLink merchantOrderId={dispute.merchantOrderId} />
                                        </TableCell>
                                        <TableCell>{dispute.channelCode || "-"}</TableCell>
                                        <TableCell>{new Date(dispute.createdAt).toLocaleString()}</TableCell>
                                        <TableCell align="right">
                                            <span className={styles.amountCell}>
                                                {formatDisputeAmount(dispute.amount, dispute.currency)}
                                            </span>
                                        </TableCell>
                                        <TableCell sx={{ maxWidth: 260 }}>
                                            <Typography variant="body2" noWrap title={reasonText}>
                                                {reasonText}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                size="small"
                                                color={toMuiChipColor(getPriorityColor(dispute.priority))}
                                                label={t(`priority.${dispute.priority}`)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                size="small"
                                                color={toMuiChipColor(getStatusColor(dispute.status))}
                                                label={t(`status.${dispute.status}`)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <ResponseDueCell responseDueAt={dispute.responseDueAt} />
                                        </TableCell>
                                        <TableCell
                                            align="right"
                                            className="dispute-sticky-cell"
                                            sx={stickyRightCellSx}
                                        >
                                            <Button
                                                component={Link}
                                                href={`/${pageLocale}/dashboard/disputes/${dispute.id}`}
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
            </TableContainer>
        </Stack>
    );
}
