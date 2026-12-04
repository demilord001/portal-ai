import * as React from "react";
import { cn } from "@/lib/cn";

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  error?: boolean;
}

function Textarea({
  className,
  error = false,
  "aria-invalid": ariaInvalid,
  ...props
}: TextareaProps) {
  const isInvalid = error || ariaInvalid === true || ariaInvalid === "true";

  return (
    <textarea
      data-slot="textarea"
      aria-invalid={isInvalid || undefined}
      className={cn(
        "flex min-h-[112px] w-full rounded-[12px] border border-line bg-surface px-3.5 py-3 text-base leading-[1.55] text-ink transition-colors duration-150 placeholder:text-muted focus-visible:border-green focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger aria-invalid:focus-visible:border-danger aria-invalid:focus-visible:outline-danger",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
