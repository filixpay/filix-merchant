"use client";

import { useState, type ChangeEvent, type ReactNode } from "react";
import { useSnackbar } from "notistack";
import {
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
} from "@mui/material";
import { Check, ChevronRight, Copy } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import type {
  MerchantTransactionReconStatus,
  TransactionReconItem,
} from "@/lib/transaction-reconciliation/api";
import styles from "./TransactionReconTable.module.css";

export interface TransactionReconTableProps {
  items: TransactionReconItem[];
  loading: boolean;
  isRefreshing?: boolean;
  error?: unknown | null;
  onRetry?: () => void;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number, pageSize: number) => void;
  onOpenDetail?: (reconciliationItemId: string) => void;
  emptyDescription?: ReactNode;
}

function statusBadgeClass(status: MerchantTransactionReconStatus): string {
  switch (status) {
    case "MATCHED":
      return `${styles.badge} ${styles.badgeMatched}`;
    case "MISMATCH":
      return `${styles.badge} ${styles.badgeMismatch}`;
    case "NOT_RECONCILED":
      return `${styles.badge} ${styles.badgeNotReconciled}`;
    default:
      return `${styles.badge} ${styles.badgePending}`;
  }
}

function IdCell({
  value,
  copiedId,
  onCopy,
  ariaLabel,
}: {
  value: string;
  copiedId: string | null;
  onCopy: (value: string) => void;
  ariaLabel: string;
}) {
  return (
    <div className={styles.idRow}>
      <span className={styles.idPrimary} title={value}>
        {value}
      </span>
      <button
        type="button"
        className={styles.copyButton}
        aria-label={ariaLabel}
        onClick={() => onCopy(value)}
      >
        {copiedId === value ? <Check size={12} strokeWidth={2} /> : <Copy size={12} strokeWidth={2} />}
      </button>
    </div>
  );
}

export default function TransactionReconTable({
  items,
  loading,
  isRefreshing = false,
  error = null,
  onRetry,
  total,
  page,
  pageSize,
  onPageChange,
  onOpenDetail,
  emptyDescription,
}: TransactionReconTableProps) {
  const t = useTranslations("TransactionReconciliation");
  const locale = useLocale();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { enqueueSnackbar } = useSnackbar();

  const { tableLoading, locale: tableLocale, refreshBanner } = useDashboardTableFeedback({
    loading,
    isRefreshing,
    error,
    rowCount: items.length,
    emptyDescription: emptyDescription ?? t("empty"),
    errorDescription: error ? t("loadError") : undefined,
    onRetry,
  });

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(value);
      enqueueSnackbar(t("copy_success"), { variant: "success" });
      window.setTimeout(() => setCopiedId((cur) => (cur === value ? null : cur)), 1500);
    } catch {
      enqueueSnackbar(t("copy_failed"), { variant: "error" });
    }
  };

  const formatBizDate = (value: string) => {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  };

  return (
    <>
      {refreshBanner}
      <TableContainer
        component={Paper}
        elevation={0}
        className={styles.table}
        sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
      >
        <Table size="medium">
          <TableHead>
            <TableRow>
              <TableCell>{t("columns.payment")}</TableCell>
              <TableCell>{t("columns.order")}</TableCell>
              <TableCell sx={{ width: 120 }}>{t("columns.reconciliationLevel")}</TableCell>
              <TableCell sx={{ width: 100 }}>{t("columns.channelCode")}</TableCell>
              <TableCell sx={{ width: 140 }}>{t("columns.reconciliationStatus")}</TableCell>
              <TableCell sx={{ width: 120 }}>{t("columns.bizDate")}</TableCell>
              <TableCell align="center" sx={{ width: 72 }}>
                {t("columns.actions")}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tableLoading && items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                  <CircularProgress size={32} />
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                  {tableLocale?.emptyText ?? t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((row) => (
                <TableRow key={row.reconciliationItemId} hover>
                  <TableCell>
                    <IdCell
                      value={row.paymentId}
                      copiedId={copiedId}
                      onCopy={(v) => void handleCopy(v)}
                      ariaLabel={t("copy_payment_id")}
                    />
                  </TableCell>
                  <TableCell>
                    <IdCell
                      value={row.orderId}
                      copiedId={copiedId}
                      onCopy={(v) => void handleCopy(v)}
                      ariaLabel={t("copy_order_id")}
                    />
                  </TableCell>
                  <TableCell>
                    <span className={styles.levelTag}>{t("reconciliationLevelOrder")}</span>
                  </TableCell>
                  <TableCell>{row.channelCode}</TableCell>
                  <TableCell>
                    <span className={statusBadgeClass(row.reconciliationStatus)}>
                      {t(`reconStatus.${row.reconciliationStatus}`)}
                    </span>
                  </TableCell>
                  <TableCell>{formatBizDate(row.bizDate)}</TableCell>
                  <TableCell align="center">
                    {onOpenDetail ? (
                      <button
                        type="button"
                        className={styles.detailButton}
                        aria-label={t("actions.view_detail")}
                        onClick={() => onOpenDetail(row.reconciliationItemId)}
                      >
                        <ChevronRight size={16} strokeWidth={2} />
                      </button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={total}
          page={page}
          rowsPerPage={pageSize}
          rowsPerPageOptions={[10, 20, 50, 100]}
          onPageChange={(_: unknown, newPage: number) => onPageChange(newPage, pageSize)}
          onRowsPerPageChange={(e: ChangeEvent<HTMLInputElement>) =>
            onPageChange(0, parseInt(e.target.value, 10))
          }
        />
      </TableContainer>
    </>
  );
}
