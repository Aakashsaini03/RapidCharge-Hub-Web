import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import './dashboard.css';

const API_URL = import.meta?.env?.VITE_API_URL || 'http://localhost:3000';
type Role = 'DRIVER' | 'OWNER' | 'ADMIN';

interface NavItem {
  to: string;
  label: string;
  icon: string;
}

interface StoredUser {
  name?: string;
  email?: string;
  role: Role;
}

interface Station {
  id: string | number;
  name: string;
  address?: string;
}

interface ProtectedRouteProps {
  allowedRoles?: Role[];
  children?: ReactNode;
}

interface DashboardLayoutProps {
  title: string;
  subtitle: string;
  navItems: NavItem[];
  children: ReactNode;
}


const NAV_CONFIG = {
  DRIVER: [
    { to: '/dashboard', label: 'Overview', icon: '⚡' },
    { to: '/stations', label: 'Find Stations', icon: '📍' },
    { to: '/bookings', label: 'My Bookings', icon: '📅' },
    { to: '/security/mfa', label: '2FA Security', icon: '🛡️' },
  ],
  OWNER: [
    { to: '/owner/stations', label: 'My Stations', icon: '🔌' },
    { to: '/owner/chargers', label: 'Chargers & Tariffs', icon: '⚡' },
    { to: '/owner/sessions', label: 'Live Sessions', icon: '📊' },
    { to: '/security/mfa', label: '2FA Security', icon: '🛡️' },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'System Overview', icon: '📊' },
    { to: '/admin/users', label: 'Users & Approvals', icon: '👥' },
    { to: '/admin/stations', label: 'All Stations', icon: '🏢' },
    { to: '/security/mfa', label: '2FA Security', icon: '🛡️' },
  ],
};

function getStoredUser(): StoredUser | null {
  try {
    const rawUser = localStorage.getItem('user');
    return rawUser ? (JSON.parse(rawUser) as StoredUser) : null;
  } catch {
    return null;
  }
}

// -------------------------------------------------------------
// 1. PROTECTED ROUTE GUARD
// -------------------------------------------------------------
export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const token = localStorage.getItem('accessToken');
  console.log(token)
  const user = getStoredUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
    if (user.role === 'OWNER') return <Navigate to="/owner/stations" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return children ? children : <Outlet />;
}

// -------------------------------------------------------------
// 2. SHARED DASHBOARD SHELL LAYOUT
// -------------------------------------------------------------
export function DashboardLayout({ title, subtitle, navItems, children }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const user = getStoredUser() || { name: 'User', email: '', role: 'DRIVER' };

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="dashShell">
      <aside className="dashSidebar">
        <div className="dashBrand">⚡ RapidCharge Hub</div>
        <span className="rolePill">{user.role} PORTAL</span>

        <nav className="dashNav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) =>
                isActive ? 'dashNavLink active' : 'dashNavLink'
              }
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="dashSidebarFooter">
          <div className="userCard">
            <div className="userName">{user.name || user.email}</div>
            <div className="userEmail">{user.email}</div>
          </div>
          <button type="button" onClick={handleLogout} className="logoutBtn">
            Sign Out
          </button>
        </div>
      </aside>

      <main className="dashMain">
        <header className="dashHeader">
          <div>
            <h1 className="dashTitle">{title}</h1>
            <p className="dashSubtitle">{subtitle}</p>
          </div>
        </header>
        <div className="dashContent">{children}</div>
      </main>
    </div>
  );
}

// -------------------------------------------------------------
// 3. DRIVER DASHBOARD
// -------------------------------------------------------------
export function DriverDashboard() {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    fetch(`${API_URL}/stations`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : { data: [] }))
      .then((res) => setStations(res?.data || []))
      .catch(() => setStations([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Driver Dashboard"
      subtitle="Monitor live charging sessions, reserve slots, and locate nearby fast chargers"
      navItems={NAV_CONFIG.DRIVER}
    >
      <div className="statsGrid">
        <div className="statCard">
          <span className="statLabel">Active Session</span>
          <span className="statValue accent">No Active Charge</span>
          <span className="statHint">Ready to plug in</span>
        </div>
        <div className="statCard">
          <span className="statLabel">Energy Charged (Month)</span>
          <span className="statValue">142.5 kWh</span>
          <span className="statHint">~910 km range added</span>
        </div>
        <div className="statCard">
          <span className="statLabel">Upcoming Bookings</span>
          <span className="statValue">1 Slot</span>
          <span className="statHint">Today • 6:30 PM</span>
        </div>
        <div className="statCard">
          <span className="statLabel">Wallet Balance</span>
          <span className="statValue">₹1,250.00</span>
          <span className="statHint">Auto-pay enabled</span>
        </div>
      </div>

      <section className="panel">
        <div className="panelHeader">
          <h2>Available Charging Stations</h2>
          <button type="button" className="primaryBtn">
            + Book Charging Slot
          </button>
        </div>

        {loading ? (
          <p className="mutedText">Loading nearby stations...</p>
        ) : stations.length === 0 ? (
          <table className="dashTable">
            <thead>
              <tr>
                <th>Station Name</th>
                <th>Connector</th>
                <th>Power</th>
                <th>Rate / kWh</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Sector 62 SuperHub</td>
                <td>CCS2 / Type 2</td>
                <td>120 kW DC</td>
                <td>₹16.50</td>
                <td><span className="badgeAvailable">4 Slots Open</span></td>
                <td><button type="button" className="tableActionBtn">Reserve</button></td>
              </tr>
              <tr>
                <td>Noida Expressway Plaza</td>
                <td>CCS2</td>
                <td>60 kW DC</td>
                <td>₹14.00</td>
                <td><span className="badgeAvailable">2 Slots Open</span></td>
                <td><button type="button" className="tableActionBtn">Reserve</button></td>
              </tr>
            </tbody>
          </table>
        ) : (
          <table className="dashTable">
            <thead>
              <tr>
                <th>Station Name</th>
                <th>Location</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {stations.map((st) => (
                <tr key={st.id}>
                  <td>{st.name}</td>
                  <td>{st.address || 'Available'}</td>
                  <td><span className="badgeAvailable">Online</span></td>
                  <td><button type="button" className="tableActionBtn">Reserve</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </DashboardLayout>
  );
}

// -------------------------------------------------------------
// 4. STATION OWNER DASHBOARD
// -------------------------------------------------------------
export function OwnerStationsDashboard() {
  return (
    <DashboardLayout
      title="Station Owner Portal"
      subtitle="Manage charger uptime, connector rates, and live customer sessions"
      navItems={NAV_CONFIG.OWNER}
    >
      <div className="statsGrid">
        <div className="statCard">
          <span className="statLabel">Active Stations</span>
          <span className="statValue">3 Locations</span>
          <span className="statHint">12 total connectors</span>
        </div>
        <div className="statCard">
          <span className="statLabel">Currently Charging</span>
          <span className="statValue accent">5 Vehicles</span>
          <span className="statHint">41.6% utilization</span>
        </div>
        <div className="statCard">
          <span className="statLabel">Today&apos;s Revenue</span>
          <span className="statValue">₹8,420.00</span>
          <span className="statHint">510.3 kWh dispensed</span>
        </div>
        <div className="statCard">
          <span className="statLabel">Charger Health</span>
          <span className="statValue">11 / 12 Online</span>
          <span className="statHint">1 in maintenance</span>
        </div>
      </div>

      <section className="panel">
        <div className="panelHeader">
          <h2>Your Charging Stations</h2>
          <button type="button" className="primaryBtn">
            + Add Station
          </button>
        </div>

        <table className="dashTable">
          <thead>
            <tr>
              <th>Station</th>
              <th>Chargers</th>
              <th>Tariff</th>
              <th>Today&apos;s Energy</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>RapidCharge Hub - Sector 18</td>
              <td>4x CCS2 (120 kW)</td>
              <td>₹16.50 / kWh</td>
              <td>290 kWh</td>
              <td><span className="badgeAvailable">Operational</span></td>
            </tr>
            <tr>
              <td>RapidCharge Hub - Greater Noida</td>
              <td>2x Type 2 (22 kW)</td>
              <td>₹12.00 / kWh</td>
              <td>220.3 kWh</td>
              <td><span className="badgeAvailable">Operational</span></td>
            </tr>
          </tbody>
        </table>
      </section>
    </DashboardLayout>
  );
}

// -------------------------------------------------------------
// 5. ADMIN DASHBOARD
// -------------------------------------------------------------
export function AdminDashboard() {
  return (
    <DashboardLayout
      title="Admin Control Center"
      subtitle="Platform-wide analytics, owner account approvals, and network health"
      navItems={NAV_CONFIG.ADMIN}
    >
      <div className="statsGrid">
        <div className="statCard">
          <span className="statLabel">Registered Drivers</span>
          <span className="statValue">1,284</span>
          <span className="statHint">+48 this week</span>
        </div>
        <div className="statCard">
          <span className="statLabel">Station Owners</span>
          <span className="statValue">64</span>
          <span className="statHint">3 pending approval</span>
        </div>
        <div className="statCard">
          <span className="statLabel">Network Energy (30d)</span>
          <span className="statValue accent">48,920 kWh</span>
          <span className="statHint">Across 192 chargers</span>
        </div>
        <div className="statCard">
          <span className="statLabel">Platform Revenue</span>
          <span className="statValue">₹7,82,400</span>
          <span className="statHint">99.94% API uptime</span>
        </div>
      </div>

      <section className="panel">
        <div className="panelHeader">
          <h2>Pending Owner Approvals</h2>
        </div>

        <table className="dashTable">
          <thead>
            <tr>
              <th>Owner Name</th>
              <th>Station Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Rohan Verma</td>
              <td>GreenVolt Highway Hub</td>
              <td>rohan@greenvolt.in</td>
              <td><span className="badgePending">PENDING</span></td>
              <td>
                <button type="button" className="tableActionBtn">Approve</button>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </DashboardLayout>
  );
}

// -------------------------------------------------------------
// 6. UNIFIED DEFAULT EXPORT (Renders Dashboard by Logged-in Role)
// -------------------------------------------------------------
export default function Dashboard() {
  const token = localStorage.getItem('accessToken');
  const user = getStoredUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === 'ADMIN') return <AdminDashboard />;
  if (user.role === 'OWNER') return <OwnerStationsDashboard />;
  return <DriverDashboard />;
}