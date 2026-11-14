"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PendingChoiceRedirect() {
  const router = useRouter();

  useEffect(() => {
    if (localStorage.getItem("selectedPackage")) {
      router.replace("/dashboard/checkout");
    }
  }, [router]);

  return null;
}