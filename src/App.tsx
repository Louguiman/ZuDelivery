import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import Landing from './pages/Landing';
import DeliveryRequest from './pages/DeliveryRequest';
import OrderTracking from './pages/OrderTracking';
import AuthPage from './pages/AuthPage';
import DriverOnboarding from './pages/DriverOnboarding';
import DriverDashboard from './pages/DriverDashboard';
import AvailableDeliveries from './pages/AvailableDeliveries';
import DeliveryTracking from './pages/DeliveryTracking';
import EarningsPage from './pages/EarningsPage';

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription?.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/auth"
          element={session ? <Navigate to="/request" /> : <AuthPage />}
        />
        <Route
          path="/request"
          element={session ? <DeliveryRequest /> : <Navigate to="/auth" />}
        />
        <Route
          path="/track/:orderId"
          element={session ? <OrderTracking /> : <Navigate to="/auth" />}
        />
        <Route
          path="/driver-onboarding"
          element={session ? <DriverOnboarding /> : <Navigate to="/auth" />}
        />
        <Route
          path="/driver-dashboard"
          element={session ? <DriverDashboard /> : <Navigate to="/auth" />}
        />
        <Route
          path="/available-deliveries"
          element={session ? <AvailableDeliveries /> : <Navigate to="/auth" />}
        />
        <Route
          path="/delivery/:deliveryId"
          element={session ? <DeliveryTracking /> : <Navigate to="/auth" />}
        />
        <Route
          path="/earnings"
          element={session ? <EarningsPage /> : <Navigate to="/auth" />}
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
