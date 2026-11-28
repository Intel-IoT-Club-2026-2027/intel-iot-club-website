import React from "react";
import Link from "next/link";

type ButtonVariant = "primary" | "ghost";

interface ButtonBaseProps {
  variant?: ButtonVariant;
  children: React.ReactNode;
  className?: string;
}

interface ButtonAsButton extends ButtonBaseProps {
  href?: undefined;
  type?: "button" | "submit" | "reset";
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
}

interface ButtonAsLink extends ButtonBaseProps {
  href: string;
  type?: undefined;
  onClick?: undefined;
  disabled?: undefined;
}

type ButtonProps = ButtonAsButton | ButtonAsLink;

/* Variant style maps — all values from CSS tokens, never hardcoded hex */
const variantStyles: Record<ButtonVariant, string> = {
  primary: [
    "bg-[var(--accent)] text-white font-semibold",
    "border border-[var(--accent)]",
    "hover:bg-[var(--accent-hover)] hover:shadow-xs hover:border-[var(--accent-hover)]",
    "active:translate-y-px active:scale-[0.98] active:brightness-95",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
  ].join(" "),

  ghost: [
    "bg-transparent text-ink",
    "border border-border",
    "hover:border-accent hover:text-accent hover:bg-[var(--bg-card)]",
    "active:translate-y-px active:scale-[0.98]",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  ].join(" "),
};

const baseStyles = [
  "inline-flex items-center justify-center",
  "px-5 py-2.5",
  "text-sm font-medium leading-none",
  "rounded-[var(--radius-control)]",
  "transition-all duration-200",
  "cursor-pointer select-none",
  "no-underline",
].join(" ");

export function Button({
  variant = "primary",
  children,
  className = "",
  ...rest
}: ButtonProps) {
  const classes = [baseStyles, variantStyles[variant], className].join(" ");

  if ("href" in rest && rest.href !== undefined) {
    return (
      <Link href={rest.href} className={classes}>
        {children}
      </Link>
    );
  }

  const { type = "button", onClick, disabled } = rest as ButtonAsButton;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={classes}
    >
      {children}
    </button>
  );
}
