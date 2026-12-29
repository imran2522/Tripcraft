"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./site-header.module.css";

const menuItems = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#plan", label: "Your trip" },
  { href: "/share/example-istanbul-3-days", label: "Example itinerary" },
  { href: "/trips", label: "My trips" },
];

export default function MobileMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <div className={styles.mobileMenu}>
      <button
        className={styles.menuButton}
        type="button"
        aria-label={open ? "Close main menu" : "Open main menu"}
        aria-expanded={open}
        aria-controls="mobile-main-navigation"
        onClick={() => setOpen((current) => !current)}
      >
        <span className={`${styles.menuLine} ${open ? styles.menuLineOpen : ""}`} />
        <span className={`${styles.menuLine} ${open ? styles.menuLineOpen : ""}`} />
        <span className={`${styles.menuLine} ${open ? styles.menuLineOpen : ""}`} />
      </button>
      {open ? (
        <nav
          id="mobile-main-navigation"
          className={styles.mobileNav}
          aria-label="Mobile main navigation"
        >
          {menuItems.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
