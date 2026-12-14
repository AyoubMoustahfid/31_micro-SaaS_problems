import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import ProcurementAnalytics from '../features/challenges/challenge_01/pages/ProcurementAnalytics';
import Challenge02 from '../features/challenges/challenge_02/pages/Challenge02';
import Dashboard from '../features/dashboards/pages/Dashboard';

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/challenge-01" element={<ProcurementAnalytics />} />
          <Route path="/challenge-02" element={<Challenge02 />} />
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;
