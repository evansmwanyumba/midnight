import { useEffect, useState } from 'react';
import { Activity, Globe2, Users, ScrollText, ShieldCheck, LogOut, Eye, EyeOff } from 'lucide-react';
import { api } from '../api';

export function AdminDashboard() {
  const [token, setToken] = useState(sessionStorage.getItem('midnight.admin.token') || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggedIn, setLoggedIn] = useState(Boolean(token));
  const [mustChangePassword, setMustChangePassword] = useState(
    sessionStorage.getItem('midnight.admin.must-change') === 'true'
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  const load = async (adminToken = token) => {
    try {
      const response = await api.adminStats(adminToken);
      setData(response.stats);
      setError('');
    } catch {
      setError('Access denied or the backend is unavailable.');
      setLoggedIn(false);
      sessionStorage.removeItem('midnight.admin.token');
      sessionStorage.removeItem('midnight.admin.must-change');
    }
  };

  useEffect(() => {
    if (loggedIn && !mustChangePassword) load();
  }, []);

  const login = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const response = await api.adminLogin(username, password);
      setToken(response.token);
      sessionStorage.setItem('midnight.admin.token', response.token);
      sessionStorage.setItem('midnight.admin.must-change', String(response.mustChangePassword));
      setMustChangePassword(response.mustChangePassword);
      setLoggedIn(true);
      setError('');
      if (!response.mustChangePassword) load(response.token);
    } catch {
      setError('Invalid username or password.');
    }
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    try {
      await api.adminChangePassword(token, newPassword, confirmPassword);
      sessionStorage.setItem('midnight.admin.must-change', 'false');
      setMustChangePassword(false);
      setNewPassword('');
      setConfirmPassword('');
      setError('');
      load(token);
    } catch (changeError) {
      setError(changeError instanceof Error && changeError.message === 'WEAK_PASSWORD'
        ? 'Choose a password other than the default.'
        : 'Could not change password.');
    }
  };

  if (!loggedIn) {
    return (
      <main className="admin-login">
        <form onSubmit={login}>
          <ShieldCheck size={38} />
          <p className="eyebrow">MIDNIGHT</p>
          <h1>Admin access</h1>
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" autoComplete="username" required />
          <div className="password-field">
            <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" required />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {error && <small className="admin-error">{error}</small>}
          <button type="submit">Open dashboard</button>
        </form>
      </main>
    );
  }

  if (mustChangePassword) {
    return (
      <main className="admin-login">
        <form onSubmit={changePassword}>
          <ShieldCheck size={38} />
          <p className="eyebrow">Security setup</p>
          <h1>Change default password</h1>
          <div className="password-field">
            <input type={showNewPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password" autoComplete="new-password" minLength={8} required />
            <button type="button" onClick={() => setShowNewPassword((visible) => !visible)} aria-label={showNewPassword ? 'Hide new password' : 'Show new password'} aria-pressed={showNewPassword}>
              {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <div className="password-field">
            <input type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm password" autoComplete="new-password" minLength={8} required />
            <button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? 'Hide confirmed password' : 'Show confirmed password'} aria-pressed={showConfirmPassword}>
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {error && <small className="admin-error">{error}</small>}
          <button type="submit">Set password</button>
        </form>
      </main>
    );
  }

  const logout = () => {
    sessionStorage.removeItem('midnight.admin.token');
    sessionStorage.removeItem('midnight.admin.must-change');
    setToken('');
    setLoggedIn(false);
  };

  return (
    <main className="admin-dashboard">
      <aside className="admin-sidebar">
        <div className="admin-brand"><span>M</span><b>MIDNIGHT</b></div>
        <nav><button className="active"><Activity size={18} />Overview</button><button><Users size={18} />Visitors</button><button><ScrollText size={18} />Logs</button></nav>
        <button className="logout" onClick={logout}><LogOut size={17} />Sign out</button>
      </aside>
      <section className="admin-content">
        <header><div><p>Operations</p><h1>Dashboard overview</h1></div><button onClick={() => load()}><Activity size={16} />Refresh</button></header>
        {error && <div className="admin-error-banner">{error}</div>}
        <div className="stat-grid">
          <article><div className="stat-icon"><Users /></div><p>Total visits</p><b>{data?.totalVisits ?? '—'}</b></article>
          <article><div className="stat-icon"><Globe2 /></div><p>Unique visitors</p><b>{data?.uniqueVisitors ?? '—'}</b></article>
          <article><div className="stat-icon"><ShieldCheck /></div><p>Quotes allocated</p><b>{data?.allocatedQuotes ?? '—'}</b></article>
          <article><div className="stat-icon live"><Activity /></div><p>System status</p><b>Live</b></article>
        </div>
        <div className="admin-panels">
          <section><h2>Visitor IP addresses</h2><div className="table-wrap"><table><thead><tr><th>IP address</th><th>Visits</th><th>Last seen</th></tr></thead><tbody>
            {data?.ipAddresses?.map((row: any, index: number) => <tr key={index}><td>{row.ip_address}</td><td>{row.visits}</td><td>{new Date(row.last_seen).toLocaleString()}</td></tr>)}
            {!data?.ipAddresses?.length && <tr><td colSpan={3}>No visitor data yet</td></tr>}
          </tbody></table></div></section>
          <section><h2>Application logs</h2><div className="log-list">
            {data?.logs?.map((log: any) => <div className="log-row" key={log.id}><i className={log.level} /><span><b>{log.message}</b><small>{new Date(log.created_at).toLocaleString()}</small></span></div>)}
            {!data?.logs?.length && <p className="empty-log">No application logs</p>}
          </div></section>
        </div>
      </section>
    </main>
  );
}
