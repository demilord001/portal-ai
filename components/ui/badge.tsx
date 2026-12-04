import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-full border border-transparent px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap [&_svg]:pointer-events-none [&_svg]:size-3",
  {
    variants: {
      variant: {
        green: "bg-green text-green-ink",
        tint: "bg-tint text-green",
        warning: "bg-warning-tint text-warning",
        danger: "bg-danger-tint text-danger",
        neutral: "border-line bg-bg text-muted",
        default: "bg-green text-green-ink",
        secondary: "bg-tint text-green",
        destructive: "bg-danger-tint text-danger",
        outline: "border-line bg-transparent text-ink",
        ghost: "bg-transparent text-muted",
        link: "bg-transparent text-green underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "green",
    },
  }
);

function Badge({
  className,
  variant = "green",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  });
}

export { Badge, badgeVariants };
