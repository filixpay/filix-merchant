"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  IconButton,
  Link as MuiLink,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { CommerceProductView } from "@/lib/api/domains/commerce";
import { canPublish, canUnpublish, isInFlightIntegration } from "@/lib/api/domains/commerce";
import {
  hostnameFromStorefrontUrl,
  isValidStorefrontUrl,
} from "@/lib/commerce/storefront-url";
import { formatCommercePrice } from "./format-commerce-price";
import ProductListStatusBadge from "./ProductListStatusBadge";
import styles from "./ProductListTable.module.css";

const LOW_STOCK_THRESHOLD = 10;

type ProductListTableProps = {
  products: CommerceProductView[];
  loading: boolean;
  selectedRowKeys: string[];
  onSelectionChange: (keys: string[]) => void;
  onPublish?: (product: CommerceProductView) => void;
  onUnpublish?: (product: CommerceProductView) => void;
  onRetrySync?: (product: CommerceProductView) => void;
  onDelete?: (product: CommerceProductView) => void;
  actionLoadingId?: string | null;
};

function StockCell({ stock }: { stock: number }) {
  const t = useTranslations("CommerceProducts");
  const isOut = stock <= 0;
  const isLow = !isOut && stock <= LOW_STOCK_THRESHOLD;

  return (
    <div className={styles.stockCell}>
      <span className={`${styles.stockValue} ${isOut ? styles.stockOut : isLow ? styles.stockLow : ""}`}>
        {stock}
      </span>
      {isOut ? (
        <Chip
          size="small"
          color="error"
          label={t("stock.out_of_stock")}
          className={styles.stockTagOut}
        />
      ) : isLow ? (
        <Chip
          size="small"
          color="warning"
          label={t("stock.low")}
          className={styles.stockTagLow}
        />
      ) : null}
    </div>
  );
}

export default function ProductListTable({
  products,
  loading,
  selectedRowKeys,
  onSelectionChange,
  onPublish,
  onUnpublish,
  onRetrySync,
  onDelete,
  actionLoadingId,
}: ProductListTableProps) {
  const locale = useLocale();
  const t = useTranslations("CommerceProducts");
  const [menuState, setMenuState] = useState<{
    anchorEl: HTMLElement;
    product: CommerceProductView;
  } | null>(null);

  const selectedSet = new Set(selectedRowKeys);
  const allSelected =
    products.length > 0 && products.every((product) => selectedSet.has(product.id));
  const someSelected =
    products.some((product) => selectedSet.has(product.id)) && !allSelected;

  const handleToggleAll = (checked: boolean) => {
    if (checked) {
      onSelectionChange(products.map((product) => product.id));
    } else {
      onSelectionChange([]);
    }
  };

  const handleToggleOne = (id: string, checked: boolean) => {
    if (checked) {
      onSelectionChange([...selectedRowKeys, id]);
    } else {
      onSelectionChange(selectedRowKeys.filter((key) => key !== id));
    }
  };

  const handleOpenMenu = (
    event: MouseEvent<HTMLButtonElement>,
    product: CommerceProductView,
  ) => {
    setMenuState({ anchorEl: event.currentTarget, product });
  };

  const handleCloseMenu = () => {
    setMenuState(null);
  };

  const stickyRightCellSx = {
    position: "sticky" as const,
    right: 0,
    zIndex: 1,
    backgroundColor: "background.paper",
  };

  return (
    <div className={styles.tableWrap}>
      <TableContainer
        component={Paper}
        elevation={0}
        sx={{ borderRadius: "8px", border: "1px solid #eef2f6", overflowX: "auto" }}
      >
        <Table sx={{ minWidth: 1280 }} size="medium">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  size="small"
                  checked={allSelected}
                  indeterminate={someSelected}
                  onChange={(e) => handleToggleAll(e.target.checked)}
                  slotProps={{ input: { "aria-label": "select all products" } }}
                />
              </TableCell>
              <TableCell sx={{ width: 56 }}>{t("columns.thumbnail")}</TableCell>
              <TableCell>{t("columns.title")}</TableCell>
              <TableCell sx={{ width: 140 }}>{t("columns.sku")}</TableCell>
              <TableCell align="right" sx={{ width: 120 }}>
                {t("columns.price")}
              </TableCell>
              <TableCell sx={{ width: 120 }}>{t("columns.stock")}</TableCell>
              <TableCell sx={{ width: 120 }}>{t("columns.status")}</TableCell>
              <TableCell sx={{ width: 140 }}>{t("columns.store")}</TableCell>
              <TableCell sx={{ width: 170 }}>{t("columns.updated")}</TableCell>
              <TableCell sx={{ ...stickyRightCellSx, zIndex: 2, width: 260 }}>
                {t("columns.actions")}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 8 }}>
                  <CircularProgress size={32} />
                </TableCell>
              </TableRow>
            ) : products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    {t("empty")}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              products.map((record) => {
                const src = record.images[0];
                const busy = actionLoadingId === record.id;
                const syncing = isInFlightIntegration(record.integrationStatus);
                const isSelected = selectedSet.has(record.id);

                return (
                  <TableRow
                    key={record.id}
                    hover
                    selected={isSelected}
                    sx={{
                      "&:hover .product-sticky-cell": {
                        backgroundColor: "#f8fafc",
                      },
                    }}
                  >
                    <TableCell padding="checkbox">
                      <Checkbox
                        size="small"
                        checked={isSelected}
                        onChange={(e) => handleToggleOne(record.id, e.target.checked)}
                        slotProps={{ input: { "aria-label": record.title } }}
                      />
                    </TableCell>
                    <TableCell>
                      {!src ? (
                        <span className={styles.thumbnailPlaceholder}>—</span>
                      ) : (
                        <Box
                          component="img"
                          src={src}
                          alt=""
                          width={40}
                          height={40}
                          className={styles.thumbnail}
                          sx={{ objectFit: "cover", display: "block" }}
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      <MuiLink
                        component={Link}
                        href={`/${locale}/dashboard/commerce/products/${record.id}`}
                        underline="hover"
                      >
                        {record.title}
                      </MuiLink>
                    </TableCell>
                    <TableCell>{record.sku}</TableCell>
                    <TableCell align="right">
                      <span className={styles.priceCell}>
                        {formatCommercePrice(record.price, locale)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <StockCell stock={record.stock} />
                    </TableCell>
                    <TableCell>
                      <ProductListStatusBadge product={record} />
                    </TableCell>
                    <TableCell>
                      {hostnameFromStorefrontUrl(record.storefrontUrl) ?? "—"}
                    </TableCell>
                    <TableCell>
                      {record.updatedAt
                        ? new Date(record.updatedAt).toLocaleString(locale)
                        : "—"}
                    </TableCell>
                    <TableCell
                      className="product-sticky-cell"
                      sx={stickyRightCellSx}
                    >
                      <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                        <Link
                          href={`/${locale}/dashboard/commerce/products/${record.id}`}
                          className={styles.detailLink}
                        >
                          {t("actions.edit")}
                          <ChevronRight size={13} strokeWidth={2} />
                        </Link>
                        {isValidStorefrontUrl(record.storefrontUrl) ? (
                          <Button
                            size="small"
                            variant="text"
                            component="a"
                            href={record.storefrontUrl!}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {t("actions.view_storefront")}
                          </Button>
                        ) : null}
                        {canPublish(record) && onPublish ? (
                          <Button
                            size="small"
                            variant="text"
                            disabled={busy}
                            onClick={() => onPublish(record)}
                          >
                            {t("actions.publish")}
                          </Button>
                        ) : null}
                        {canUnpublish(record) && onUnpublish ? (
                          <Button
                            size="small"
                            variant="text"
                            disabled={busy}
                            onClick={() => onUnpublish(record)}
                          >
                            {t("actions.unpublish")}
                          </Button>
                        ) : null}
                        {onRetrySync ? (
                          <Button
                            size="small"
                            variant="text"
                            disabled={busy || syncing}
                            onClick={() => onRetrySync(record)}
                          >
                            {t("actions.retry_sync")}
                          </Button>
                        ) : null}
                        {onDelete ? (
                          <IconButton
                            size="small"
                            className={styles.moreButton}
                            aria-label={t("actions.more")}
                            onClick={(event) => handleOpenMenu(event, record)}
                          >
                            <MoreHorizontal size={16} />
                          </IconButton>
                        ) : null}
                      </Stack>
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
        {onDelete && menuState ? (
          <MenuItem
            onClick={() => {
              const target = menuState.product;
              handleCloseMenu();
              onDelete(target);
            }}
            sx={{ color: "error.main" }}
          >
            {t("actions.delete")}
          </MenuItem>
        ) : null}
      </Menu>
    </div>
  );
}
