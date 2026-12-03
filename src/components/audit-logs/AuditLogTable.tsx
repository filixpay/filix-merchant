"use client";

import { Fragment, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
    Alert,
    Box,
    Chip,
    CircularProgress,
    Collapse,
    IconButton,
    Link as MuiLink,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    Tooltip,
    Typography,
} from "@mui/material";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { AuditLogItem, AuditLogListQuery } from "@/lib/api";
import {
    abbreviateTraceId,
    getAuditResultColor,
    resolveAuditDeepLink,
} from "@/lib/domain/audit";
import { useDashboardTableFeedback } from "@/lib/dashboard/use-dashboard-table-feedback";
import { toMuiChipColor } from "@/components/disputes/dispute-model";
import { DescriptionGrid } from "@/components/ui/DescriptionGrid";
import TradeNoText from "@/components/TradeNoText";

interface AuditLogTableProps {
    items: AuditLogItem[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    onRetry?: () => void;
    total?: number;
    query?: AuditLogListQuery;
    onQueryChange?: (next: AuditLogListQuery) => void;
}

function formatMetadata(metadata: AuditLogItem["metadata"]): string {
    if (!metadata) {
        return "{}";
    }
    return JSON.stringify(metadata, null, 2);
}

export default function AuditLogTable({
    items,
    loading,
    isRefreshing = false,
    error = null,
    onRetry,
    total,
    query,
    onQueryChange,
}: AuditLogTableProps) {
    const t = useTranslations("AuditLogs");
    const tAction = useTranslations("audit.action");
    const pageLocale = useLocale();
    const paged = query != null && onQueryChange != null && total != null;
    const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

    const resolveActionLabel = (action: string) => {
        if (tAction.has(action)) {
            return tAction(action);
        }
        return action;
    };

    const toggleRow = (eventId: string) => {
        setExpandedIds((prev) => {
            const next = new Set(prev);
            if (next.has(eventId)) {
                next.delete(eventId);
            } else {
                next.add(eventId);
            }
            return next;
        });
    };

    const { tableLoading, locale, refreshBanner } = useDashboardTableFeedback({
        loading,
        isRefreshing,
        error,
        rowCount: items.length,
        emptyDescription: t("empty"),
        onRetry,
    });

    return (
        <Stack spacing={3} sx={{ width: "100%" }}>
            {refreshBanner}
            <TableContainer
                component={Paper}
                elevation={0}
                sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
            >
                <Table sx={{ minWidth: 1000 }} size="medium">
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ width: 48 }} />
                            <TableCell sx={{ width: 180 }}>{t("columns.time")}</TableCell>
                            <TableCell>{t("columns.actor")}</TableCell>
                            <TableCell>{t("columns.action")}</TableCell>
                            <TableCell>{t("columns.resource")}</TableCell>
                            <TableCell sx={{ width: 110 }}>{t("columns.result")}</TableCell>
                            <TableCell sx={{ width: 140 }}>{t("columns.link")}</TableCell>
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
                                    {locale?.emptyText ?? t("empty")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            items.map((row) => {
                                const isExpanded = expandedIds.has(row.eventId);
                                const href = resolveAuditDeepLink(row, pageLocale);
                                const detailItems = [
                                    ...(row.reason
                                        ? [{ label: t("detail.reason"), value: row.reason, span: 2 }]
                                        : []),
                                    {
                                        label: t("detail.event_id"),
                                        value: <TradeNoText value={row.eventId} />,
                                    },
                                    ...(row.requestId
                                        ? [
                                              {
                                                  label: t("detail.request_id"),
                                                  value: <TradeNoText value={row.requestId} />,
                                              },
                                          ]
                                        : []),
                                    ...(row.traceId
                                        ? [
                                              {
                                                  label: t("detail.trace_id"),
                                                  value: <TradeNoText value={row.traceId} />,
                                              },
                                          ]
                                        : []),
                                ];

                                return (
                                    <Fragment key={row.eventId}>
                                        <TableRow hover>
                                            <TableCell>
                                                <IconButton
                                                    size="small"
                                                    aria-label="expand row"
                                                    onClick={() => toggleRow(row.eventId)}
                                                >
                                                    {isExpanded ? (
                                                        <ChevronDown size={16} strokeWidth={2} />
                                                    ) : (
                                                        <ChevronRight size={16} strokeWidth={2} />
                                                    )}
                                                </IconButton>
                                            </TableCell>
                                            <TableCell>
                                                {new Date(row.occurredAt).toLocaleString()}
                                            </TableCell>
                                            <TableCell>{row.actorDisplayName}</TableCell>
                                            <TableCell>{resolveActionLabel(row.action)}</TableCell>
                                            <TableCell>
                                                {!row.resourceType && !row.resourceId ? (
                                                    "-"
                                                ) : (
                                                    <Box
                                                        component="code"
                                                        sx={{
                                                            fontFamily: "monospace",
                                                            fontSize: 12,
                                                            px: 1,
                                                            py: 0.25,
                                                            borderRadius: 1,
                                                            bgcolor: "#f1f5f9",
                                                        }}
                                                    >
                                                        {[row.resourceType, row.resourceId]
                                                            .filter(Boolean)
                                                            .join(" / ")}
                                                    </Box>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    size="small"
                                                    color={toMuiChipColor(
                                                        getAuditResultColor(row.result),
                                                    )}
                                                    label={t(`result.${row.result}`)}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                {href ? (
                                                    <MuiLink
                                                        component={Link}
                                                        href={href}
                                                        underline="hover"
                                                        variant="body2"
                                                    >
                                                        {t("view_link")}
                                                    </MuiLink>
                                                ) : row.traceId ? (
                                                    <Tooltip title={t("timeline_hint")}>
                                                        <Typography
                                                            variant="body2"
                                                            color="text.secondary"
                                                        >
                                                            Timeline ({abbreviateTraceId(row.traceId)})
                                                        </Typography>
                                                    </Tooltip>
                                                ) : (
                                                    "-"
                                                )}
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableCell
                                                colSpan={7}
                                                sx={{
                                                    py: 0,
                                                    borderBottom: isExpanded ? undefined : "none",
                                                }}
                                            >
                                                <Collapse
                                                    in={isExpanded}
                                                    timeout="auto"
                                                    unmountOnExit
                                                >
                                                    <Stack spacing={2.5} sx={{ py: 3, px: 4 }}>
                                                        {row.metadata?.truncated ? (
                                                            <Alert severity="warning">
                                                                {t("metadata_truncated")}
                                                            </Alert>
                                                        ) : null}
                                                        <DescriptionGrid items={detailItems} />
                                                        <Box>
                                                            <Typography
                                                                variant="caption"
                                                                color="text.secondary"
                                                            >
                                                                {t("detail.metadata")}
                                                            </Typography>
                                                            <Box
                                                                component="pre"
                                                                sx={{
                                                                    mt: 1,
                                                                    mb: 0,
                                                                    whiteSpace: "pre-wrap",
                                                                    wordBreak: "break-all",
                                                                    fontSize: 12,
                                                                    bgcolor: "#f8fafc",
                                                                    p: 2,
                                                                    borderRadius: 1,
                                                                }}
                                                            >
                                                                {formatMetadata(row.metadata)}
                                                            </Box>
                                                        </Box>
                                                    </Stack>
                                                </Collapse>
                                            </TableCell>
                                        </TableRow>
                                    </Fragment>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
                {paged ? (
                    <TablePagination
                        component="div"
                        count={total}
                        page={query.page ?? 0}
                        rowsPerPage={query.size ?? 20}
                        rowsPerPageOptions={[10, 20, 50, 100]}
                        onPageChange={(_: unknown, newPage: number) =>
                            onQueryChange({ ...query, page: newPage })
                        }
                        onRowsPerPageChange={(e: ChangeEvent<HTMLInputElement>) =>
                            onQueryChange({
                                ...query,
                                page: 0,
                                size: parseInt(e.target.value, 10),
                            })
                        }
                        labelDisplayedRows={({ count }) => t("table_total", { count })}
                    />
                ) : null}
            </TableContainer>
        </Stack>
    );
}
