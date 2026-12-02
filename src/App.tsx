import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Papers } from './pages/Papers';
import { PaperEditor } from './pages/PaperEditor';
import { Prompts } from './pages/Prompts';
import { Results } from './pages/Results';
import { SchoolPage } from './pages/SchoolPage';

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/quiz" element={<Papers mode="quiz" />} />
        <Route path="/cover" element={<Papers mode="cover" />} />
        <Route path="/paper/:id" element={<PaperEditor />} />
        <Route path="/prompts" element={<Prompts />} />
        <Route path="/results" element={<Results />} />
        <Route path="/school" element={<SchoolPage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </Layout>
  );
}
