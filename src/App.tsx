import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Start } from './pages/Start';
import { Make } from './pages/Make';
import { GamePage } from './pages/GamePage';
import { Prompts } from './pages/Prompts';
import { Results } from './pages/Results';
import { SchoolPage } from './pages/SchoolPage';

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/exam" element={<Start group="exam" />} />
        <Route path="/worksheet" element={<Start group="worksheet" />} />
        <Route path="/make/:id" element={<Make />} />
        <Route path="/game" element={<GamePage />} />
        <Route path="/prompts" element={<Prompts />} />
        <Route path="/results" element={<Results />} />
        <Route path="/school" element={<SchoolPage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </Layout>
  );
}
