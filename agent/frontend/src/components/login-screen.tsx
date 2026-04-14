import { useLogin, usePrivy } from "@privy-io/react-auth";

export function LoginScreen() {
  const { ready } = usePrivy();
  const { login } = useLogin();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-950 via-gray-900 to-indigo-950">
      <div className="w-full max-w-md px-6">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-10 shadow-2xl backdrop-blur-xl">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-white">
              WireAgent
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Sign in to continue
            </p>
          </div>

          <button
            disabled={!ready}
            onClick={() =>
              login({
                loginMethods: ["email", "wallet"],
              })
            }
            className="w-full cursor-pointer rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {ready ? "Sign in" : "Loading…"}
          </button>

          <p className="mt-6 text-center text-xs text-gray-500">
            Email or external wallet supported
          </p>
        </div>
      </div>
    </div>
  );
}
