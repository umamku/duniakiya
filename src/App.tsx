import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Map from './pages/Map/Map';
import Kitchen from './pages/Kitchen/Kitchen';
import Garden from './pages/Garden/Garden';
import { useGameStore } from './store/useGameStore';
import { Star } from 'lucide-react';

function App() {
  const stars = useGameStore((state) => state.stars);

  return (
    <Router>
      <div className="game-container">
        {/* Global HUD */}
        <div style={{
          position: 'absolute',
          top: 16,
          right: 16,
          zIndex: 100,
          background: 'white',
          padding: '8px 16px',
          borderRadius: '999px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          boxShadow: 'var(--shadow-sm)',
          fontWeight: 'bold',
          color: 'var(--color-accent)'
        }}>
          <Star fill="currentColor" size={24} />
          <span style={{ color: 'var(--color-text)', fontSize: '1.2rem' }}>{stars}</span>
        </div>

        <Routes>
          <Route path="/" element={<Map />} />
          <Route path="/kitchen" element={<Kitchen />} />
          <Route path="/garden" element={<Garden />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
