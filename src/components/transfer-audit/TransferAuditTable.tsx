"use client";

import React, { useState } from "react";
import {
    Button,
    CircularProgress,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from "@mui/material";
import { useTranslations } from "next-intl";
import { TransferId, TransferView } from "@/lib/api";
import TransferAuditModal from "./TransferAuditModal";
import TransferReviewModal from "./TransferReviewModal";
import TradeNoText from "../TradeNoText";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import {
    formatTransferAmount,
    formatTransferMetaValue,
    formatTransferPartyAccountHint,
} from "./transfer-audit-model";
import styles from "./TransferAuditTable.module.css";

interface TransferAuditTableProps {
    transfers: TransferView[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    onRetry?: () => void;
    onSuccess: () => void;
    currentStatus?: string;
    accessToken: string;
    mode: "AUDIT" | "REVIEW";
}

export default function TransferAuditTable({
    transfers,
    loading,
    isRefreshing = false,
    error = null,
    onRetry,
    onSuccess,
    currentStatus = "PENDING",
    accessToken,
    mode,
}: TransferAuditTableProps) {
    const t = useTranslations(mode === "AUDIT" ? "Transfers" : "Reviews");
    const tCommon = useTranslations("Common");

    const [selectedId, setSelectedId] = useState<TransferId | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [viewOnly, setViewOnly] = useState(false);

    const handleOpenModal = (id: TransferId, isView: boolean) => {
        setSelectedId(id);
        setViewOnly(isView);
        setIsModalOpen(true);
    };

    const { tableLoading, locale, refreshBanner } = useDashboardTableFeedback({
        loading,
        isRefreshing,
        error,
        rowCount: transfers.length,
        emptyDescription: tCommon("no_data"),
        onRetry,
    });

    const stickyRightCellSx = {
        position: "sticky" as const,
        right: 0,
        zIndex: 1,
        backgroundColor: "background.paper",
    };

    const colSpan = mode === "REVIEW" ? 9 : 8;

    return (
        <>
            <Stack spacing={3} sx={{ width: "100%" }}>
                {refreshBanner}
                <TableContainer
                    component={Paper}
                    elevation={0}
                    sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
                >
                    <Table sx={{ minWidth: 1400 }} size="medium">
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ width: 320 }}>
                                    {t("headers.merchant_order_id")}
                                </TableCell>
                                <TableCell>{t("headers.transaction_id")}</TableCell>
                                <TableCell>{t("headers.payer")}</TableCell>
                                <TableCell>{t("headers.payee")}</TableCell>
                                <TableCell align="right">{t("headers.amount")}</TableCell>
                                <TableCell>{t("headers.approval_operator")}</TableCell>
                                {mode === "REVIEW" ? (
                                    <TableCell>{t("headers.review_operator")}</TableCell>
                                ) : null}
                                <TableCell>{t("headers.created_at")}</TableCell>
                                <TableCell
                                    align="right"
                                    sx={{ ...stickyRightCellSx, zIndex: 2, width: 150 }}
                                >
                                    {t("headers.actions")}
                                </TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {tableLoading && transfers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={colSpan} align="center" sx={{ py: 8 }}>
                                        <CircularProgress size={32} />
                                    </TableCell>
                                </TableRow>
                            ) : transfers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={colSpan} align="center" sx={{ py: 6 }}>
                                        {locale?.emptyText ?? tCommon("no_data")}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                transfers.map((r) => (
                                    <TableRow
                                        key={r.id}
                                        hover
                                        sx={{
                                            "&:hover .transfer-audit-sticky-cell": {
                                                backgroundColor: "#f8fafc",
                                            },
                                        }}
                                    >
                                        <TableCell>
                                            <Stack spacing={0.5}>
                                                <TradeNoText value={r.order?.merchantOrderId} />
                                                <Typography
                                                    variant="caption"
                                                    className={styles.secondaryMeta}
                                                >
                                                    {t("headers.transaction_id")}:{" "}
                                                    {formatTransferMetaValue(r.order?.tradeNo)}
                                                </Typography>
                                            </Stack>
                                        </TableCell>
                                        <TableCell>
                                            <Typography
                                                variant="caption"
                                                className={styles.secondaryMeta}
                                            >
                                                {formatTransferMetaValue(r.transactionId)}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Stack spacing={0.25}>
                                                <Typography variant="body2">
                                                    {formatTransferMetaValue(r.payerAccountHolder)}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    className={styles.secondaryMeta}
                                                >
                                                    {formatTransferPartyAccountHint(
                                                        r.payerBankName,
                                                        r.payerAccountNumber,
                                                    )}
                                                </Typography>
                                            </Stack>
                                        </TableCell>
                                        <TableCell>
                                            <Stack spacing={0.25}>
                                                <Typography variant="body2">
                                                    {formatTransferMetaValue(r.payeeAccountHolder)}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    className={styles.secondaryMeta}
                                                >
                                                    {formatTransferPartyAccountHint(
                                                        r.payeeBankName,
                                                        r.payeeAccountNumber,
                                                    )}
                                                </Typography>
                                            </Stack>
                                        </TableCell>
                                        <TableCell align="right">
                                            <Typography
                                                variant="body2"
                                                className={styles.amountValue}
                                            >
                                                {formatTransferAmount({
                                                    amount:
                                                        r.order?.totalAmount?.amount ??
                                                        r.totalAmount,
                                                    currency:
                                                        r.order?.totalAmount?.currency ?? "USD",
                                                    formatted: r.order?.totalAmount?.formatted,
                                                })}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Stack spacing={0}>
                                                <Typography variant="body2">
                                                    {r.auditOperator || "-"}
                                                </Typography>
                                                {r.auditDate && (
                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                        sx={{ fontSize: 11 }}
                                                    >
                                                        {new Date(r.auditDate).toLocaleString()}
                                                    </Typography>
                                                )}
                                            </Stack>
                                        </TableCell>
                                        {mode === "REVIEW" ? (
                                            <TableCell>
                                                <Stack spacing={0}>
                                                    <Typography variant="body2">
                                                        {r.reviewOperator || "-"}
                                                    </Typography>
                                                    {r.reviewDate && (
                                                        <Typography
                                                            variant="caption"
                                                            color="text.secondary"
                                                            sx={{ fontSize: 11 }}
                                                        >
                                                            {new Date(r.reviewDate).toLocaleString()}
                                                        </Typography>
                                                    )}
                                                </Stack>
                                            </TableCell>
                                        ) : null}
                                        <TableCell>
                                            <Typography
                                                variant="caption"
                                                className={styles.secondaryMeta}
                                            >
                                                {new Date(r.createdAt).toLocaleString()}
                                            </Typography>
                                        </TableCell>
                                        <TableCell
                                            align="right"
                                            className="transfer-audit-sticky-cell"
                                            sx={stickyRightCellSx}
                                        >
                                            <Stack
                                                direction="row"
                                                spacing={1}
                                                sx={{ justifyContent: "flex-end" }}
                                            >
                                                <Button
                                                    variant="text"
                                                    size="small"
                                                    onClick={() => handleOpenModal(r.id, true)}
                                                >
                                                    {t("view_btn")}
                                                </Button>
                                                {(currentStatus === "PENDING" ||
                                                    currentStatus === "INITIAL") && (
                                                    <Button
                                                        variant="contained"
                                                        size="small"
                                                        onClick={() => handleOpenModal(r.id, false)}
                                                    >
                                                        {mode === "AUDIT"
                                                            ? t("audit_btn")
                                                            : t("confirm_btn")}
                                                    </Button>
                                                )}
                                            </Stack>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Stack>
            {mode === "AUDIT" ? (
                <TransferAuditModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSuccess={() => {
                        setIsModalOpen(false);
                        onSuccess();
                    }}
                    transferId={selectedId ?? ""}
                    accessToken={accessToken}
                    viewOnly={viewOnly}
                />
            ) : (
                <TransferReviewModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSuccess={() => {
                        setIsModalOpen(false);
                        onSuccess();
                    }}
                    transferId={selectedId ?? ""}
                    accessToken={accessToken}
                    viewOnly={viewOnly}
                />
            )}
        </>
    );
}
