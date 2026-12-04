import * as React from "react";
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-[12px] border font-medium whitespace-nowrap transition-colors duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "border-transparent bg-green text-green-ink hover:bg-green-hover",
        outline: "border-line bg-transparent text-ink hover:bg-surface",
        ghost: "border-line bg-surface text-ink hover:bg-bg",
        default:
          "border-transparent bg-green text-green-ink hover:bg-green-hover",
        secondary: "border-transparent bg-tint text-ink hover:bg-tint/80",
        destructive:
          "border-danger/30 bg-danger-tint text-danger hover:bg-danger-tint/80",
        link: "border-transparent bg-transparent text-green underline-offset-4 hover:underline",
      },
      size: {
        md: "h-12 px-5 text-[15px]",
        sm: "h-10 px-3.5 text-sm after:absolute after:-inset-y-0.5 after:inset-x-0 after:content-['']",
        default: "h-12 px-5 text-[15px]",
        xs: "h-8 px-2.5 text-xs",
        lg: "h-12 px-6 text-base",
        icon: "size-10",
        "icon-xs": "size-8",
        "icon-sm": "size-10",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends ButtonPrimitive.Props,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

function Button({
  className,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading && (
        <Loader2
          className="size-4 animate-spin motion-reduce:animate-none"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      )}
      {children}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
