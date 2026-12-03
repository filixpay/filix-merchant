"use client";

import { type ChangeEvent } from "react";
import {
    Alert,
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
    Typography,
} from "@mui/material";
import { useTranslations } from "next-intl";
import type { CreditLineView } from "@/lib/api";
import {
    formatCreditAmount,
    formatPartyDisplayName,
    getCreditStatusColor,
} from "./credit-model";
import { toMuiChipColor } from "@/components/disputes/dispute-model";
import { resolveDashboardTableState } from "@/lib/dashboard/table-state";
import DashboardTableError from "../layout/DashboardTableError";
import DashboardTableEmpty from "../layout/DashboardTableEmpty";

type CreditLineTableVariant = "admin" | "member";

interface CreditLineListTableProps {
    creditLines: CreditLineView[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    emptyText?: string;
    total?: number;
    page?: number;
    pageSize?: number;
    onPageChange?: (page: number, pageSize: number) => void;
    onRetry?: () => void;
    onAdjust?: (line: CreditLineView) => void;
    onViewAdjustments?: (line: CreditLineView) => void;
    onViewTransactions?: (line: CreditLineView) => void;
    variant?: CreditLineTableVariant;
    translationNs?: string;
}

export default function CreditLineListTable({
    creditLines,
    loading,
    isRefreshing = false,
    error = null,
    emptyText,
    total,
    page,
    pageSize,
    onPageChange,
    onRetry,
    onAdjust,
    onViewAdjustments,
    onViewTransactions,
    variant = "admin",
    translationNs = "CreditLimit",
}: CreditLineListTableProps) {
    const t = useTranslations(translationNs);
    const tShared = useTranslations("CreditLimit");
    const tCommon = useTranslations("Common");

    const renderPaymentTerm = (type: string, days: string) => {
        if (type === "NET_DAYS") {
            return tShared("payment_terms.net_days", { days: days || "30" });
        }
        return tShared("payment_terms.immediate");
    };

    const hasRowActions = Boolean(onAdjust || onViewAdjustments || onViewTransactions);

    const tableState = resolveDashboardTableState({
        loading,
        error: error ?? null,
        rowCount: creditLines.length,
    });

    const isLoading = loading || isRefreshing;
    const isAdmin = variant === "admin";
    const colSpan =
        6 + (isAdmin ? 2 : 0) + (hasRowActions ? 1 : 0);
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
                <Table sx={{ minWidth: 1100 }} size="medium">
                    <TableHead>
                        <TableRow>
                            {isAdmin ? <TableCell>{t("headers.source")}</TableCell> : null}
                            <TableCell>{t("headers.creditor")}</TableCell>
                            {isAdmin ? <TableCell>{t("headers.debitor")}</TableCell> : null}
                            <TableCell align="right">{t("headers.credit_limit")}</TableCell>
                            <TableCell align="right">{t("headers.used_amount")}</TableCell>
                            <TableCell align="right">{t("headers.available_amount")}</TableCell>
                            <TableCell>{t("headers.payment_term")}</TableCell>
                            <TableCell>{t("headers.status")}</TableCell>
                            {hasRowActions ? (
                                <TableCell align="right" sx={{ width: onAdjust ? 240 : 180 }}>
                                    {tCommon("actions")}
                                </TableCell>
                            ) : null}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {isLoading && creditLines.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={colSpan} align="center" sx={{ py: 8 }}>
                                    <CircularProgress size={32} />
                                </TableCell>
                            </TableRow>
                        ) : creditLines.length === 0 ? (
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
                            creditLines.map((line) => (
                                <TableRow key={line.id} hover>
                                    {isAdmin ? (
                                        <TableCell>
                                            <Typography variant="body2">
                                                {line.creditLineSource === "MERCHANT"
                                                    ? tShared("sources.merchant")
                                                    : tShared("sources.bank")}
                                            </Typography>
                                        </TableCell>
                                    ) : null}
                                    <TableCell>
                                        <Stack spacing={0}>
                                            <Typography variant="body2">
                                                {formatPartyDisplayName(line.creditor) ||
                                                    tCommon("unknown")}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {line.creditor?.code || "-"}
                                            </Typography>
                                        </Stack>
                                    </TableCell>
                                    {isAdmin ? (
                                        <TableCell>
                                            <Stack spacing={0}>
                                                <Typography variant="body2">
                                                    {formatPartyDisplayName(line.debitor) ||
                                                        tCommon("unknown")}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    {line.debitor?.code || "-"}
                                                </Typography>
                                            </Stack>
                                        </TableCell>
                                    ) : null}
                                    <TableCell align="right">
                                        <Typography variant="body2">
                                            {formatCreditAmount(line.creditLimit)}
                                        </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                        <Typography variant="body2" sx={{ color: "#ef4444" }}>
                                            {formatCreditAmount(line.usedAmount)}
                                        </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                        <Typography variant="body2" sx={{ color: "#10b981" }}>
                                            {formatCreditAmount(line.availableAmount)}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>
                                        {renderPaymentTerm(
                                            line.paymentTermType,
                                            line.paymentTermDays,
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            size="small"
                                            color={toMuiChipColor(
                                                getCreditStatusColor(line.activeStatus),
                                            )}
                                            label={
                                                line.activeStatus === "ACTIVE"
                                                    ? tShared("status.active")
                                                    : tShared("status.inactive")
                                            }
                                        />
                                    </TableCell>
                                    {hasRowActions ? (
                                        <TableCell align="right">
                                            <Stack
                                                direction="row"
                                                spacing={0.5}
                                                sx={{
                                                    justifyContent: "flex-end",
                                                    alignItems: "center",
                                                }}
                                            >
                                                {onAdjust ? (
                                                    <Button
                                                        variant="text"
                                                        size="small"
                                                        sx={{ minWidth: 0, px: 0.5 }}
                                                        onClick={() => onAdjust(line)}
                                                    >
                                                        {tShared("adjust")}
                                                    </Button>
                                                ) : null}
                                                {onViewAdjustments ? (
                                                    <Button
                                                        variant="text"
                                                        size="small"
                                                        sx={{ minWidth: 0, px: 0.5 }}
                                                        onClick={() => onViewAdjustments(line)}
                                                    >
                                                        {t("view_adjustments")}
                                                    </Button>
                                                ) : null}
                                                {onViewTransactions ? (
                                                    <Button
                                                        variant="text"
                                                        size="small"
                                                        sx={{ minWidth: 0, px: 0.5 }}
                                                        onClick={() => onViewTransactions(line)}
                                                    >
                                                        {t("view_transactions")}
                                                    </Button>
                                                ) : null}
                                            </Stack>
                                        </TableCell>
                                    ) : null}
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
