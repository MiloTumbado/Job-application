import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AxiosError } from "axios";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await login(email, password);
      navigate("/");
    } catch (error) {
      if (error instanceof AxiosError) {
        if (error.response?.status === 429) {
          setError("Demasiados intentos. Espera 15 minutos e inténtalo otra vez.");
          return;
        }
      }

      setError("Credenciales inválidas");
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <h1>Job Application Tracker</h1>
        <p>Inicia sesión para ver tu pipeline de entrevistas.</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {error ? <span className="error">{error}</span> : null}
          <button type="submit">Entrar</button>
        </form>
        <Link to="/register">Crear cuenta</Link>
      </section>
    </main>
  );
}
