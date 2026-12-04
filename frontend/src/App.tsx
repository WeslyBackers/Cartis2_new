import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { supabase } from './services/supabase';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Notifications from './pages/Notifications';
import NotificationDetail from './pages/NotificationDetail';
import Tasks from './pages/Tasks';
import TaskDetail from './pages/TaskDetail';
import Products from './pages/Products';
import ProductVersions from './pages/ProductVersions';
import PublishedProductVersions from './pages/PublishedProductVersions';
import LeadTimes from './pages/LeadTimes';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((state) => state.token);
  return token ? <>{children}</> : <Navigate to="/login" />;
}

function App() {
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return;

      const authStore = useAuthStore.getState();
      if (session) {
        authStore.setToken(session.access_token);
      } else {
        authStore.logout();
      }
    });

    const restoreSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (data.session) {
          useAuthStore.getState().setToken(data.session.access_token);
        } else {
          useAuthStore.getState().logout();
        }
      } catch (error) {
        console.error('Unable to restore Supabase Auth session:', error);
        useAuthStore.getState().logout();
      } finally {
        if (active) setAuthReady(true);
      }
    };

    void restoreSession();
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (!authReady) {
    return <div>Bezig met laden...</div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="notifications/:id" element={<NotificationDetail />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="tasks/:id" element={<TaskDetail />} />
          <Route path="lead-times" element={<LeadTimes />} />
          <Route path="products" element={<Products />} />
          <Route path="product-versions" element={<ProductVersions />} />
          <Route path="published-product-versions" element={<PublishedProductVersions />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
