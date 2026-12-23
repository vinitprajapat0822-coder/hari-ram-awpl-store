export type EnquiryStatus = "new" | "replied" | "converted_to_order" | "closed";

export type CustomerEnquiry = {
  id: string;
  enquiry_code: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  product_id: string | null;
  topic: string;
  message: string;
  language: "en" | "hi";
  status: EnquiryStatus;
  created_at: string;
};
