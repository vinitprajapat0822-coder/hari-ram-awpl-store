import type { Metadata } from "next";
import ResetPasswordForm from "@/components/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password | HariRam AWPL Hub",
  description: "Set a new password for your HariRam AWPL Hub customer account.",
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
