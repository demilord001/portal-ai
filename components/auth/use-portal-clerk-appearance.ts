"use client";

import * as React from "react";
import type { ComponentProps } from "react";
import type { SignIn } from "@clerk/nextjs";
import { useTheme } from "next-themes";

type ClerkAppearance = NonNullable<ComponentProps<typeof SignIn>["appearance"]>;

const emptySubscribe = () => () => {};

const FONT_STACK =
  "var(--font-inter), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export function usePortalClerkAppearance(): ClerkAppearance {
  const { resolvedTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";

  return React.useMemo<ClerkAppearance>(
    () => ({
      options: {
        elevation: "flush",
        logoPlacement: "none",
        socialButtonsPlacement: "top",
        socialButtonsVariant: "blockButton",
        termsPageUrl: "#terms",
        privacyPageUrl: "#privacy",
      },
      variables: {
        colorPrimary: isDark ? "#2fa57a" : "#0e7a55",
        colorPrimaryForeground: isDark ? "#07130e" : "#ffffff",
        colorBackground: isDark ? "#151b23" : "#ffffff",
        colorForeground: isDark ? "#eef0f2" : "#101b2d",
        colorMuted: isDark ? "#0d1117" : "#f6f5f1",
        colorMutedForeground: isDark ? "#9aa3af" : "#5b6472",
        colorNeutral: isDark ? "#eef0f2" : "#101b2d",
        colorInput: isDark ? "#151b23" : "#ffffff",
        colorInputForeground: isDark ? "#eef0f2" : "#101b2d",
        colorBorder: isDark ? "#27303b" : "#e3e1d8",
        colorRing: isDark ? "#2fa57a" : "#0e7a55",
        colorDanger: isDark ? "#e07777" : "#a93535",
        colorSuccess: isDark ? "#2fa57a" : "#0e7a55",
        colorWarning: isDark ? "#d99a3a" : "#92530e",
        fontFamily: FONT_STACK,
        fontFamilyButtons: FONT_STACK,
        borderRadius: "12px",
      },
      elements: {
        rootBox: "w-full",
        cardBox: "w-full shadow-none border-0 bg-transparent",
        card: "w-full shadow-none border-0 bg-transparent p-0 gap-5",
        header: "text-left gap-1",
        headerTitle: "text-base font-semibold tracking-[-0.01em] text-ink",
        headerSubtitle: "text-sm text-muted",
        main: "gap-4",
        socialButtonsBlockButton:
          "h-11 rounded-[12px] border border-line bg-bg text-ink font-medium shadow-none transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green",
        socialButtonsBlockButtonText: "text-sm font-medium text-ink",
        dividerLine: "bg-line",
        dividerText: "text-xs uppercase tracking-wide text-muted",
        formFieldLabel: "text-sm font-medium text-ink",
        formFieldInput:
          "h-12 rounded-[12px] border border-line bg-surface px-3.5 text-base text-ink shadow-none placeholder:text-muted focus:border-green focus:ring-2 focus:ring-green/20",
        formFieldInputShowPasswordButton:
          "text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-green",
        formFieldErrorText: "text-xs font-medium text-danger",
        formButtonPrimary:
          "h-12 rounded-[12px] border border-transparent bg-green text-green-ink text-[15px] font-medium shadow-none transition-colors hover:bg-green-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green",
        formResendCodeLink: "text-sm font-medium text-green hover:underline",
        identityPreview:
          "rounded-[12px] border border-line bg-bg px-3.5 py-2.5 shadow-none",
        identityPreviewText: "text-sm text-ink",
        identityPreviewEditButton: "text-sm font-medium text-green",
        alert:
          "rounded-[12px] border border-danger/30 bg-danger-tint px-3.5 py-2.5 text-danger",
        alertText: "text-sm text-danger",
        otpCodeFieldInput:
          "h-12 rounded-[12px] border border-line bg-surface text-ink shadow-none focus:border-green",
        footer: "bg-transparent pt-2",
        footerAction: "hidden",
        userButtonPopoverCard:
          "rounded-[16px] border border-line bg-surface shadow-none",
        userButtonPopoverActionButton: "text-ink hover:bg-bg",
        userButtonPopoverActionButtonText: "text-sm text-ink",
        userButtonPopoverActionButtonIcon: "text-muted",
        userButtonPopoverFooter: "border-t border-line bg-surface",
      },
    }),
    [isDark]
  );
}
