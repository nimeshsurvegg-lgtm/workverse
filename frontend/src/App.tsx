import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from '@/context/AuthContext';
import { AppRoutes } from '@/routes/AppRoutes';
import { ScrollProgress } from '@/components/MotionPrimitives';
import { BrandLoader } from '@/components/BrandLoader';
import { SnowfallCanvas } from '@/components/WinterTheme';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <BrandLoader />
          <SnowfallCanvas />
          <ScrollProgress />
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
