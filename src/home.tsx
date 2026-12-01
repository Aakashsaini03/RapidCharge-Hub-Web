import { useState, type ComponentType, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import {
  BoltIcon,
  BoltSolidIcon,
  ArrowIcon,
  PinIcon,
  ShieldIcon,
  LeafIcon,
  UserIcon,
  MenuIcon,
} from "./icons";
import heroBg from "./assets/hero-bg.jpg";

interface NavbarProps {
  onLoginClick?: () => void;
  onSignupClick?: () => void;
}

interface HeroProps {
  onFindStation?: () => void;
  onViewLocations?: () => void;
}

interface HomeProps extends NavbarProps, HeroProps {}

interface FeatureItem {
  id: string;
  Icon: ComponentType<{ "aria-hidden"?: boolean }>;
  lines: string[];
}

const LINKS = ["Home", "Stations", "Pricing", "About", "Contact"] as const;
type NavLink = (typeof LINKS)[number];

const FEATURES: FeatureItem[] = [
  { id: "fast-charging", Icon: BoltIcon, lines: ["Fast Charging", "(DC & AC)"] },
  { id: "safe-secure", Icon: ShieldIcon, lines: ["Safe & Secure"] },
  { id: "green-future", Icon: LeafIcon, lines: ["Green Future"] },
];

export function Navbar({ onLoginClick, onSignupClick }: NavbarProps) {
  const [active, setActive] = useState<NavLink>("Home");
  const [open, setOpen] = useState(false);

  const handleClick = (link: NavLink) => {
    setActive(link);
    setOpen(false);
  };

  return (
    <header className="navbar">
      <a href="#home" className="logo" onClick={() => handleClick("Home")}>
        <span className="logo-bolt">
          <BoltSolidIcon />
        </span>
        <span>
          Rapid<span className="green">Hub</span>
        </span>
      </a>

      <button
        type="button"
        className="menu-toggle"
        aria-label="Toggle menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <MenuIcon open={open} />
      </button>

      <div className={`nav-menu ${open ? "open" : ""}`}>
        <nav className="nav-links">
          {LINKS.map((link) => (
            <a
              key={link}
              href={`#${link.toLowerCase()}`}
              className={active === link ? "active" : ""}
              onClick={() => handleClick(link)}
            >
              {link}
            </a>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="btn btn-login"
            onClick={onLoginClick}
          >
            <UserIcon />
            Login
          </button>
          <button
            type="button"
            className="btn btn-signup"
            onClick={onSignupClick}
          >
            Sign Up
          </button>
        </div>
      </div>
    </header>
  );
}

export function Hero({ onFindStation, onViewLocations }: HeroProps) {
  const heroStyle = { "--hero-image": `url(${heroBg})` } as CSSProperties;

  return (
    <main id="home" className="hero" style={heroStyle}>
      <div className="hero-content">
        <p className="badge">
          <BoltIcon aria-hidden="true" />
          Charge Smarter. Drive Further.
        </p>

        <h1>
          <span className="line-welcome">Welcome to</span>
          <span className="line-brand">
            Rapid<span className="green">Hub</span>
          </span>
          <span className="line-station">Charging Station</span>
        </h1>

        <p className="subtitle">
          Fast, reliable and eco-friendly EV charging
          <br />
          for a cleaner, greener tomorrow.
        </p>

        <div className="hero-buttons">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onFindStation}
          >
            <BoltSolidIcon aria-hidden="true" />
            Find a Station
            <ArrowIcon aria-hidden="true" />
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={onViewLocations}
          >
            <PinIcon aria-hidden="true" />
            View Locations
          </button>
        </div>

        <ul className="features">
          {FEATURES.map(({ id, Icon, lines }) => (
            <li key={id}>
              <span className="feature-icon" aria-hidden="true">
                <Icon />
              </span>
              <span className="feature-label">
                {lines.map((line, index) => (
                  <span key={line}>
                    {index > 0 && <br />}
                    {line}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

export default function Home({
  onLoginClick,
  onSignupClick,
  onFindStation,
  onViewLocations,
}: HomeProps) {
  const navigate = useNavigate();

  const handleSignup = () => {
    if (onSignupClick) {
      onSignupClick();
    } else {
      navigate("/signup");
    }
  };

  const handleLogin = () => {
    if (onLoginClick) {
      onLoginClick();
    } else {
      navigate("/login");
    }
  };

  return (
    <>
      <Navbar onLoginClick={handleLogin} onSignupClick={handleSignup} />
      <Hero
        onFindStation={onFindStation ?? (() => navigate("/stations"))}
        onViewLocations={onViewLocations ?? (() => navigate("/stations"))}
      />
    </>
  );
}