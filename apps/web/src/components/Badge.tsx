import type { ReactNode } from "react";

type BadgeVariant = "pass" | "fail" | "neutral";

const variantClasses: Record<BadgeVariant, string> = {
  pass: "bg-green-100 text-green-800 border-green-300",
  fail: "bg-red-100 text-red-800 border-red-300",
  neutral: "bg-gray-100 text-gray-800 border-gray-300",
};

type BadgeProps = {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: "sm" | "lg";
  className?: string;
};

export default function Badge({
  children,
  variant = "neutral",
  size = "sm",
  className = "",
}: BadgeProps) {
  const sizeClass =
    size === "lg" ? "px-4 py-2 text-lg font-bold" : "px-2 py-0.5 text-xs font-medium";

  return (
    <span
      className={`inline-flex items-center rounded border ${variantClasses[variant]} ${sizeClass} ${className}`}
    >
      {children}
    </span>
  );
}

export function resultVariant(result: "PASS" | "FAIL"): BadgeVariant {
  return result === "PASS" ? "pass" : "fail";
}
