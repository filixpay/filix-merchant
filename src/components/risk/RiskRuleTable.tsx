"use client";

import { Fragment, useState } from "react";
import {
    Box,
    Chip,
    CircularProgress,
    Collapse,
    IconButton,
    Paper,
    Switch,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from "@mui/material";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { RiskRuleView } from "@/lib/api";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import { getPriorityColor, toMuiChipColor } from "@/components/disputes/dispute-model";

interface RiskRuleTableProps {
    rules: RiskRuleView[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    onRetry?: () => void;
}

function formatRuleConfigSummary(
    config: string,
    configSchema: string,
    t: ReturnType<typeof useTranslations<"RiskRules">>,
): string {
    try {
        const parsed = JSON.parse(config) as Record<string, unknown>;
        if (configSchema === "velocity.v1") {
            return t("config.velocity", {
                maxCount: String(parsed.maxCount ?? "-"),
                windowMinutes: String(parsed.windowMinutes ?? "-"),
            });
        }
        if (configSchema === "amount.v1") {
            return t("config.amount", {
                threshold: String(parsed.threshold ?? "-"),
            });
        }
    } catch {
        // fall through to raw config
    }
    return config;
}

export default function RiskRuleTable({
    rules,
    loading,
    isRefreshing = false,
    error = null,
    onRetry,
}: RiskRuleTableProps) {
    const t = useTranslations("RiskRules");
    const [expandedIds, setExpandedIds] = useState<Set<string | number>>(() => new Set());
    const { tableLoading, locale: tableLocale, refreshBanner } = useDashboardTableFeedback({
        loading,
        isRefreshing,
        error,
        rowCount: rules.length,
        emptyDescription: t("empty"),
        onRetry,
    });

    const toggleRow = (id: string | number) => {
        setExpandedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    return (
        <>
            {refreshBanner}
            <TableContainer
                component={Paper}
                elevation={0}
                sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
            >
                <Table size="medium">
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ width: 48 }} />
                            <TableCell>{t("headers.name")}</TableCell>
                            <TableCell>{t("headers.rule_type")}</TableCell>
                            <TableCell>{t("headers.severity")}</TableCell>
                            <TableCell>{t("headers.enforcement")}</TableCell>
                            <TableCell>{t("headers.scope")}</TableCell>
                            <TableCell>{t("headers.enabled")}</TableCell>
                            <TableCell>{t("headers.priority")}</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {tableLoading && rules.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                                    <CircularProgress size={32} />
                                </TableCell>
                            </TableRow>
                        ) : rules.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                                    {tableLocale?.emptyText ?? t("empty")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            rules.map((row) => {
                                const isExpanded = expandedIds.has(row.id);
                                return (
                                    <Fragment key={row.id}>
                                        <TableRow hover>
                                            <TableCell>
                                                <IconButton
                                                    size="small"
                                                    aria-label="expand row"
                                                    onClick={() => toggleRow(row.id)}
                                                >
                                                    {isExpanded ? (
                                                        <ChevronDown size={16} strokeWidth={2} />
                                                    ) : (
                                                        <ChevronRight size={16} strokeWidth={2} />
                                                    )}
                                                </IconButton>
                                            </TableCell>
                                            <TableCell>{row.name}</TableCell>
                                            <TableCell>
                                                {t(`rule_type.${row.ruleType}`, {
                                                    defaultValue: row.ruleType,
                                                })}
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    size="small"
                                                    color={toMuiChipColor(
                                                        getPriorityColor(row.severity),
                                                    )}
                                                    label={row.severity}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                {t(`enforcement.${row.enforcement}`, {
                                                    defaultValue: row.enforcement,
                                                })}
                                            </TableCell>
                                            <TableCell>
                                                {row.platformRule
                                                    ? t("scope.platform")
                                                    : t("scope.merchant")}
                                            </TableCell>
                                            <TableCell>
                                                <Switch size="small" checked={row.enabled} disabled />
                                            </TableCell>
                                            <TableCell>{row.priority}</TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableCell
                                                colSpan={8}
                                                sx={{ py: 0, borderBottom: isExpanded ? undefined : "none" }}
                                            >
                                                <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                                                    <Box sx={{ py: 2, px: 4 }}>
                                                        <Typography variant="body2">
                                                            <Typography
                                                                component="span"
                                                                variant="body2"
                                                                color="text.secondary"
                                                            >
                                                                {t("headers.config")}:{" "}
                                                            </Typography>
                                                            {formatRuleConfigSummary(
                                                                row.config,
                                                                row.configSchema,
                                                                t,
                                                            )}
                                                        </Typography>
                                                        <Typography variant="body2" sx={{ mt: 0.5 }}>
                                                            <Typography
                                                                component="span"
                                                                variant="body2"
                                                                color="text.secondary"
                                                            >
                                                                {t("config.schema")}:{" "}
                                                            </Typography>
                                                            {row.configSchema}
                                                        </Typography>
                                                    </Box>
                                                </Collapse>
                                            </TableCell>
                                        </TableRow>
                                    </Fragment>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
        </>
    );
}
