import { Link, useNavigate } from "react-router-dom";
import { useAuthViewModel } from "../viewmodels/useAuthViewModel";
import "./AuthPage.css";

type AuthPageProps = {
  mode: "login" | "register";
};


export default function AuthPage({ mode }: AuthPageProps) {
  const isRegister = mode === "register";
  const vm = useAuthViewModel();
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    if (isRegister) {
      await vm.handleRegister({
        firstName: String(form.get("firstname") ?? ""),
        lastName: String(form.get("lastname") ?? ""),
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
        passwordConfirm: String(form.get("passwordConfirm") ?? ""),
      });

      navigate("/tournaments", { replace: true });
    } else {
      await vm.handleLogin({
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? "")
      });

      navigate("/tournaments", { replace: true });
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <header className="auth-card__header">
          <p className="auth-card__eyebrow">IIS Project</p>
          <h1 id="auth-title">{isRegister ? "Create your account" : "Welcome back"}</h1>
          <p className="auth-card__description">
            {isRegister
              ? "Join the community and get started."
              : "Sign in to continue to your account."}
          </p>
        </header>

        <form className="auth-form" id="auth-form" onSubmit={handleSubmit} method="post">
          {isRegister && (
            <div className="auth-form__names">
              <div className="auth-form__field">
                <label htmlFor="auth-firstname">First name</label>
                <input
                  autoComplete="given-name"
                  id="auth-firstname"
                  name="firstname"
                  placeholder="First name"
                  type="text"
                />
              </div>
              <div className="auth-form__field">
                <label htmlFor="auth-lastname">Last name</label>
                <input
                  autoComplete="family-name"
                  id="auth-lastname"
                  name="lastname"
                  placeholder="Last name"
                  type="text"
                />
              </div>
            </div>
          )}

          <div className="auth-form__field">
            <label htmlFor="auth-email">Email address</label>
            <input
              autoComplete="email"
              id="auth-email"
              name="email"
              placeholder="you@example.com"
              type="email"
            />
          </div>

          <div className="auth-form__field">
            <label htmlFor="auth-password">Password</label>
            <input
              autoComplete={isRegister ? "new-password" : "current-password"}
              id="auth-password"
              name="password"
              placeholder="Enter your password"
              type="password"
            />
          </div>

          {isRegister && (
            <div className="auth-form__field">
              <label htmlFor="auth-password-confirm">Confirm password</label>
              <input
                autoComplete="new-password"
                id="auth-password-confirm"
                name="passwordConfirm"
                placeholder="Enter your password again"
                type="password"
              />
            </div>
          )}

          <button className="auth-form__submit" type="submit">
            {isRegister ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="auth-card__switch">
          {isRegister ? "Already have an account?" : "New to IIS Project?"}{" "}
          <Link className="auth-card__link" to={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}