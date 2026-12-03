"use client";

import { useState } from "react";
import { useSnackbar } from "notistack";
import {
  Button,
  CircularProgress,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { Check, Copy, Edit3, Plus, Wallet } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CryptoDepositWalletView } from "@/lib/api";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import {
  formatDepositWalletDateTime,
  getChainBadgeShort,
  getChainProtocolLabel,
} from "./deposit-wallet-model";
import styles from "./DepositWalletTable.module.css";

interface DepositWalletTableProps {
  wallets: CryptoDepositWalletView[];
  loading: boolean;
  isRefreshing?: boolean;
  error?: unknown | null;
  onRetry?: () => void;
  canManage: boolean;
  onCreate?: () => void;
  onEdit?: (wallet: CryptoDepositWalletView) => void;
  onToggleStatus?: (wallet: CryptoDepositWalletView) => void;
}

function chainBadgeClass(chainCode: string): string {
  const chain = chainCode.toUpperCase();
  if (chain === "TRON" || chain === "TRX") return styles.chainBadgeTron;
  if (chain === "ETH" || chain === "ETHEREUM") return styles.chainBadgeEth;
  if (chain === "BSC" || chain === "BNB") return styles.chainBadgeBsc;
  return styles.chainBadgeDefault;
}

function AddressCell({ address }: { address: string }) {
  const t = useTranslations("CryptoDepositWallets");
  const [copied, setCopied] = useState(false);
  const { enqueueSnackbar } = useSnackbar();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      enqueueSnackbar(t("copied"), { variant: "success" });
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      enqueueSnackbar(t("copy_failed"), { variant: "error" });
    }
  };

  return (
    <div className={styles.addressChip}>
      <span className={styles.addressText}>{address}</span>
      <button
        type="button"
        className={`${styles.copyBtn} ${copied ? styles.copyDone : ""}`}
        onClick={() => void handleCopy()}
        title={t("copy_address")}
        aria-label={t("copy_address")}
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
      </button>
    </div>
  );
}

export default function DepositWalletTable({
  wallets,
  loading,
  isRefreshing = false,
  error = null,
  onRetry,
  canManage,
  onCreate,
  onEdit,
  onToggleStatus,
}: DepositWalletTableProps) {
  const t = useTranslations("CryptoDepositWallets");
  const tCommon = useTranslations("Common");

  const { tableLoading, locale, refreshBanner } = useDashboardTableFeedback({
    loading,
    isRefreshing,
    error,
    rowCount: wallets.length,
    emptyDescription: t("empty"),
    onRetry,
  });

  const showGuidedEmpty = !loading && !error && wallets.length === 0;
  const colSpan = canManage ? 7 : 6;

  return (
    <div className={styles.panel}>
      {refreshBanner ? <div style={{ padding: 12 }}>{refreshBanner}</div> : null}

      {showGuidedEmpty ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>
            <Wallet size={24} />
          </div>
          <p className={styles.emptyTitle}>{t("empty_title")}</p>
          <p className={styles.emptyDesc}>{t("empty_desc")}</p>
          {canManage && onCreate ? (
            <div className={styles.emptyCta}>
              <Button
                variant="outlined"
                startIcon={<Plus size={14} />}
                onClick={onCreate}
              >
                {t("empty_cta")}
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <TableContainer
          component={Paper}
          elevation={0}
          className={styles.table}
          sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
        >
          <Table sx={{ minWidth: 980 }} size="medium">
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 160 }}>{t("headers.network")}</TableCell>
                <TableCell sx={{ width: 100 }}>{t("headers.asset")}</TableCell>
                <TableCell>{t("headers.address")}</TableCell>
                <TableCell sx={{ width: 140 }}>{t("headers.label")}</TableCell>
                <TableCell sx={{ width: 110 }}>{t("headers.status")}</TableCell>
                <TableCell sx={{ width: 170 }}>{t("headers.updated_at")}</TableCell>
                {canManage ? (
                  <TableCell align="right" sx={{ width: 72 }}>
                    {tCommon("actions")}
                  </TableCell>
                ) : null}
              </TableRow>
            </TableHead>
            <TableBody>
              {tableLoading && wallets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={colSpan} align="center" sx={{ py: 8 }}>
                    <CircularProgress size={32} />
                  </TableCell>
                </TableRow>
              ) : wallets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={colSpan} align="center" sx={{ py: 6 }}>
                    {locale?.emptyText ?? t("empty")}
                  </TableCell>
                </TableRow>
              ) : (
                wallets.map((record) => {
                  const active = record.status === "ACTIVE";
                  return (
                    <TableRow key={record.id} hover>
                      <TableCell>
                        <div className={styles.chainCell}>
                          <span className={`${styles.chainBadge} ${chainBadgeClass(record.chainCode)}`}>
                            {getChainBadgeShort(record.chainCode)}
                          </span>
                          <div>
                            <span className={styles.chainName}>{record.chainCode}</span>
                            <span className={styles.chainProtocol}>
                              {getChainProtocolLabel(record.chainCode, record.network)}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={styles.assetText}>{record.assetCode}</span>
                      </TableCell>
                      <TableCell>
                        <AddressCell address={record.depositAddress} />
                      </TableCell>
                      <TableCell>{record.label || "—"}</TableCell>
                      <TableCell>
                        <span
                          className={[
                            styles.statusPill,
                            active ? styles.statusActive : styles.statusInactive,
                            canManage ? styles.statusClickable : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                          onClick={canManage ? () => onToggleStatus?.(record) : undefined}
                          role={canManage ? "button" : undefined}
                          tabIndex={canManage ? 0 : undefined}
                          onKeyDown={
                            canManage
                              ? (event) => {
                                  if (event.key === "Enter" || event.key === " ") {
                                    event.preventDefault();
                                    onToggleStatus?.(record);
                                  }
                                }
                              : undefined
                          }
                        >
                          <span className={styles.statusDot} />
                          {active ? t("status.active") : t("status.inactive")}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={styles.timeText}>
                          {formatDepositWalletDateTime(record.updatedAt)}
                        </span>
                      </TableCell>
                      {canManage ? (
                        <TableCell align="right">
                          <IconButton
                            size="small"
                            title={tCommon("edit")}
                            aria-label={tCommon("edit")}
                            onClick={() => onEdit?.(record)}
                          >
                            <Edit3 size={15} />
                          </IconButton>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </div>
  );
}
