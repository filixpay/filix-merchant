"use client";

import { type ChangeEvent } from "react";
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
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import MoneyAmountCell from "@/components/money/MoneyAmountCell";
import MoneyMovementIdCell from "@/components/money/MoneyMovementIdCell";
import listStyles from "@/components/money/MoneyListTable.module.css";
import { ApiError, type MoneyActivityItem } from "@/lib/api";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import { presentMoneyActivityItem } from "@/lib/money/activity-display";
import { resolveActivityDetailPath } from "@/lib/money/activity-detail-path";
import { presentMoneyI18nLabel } from "@/lib/money/money-i18n-label";
import {
  presentMoneyMovementAmount,
  resolveActivityAmountSemantic,
} from "@/lib/money/money-movement-amount";
import { presentMoneyProductError } from "@/lib/money/product-error-presenter";
import DateTimeCell from "@/components/layout/DateTimeCell";
import StatusBadge, { type StatusBadgeTone } from "@/components/layout/StatusBadge";

export interface MoneyActivityTableProps {
  items: MoneyActivityItem[];
  loading: boolean;
  isRefreshing?: boolean;
  error?: unknown | null;
  onRetry?: () => void;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number, pageSize: number) => void;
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
}export default function MoneyActivityTable({
  items,
  loading,
  isRefreshing = false,
  error = null,
  onRetry,
  total,
  page,
  pageSize,
  onPageChange,
}: MoneyActivityTableProps) {
  const t = useTranslations("MoneyActivity");
  const tCommon = useTranslations("MoneyCommon");
  const locale = useLocale();
  const router = useRouter();

  const { tableLoading, locale: tableLocale, refreshBanner } = useDashboardTableFeedback({
    loading,
    isRefreshing,
    error,
    rowCount: items.length,
    emptyDescription: t("empty"),
    errorDescription: error ? resolveErrorMessage(error) : undefined,
    onRetry,
  });

  const rows = items.map((item) => {
    const display = presentMoneyActivityItem(item);
    const detailHref = resolveActivityDetailPath(locale, display.sourceType, display.sourceId);
    return {
      key: `${item.sourceType}-${item.sourceId}-${item.occurredAt}`,
      ...display,
      detailHref,
    };
  });

  return (
    <>
      {refreshBanner}
      <TableContainer
        component={Paper}
        elevation={0}
        className={listStyles.table}
        sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
      >
        <Table sx={{ minWidth: 960 }} size="medium">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 240 }}>{t("columns.reference")}</TableCell>
              <TableCell sx={{ width: 180 }}>{t("columns.time")}</TableCell>
              <TableCell align="right">{t("columns.amount")}</TableCell>
              <TableCell>{t("columns.source")}</TableCell>
              <TableCell>{t("columns.movement")}</TableCell>
              <TableCell sx={{ width: 120 }}>{t("columns.status")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tableLoading && rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                  <CircularProgress size={32} />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  {tableLocale?.emptyText ?? t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => {
                const semantic = resolveActivityAmountSemantic({
                  movementType: row.movementType,
                  sourceType: row.sourceType,
                });
                let tone: StatusBadgeTone = "neutral";
                if (row.statusTone === "success") tone = "success";
                if (row.statusTone === "warning") tone = "warning";
                if (row.statusTone === "danger") tone = "danger";

                return (
                  <TableRow
                    key={row.key}
                    hover
                    className={row.detailHref ? "clickable-row" : undefined}
                    onClick={() => {
                      if (row.detailHref) {
                        router.push(row.detailHref);
                      }
                    }}
                    sx={row.detailHref ? { cursor: "pointer" } : undefined}
                  >
                    <TableCell>
                      <MoneyMovementIdCell value={row.sourceId} href={row.detailHref} />
                    </TableCell>
                    <TableCell>
                      <DateTimeCell value={row.occurredAt} />
                    </TableCell>
                    <TableCell align="right">
                      <MoneyAmountCell
                        presentation={presentMoneyMovementAmount({
                          amount: row.amount,
                          assetCode: row.assetCode,
                          semantic,
                        })}
                      />
                    </TableCell>
                    <TableCell>
                      {presentMoneyI18nLabel(tCommon, tCommon.has, "sources", row.sourceType)}
                    </TableCell>
                    <TableCell>
                      {row.movementType
                        ? presentMoneyI18nLabel(
                            tCommon,
                            tCommon.has,
                            "movementTypes",
                            row.movementType,
                          )
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        label={presentMoneyI18nLabel(
                          tCommon,
                          tCommon.has,
                          "statuses",
                          row.statusCode,
                        )}
                        tone={tone}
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
            rowsPerPageOptions={[10, 20, 50, 100]}
            onPageChange={(_: unknown, newPage: number) => onPageChange(newPage, pageSize)}
            onRowsPerPageChange={(e: ChangeEvent<HTMLInputElement>) =>
              onPageChange(0, parseInt(e.target.value, 10))
            }
            labelDisplayedRows={({ count }) => tCommon("total", { count })}
          />
        ) : null}
      </TableContainer>
    </>
  );
}
