"use client";

import { useState } from "react";
import { Clipboard, Printer, Truck } from "lucide-react";
import type { OrderRecord } from "@/types/order";
import { useLanguage } from "@/i18n/useLanguage";
import { getOrderLandmark } from "@/lib/orders/orderMetadata";
import styles from "./DispatchSlipActions.module.css";

type Props = { order: OrderRecord };

function buildSlip(order: OrderRecord, landmark: string, lang: "en" | "hi") {
  const lines = [
    "Order Code: " + order.order_code,
    "Customer: " + order.customer_name,
    "Phone: " + order.customer_phone,
    "Address: " + order.delivery_address,
  ];
  if (landmark) lines.push("Landmark: " + landmark);
  lines.push("Items:");
  for (const item of order.order_items ?? []) {
    lines.push(`- ${item.product_name} (${item.pack_size || "—"}) x ${item.qty}`);
  }
  lines.push("COD Amount to collect: " + new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  }).format(order.mrp_total));
  return lines.join("\n");
}

export default function DispatchSlipActions({ order }: Props) {
  const { t, lang } = useLanguage();
  const [feedback, setFeedback] = useState("");
  const landmark = getOrderLandmark(order.notes);
  const slipText = buildSlip(order, landmark, lang);

  const copySlip = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(slipText);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = slipText;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        textarea.remove();
        if (!copied) throw new Error("Clipboard unavailable");
      }
      setFeedback(t("dispatchSlipCopied"));
    } catch {
      setFeedback(t("dispatchSlipCopyFailed"));
    }
  };

  return (
    <section data-testid="dispatch-slip-actions" className={`mt-3 ${styles.printRoot}`}>
      <div className={`rounded-xl ${styles.slipSheet}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
          <h3 className="flex items-center gap-2 text-xs font-extrabold text-white"><Truck size={14} aria-hidden="true" />{t("dispatchSlipTitle")}</h3>
          <span className="break-all text-[10px] font-bold text-teal-100">{order.order_code}</span>
        </div>
        <dl className="mt-3 grid min-w-0 gap-2 text-[11px]">
          <div className={styles.slipLine}><dt className="text-white/55">{t("orderCustomer")}</dt><dd className="break-words font-semibold text-white">{order.customer_name}</dd></div>
          <div className={styles.slipLine}><dt className="text-white/55">{t("mobileNumber")}</dt><dd className="break-all font-semibold text-white">{order.customer_phone}</dd></div>
          <div className={styles.slipLine}><dt className="text-white/55">{t("deliveryAddress")}</dt><dd className="break-words font-semibold text-white">{order.delivery_address}</dd></div>
          {landmark && <div className={styles.slipLine}><dt className="text-white/55">{t("addressLandmarkLine")}</dt><dd className="break-words font-semibold text-white">{landmark}</dd></div>}
        </dl>
        <div className="mt-3 border-t border-white/10 pt-3">
          <p className="text-[10px] font-bold text-white/60">{t("receiptItems")}</p>
          <ul className="mt-2 space-y-1 text-[11px] text-white/85">
            {(order.order_items ?? []).map((item, index) => <li key={item.id ?? item.product_id + index} className="break-words">• {item.product_name} · {item.pack_size || "—"} × {item.qty}</li>)}
          </ul>
        </div>
        <p className="mt-3 border-t border-white/10 pt-3 text-xs font-extrabold text-teal-100">{t("dispatchCodCollect")}: {new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(order.mrp_total)}</p>
        <div className={`mt-3 ${styles.actions} no-print`}>
          <button type="button" data-testid="copy-rider-slip" onClick={() => void copySlip()} className="focus-visible:amber inline-flex min-h-10 items-center gap-2 rounded-lg border border-teal-100/20 bg-teal-100/[0.07] px-3 text-[11px] font-bold text-teal-50"><Clipboard size={13} aria-hidden="true" />{t("dispatchCopySlip")}</button>
          <button type="button" data-testid="print-packing-slip" onClick={() => window.print()} className="focus-visible:amber inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/[0.045] px-3 text-[11px] font-bold text-white"><Printer size={13} aria-hidden="true" />{t("dispatchPrintSlip")}</button>
        </div>
        {feedback && <p role="status" data-testid="dispatch-slip-feedback" className="mt-2 text-[10px] text-teal-100">{feedback}</p>}
      </div>
    </section>
  );
}
