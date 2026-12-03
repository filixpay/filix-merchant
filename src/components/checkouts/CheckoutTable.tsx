"use client";

import { useState, type ChangeEvent } from "react";
import {
    Alert,
    Box,
    Button,
    Chip,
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
import { Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CheckoutView } from "@/lib/api";
import { resolveCheckoutTitle } from "./checkout-model";
import TradeNoText from "../TradeNoText";
import { resolveDashboardTableState } from "@/lib/dashboard/table-state";
import DashboardTableError from "../layout/DashboardTableError";
import DashboardTableEmpty from "../layout/DashboardTableEmpty";
import StatusBadge, { type StatusBadgeTone } from "@/components/layout/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface CheckoutTableProps {
    checkouts: CheckoutView[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    locale: string;
    emptyText?: string;
    total?: number;
    page?: number;
    pageSize?: number;
    onPageChange?: (page: number, pageSize: number) => void;
    onRetry?: () => void;
    onEdit?: (checkout: CheckoutView) => void;
    onDelete?: (id: number) => void;
    onToggleStatus?: (checkout: CheckoutView) => void;
}

export default function CheckoutTable({
    checkouts,
    loading,
    isRefreshing = false,
    error = null,
    locale,
    emptyText,
    total = 0,
    page = 0,
    pageSize = 20,
    onPageChange,
    onRetry,
    onEdit,
    onDelete,
    onToggleStatus,
}: CheckoutTableProps) {
    const t = useTranslations("Checkouts");
    const tCommon = useTranslations("Common");
    const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

    const mapStatusToTone = (status: string): StatusBadgeTone => {
        const s = (status || "").toUpperCase();
        if (s === "ACTIVE") return "success";
        if (s === "INACTIVE") return "neutral";
        return "neutral";
    };

    const tableState = resolveDashboardTableState({
        loading,
        error: error ?? null,
        rowCount: checkouts.length,
    });

    const isLoading = loading || isRefreshing;

    return (
        <>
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
                    <Table sx={{ minWidth: 800 }} size="medium">
                        <TableHead>
                            <TableRow>
                                <TableCell>{t("headers.name")}</TableCell>
                                <TableCell>{t("headers.code")}</TableCell>
                                <TableCell>Configs</TableCell>
                                <TableCell>{t("headers.status")}</TableCell>
                                <TableCell align="right" sx={{ width: 100 }}>
                                    {tCommon("actions")}
                                </TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {isLoading && checkouts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                                        <CircularProgress size={32} />
                                    </TableCell>
                                </TableRow>
                            ) : checkouts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                                        {tableState === "error" ? (
                                            <DashboardTableError
                                                description={emptyText || tCommon("error")}
                                                onRetry={onRetry}
                                            />
                                        ) : (
                                            <DashboardTableEmpty
                                                description={emptyText || t("empty")}
                                            />
                                        )}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                checkouts.map((record) => (
                                    <TableRow key={record.id} hover>
                                        <TableCell>
                                            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                                                {record.color && (
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            width: 12,
                                                            height: 12,
                                                            borderRadius: "50%",
                                                            backgroundColor: record.color,
                                                            display: "inline-block",
                                                            flexShrink: 0,
                                                        }}
                                                    />
                                                )}
                                                <Typography variant="body2">
                                                    {resolveCheckoutTitle(record, locale)}
                                                </Typography>
                                            </Stack>
                                        </TableCell>
                                        <TableCell>
                                            <TradeNoText value={record.checkoutCode} ellipsis />
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                size="small"
                                                label={`${record.configs?.length || 0} items`}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Box
                                                onClick={() => onToggleStatus?.(record)}
                                                sx={{ cursor: "pointer", display: "inline-block" }}
                                            >
                                                <StatusBadge
                                                    label={record.checkoutStatus}
                                                    tone={mapStatusToTone(record.checkoutStatus)}
                                                />
                                            </Box>
                                        </TableCell>
                                        <TableCell align="right">
                                            <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
                                                <IconButton
                                                    size="small"
                                                    aria-label={tCommon("edit")}
                                                    onClick={() => onEdit?.(record)}
                                                >
                                                    <Pencil size={15} strokeWidth={2} />
                                                </IconButton>
                                                <IconButton
                                                    size="small"
                                                    color="error"
                                                    aria-label={tCommon("delete")}
                                                    onClick={() => setDeleteTargetId(record.id)}
                                                >
                                                    <Trash2 size={15} strokeWidth={2} />
                                                </IconButton>
                                            </Stack>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                    {onPageChange ? (
                        <TablePagination
                            component="div"
                            count={total}
                            page={page}
                            rowsPerPage={pageSize}
                            rowsPerPageOptions={[10, 20, 50, 100]}
                            onPageChange={(_: unknown, newPage: number) =>
                                onPageChange(newPage, pageSize)
                            }
                            onRowsPerPageChange={(e: ChangeEvent<HTMLInputElement>) =>
                                onPageChange(0, parseInt(e.target.value, 10))
                            }
                            labelDisplayedRows={({ count }) => tCommon("total", { count })}
                        />
                    ) : null}
                </TableContainer>
            </Stack>

            <ConfirmDialog
                open={deleteTargetId !== null}
                title={t("delete_confirm")}
                content=""
                confirmText={tCommon("submit")}
                cancelText={tCommon("cancel")}
                confirmColor="error"
                onClose={() => setDeleteTargetId(null)}
                onConfirm={() => {
                    if (deleteTargetId !== null) {
                        onDelete?.(deleteTargetId);
                    }
                    setDeleteTargetId(null);
                }}
            />
        </>
    );
}
