"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, LogIn, Shield, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SheetClose, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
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
import { type Locale } from "@/config/i18n.config";

interface AccountDrawerContentProps {
  locale: Locale;
  close: () => void;
  oauthEnabled: OAuthEnabled;
  /** Empty unless the deployment runs with DEMO_MODE — see `demoLoginCredentials`. */
  demoCredentials: DemoCredential[];
  emailVerificationRequired: boolean;
}

type SheetStep = "choose" | "signin" | "register";

export function AccountDrawerContent({
  locale,
  close,
  oauthEnabled,
  demoCredentials,
  emailVerificationRequired,
}: AccountDrawerContentProps) {
  const t = useTranslations();
  const [step, setStep] = useState<SheetStep>("choose");

  const loginState = useLoginForm({ locale, onSuccess: close });
  const registerState = useRegisterForm({
    locale,
    emailVerificationRequired,
    onSuccess: close,
  });

  const showDemoCredentials = demoCredentials.length > 0;

  const title = loginState.requires2FA
    ? t("auth.twoFactorTitle")
    : step === "signin"
      ? t("auth.signIn")
      : step === "register"
        ? t("auth.signUp")
        : t("common.account");

  return (
    <div className="flex min-h-full flex-col pb-[env(safe-area-inset-bottom)]">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        {!loginState.requires2FA && step !== "choose" ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setStep("choose")}
            className="h-9 w-9 shrink-0 rounded-full"
            aria-label="Back to account options"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        ) : null}
        <SheetTitle className="min-w-0 flex-1 truncate text-base font-bold">
          {title}
        </SheetTitle>
        <SheetClose className="grid h-9 w-9 shrink-0 place-items-center rounded-full border bg-muted/60 text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95">
          <X className="h-[18px] w-[18px]" />
          <span className="sr-only">{t("common.close")}</span>
        </SheetClose>
      </div>

      {loginState.requires2FA ? (
        <div className="px-5 py-5">
          <div className="mb-4 flex flex-col items-center gap-2 text-center">
            <Shield className="h-10 w-10 text-primary" />
            <p className="text-sm text-muted-foreground">
              {t("auth.twoFactorDescription")}
            </p>
          </div>
          <TwoFactorFields state={loginState} error={loginState.error} />
          <Button
            variant="link"
            className="mt-2 w-full"
            onClick={loginState.cancel2FA}
          >
            {t("auth.backToLogin")}
          </Button>
        </div>
      ) : step === "choose" ? (
        <div className="space-y-4 px-5 py-6">
          <div className="space-y-1 text-center">
            <p className="text-base font-semibold text-foreground">
              Welcome to your account
            </p>
            <p className="text-xs text-muted-foreground">
              Sign in to track orders, save favorites, and check out faster, or create a new account.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-1">
            <Button
              type="button"
              onClick={() => setStep("signin")}
              className="h-11 w-full gap-2 rounded-full font-semibold active:scale-[0.98]"
            >
              <LogIn className="h-4 w-4" />
              Login
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep("register")}
              className="h-11 w-full gap-2 rounded-full border-border/70 bg-background/60 font-semibold backdrop-blur-md active:scale-[0.98]"
            >
              <UserPlus className="h-4 w-4" />
              Create account
            </Button>
          </div>
        </div>
      ) : step === "signin" ? (
        <div className="px-5 py-5">
          <LoginOAuthButtons
            state={loginState}
            oauthEnabled={oauthEnabled}
            dividerClassName="bg-background"
          />
          <LoginFields state={loginState} error={loginState.error} />

          <div className="mt-4 text-center text-xs text-muted-foreground">
            New here?{" "}
            <button
              type="button"
              onClick={() => setStep("register")}
              className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
            >
              Create account
            </button>
          </div>

          {showDemoCredentials && (
            <>
              <Separator className="my-5" />
              <div className="mb-2">
                <p className="text-sm font-semibold">
                  Demo account login credentials
                </p>
                <p className="text-xs text-muted-foreground">
                  Select a role to fill the login form.
                </p>
              </div>
              <DemoCredentialsList
                state={loginState}
                credentials={demoCredentials}
              />
            </>
          )}
        </div>
      ) : (
        <div className="px-5 py-5">
          <RegisterOAuthButtons
            state={registerState}
            oauthEnabled={oauthEnabled}
            dividerClassName="bg-background"
          />
          <RegisterFields state={registerState} />
          <div className="mt-4 text-center text-xs text-muted-foreground">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => setStep("signin")}
              className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
            >
              Login
            </button>
          </div>
          <div className="pt-4">
            <RegisterTermsNotice />
          </div>
        </div>
      )}
    </div>
  );
}
