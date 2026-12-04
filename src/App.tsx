import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import SuiteLayout from './components/SuiteLayout';
import HomePage from './pages/HomePage';
import ProductDetailPage from './pages/ProductDetailPage';

export default function App() {
  return (
    <BrowserRouter>
      <SuiteLayout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/app" element={<ProductDetailPage slug="app" />} />
          <Route path="/nexus" element={<ProductDetailPage slug="nexus" />} />
          <Route path="/lab" element={<ProductDetailPage slug="lab" />} />
          <Route path="/ipacks" element={<ProductDetailPage slug="ipacks" />} />
          <Route path="/remote" element={<ProductDetailPage slug="remote" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SuiteLayout>
    </BrowserRouter>
  );
}
