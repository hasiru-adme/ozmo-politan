import { redirect } from "next/navigation";

// Accounts are by invitation only (Admin → Clients).
export default function SignupPage() {
  redirect("/login");
}
