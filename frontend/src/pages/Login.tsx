import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import api from '../services/api';
import { supabase } from '../services/supabase';
import { getApiErrorMessage } from '../utils/errorUtils';
import './Login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const logout = useAuthStore((state) => state.logout);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    let signedIn = false;

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data.session) throw new Error('Supabase Auth returned no session');
      signedIn = true;

      const response = await api.get('/auth/me');
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) throw new Error('Supabase Auth session expired during login');
      setAuth(sessionData.session.access_token, response.data);
      navigate('/');
    } catch (err: any) {
      if (signedIn) {
        try {
          const { error: signOutError } = await supabase.auth.signOut();
          if (signOutError) console.error('Unable to clear Supabase Auth session after login failure:', signOutError);
        } catch (signOutError) {
          console.error('Unable to clear Supabase Auth session after login failure:', signOutError);
        }
        logout();
      }
      setError(getApiErrorMessage(err, 'Login mislukt'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h1>CARTIS 2.0</h1>
        <h2>Inloggen</h2>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">E-mailadres</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Wachtwoord</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          
          <button type="submit" disabled={loading}>
            {loading ? 'Bezig met inloggen...' : 'Inloggen'}
          </button>
        </form>
        
      </div>
    </div>
  );
}
