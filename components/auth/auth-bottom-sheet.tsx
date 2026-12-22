"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, LogIn, Shield, UserPlus } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  DemoCredentialsList,
  LoginFields,
  LoginOAuthButtons,
  TwoFactorFields,
  useLoginForm,
  type DemoCredential,
  type OAuthEnabled,
} from "@/components/auth/login-form";
import {
  RegisterFields,
  RegisterOAuthButtons,
  RegisterTermsNotice,
  useRegisterForm,
} from "@/components/auth/register-form";

type AuthSheetMode = "choice" | "login" | "register";

export interface OpenAuthSheetDetail {
  mode?: AuthSheetMode;
  reason?: string;
  redirectTo?: string | null;
}

interface AuthBottomSheetProps {
  locale: string;
  oauthEnabled: OAuthEnabled;
  demoCredentials: DemoCredential[];
  emailVerificationRequired: boolean;
}

export function AuthBottomSheet({
  locale,
  oauthEnabled,
  demoCredentials,
  emailVerificationRequired,
}: AuthBottomSheetProps) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthSheetMode>("choice");
  const [reason, setReason] = useState<string | null>(null);
  const [redirectTo, setRedirectTo] = useState<string | null>(null);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const custom = event as CustomEvent<OpenAuthSheetDetail | undefined>;
      const detail = custom.detail ?? {};
      setMode(detail.mode ?? "choice");
      setReason(detail.reason ?? null);
      setRedirectTo(detail.redirectTo ?? null);
      setOpen(true);
    };

    window.addEventListener("storify:open-auth-sheet", handleOpen);
    return () => {
      window.removeEventListener("storify:open-auth-sheet", handleOpen);
    };
  }, []);

  const closeSheet = () => {
    setOpen(false);
  };

  const loginState = useLoginForm({
    locale,
    redirectTo,
    onSuccess: closeSheet,
  });

  const registerState = useRegisterForm({
    locale,
    emailVerificationRequired,
    redirectTo,
    onSuccess: closeSheet,
  });

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      loginState.setError(null);
      registerState.setError(null);
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto w-full max-w-lg rounded-t-3xl border-t border-border/50 px-5 pb-8 pt-2 max-h-[88dvh] overflow-y-auto"
      >
        {mode === "choice" && (
          <div className="space-y-5 pt-2">
            <SheetHeader className="p-0 text-center">
              <SheetTitle className="text-xl font-bold tracking-tight">
                {t("auth.welcomeBack")}
              </SheetTitle>
              <SheetDescription className="text-sm text-muted-foreground">
                {reason || "Sign in or create an account to continue."}
              </SheetDescription>
            </SheetHeader>

            <div className="grid gap-3 pt-1">
              <Button
                type="button"
                size="lg"
                className="h-12 w-full rounded-xl text-base font-semibold"
                onClick={() => setMode("login")}
              >
                <LogIn className="h-4 w-4" />
                {t("auth.signIn")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-12 w-full rounded-xl bg-transparent text-base font-semibold"
                onClick={() => setMode("register")}
              >
                <UserPlus className="h-4 w-4" />
                {t("auth.createAccount")}
              </Button>
            </div>
          </div>
        )}

        {mode === "login" && (
          <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-1.5 rounded-full px-2.5 text-xs text-muted-foreground"
                onClick={() => setMode("choice")}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className="text-xs font-medium text-foreground underline underline-offset-4 hover:text-primary"
              >
                {t("auth.createAccount")}
              </button>
            </div>

            {loginState.requires2FA ? (
              <div className="space-y-4">
                <SheetHeader className="p-0 text-center">
                  <div className="mx-auto mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Shield className="h-5 w-5" />
                  </div>
                  <SheetTitle className="text-xl font-bold">
                    {t("auth.twoFactorTitle")}
                  </SheetTitle>
                  <SheetDescription>
                    {t("auth.twoFactorDescription")}
                  </SheetDescription>
                </SheetHeader>
                <TwoFactorFields state={loginState} error={loginState.error} />
                <Button
                  type="button"
                  variant="link"
                  className="w-full"
                  onClick={loginState.cancel2FA}
                >
                  {t("auth.backToLogin")}
                </Button>
              </div>
            ) : (
              <>
                <SheetHeader className="p-0 text-center">
                  <SheetTitle className="text-xl font-bold">
                    {t("auth.signIn")}
                  </SheetTitle>
                  {reason && (
                    <SheetDescription className="text-xs text-muted-foreground">
                      {reason}
                    </SheetDescription>
                  )}
                </SheetHeader>
                <LoginOAuthButtons
                  state={loginState}
                  oauthEnabled={oauthEnabled}
                  dividerClassName="bg-background"
                />
                <LoginFields state={loginState} error={loginState.error} />
                {demoCredentials.length > 0 && (
                  <div className="pt-2">
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      Demo accounts
                    </p>
                    <DemoCredentialsList
                      state={loginState}
                      credentials={demoCredentials}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {mode === "register" && (
          <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-1.5 rounded-full px-2.5 text-xs text-muted-foreground"
                onClick={() => setMode("choice")}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
              <button
                type="button"
                onClick={() => setMode("login")}
                className="text-xs font-medium text-foreground underline underline-offset-4 hover:text-primary"
              >
                {t("auth.signIn")}
              </button>
            </div>

            <SheetHeader className="p-0 text-center">
              <SheetTitle className="text-xl font-bold">
                {t("auth.createAccount")}
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground">
                {reason || t("auth.createAccountDescription")}
              </SheetDescription>
            </SheetHeader>

            <RegisterOAuthButtons
              state={registerState}
              oauthEnabled={oauthEnabled}
              dividerClassName="bg-background"
            />
            <RegisterFields state={registerState} />
            <RegisterTermsNotice />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
