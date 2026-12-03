"use client";

import { type ChangeEvent } from "react";
import {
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
import type { ClientView } from "@/lib/api";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import DateTimeCell from "@/components/layout/DateTimeCell";
import StatusBadge, { type StatusBadgeTone } from "@/components/layout/StatusBadge";

interface CustomerTableProps {
    customers: ClientView[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    onRetry?: () => void;
    emptyText?: string;
    total?: number;
    page?: number;
    pageSize?: number;
    onPageChange?: (page: number, pageSize: number) => void;
}

export default function CustomerTable({
    customers,
    loading,
    isRefreshing = false,
    error = null,
    onRetry,
    emptyText,
    total,
    page,
    pageSize,
    onPageChange,
}: CustomerTableProps) {
    const t = useTranslations("Customers");
    const tCommon = useTranslations("Common");

    const mapStatusToTone = (status: string): StatusBadgeTone => {
        const s = (status || "").toUpperCase();
        if (s === "ACTIVE" || s === "VERIFIED") return "success";
        if (s === "INACTIVE" || s === "SUSPENDED") return "danger";
        if (s === "PENDING") return "warning";
        return "neutral";
    };

    const { tableLoading, locale, refreshBanner } = useDashboardTableFeedback({
        loading,
        isRefreshing,
        error,
        rowCount: customers.length,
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
                            <TableCell>{t("headers.code")}</TableCell>
                            <TableCell>{t("headers.name")}</TableCell>
                            <TableCell>{t("headers.email")}</TableCell>
                            <TableCell>{t("headers.mobile")}</TableCell>
                            <TableCell>{t("headers.status")}</TableCell>
                            <TableCell sx={{ width: 160 }}>{t("headers.created_at")}</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {tableLoading && customers.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                                    <CircularProgress size={32} />
                                </TableCell>
                            </TableRow>
                        ) : customers.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                                    {locale?.emptyText ?? t("empty")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            customers.map((customer) => (
                                <TableRow key={customer.id} hover>
                                    <TableCell>
                                        <Typography
                                            variant="body2"
                                            sx={{ fontFamily: "var(--font-mono)" }}
                                        >
                                            {customer.code}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2">{customer.name}</Typography>
                                    </TableCell>
                                    <TableCell>{customer.email}</TableCell>
                                    <TableCell>{customer.mobile}</TableCell>
                                    <TableCell>
                                        <StatusBadge
                                            label={customer.customerStatus}
                                            tone={mapStatusToTone(customer.customerStatus)}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <DateTimeCell value={customer.createdAt} />
                                    </TableCell>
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
                        labelDisplayedRows={({ count }) => tCommon("total", { count })}
                    />
                ) : null}
            </TableContainer>
        </Stack>
    );
}
