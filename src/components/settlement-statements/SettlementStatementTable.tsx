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
  Tooltip,
} from "@mui/material";
import { AlertCircle, CheckCircle2, ChevronRight, Clock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import { formatWalletAmountDisplay } from "@/lib/money/asset-display";
import MoneyAssetLabel from "@/components/money/MoneyAssetLabel";
import type {
  CoverageState,
  PeriodState,
  SettlementStatementSummary,
} from "@/lib/settlement-statements/api";
import styles from "./SettlementStatementTable.module.css";

export interface SettlementStatementTableProps {
  items: SettlementStatementSummary[];
  loading: boolean;
  isRefreshing?: boolean;
  error?: unknown | null;
  onRetry?: () => void;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number, pageSize: number) => void;
  onOpenDetail?: (statementKey: string) => void;
}

function isNonZeroAmount(value: string | number): boolean {
  const n = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isFinite(n) && n !== 0;
}

function AmountCell({
  value,
  assetCode,
  locale,
  primary = false,
}: {
  value: string | number;
  assetCode: string;
  locale: string;
  primary?: boolean;
}) {
  const raw = typeof value === "number" ? String(value) : value;
  const { symbol, amount } = formatWalletAmountDisplay(raw, assetCode, locale);
  const nonZero = isNonZeroAmount(raw);
  const className = [
    styles.amountCell,
    primary ? styles.amountPrimary : "",
    primary && nonZero ? styles.amountEmphasis : "",
    !nonZero ? styles.amountMuted : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={`financial-amount ${className}`}>
      {symbol ? <span className={styles.amountSymbol}>{symbol}</span> : null}
      {amount}
    </span>
  );
}

function PeriodStateBadge({ state }: { state: PeriodState }) {
  const t = useTranslations("SettlementStatements");
  if (state === "OPEN") {
    return (
      <Tooltip title={t("openHint")}>
        <span className={styles.periodOpen}>
          <Clock size={12} strokeWidth={2} />
          {t("periodState.OPEN")}
        </span>
      </Tooltip>
    );
  }
  return <span className={styles.periodClosed}>{t("periodState.CLOSED")}</span>;
}

function CoverageBadge({ state }: { state: CoverageState }) {
  const t = useTranslations("SettlementStatements");
  if (state === "OK") {
    return (
      <span className={styles.coverageOk}>
        <CheckCircle2 size={13} strokeWidth={2} />
        {t("coverageState.OK")}
      </span>
    );
  }
  if (state === "PARTIAL_COVERAGE") {
    return (
      <span className={styles.coverageWarn}>
        <AlertCircle size={13} strokeWidth={2} />
        {t("coverageState.PARTIAL_COVERAGE")}
      </span>
    );
  }
  return (
    <span className={styles.coverageError}>
      <AlertCircle size={13} strokeWidth={2} />
      {t("coverageState.INCONSISTENT")}
    </span>
  );
}

export default function SettlementStatementTable({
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
}: SettlementStatementTableProps) {
  const t = useTranslations("SettlementStatements");
  const locale = useLocale();

  const { tableLoading, locale: tableLocale, refreshBanner } = useDashboardTableFeedback({
    loading,
    isRefreshing,
    error,
    rowCount: items.length,
    emptyDescription: t("empty"),
    errorDescription: error ? t("loadError") : undefined,
    onRetry,
  });

  const stickyRightCellSx = {
    position: "sticky" as const,
    right: 0,
    zIndex: 1,
    backgroundColor: "background.paper",
  };

  return (
    <>
      {refreshBanner}
      <div className={styles.tableWrap}>
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
        >
          <Table sx={{ minWidth: 1080 }} size="medium">
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 160 }}>{t("columns.periodKey")}</TableCell>
                <TableCell sx={{ width: 120 }}>{t("columns.asset")}</TableCell>
                <TableCell sx={{ width: 120 }}>{t("columns.periodState")}</TableCell>
                <TableCell align="right" sx={{ width: 160 }}>
                  {t("columns.settlementNet")}
                </TableCell>
                <TableCell align="right" sx={{ width: 140 }}>
                  {t("columns.released")}
                </TableCell>
                <TableCell align="right" sx={{ width: 140 }}>
                  {t("columns.payout")}
                </TableCell>
                <TableCell align="center" sx={{ width: 130 }}>
                  {t("columns.coverage")}
                </TableCell>
                <TableCell align="right" sx={{ ...stickyRightCellSx, zIndex: 2, width: 100 }}>
                  {t("columns.actions")}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tableLoading && items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                    <CircularProgress size={32} />
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    {tableLocale?.emptyText ?? t("empty")}
                  </TableCell>
                </TableRow>
              ) : (
                items.map((row) => (
                  <TableRow
                    key={row.statementKey}
                    hover
                    sx={{
                      "&:hover .statement-sticky-cell": {
                        backgroundColor: "#f8fafc",
                      },
                    }}
                  >
                    <TableCell>
                      <span className={styles.periodCell}>{row.periodKey}</span>
                    </TableCell>
                    <TableCell>
                      <MoneyAssetLabel assetCode={row.assetCode} compact />
                    </TableCell>
                    <TableCell>
                      <PeriodStateBadge state={row.periodState} />
                    </TableCell>
                    <TableCell align="right">
                      <AmountCell
                        value={row.settlementNet}
                        assetCode={row.assetCode}
                        locale={locale}
                        primary
                      />
                    </TableCell>
                    <TableCell align="right">
                      <AmountCell
                        value={row.releasedAmount}
                        assetCode={row.assetCode}
                        locale={locale}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <AmountCell
                        value={row.payoutAmount}
                        assetCode={row.assetCode}
                        locale={locale}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <CoverageBadge state={row.coverageState} />
                    </TableCell>
                    <TableCell
                      align="right"
                      className="statement-sticky-cell"
                      sx={stickyRightCellSx}
                    >
                      <button
                        type="button"
                        className={styles.detailLink}
                        onClick={() => onOpenDetail?.(row.statementKey)}
                        aria-label={t("actions.view_detail")}
                      >
                        {t("actions.view_detail")}
                        <ChevronRight size={13} strokeWidth={2} />
                      </button>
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
            labelDisplayedRows={({ count }) => t("pagination.total", { count })}
          />
        </TableContainer>
      </div>
    </>
  );
}
