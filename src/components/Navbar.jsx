import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Home,
  LayoutDashboard,
  ScanSearch,
  BookOpen,
  Mail,
  LogOut,
  Menu,
  X,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const navItems = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/predict', label: 'Rumor Detector', icon: ScanSearch },
    { to: '/about', label: 'Research', icon: BookOpen },
    { to: '/contact', label: 'Contact', icon: Mail },
  ];

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand-lockup" onClick={() => setMenuOpen(false)}>
          <div className="brand-icon">
            <ShieldCheck size={23} strokeWidth={2.4} />
          </div>
          <div className="brand-text">
            <h1>Rumor Detection</h1>
            <span>COVID-19 Verification Portal</span>
          </div>
        </Link>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={15} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="nav-user-pill">
                <User size={14} />
                {user.name.split(' ')[0]}
              </span>
              <button className="nav-signup-btn" onClick={handleLogout} title="Sign Out">
                <LogOut size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-login-link">
                Login
              </Link>
              <Link to="/register" className="nav-signup-btn">
                Sign Up
              </Link>
            </>
          )}
          <button
            className="nav-mobile-toggle"
            aria-label="Toggle navigation"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
    </header>
  );
}
