"use client";

import { type ChangeEvent } from "react";
import {
    Alert,
    Button,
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
    Typography,
} from "@mui/material";
import { useTranslations } from "next-intl";
import type { CreditLineAdjustmentView } from "@/lib/api";
import {
    formatCreditAmount,
    formatCreditDateTime,
    formatPartyDisplayName,
    getAdjustmentAmountColor,
} from "./credit-model";
import { resolveDashboardTableState } from "@/lib/dashboard/table-state";
import DashboardTableError from "../layout/DashboardTableError";
import DashboardTableEmpty from "../layout/DashboardTableEmpty";

type AdjustmentTableVariant = "admin" | "member";

interface CreditLineAdjustmentTableProps {
    adjustments: CreditLineAdjustmentView[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    emptyText?: string;
    total?: number;
    page?: number;
    pageSize?: number;
    onPageChange?: (page: number, pageSize: number) => void;
    onRetry?: () => void;
    variant?: AdjustmentTableVariant;
    translationNs?: string;
}

export default function CreditLineAdjustmentTable({
    adjustments,
    loading,
    isRefreshing = false,
    error = null,
    emptyText,
    total,
    page,
    pageSize,
    onPageChange,
    onRetry,
    variant = "admin",
    translationNs = "CreditAdjustment",
}: CreditLineAdjustmentTableProps) {
    const t = useTranslations(translationNs);
    const tCommon = useTranslations("Common");

    const tableState = resolveDashboardTableState({
        loading,
        error: error ?? null,
        rowCount: adjustments.length,
    });

    const isLoading = loading || isRefreshing;
    const isAdmin = variant === "admin";
    const colSpan = isAdmin ? 6 : 5;
    const currentPage = page ?? 0;
    const currentPageSize = pageSize ?? 20;

    return (
        <Stack spacing={3} sx={{ width: "100%" }}>
            {tableState === "refresh-error" ? (
                <Alert
                    severity="warning"
                    action={
                        onRetry ? (
                            <Button size="small" color="inherit" onClick={onRetry}>
                                {tCommon("refresh")}
                            </Button>
                        ) : undefined
                    }
                >
                    {tCommon("error")}
                </Alert>
            ) : null}

            <TableContainer
                component={Paper}
                elevation={0}
                sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
            >
                <Table sx={{ minWidth: 900 }} size="medium">
                    <TableHead>
                        <TableRow>
                            <TableCell>{t("headers.operator")}</TableCell>
                            {isAdmin ? <TableCell>{t("headers.debitor")}</TableCell> : null}
                            <TableCell align="right">{t("headers.old_limit")}</TableCell>
                            <TableCell align="right">{t("headers.new_limit")}</TableCell>
                            <TableCell align="right">{t("headers.amount")}</TableCell>
                            <TableCell sx={{ width: 180 }}>{t("headers.created_at")}</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {isLoading && adjustments.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={colSpan} align="center" sx={{ py: 8 }}>
                                    <CircularProgress size={32} />
                                </TableCell>
                            </TableRow>
                        ) : adjustments.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={colSpan} align="center" sx={{ py: 6 }}>
                                    {tableState === "error" ? (
                                        <DashboardTableError
                                            description={emptyText || tCommon("error")}
                                            onRetry={onRetry}
                                        />
                                    ) : (
                                        <DashboardTableEmpty description={emptyText || t("empty")} />
                                    )}
                                </TableCell>
                            </TableRow>
                        ) : (
                            adjustments.map((item) => (
                                <TableRow key={item.id} hover>
                                    <TableCell>
                                        <Typography variant="body2">
                                            {item.operator || tCommon("system")}
                                        </Typography>
                                    </TableCell>
                                    {isAdmin ? (
                                        <TableCell>
                                            <Stack spacing={0}>
                                                <Typography variant="body2">
                                                    {formatPartyDisplayName(
                                                        item.creditLine?.debitor,
                                                    ) || tCommon("unknown")}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    {item.creditLine?.debitor?.code || "-"}
                                                </Typography>
                                            </Stack>
                                        </TableCell>
                                    ) : null}
                                    <TableCell align="right">
                                        {formatCreditAmount(item.oldLimit)}
                                    </TableCell>
                                    <TableCell align="right">
                                        <Typography variant="body2">
                                            {formatCreditAmount(item.newLimit)}
                                        </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                        <Typography
                                            variant="body2"
                                            sx={{ color: getAdjustmentAmountColor(item.amount) }}
                                        >
                                            {item.amount > 0
                                                ? `+${formatCreditAmount(item.amount)}`
                                                : formatCreditAmount(item.amount)}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>{formatCreditDateTime(item.createdAt)}</TableCell>
                                </TableRow>
                            ))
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
                    />
                ) : null}
            </TableContainer>
        </Stack>
    );
}
