"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export default function RefreshOnVisit() {
  const router = useRouter();
  const hasBeenVisible = useRef(false);

  useEffect(() => {
    if (hasBeenVisible.current) {
      router.refresh();
    } else {
      hasBeenVisible.current = true;
    }
  }, [router]);

  return null;
}
