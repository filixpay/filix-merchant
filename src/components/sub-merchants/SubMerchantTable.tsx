"use client";

import { useState } from "react";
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
import { Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { SubMerchantView } from "@/lib/api";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import DateTimeCell from "@/components/layout/DateTimeCell";
import StatusBadge, { type StatusBadgeTone } from "@/components/layout/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface SubMerchantTableProps {
    subMerchants: SubMerchantView[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    onRetry?: () => void;
    emptyText?: string;
    total?: number;
    page?: number;
    pageSize?: number;
    onPageChange?: (page: number) => void;
    onEdit?: (merchant: SubMerchantView) => void;
    onDelete?: (id: number) => void;
}

export default function SubMerchantTable({
    subMerchants,
    loading,
    isRefreshing = false,
    error = null,
    onRetry,
    emptyText,
    total,
    page,
    pageSize,
    onPageChange,
    onEdit,
    onDelete,
}: SubMerchantTableProps) {
    const t = useTranslations("SubMerchants");
    const tCommon = useTranslations("Common");
    const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

    const mapStatusToTone = (status: string): StatusBadgeTone => {
        const s = (status || "").toUpperCase();
        if (s === "ACTIVE") return "success";
        if (s === "INACTIVE" || s === "FROZEN") return "danger";
        if (s === "PENDING") return "warning";
        return "neutral";
    };

    const { tableLoading, locale, refreshBanner } = useDashboardTableFeedback({
        loading,
        isRefreshing,
        error,
        rowCount: subMerchants.length,
        emptyDescription: emptyText || t("empty"),
        onRetry,
    });

    return (
        <>
            <Stack spacing={3} sx={{ width: "100%" }}>
                {refreshBanner}
                <TableContainer
                    component={Paper}
                    elevation={0}
                    sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
                >
                    <Table sx={{ minWidth: 800 }} size="medium">
                        <TableHead>
                            <TableRow>
                                <TableCell>{t("headers.name")}</TableCell>
                                <TableCell>{t("headers.alias")}</TableCell>
                                <TableCell>{t("headers.status")}</TableCell>
                                <TableCell sx={{ width: 160 }}>{t("headers.created_at")}</TableCell>
                                <TableCell align="right" sx={{ width: 100 }}>
                                    {tCommon("actions")}
                                </TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {tableLoading && subMerchants.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                                        <CircularProgress size={32} />
                                    </TableCell>
                                </TableRow>
                            ) : subMerchants.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                                        {locale?.emptyText ?? t("empty")}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                subMerchants.map((record) => (
                                    <TableRow key={record.id} hover>
                                        <TableCell>
                                            <Typography variant="body2">{record.name}</Typography>
                                        </TableCell>
                                        <TableCell>{record.alias}</TableCell>
                                        <TableCell>
                                            <StatusBadge
                                                label={record.status}
                                                tone={mapStatusToTone(record.status)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <DateTimeCell value={record.createdAt} />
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
                            count={total ?? 0}
                            page={page ?? 0}
                            rowsPerPage={pageSize ?? 20}
                            rowsPerPageOptions={[]}
                            onPageChange={(_: unknown, newPage: number) => onPageChange(newPage)}
                            labelDisplayedRows={({ count }) => tCommon("total", { count })}
                        />
                    ) : null}
                </TableContainer>
            </Stack>

            <ConfirmDialog
                open={deleteTargetId !== null}
                title={t("confirm_delete")}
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
