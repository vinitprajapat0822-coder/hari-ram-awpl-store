import type { Metadata } from "next";
import LoginExperience from "@/components/LoginExperience";

export const metadata: Metadata = {
  title: "Customer Login | HariRam AWPL Hub",
  description: "Secure customer sign-in and registration for the HariRam AWPL Hub.",
};

export default function LoginPage() {
  return <LoginExperience />;
}
