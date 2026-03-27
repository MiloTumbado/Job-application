import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await register(name, email, password);
      navigate("/");
    } catch {
      setError("No se pudo crear la cuenta");
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <h1>Crear cuenta</h1>
        <p>Empieza a trackear tus aplicaciones hoy.</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Nombre
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {error ? <span className="error">{error}</span> : null}
          <button type="submit">Crear cuenta</button>
        </form>
        <Link to="/login">Ya tengo cuenta</Link>
      </section>
    </main>
  );
}
