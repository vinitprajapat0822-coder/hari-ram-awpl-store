/**
 * Public-safe storefront configuration.
 * Seller contact destinations are supplied only by deployment configuration;
 * no contact number or supplier identity belongs in client source or copy.
 */
export const storefrontConfig = {
  storeName: "Hari Ram AWPL Store",
  businessModel: "RESELLER_MARKETPLACE" as const,
  independentStoreDisclosure:
    "This is an independently operated product catalogue and order-enquiry storefront. It is not the official AWPL corporate website. No AWPL seller authorisation or affiliation is asserted by this notice.",
  orderAcceptanceDisclosure:
    "Sending an enquiry or WhatsApp message is not acceptance of an order. The seller must separately confirm the current MRP, product availability, delivery details and acceptance.",
} as const;
