import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LobbyPage from './pages/LobbyPage';
import GamePage from './pages/GamePage';
import ResultsPage from './pages/ResultsPage';

function App() {
  return (
    <Router>
      <div className="app-container page-transition">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/room/:code" element={<LobbyPage />} />
          <Route path="/room/:code/game" element={<GamePage />} />
          <Route path="/room/:code/results" element={<ResultsPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
