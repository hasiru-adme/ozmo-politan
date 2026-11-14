"use client";

import { useRouter } from "next/navigation";
import PackagesSection from "@/components/PackagesSection";

export default function PackagesWithCheckout() {
  const router = useRouter();

  return (
    <PackagesSection
      onChoose={(info) => {
        localStorage.setItem("selectedPackage", JSON.stringify(info));
        router.push("/signup");
      }}
    />
  );
}