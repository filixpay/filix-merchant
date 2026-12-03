"use client";

import { type ChangeEvent } from "react";
import {
  Chip,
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
import { useTranslations } from "next-intl";
import { ApiError, type MoneyTransferView } from "@/lib/api";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import MoneyAmountCell from "@/components/money/MoneyAmountCell";
import MoneyMovementIdCell from "@/components/money/MoneyMovementIdCell";
import listStyles from "@/components/money/MoneyListTable.module.css";
import { toMuiChipColor } from "@/components/disputes/dispute-model";
import { moneyStatusToneToTagColor } from "@/lib/money/activity-display";
import { presentMoneyI18nLabel } from "@/lib/money/money-i18n-label";
import { presentMoneyMovementAmount } from "@/lib/money/money-movement-amount";
import { presentMoneyProductError } from "@/lib/money/product-error-presenter";
import { presentMoneyStatus } from "@/lib/money/status-presenter";

export interface TransferListTableProps {
  items: MoneyTransferView[];
  loading: boolean;
  isRefreshing?: boolean;
  error?: unknown | null;
  onRetry?: () => void;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number, pageSize: number) => void;
  onRowClick?: (transferId: string) => void;
  detailHref?: (transferId: string) => string;
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const data = error.data as { reasonCode?: string } | undefined;
    return presentMoneyProductError({
      reasonCode: data?.reasonCode,
      code: error.code,
      message: error.message,
    });
  }
  return presentMoneyProductError({});
}

function formatTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

export default function TransferListTable({
  items,
  loading,
  isRefreshing = false,
  error = null,
  onRetry,
  total,
  page,
  pageSize,
  onPageChange,
  onRowClick,
  detailHref,
}: TransferListTableProps) {
  const t = useTranslations("MoneyTransfers");
  const tCommon = useTranslations("MoneyCommon");

  const { tableLoading, locale: tableLocale, refreshBanner } = useDashboardTableFeedback({
    loading,
    isRefreshing,
    error,
    rowCount: items.length,
    emptyDescription: t("empty"),
    errorDescription: error ? resolveErrorMessage(error) : undefined,
    onRetry,
  });

  return (
    <>
      {refreshBanner}
      <TableContainer
        component={Paper}
        elevation={0}
        className={onRowClick ? listStyles.table : undefined}
        sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
      >
        <Table size="medium">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 240 }}>{t("columns.id")}</TableCell>
              <TableCell sx={{ width: 180 }}>{t("columns.time")}</TableCell>
              <TableCell align="right">{t("columns.amount")}</TableCell>
              <TableCell>{t("columns.counterparty")}</TableCell>
              <TableCell sx={{ width: 120 }}>{t("columns.status")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tableLoading && items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                  <CircularProgress size={32} />
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                  {tableLocale?.emptyText ?? t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((record) => {
                const presented = presentMoneyStatus(record.status);
                return (
                  <TableRow
                    key={record.transferId}
                    hover
                    className={onRowClick ? "clickable-row" : undefined}
                    onClick={() => onRowClick?.(record.transferId)}
                    sx={onRowClick ? { cursor: "pointer" } : undefined}
                  >
                    <TableCell>
                      <MoneyMovementIdCell
                        value={record.transferId}
                        href={detailHref?.(record.transferId)}
                      />
                    </TableCell>
                    <TableCell>{formatTime(record.occurredAt)}</TableCell>
                    <TableCell align="right">
                      {record.amount == null || !record.assetCode ? (
                        "—"
                      ) : (
                        <MoneyAmountCell
                          presentation={presentMoneyMovementAmount({
                            amount: record.amount,
                            assetCode: record.assetCode,
                            semantic: "transfer",
                          })}
                        />
                      )}
                    </TableCell>
                    <TableCell>{record.counterparty?.ownerId ?? "—"}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={toMuiChipColor(moneyStatusToneToTagColor(presented.tone))}
                        label={presentMoneyI18nLabel(
                          tCommon,
                          tCommon.has,
                          "statuses",
                          presented.code,
                        )}
                      />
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
