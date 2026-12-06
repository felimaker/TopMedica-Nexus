import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { BranchProvider } from './contexts/BranchContext';
import { NotificationProvider } from './contexts/NotificationContext';

const NexusLoginPage = lazy(() => import('./pages/nexus/NexusLoginPage'));
const NexusStandaloneLayout = lazy(() => import('./pages/nexus/NexusStandaloneLayout'));
const NexusDashboardPage = lazy(() => import('./pages/nexus/pages/NexusDashboardPage'));
const NexusEvaluatorPage = lazy(() => import('./pages/nexus/pages/NexusEvaluatorPage'));
const NexusExternalGatewayPage = lazy(() => import('./pages/nexus/pages/NexusExternalGatewayPage'));
const NexusTransactionsPage = lazy(() => import('./pages/nexus/pages/NexusTransactionsPage'));
const NexusMonitoringPage = lazy(() => import('./pages/nexus/pages/NexusMonitoringPage'));
const NexusOperationsPage = lazy(() => import('./pages/nexus/pages/NexusOperationsPage'));
const NexusIntegrationsPage = lazy(() => import('./pages/nexus/pages/NexusIntegrationsPage'));
const NexusInstitutionsPage = lazy(() => import('./pages/nexus/pages/NexusInstitutionsPage'));
const NexusDataCenterPage = lazy(() => import('./pages/nexus/pages/NexusDataCenterPage'));
const NexusSettingsPage = lazy(() => import('./pages/nexus/pages/NexusSettingsPage'));
const NexusB2BSubscriptionPage = lazy(() => import('./pages/nexus/pages/NexusB2BSubscriptionPage'));
const NexusB2BHistoryPage = lazy(() => import('./pages/nexus/pages/NexusB2BHistoryPage'));

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <BranchProvider>
            <Suspense fallback={<div className="flex items-center justify-center min-h-screen text-xs text-slate-400">Cargando TopMedica Nexus...</div>}>
              <Routes>
                {/* TopMedica Nexus — Motor Principal */}
                <Route path="/" element={<Navigate to="/nexus/dashboard" replace />} />
                <Route path="/nexus/login" element={<NexusLoginPage />} />
                <Route path="/nexus" element={<NexusStandaloneLayout />}>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<NexusDashboardPage />} />
                  <Route path="evaluator" element={<NexusEvaluatorPage />} />
                  <Route path="gateway" element={<NexusExternalGatewayPage />} />
                  <Route path="transactions" element={<NexusTransactionsPage />} />
                  <Route path="monitoring" element={<NexusMonitoringPage />} />
                  <Route path="operations" element={<NexusOperationsPage />} />
                  <Route path="integrations" element={<NexusIntegrationsPage />} />
                  <Route path="institutions" element={<NexusInstitutionsPage />} />
                  <Route path="data-center" element={<NexusDataCenterPage />} />
                  <Route path="settings" element={<NexusSettingsPage />} />
                  <Route path="subscription" element={<NexusB2BSubscriptionPage />} />
                  <Route path="history" element={<NexusB2BHistoryPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/nexus/dashboard" replace />} />
              </Routes>
            </Suspense>
          </BranchProvider>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
