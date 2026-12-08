import { Routes, Route } from 'react-router-dom';
import Home from './home';
import Signup from './signup';
import Login from './login';
import Dashboard, {
  ProtectedRoute,
  DriverDashboard,
  OwnerStationsDashboard,
  AdminDashboard,
} from './dashboard';
import NearbyStationSearch from './finsnearbystation';
function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/stations" element={<NearbyStationSearch />} />
      {/* Role-Specific Routes */}
      <Route element={<ProtectedRoute allowedRoles={['DRIVER']} />}>
        
        <Route path="/dashboard" element={<DriverDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['OWNER']} />}>
        <Route path="/owner/stations" element={<OwnerStationsDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
      </Route>

      {/* Optional single catch-all route if you want one URL for all roles */}
      <Route path="/portal" element={<Dashboard />} />
    
    </Routes>
    
  );
}

export default App;
