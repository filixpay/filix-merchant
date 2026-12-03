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
import type { CreditTransactionView } from "@/lib/api";
import {
    formatCreditAmount,
    formatCreditDateTime,
    formatPartyDisplayName,
    getTransactionTypeColor,
} from "./credit-model";
import { toMuiChipColor } from "@/components/disputes/dispute-model";
import TradeNoText from "../TradeNoText";
import { resolveDashboardTableState } from "@/lib/dashboard/table-state";
import DashboardTableError from "../layout/DashboardTableError";
import DashboardTableEmpty from "../layout/DashboardTableEmpty";

type TransactionTableVariant = "admin" | "member";

interface CreditTransactionTableProps {
    transactions: CreditTransactionView[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    emptyText?: string;
    total?: number;
    page?: number;
    pageSize?: number;
    onPageChange?: (page: number, pageSize: number) => void;
    onRetry?: () => void;
    variant?: TransactionTableVariant;
    translationNs?: string;
}

export default function CreditTransactionTable({
    transactions,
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
    translationNs = "CreditTransaction",
}: CreditTransactionTableProps) {
    const t = useTranslations(translationNs);
    const tTypes = useTranslations("CreditTransaction");
    const tCommon = useTranslations("Common");

    const tableState = resolveDashboardTableState({
        loading,
        error: error ?? null,
        rowCount: transactions.length,
    });

    const isLoading = loading || isRefreshing;
    const isAdmin = variant === "admin";
    const colSpan = isAdmin ? 7 : 6;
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
                <Table sx={{ minWidth: 1000 }} size="medium">
                    <TableHead>
                        <TableRow>
                            <TableCell>{t("headers.business_id")}</TableCell>
                            {isAdmin ? <TableCell>{t("headers.customer")}</TableCell> : null}
                            <TableCell>{t("headers.type")}</TableCell>
                            <TableCell align="right">{t("headers.amount")}</TableCell>
                            <TableCell align="right">{t("headers.balance_before")}</TableCell>
                            <TableCell align="right">{t("headers.balance_after")}</TableCell>
                            <TableCell sx={{ width: 180 }}>{t("headers.created_at")}</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {isLoading && transactions.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={colSpan} align="center" sx={{ py: 8 }}>
                                    <CircularProgress size={32} />
                                </TableCell>
                            </TableRow>
                        ) : transactions.length === 0 ? (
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
                            transactions.map((item) => (
                                <TableRow key={item.id} hover>
                                    <TableCell>
                                        <TradeNoText value={item.businessId} ellipsis />
                                    </TableCell>
                                    {isAdmin ? (
                                        <TableCell>
                                            <Stack spacing={0}>
                                                <Typography variant="body2">
                                                    {formatPartyDisplayName(
                                                        item.creditLine?.debitor,
                                                    ) ||
                                                        item.debitorId ||
                                                        tCommon("unknown")}
                                                </Typography>
                                                {item.creditLine?.debitor?.code && (
                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                    >
                                                        {item.creditLine.debitor.code}
                                                    </Typography>
                                                )}
                                            </Stack>
                                        </TableCell>
                                    ) : null}
                                    <TableCell>
                                        <Chip
                                            size="small"
                                            color={toMuiChipColor(
                                                getTransactionTypeColor(item.creditTransactionType),
                                            )}
                                            label={tTypes(`types.${item.creditTransactionType}`)}
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        <Typography variant="body2">
                                            {formatCreditAmount(item.amount)}
                                        </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                        {formatCreditAmount(item.usedAmountBefore)}
                                    </TableCell>
                                    <TableCell align="right">
                                        <Typography variant="body2">
                                            {formatCreditAmount(item.usedAmountAfter)}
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
