"use client";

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
import { ApiError, type MoneyInView } from "@/lib/api";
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

export interface MoneyInListTableProps {
  items: MoneyInView[];
  loading: boolean;
  isRefreshing?: boolean;
  error?: unknown | null;
  onRetry?: () => void;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number, pageSize: number) => void;
  onRowClick?: (moneyInId: string) => void;
  /** Detail href for ID link (same destination as row click). */
  detailHref?: (moneyInId: string) => string;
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

export default function MoneyInListTable({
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
}: MoneyInListTableProps) {
  const t = useTranslations("MoneyIn");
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
        <Table sx={{ minWidth: 800 }} size="medium">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 240 }}>{t("columns.id")}</TableCell>
              <TableCell sx={{ width: 180 }}>{t("columns.time")}</TableCell>
              <TableCell align="right">{t("columns.amount")}</TableCell>
              <TableCell sx={{ width: 120 }}>{t("columns.status")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tableLoading && items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 8 }}>
                  <CircularProgress size={32} />
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
                  {tableLocale?.emptyText ?? t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((row) => {
                const presented = presentMoneyStatus(row.status);
                return (
                  <TableRow
                    key={row.moneyInId}
                    hover
                    className={onRowClick ? "clickable-row" : undefined}
                    onClick={() => onRowClick?.(row.moneyInId)}
                    sx={onRowClick ? { cursor: "pointer" } : undefined}
                  >
                    <TableCell>
                      <MoneyMovementIdCell
                        value={row.moneyInId}
                        href={detailHref?.(row.moneyInId)}
                      />
                    </TableCell>
                    <TableCell>{formatTime(row.occurredAt)}</TableCell>
                    <TableCell align="right">
                      {row.amount == null || !row.assetCode ? (
                        "—"
                      ) : (
                        <MoneyAmountCell
                          presentation={presentMoneyMovementAmount({
                            amount: row.amount,
                            assetCode: row.assetCode,
                            semantic: "inflow",
                          })}
                        />
                      )}
                    </TableCell>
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
        {total > 0 ? (
          <TablePagination
            component="div"
            count={total}
            page={page}
            rowsPerPage={pageSize}
            rowsPerPageOptions={[]}
            onPageChange={(_: unknown, newPage: number) => onPageChange(newPage, pageSize)}
          />
        ) : null}
      </TableContainer>
    </>
  );
}
