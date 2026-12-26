"use client";

import { Printer, ReceiptText } from "lucide-react";
import type { OrderRecord } from "@/types/order";
import { useLanguage } from "@/i18n/useLanguage";
import { getOrderLandmark, getOrderAddressLabel } from "@/lib/orders/orderMetadata";
import styles from "./OrderSummaryReceipt.module.css";

type Props = { order: OrderRecord };

export default function OrderSummaryReceipt({ order }: Props) {
  const { t, lang, formatDate } = useLanguage();
  const currency = new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  });
  const landmark = getOrderLandmark(order.notes);
  const addressLabel = getOrderAddressLabel(order.notes);

  return (
    <section className={styles.printRoot} data-testid="order-summary-receipt">
      <div className={`glass-card ${styles.receiptCard}`}>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-100/75">{t("orderReceiptTitle")}</p>
            <h2 className="mt-1 break-all text-xl font-black text-white">{order.order_code}</h2>
            <p className="mt-1 text-[10px] text-white/60">{formatDate(order.created_at)}</p>
          </div>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-teal-100/20 bg-teal-100/10 text-teal-100"><ReceiptText size={18} aria-hidden="true" /></span>
        </div>
        <div className="mt-4 grid min-w-0 gap-2 text-xs sm:grid-cols-2">
          <p className="break-words"><span className="text-white/55">{t("orderCustomer")}: </span><strong className="text-white">{order.customer_name}</strong></p>
          <p className="break-all"><span className="text-white/55">{t("mobileNumber")}: </span><strong className="text-white">{order.customer_phone}</strong></p>
          <p className="break-words sm:col-span-2"><span className="text-white/55">{t("deliveryAddress")}: </span><strong className="text-white">{addressLabel ? t(addressLabel === "home" ? "addressTagHome" : addressLabel === "shop" ? "addressTagShop" : "addressTagOffice") + " · " : ""}{order.delivery_address}</strong></p>
          {landmark && <p className="break-words sm:col-span-2"><span className="text-white/55">{t("addressLandmarkLine")}: </span><strong className="text-white">{landmark}</strong></p>}
        </div>
        <div className="mt-4 border-t border-white/10 pt-4">
          <h3 className="text-xs font-extrabold text-white">{t("receiptItems")}</h3>
          <div className={`mt-3 ${styles.receiptRows}`}>
            {(order.order_items ?? []).map((item, index) => (
              <div key={item.id ?? item.product_id + index} className={`text-xs ${styles.receiptLine}`}>
                <div className="min-w-0">
                  <p className="break-words font-bold text-white">{item.product_name}</p>
                  <p className="mt-1 text-[10px] text-white/55">{item.pack_size || "—"} · {t("quantity")}: {item.qty}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">{item.unit_offer_price != null ? <><del className="text-[10px] text-white/55">{currency.format(item.unit_mrp * item.qty)}</del><strong className="text-white">{currency.format(item.unit_offer_price * item.qty)}</strong></> : <strong className="text-white">{currency.format(item.unit_mrp * item.qty)}</strong>}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
          <span className="text-xs font-bold text-white">{t("totalMrp")}</span>
          <div data-testid="order-summary-price" className="flex flex-col items-end">{order.offer_total != null ? <><del className="text-[11px] text-white/55">{currency.format(order.mrp_total)}</del><strong data-testid="receipt-offer-total" className="text-lg font-black text-teal-100">{currency.format(order.offer_total)}</strong></> : <strong className="text-lg font-black text-teal-100">{currency.format(order.mrp_total)}</strong>}</div>
        </div>
        <div data-testid="receipt-cod-label" className="mt-4 rounded-xl border border-teal-100/20 bg-teal-100/[0.07] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-teal-100/70">{t("paymentMethod")}</p>
          <p className="mt-1 text-sm font-extrabold text-white">COD — {t("receiptCodDirectSeller")}</p>
        </div>
        <div className={`mt-4 ${styles.screenActions} no-print`}>
          <button type="button" data-testid="receipt-print-button" onClick={() => window.print()} className="focus-visible:amber inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.045] px-4 text-xs font-bold text-white hover:bg-white/10">
            <Printer size={14} aria-hidden="true" />{t("receiptPrintButton")}
          </button>
        </div>
      </div>
    </section>
  );
}
