import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';

interface HeaderProps {
  onAddBrand: () => void;
}

export default function Header({ onAddBrand }: HeaderProps) {
  return (
    <header className="header">
      <div className="container">
        <div className="header-content">
          <Link to="/" className="header-title">
            brandsfrom.se
          </Link>
          <div className="header-nav">
            <button className="add-brand-btn header-add-btn" onClick={onAddBrand} type="button">
              + Föreslå märke
            </button>
            <Link to="/data" className="add-brand-btn header-add-btn secondary-btn">
              Data
            </Link>
            <Link to="/om" className="add-brand-btn header-add-btn secondary-btn">
              Om
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
