"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type MouseEvent } from 'react';
import { useTranslations } from 'next-intl';
import { signIn } from 'next-auth/react';
import { useSnackbar } from 'notistack';
import {
    CircularProgress,
    ListItemIcon,
    ListItemText,
    Menu,
    MenuItem,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
} from '@mui/material';
import {
    AlertCircle,
    Copy,
    CreditCard,
    MoreHorizontal,
    RotateCcw,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { LocationView, OrderView, SubMerchantView, TraceTimelineItem } from '@/lib/api';
import { buildCheckoutTokenUrl } from '@/lib/checkout/checkout-url';
import PaymentModal from './PaymentModal';
import OrderDetailsModal from './OrderDetailsModal';
import CreateRefundModal from '../refunds/CreateRefundModal';
import MissingOrderModal from './MissingOrderModal';
import AmountCell from '@/components/layout/AmountCell';
import DateTimeCell from '@/components/layout/DateTimeCell';
import StatusBadge from '@/components/layout/StatusBadge';
import { type StatusBadgeTone } from '@/components/layout/StatusBadge';
import OrderIdCell from './OrderIdCell';
import {
    getOrderStatus,
    getRefundableAmount,
    normalizeOrderType,
    ORDER_TRADE_STATUS_OPTIONS,
} from './order-list-model';
import type { MissingOrderData } from './order-action-model';
import { useDashboardTableFeedback } from '@/lib/dashboard/use-dashboard-table-feedback';
import styles from './OrderListTable.module.css';

type OrderRowAction = {
    key: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    danger?: boolean;
};

interface OrderListTableProps {
    orders: OrderView[];
    loading: boolean;
    isRefreshing?: boolean;
    error?: unknown | null;
    onRetry?: () => void;
    accessToken: string;
    total?: number;
    page?: number;
    pageSize?: number;
    emptyText?: string;
    onPageChange?: (page: number, pageSize: number) => void;
    onCopyOrder?: (merchantOrderId: string) => void;
    onRefresh?: () => void;
}

export default function OrderListTable({
    orders,
    loading,
    isRefreshing = false,
    error = null,
    onRetry,
    accessToken,
    total = orders.length,
    page = 0,
    pageSize = 20,
    emptyText,
    onPageChange,
    onCopyOrder,
    onRefresh,
}: OrderListTableProps) {
    const t = useTranslations('Orders');
    const tCommon = useTranslations('Common');
    const { enqueueSnackbar } = useSnackbar();

    const handleAuthError = (err: unknown) => {
        if (err instanceof ApiError && err.status === 401 && err.code !== 'MISSING_ACCESS_TOKEN') {
            signIn();
        }
    };

    const [selectedOrder, setSelectedOrder] = useState<OrderView | null>(null);
    const [lifecycleTimeline, setLifecycleTimeline] = useState<TraceTimelineItem[]>([]);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentLink, setPaymentLink] = useState('');
    const [paymentOrder, setPaymentOrder] = useState<OrderView | null>(null);
    const [showRefundModal, setShowRefundModal] = useState(false);
    const [refundInitialData, setRefundInitialData] = useState<{
        tradeNo: string;
        amount: number;
        currency?: string;
    } | null>(null);
    const [locations, setLocations] = useState<LocationView[]>([]);
    const [subMerchants, setSubMerchants] = useState<SubMerchantView[]>([]);
    const [showMissingModal, setShowMissingModal] = useState(false);
    const [missingOrderData, setMissingOrderData] = useState<MissingOrderData | null>(null);
    const [loadingMissing, setLoadingMissing] = useState(false);
    const [missingOrderId, setMissingOrderId] = useState('');
    const [overflowMenuState, setOverflowMenuState] = useState<{
        anchorEl: HTMLElement;
        actions: OrderRowAction[];
    } | null>(null);

    useEffect(() => {
        const fetchLists = async () => {
            try {
                const [locRes, subRes] = await Promise.all([
                    api.locations.list({ pageNumber: 0, pageSize: 100 }, accessToken),
                    api.subMerchants.list({ page: 0, size: 100 }, accessToken),
                ]);
                setLocations(locRes.data || []);
                setSubMerchants(subRes.data || []);
            } catch (err) {
                console.error('Failed to fetch lists for order table:', err);
            }
        };

        fetchLists();
    }, [accessToken]);

    const handleInitiatePayment = async (order: OrderView) => {
        try {
            const paymentToken = await api.orders.getPaymentToken(order.merchantOrderId, accessToken);
            const checkoutUrl = buildCheckoutTokenUrl(paymentToken);
            if (!checkoutUrl) {
                throw new Error("Missing payment token");
            }
            setPaymentLink(checkoutUrl);
            setPaymentOrder(order);
            setShowPaymentModal(true);
        } catch (err) {
            console.error(err);
            handleAuthError(err);
            enqueueSnackbar(err instanceof Error ? err.message : t("action_feedback.payment_failed"), { variant: 'error' });
        }
    };

    const handleViewDetails = async (order: OrderView) => {
        setLoadingDetail(true);
        setShowDetailModal(true);
        try {
            const detail = order.id
                ? await api.orders.getById(String(order.id), accessToken)
                : await api.orders.get(order.merchantOrderId, accessToken);
            setSelectedOrder(detail.order);
            setLifecycleTimeline(detail.lifecycleTimeline);
        } catch (err) {
            console.error(err);
            handleAuthError(err);
            enqueueSnackbar(err instanceof Error ? err.message : t("action_feedback.details_failed"), { variant: 'error' });
            setShowDetailModal(false);
        } finally {
            setLoadingDetail(false);
        }
    };

    const handleMissingOrder = async (merchantOrderId: string) => {
        setLoadingMissing(true);
        setShowMissingModal(true);
        setMissingOrderId(merchantOrderId);
        try {
            const data = await api.orders.checkMissingOrder(merchantOrderId, accessToken);
            setMissingOrderData(data);
        } catch (err) {
            console.error(err);
            handleAuthError(err);
            enqueueSnackbar(err instanceof Error ? err.message : t("action_feedback.missing_failed"), { variant: 'error' });
            setShowMissingModal(false);
        } finally {
            setLoadingMissing(false);
        }
    };

    const orderTypeLabel = (orderType: string | null | undefined) => {
        const key = normalizeOrderType(orderType);
        if (!key) return '-';
        const messageKey = `orderTypes.${key}` as Parameters<typeof t>[0];
        return t.has(messageKey) ? t(messageKey) : key;
    };

    const mapStatusToTone = (status: string): StatusBadgeTone => {
        switch (status) {
            case "SUCCESS":
            case "PARTIAL_SUCCESS":
                return "success";
            case "PENDING":
                return "warning";
            case "PROCESSING":
                return "processing";
            case "FAILED":
                return "danger";
            case "DISPUTED":
                return "warning";
            case "REQUIRES_CAPTURE":
                return "info";
            default:
                return "neutral";
        }
    };

    const locationNameById = useMemo(
        () => new Map(locations.map((location) => [location.id, location.name])),
        [locations],
    );

    const subMerchantNameById = useMemo(
        () => new Map(subMerchants.map((subMerchant) => [subMerchant.id, subMerchant.name])),
        [subMerchants],
    );

    const { tableLoading, locale: tableLocale, refreshBanner } = useDashboardTableFeedback({
        loading,
        isRefreshing,
        error,
        rowCount: orders.length,
        emptyDescription: emptyText || t('empty'),
        onRetry,
    });

    const handleOpenOverflowMenu = (
        event: MouseEvent<HTMLButtonElement>,
        actions: OrderRowAction[],
    ) => {
        setOverflowMenuState({ anchorEl: event.currentTarget, actions });
    };

    const handleCloseOverflowMenu = () => {
        setOverflowMenuState(null);
    };

    const renderOrderActions = (order: OrderView) => {
        const status = getOrderStatus(order);
        const refundableAmount = getRefundableAmount(order);
        const actions: OrderRowAction[] = [];

        if (status === 'PENDING') {
            actions.push({
                key: 'payment',
                label: tCommon('initiate_payment'),
                icon: <CreditCard size={14} strokeWidth={2} />,
                onClick: () => handleInitiatePayment(order),
            });
        }
        if (status !== 'SUCCESS') {
            actions.push({
                key: 'missing',
                label: t('missing_deal'),
                icon: <AlertCircle size={14} strokeWidth={2} />,
                onClick: () => handleMissingOrder(order.merchantOrderId),
            });
        }
        if (status === 'SUCCESS' && refundableAmount > 0) {
            actions.push({
                key: 'refund',
                label: t('initiate_refund'),
                icon: <RotateCcw size={14} strokeWidth={2} />,
                onClick: () => {
                    setRefundInitialData({
                        tradeNo: order.tradeNo,
                        amount: refundableAmount,
                        currency: order.totalAmount?.currency,
                    });
                    setShowRefundModal(true);
                },
                danger: true,
            });
        }
        if (onCopyOrder) {
            actions.push({
                key: 'copy',
                label: t('copy_order'),
                icon: <Copy size={14} strokeWidth={2} />,
                onClick: () => onCopyOrder(order.merchantOrderId),
            });
        }

        if (actions.length === 0) {
            return <span className={styles.actionsEmpty}>-</span>;
        }

        const [primaryAction, ...overflowActions] = actions;

        return (
            <div className={styles.actionsCell}>
                <button
                    type="button"
                    className={[
                        styles.actionLink,
                        primaryAction.key === 'payment' ? styles.actionLinkPrimary : '',
                        primaryAction.danger ? styles.actionLinkDanger : '',
                    ]
                        .filter(Boolean)
                        .join(' ')}
                    onClick={primaryAction.onClick}
                >
                    {primaryAction.label}
                </button>
                {overflowActions.length > 0 ? (
                    <button
                        type="button"
                        className={styles.moreButton}
                        aria-label={tCommon('actions')}
                        onClick={(event) => handleOpenOverflowMenu(event, overflowActions)}
                    >
                        <MoreHorizontal size={16} strokeWidth={2} />
                    </button>
                ) : null}
            </div>
        );
    };

    const stickyRightCellSx = {
        position: 'sticky' as const,
        right: 0,
        zIndex: 1,
        backgroundColor: 'background.paper',
    };

    return (
        <>
            <Stack spacing={3} sx={{ width: '100%' }}>
                {refreshBanner}
                <TableContainer
                    component={Paper}
                    elevation={0}
                    sx={{ borderRadius: '8px', border: '1px solid #eef2f6', overflowX: 'auto' }}
                >
                    <Table sx={{ minWidth: 1340 }} size="medium">
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ width: 300 }}>{t('headers.order_id')}</TableCell>
                                <TableCell sx={{ width: 120 }}>{t('headers.order_type')}</TableCell>
                                <TableCell sx={{ width: 190 }}>{t('headers.sub_merchant_location')}</TableCell>
                                <TableCell sx={{ width: 130 }}>{t('headers.payment_channel')}</TableCell>
                                <TableCell align="right" sx={{ width: 140 }}>{t('headers.amount')}</TableCell>
                                <TableCell sx={{ width: 130 }}>{t('headers.status')}</TableCell>
                                <TableCell sx={{ width: 160 }}>{t('headers.created_at')}</TableCell>
                                <TableCell align="right" sx={{ ...stickyRightCellSx, zIndex: 2, width: 140 }}>
                                    {tCommon('actions')}
                                </TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {tableLoading && orders.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                                        <CircularProgress size={32} />
                                    </TableCell>
                                </TableRow>
                            ) : orders.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                                        {tableLocale?.emptyText ?? t('empty')}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                orders.map((order) => {
                                    const typeLabel = orderTypeLabel(order.orderType);
                                    const status = getOrderStatus(order);
                                    const statusLabel = ORDER_TRADE_STATUS_OPTIONS.includes(
                                        status as (typeof ORDER_TRADE_STATUS_OPTIONS)[number],
                                    )
                                        ? t(`trade_status.${status}` as Parameters<typeof t>[0])
                                        : status;

                                    return (
                                        <TableRow
                                            key={order.merchantOrderId}
                                            hover
                                            sx={{
                                                '&:hover .order-actions-sticky-cell': {
                                                    backgroundColor: '#f8fafc',
                                                },
                                            }}
                                        >
                                            <TableCell>
                                                <OrderIdCell
                                                    merchantOrderId={order.merchantOrderId}
                                                    tradeNo={order.tradeNo}
                                                    onOpenDetails={() => handleViewDetails(order)}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                {typeLabel === '-' ? (
                                                    '-'
                                                ) : (
                                                    <span className={styles.typeBadge}>{typeLabel}</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <span className={styles.merchantPrimary}>
                                                    {order.subMerchantId
                                                        ? subMerchantNameById.get(order.subMerchantId) ||
                                                          order.subMerchantId
                                                        : '-'}
                                                </span>
                                                <span className={styles.merchantSecondary}>
                                                    {order.locationId
                                                        ? locationNameById.get(order.locationId) ||
                                                          order.locationId
                                                        : '-'}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                {order.channelCode ? (
                                                    <span className={styles.channelBadge}>
                                                        {order.channelCode}
                                                    </span>
                                                ) : (
                                                    '-'
                                                )}
                                            </TableCell>
                                            <TableCell align="right">
                                                <AmountCell
                                                    amount={order.totalAmount?.amount ?? 0}
                                                    currency={order.totalAmount?.currency ?? ''}
                                                    alignRight
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <StatusBadge
                                                    label={statusLabel}
                                                    tone={mapStatusToTone(status)}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <DateTimeCell value={order.createdAt} />
                                            </TableCell>
                                            <TableCell
                                                align="right"
                                                className="order-actions-sticky-cell"
                                                sx={stickyRightCellSx}
                                            >
                                                {renderOrderActions(order)}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                    {onPageChange ? (
                        <TablePagination
                            component="div"
                            count={total}
                            page={page}
                            rowsPerPage={pageSize}
                            rowsPerPageOptions={[10, 20, 50, 100]}
                            onPageChange={(_: unknown, newPage: number) =>
                                onPageChange(newPage + 1, pageSize)
                            }
                            onRowsPerPageChange={(e: ChangeEvent<HTMLInputElement>) =>
                                onPageChange(1, parseInt(e.target.value, 10))
                            }
                            labelDisplayedRows={({ count }) => tCommon('total', { count })}
                        />
                    ) : null}
                </TableContainer>
            </Stack>

            <Menu
                anchorEl={overflowMenuState?.anchorEl ?? null}
                open={Boolean(overflowMenuState)}
                onClose={handleCloseOverflowMenu}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
                {overflowMenuState?.actions.map((action) => (
                    <MenuItem
                        key={action.key}
                        onClick={() => {
                            handleCloseOverflowMenu();
                            action.onClick();
                        }}
                        sx={action.danger ? { color: 'error.main' } : undefined}
                    >
                        <ListItemIcon sx={action.danger ? { color: 'error.main' } : undefined}>
                            {action.icon}
                        </ListItemIcon>
                        <ListItemText>{action.label}</ListItemText>
                    </MenuItem>
                ))}
            </Menu>

            <PaymentModal
                isOpen={showPaymentModal}
                order={paymentOrder}
                paymentLink={paymentLink}
                onClose={() => {
                    setShowPaymentModal(false);
                    setPaymentLink('');
                    setPaymentOrder(null);
                }}
            />

            <OrderDetailsModal
                isOpen={showDetailModal}
                order={selectedOrder}
                lifecycleTimeline={lifecycleTimeline}
                loading={loadingDetail}
                accessToken={accessToken}
                onClose={() => {
                    setShowDetailModal(false);
                    setSelectedOrder(null);
                    setLifecycleTimeline([]);
                }}
            />

            <CreateRefundModal
                isOpen={showRefundModal}
                onClose={() => {
                    setShowRefundModal(false);
                    setRefundInitialData(null);
                }}
                onSuccess={() => onRefresh?.()}
                accessToken={accessToken}
                initialData={refundInitialData ?? undefined}
            />

            <MissingOrderModal
                isOpen={showMissingModal}
                onClose={() => {
                    setShowMissingModal(false);
                    setMissingOrderData(null);
                }}
                data={missingOrderData}
                loading={loadingMissing}
                merchantOrderId={missingOrderId}
                accessToken={accessToken}
                onSuccess={() => {
                    setShowMissingModal(false);
                    setMissingOrderData(null);
                    onRefresh?.();
                }}
            />
        </>
    );
}
