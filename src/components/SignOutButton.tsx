import { logoutAction } from "@/app/actions/auth";

/** Signing out has to be reachable from the account pages, not just the header menu. */
export function SignOutButton({
  className = "",
  fullWidth = false,
}: {
  className?: string;
  fullWidth?: boolean;
}) {
  return (
    <form action={logoutAction} className={className}>
      <button
        type="submit"
        className={`${
          fullWidth ? "w-full " : ""
        }rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100 transition`}
      >
        Log out
      </button>
    </form>
  );
}
