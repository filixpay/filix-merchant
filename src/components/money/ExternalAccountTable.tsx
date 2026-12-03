"use client";

import { useState, type MouseEvent } from "react";
import { useSnackbar } from "notistack";
import {
  CircularProgress,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { Ban, Building2, Check, Copy, MoreHorizontal } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ExternalAccountView } from "@/lib/api";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import styles from "./ExternalAccountTable.module.css";

export interface ExternalAccountTableProps {
  accounts: ExternalAccountView[];
  loading: boolean;
  onDisable: (id: string) => Promise<void>;
}

function isCrypto(account: ExternalAccountView): boolean {
  return account.type === "CRYPTO";
}

function maskLabel(account: ExternalAccountView): string {
  if (isCrypto(account)) {
    const last4 = account.addressLast4?.trim();
    if (last4) return `•••• ${last4}`;
    return account.addressMasked?.trim() || "—";
  }
  const last4 = account.accountNumberLast4?.trim();
  if (last4) return `•••• ${last4}`;
  const masked = account.accountNumberMasked?.trim();
  return masked || "—";
}

function countryFlagPath(country: string): string | null {
  const code = country.trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(code)) return null;
  return `/flags/${code}.svg`;
}

function regionDisplayName(country: string, locale: string): string {
  const code = country.trim().toUpperCase();
  if (!code) return "—";
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function AccountNumberCell({ account }: { account: ExternalAccountView }) {
  const t = useTranslations("MoneyExternalAccounts");
  const label = maskLabel(account);
  const [copied, setCopied] = useState(false);
  const { enqueueSnackbar } = useSnackbar();

  const handleCopy = async () => {
    if (label === "—") return;
    try {
      await navigator.clipboard.writeText(label);
      setCopied(true);
      enqueueSnackbar(t("copy_success"), { variant: "success" });
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      enqueueSnackbar(t("copy_failed"), { variant: "error" });
    }
  };

  return (
    <div className={styles.accountChip}>
      <span className={styles.accountText}>{label}</span>
      {label !== "—" ? (
        <button
          type="button"
          className={`${styles.copyBtn} ${copied ? styles.copyDone : ""}`}
          onClick={() => void handleCopy()}
          title={isCrypto(account) ? t("copy_masked_address") : t("copy_masked")}
          aria-label={isCrypto(account) ? t("copy_masked_address") : t("copy_masked")}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
      ) : null}
    </div>
  );
}

function CountryCell({ country }: { country: string }) {
  const locale = useLocale();
  const code = country.trim().toUpperCase();
  const flagPath = countryFlagPath(code);
  const name = regionDisplayName(code, locale);

  if (!code) return <span>—</span>;

  return (
    <div className={styles.countryCell}>
      {flagPath ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={flagPath} alt="" width={16} height={16} className={styles.flag} loading="lazy" />
      ) : (
        <span className={styles.flagFallback} aria-hidden>
          {code.slice(0, 2)}
        </span>
      )}
      <span className={styles.countryName}>{name}</span>
      <span className={styles.countryCode}>({code})</span>
    </div>
  );
}

export default function ExternalAccountTable({
  accounts,
  loading,
  onDisable,
}: ExternalAccountTableProps) {
  const t = useTranslations("MoneyExternalAccounts");
  const { enqueueSnackbar } = useSnackbar();
  const [menuState, setMenuState] = useState<{
    anchorEl: HTMLElement;
    account: ExternalAccountView;
  } | null>(null);
  const [disableTarget, setDisableTarget] = useState<ExternalAccountView | null>(null);
  const [disabling, setDisabling] = useState(false);

  const handleOpenMenu = (
    event: MouseEvent<HTMLButtonElement>,
    account: ExternalAccountView,
  ) => {
    setMenuState({ anchorEl: event.currentTarget, account });
  };

  const handleCloseMenu = () => {
    setMenuState(null);
  };

  const handleConfirmDisable = async () => {
    if (!disableTarget) return;
    setDisabling(true);
    try {
      await onDisable(disableTarget.id);
      enqueueSnackbar(t("disable_success"), { variant: "success" });
      setDisableTarget(null);
    } catch {
      enqueueSnackbar(t("disable_failed"), { variant: "error" });
    } finally {
      setDisabling(false);
    }
  };

  return (
    <div className={styles.panel}>
      <TableContainer
        component={Paper}
        elevation={0}
        className={styles.table}
        sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
      >
        <Table size="medium">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 100 }}>{t("columns.type")}</TableCell>
              <TableCell sx={{ width: 180 }}>{t("columns.account")}</TableCell>
              <TableCell>{t("columns.holder")}</TableCell>
              <TableCell>{t("columns.bank")}</TableCell>
              <TableCell sx={{ width: 90 }}>{t("columns.currency")}</TableCell>
              <TableCell sx={{ width: 160 }}>{t("columns.country")}</TableCell>
              <TableCell sx={{ width: 120 }}>{t("columns.status")}</TableCell>
              <TableCell align="right" sx={{ width: 72 }}>
                {t("columns.actions")}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && accounts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                  <CircularProgress size={32} />
                </TableCell>
              </TableRow>
            ) : accounts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  —
                </TableCell>
              </TableRow>
            ) : (
              accounts.map((row) => {
                const active = row.status === "ACTIVE";
                const crypto = isCrypto(row);
                return (
                  <TableRow key={row.id} hover>
                    <TableCell>
                      <span className={styles.currencyChip}>
                        {row.type === "CRYPTO" ? t("type_crypto") : t("type_bank")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <AccountNumberCell account={row} />
                    </TableCell>
                    <TableCell>
                      {crypto ? (
                        <span className={styles.holderText}>
                          {(row.network || "").trim().toUpperCase() || "—"}
                          {row.memoTagPresent ? ` · ${t("memo_present")}` : ""}
                        </span>
                      ) : (
                        <span className={styles.holderText}>
                          {row.accountHolderName?.trim() || "—"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {crypto ? (
                        <span className={styles.bankName}>—</span>
                      ) : (
                        <div className={styles.bankCell}>
                          <div className={styles.bankIcon}>
                            <Building2 size={14} />
                          </div>
                          <span className={styles.bankName}>{row.bankName?.trim() || "—"}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {crypto ? (
                        <span className={styles.currencyChip}>—</span>
                      ) : (
                        <span className={styles.currencyChip}>
                          {(row.currency || "").trim().toUpperCase() || "—"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {crypto ? <span>—</span> : <CountryCell country={row.country ?? ""} />}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`${styles.statusPill} ${active ? styles.statusActive : styles.statusInactive}`}
                      >
                        <span className={styles.statusDot} />
                        {active ? t("status_active") : t("status_disabled")}
                      </span>
                    </TableCell>
                    <TableCell align="right">
                      {row.status !== "ACTIVE" ? (
                        <span className={styles.actionsEmpty}>—</span>
                      ) : (
                        <IconButton
                          size="small"
                          className={styles.moreBtn}
                          aria-label={t("columns.actions")}
                          onClick={(event) => handleOpenMenu(event, row)}
                        >
                          <MoreHorizontal size={16} />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Menu
        anchorEl={menuState?.anchorEl ?? null}
        open={Boolean(menuState)}
        onClose={handleCloseMenu}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem
          onClick={() => {
            if (menuState) {
              setDisableTarget(menuState.account);
            }
            handleCloseMenu();
          }}
          sx={{ color: "error.main" }}
        >
          <ListItemIcon sx={{ color: "error.main" }}>
            <Ban size={14} />
          </ListItemIcon>
          <ListItemText>{t("disable")}</ListItemText>
        </MenuItem>
      </Menu>

      <ConfirmDialog
        open={Boolean(disableTarget)}
        title={t("disable_confirm")}
        content={t("disable_confirm_desc")}
        confirmText={t("disable")}
        cancelText={t("create.cancel")}
        confirmColor="error"
        loading={disabling}
        onClose={() => {
          if (!disabling) {
            setDisableTarget(null);
          }
        }}
        onConfirm={() => void handleConfirmDisable()}
      />
    </div>
  );
}
