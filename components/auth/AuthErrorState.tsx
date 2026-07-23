import { WarningCircle } from "@phosphor-icons/react/ssr";

export function AuthErrorState({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="auth-error" role="alert" aria-live="polite">
      <WarningCircle className="size-4 shrink-0" weight="fill" />
      <span>{message}</span>
    </div>
  );
}
