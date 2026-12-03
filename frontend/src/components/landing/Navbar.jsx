import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { FaMoon, FaSun } from "react-icons/fa";
import { Menu, X } from "lucide-react";
import logo from "../../assets/logo.png";
import { useAuth } from "../../context/auth";
import "./Navbar.css";

const MAIN_LINKS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/prediction", label: "Prediction" },
  { to: "/analytics", label: "Analytics" },
  { to: "/models", label: "Models" },
  { to: "/compare", label: "Compare" },
  { to: "/backtest", label: "Backtest" },
];
const PORTFOLIO_LINK = { to: "/portfolio", label: "Portfolio" };
const ABOUT_LINK = { to: "/about", label: "About" };

const activeClass = ({ isActive }) => (isActive ? "active" : undefined);

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [...MAIN_LINKS, ...(user ? [PORTFOLIO_LINK] : []), ABOUT_LINK];
  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    closeMenu();
    logout();
    navigate("/");
  };

  return (
    <header className="bv-navbar">
      <div className="bv-container">
        <NavLink to="/" className="bv-logo" onClick={closeMenu}>
          <img src={logo} alt="BitVision Logo" />
          <span>BitVision</span>
        </NavLink>

        <nav className="bv-nav">
          <ul className="bv-links">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} className={activeClass}>{l.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="bv-right">
          <button className="bv-theme" onClick={() => setDarkMode(!darkMode)} aria-label="Toggle theme">
            {darkMode ? <FaSun /> : <FaMoon />}
          </button>

          {user ? (
            <>
              <span className="bv-user bv-desktop">{user.username}</span>
              <button className="bv-btn bv-btn-ghost bv-desktop" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link className="bv-btn bv-btn-ghost bv-desktop" to="/login">Login</Link>
              <Link className="bv-btn bv-btn-primary bv-desktop" to="/register">Get Started</Link>
            </>
          )}

          <button className="bv-toggle" onClick={() => setMenuOpen(!menuOpen)}
                  aria-label="Open menu" aria-expanded={menuOpen}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="bv-mobile">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={activeClass} onClick={closeMenu}>{l.label}</NavLink>
          ))}
          {user ? (
            <button className="bv-btn bv-btn-ghost" onClick={handleLogout}>Logout ({user.username})</button>
          ) : (
            <>
              <Link className="bv-btn bv-btn-ghost" to="/login" onClick={closeMenu}>Login</Link>
              <Link className="bv-btn bv-btn-primary" to="/register" onClick={closeMenu}>Get Started</Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}

export default Navbar;