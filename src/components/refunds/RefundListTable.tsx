"use client";

import { type ChangeEvent } from "react";
import {
    CircularProgress,
    IconButton,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    Typography,
} from "@mui/material";
import { Eye } from "lucide-react";
import { useTranslations } from "next-intl";
import type { RefundView } from "@/lib/api";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import AmountCell from "@/components/layout/AmountCell";
import DateTimeCell from "@/components/layout/DateTimeCell";
import StatusBadge, { type StatusBadgeTone } from "@/components/layout/StatusBadge";
import { refundStatusI18nKey } from "./refund-model";

interface RefundListTableProps {
    refunds: RefundView[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    onRetry?: () => void;
    emptyText?: string;
    total?: number;
    page?: number;
    pageSize?: number;
    onPageChange?: (page: number, pageSize: number) => void;
    onViewDetails?: (merchantRefundId: string) => void;
}

export default function RefundListTable({
    refunds,
    loading,
    isRefreshing = false,
    error = null,
    onRetry,
    emptyText,
    total,
    page,
    pageSize,
    onPageChange,
    onViewDetails,
}: RefundListTableProps) {
    const t = useTranslations("Refunds");
    const tCommon = useTranslations("Common");

    const mapStatusToTone = (status: RefundView["status"]): StatusBadgeTone => {
        switch (status) {
            case "COMPLETED":
                return "success";
            case "PENDING":
                return "processing";
            case "FAILED":
            case "REJECTED":
                return "danger";
            case "CANCELED":
            default:
                return "neutral";
        }
    };

    const { tableLoading, locale, refreshBanner } = useDashboardTableFeedback({
        loading,
        isRefreshing,
        error,
        rowCount: refunds.length,
        emptyDescription: emptyText || t("empty"),
        onRetry,
    });

    const currentPage = page ?? 0;
    const currentPageSize = pageSize ?? 20;

    return (
        <Stack spacing={3} sx={{ width: "100%" }}>
            {refreshBanner}
            <TableContainer
                component={Paper}
                elevation={0}
                sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
            >
                <Table sx={{ minWidth: 900 }} size="medium">
                    <TableHead>
                        <TableRow>
                            <TableCell>{t("headers.refund_id")}</TableCell>
                            <TableCell>{t("headers.order_id")}</TableCell>
                            <TableCell align="right" sx={{ width: 140 }}>
                                {t("headers.amount")}
                            </TableCell>
                            <TableCell sx={{ width: 130 }}>{t("headers.status")}</TableCell>
                            <TableCell sx={{ width: 160 }}>{t("headers.created_at")}</TableCell>
                            <TableCell align="right" sx={{ width: 80 }}>
                                {tCommon("actions")}
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {tableLoading && refunds.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                                    <CircularProgress size={32} />
                                </TableCell>
                            </TableRow>
                        ) : refunds.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                                    {locale?.emptyText ?? t("empty")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            refunds.map((refund) => {
                                const key = refundStatusI18nKey(refund.status);
                                const label = key
                                    ? t(`status.${key}` as Parameters<typeof t>[0])
                                    : refund.status;

                                return (
                                    <TableRow
                                        key={refund.refundId || refund.merchantRefundId}
                                        hover
                                    >
                                        <TableCell>
                                            <Stack spacing={0}>
                                                <Typography variant="body2">
                                                    {refund.refundId}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    {refund.merchantRefundId}
                                                </Typography>
                                            </Stack>
                                        </TableCell>
                                        <TableCell>{refund.paymentId || "-"}</TableCell>
                                        <TableCell align="right">
                                            <AmountCell
                                                amount={refund.amount ?? 0}
                                                currency=""
                                                alignRight
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <StatusBadge
                                                label={label}
                                                tone={mapStatusToTone(refund.status)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <DateTimeCell value={refund.createdAt} />
                                        </TableCell>
                                        <TableCell align="right">
                                            <IconButton
                                                size="small"
                                                title={t("details.view")}
                                                aria-label={t("details.view")}
                                                onClick={() =>
                                                    onViewDetails?.(refund.merchantRefundId)
                                                }
                                            >
                                                <Eye size={16} strokeWidth={2} />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
                {onPageChange ? (
                    <TablePagination
                        component="div"
                        count={total ?? 0}
                        page={currentPage}
                        rowsPerPage={currentPageSize}
                        rowsPerPageOptions={[10, 20, 50, 100]}
                        onPageChange={(_: unknown, newPage: number) =>
                            onPageChange(newPage, currentPageSize)
                        }
                        onRowsPerPageChange={(e: ChangeEvent<HTMLInputElement>) =>
                            onPageChange(0, parseInt(e.target.value, 10))
                        }
                        labelDisplayedRows={({ count }) => tCommon("total", { count })}
                    />
                ) : null}
            </TableContainer>
        </Stack>
    );
}
