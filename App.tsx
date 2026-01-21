
import React, { useState, useEffect, useCallback, useRef } from 'react';
import GameCanvas, { GameCanvasHandle } from './components/GameCanvas';

const App: React.FC = () => {
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [showFlash, setShowFlash] = useState(false);
  const [showGameOver, setShowGameOver] = useState(false);
  const gameRef = useRef<GameCanvasHandle>(null);

  useEffect(() => {
    const saved = localStorage.getItem('oneMoreRun_bestScore');
    if (saved) setBestScore(parseInt(saved, 10));
  }, []);

  const handleGameOver = useCallback((finalScore: number) => {
    setShowFlash(true);
    setTimeout(() => setShowFlash(false), 150);
    
    if (finalScore > bestScore) {
      setBestScore(finalScore);
      localStorage.setItem('oneMoreRun_bestScore', finalScore.toString());
    }
    setShowGameOver(true);
  }, [bestScore]);

  const restartGame = () => {
    setShowGameOver(false);
    setScore(0);
    if (gameRef.current) {
      gameRef.current.reset();
    }
  };

  return (
    <div className="relative w-full h-full bg-[#0c001f] overflow-hidden font-sans select-none">
      {/* Game Engine */}
      <GameCanvas 
        ref={gameRef}
        onGameOver={handleGameOver} 
        onScoreUpdate={setScore}
        bestScore={bestScore}
      />

      {/* Gameplay Score Overlay */}
      {!showGameOver && (
        <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none animate-in fade-in duration-300">
          <div className="flex flex-col">
            <span className="text-gray-400 text-xs font-bold uppercase tracking-widest opacity-70">Score</span>
            <span className="text-white text-4xl font-black italic drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">{score}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-gray-400 text-xs font-bold uppercase tracking-widest opacity-70">Best</span>
            <span className="text-[#00f2ff] text-2xl font-black drop-shadow-[0_0_10px_rgba(0,242,255,0.5)]">{bestScore}</span>
          </div>
        </div>
      )}

      {/* Death Flash Effect */}
      {showFlash && (
        <div className="absolute inset-0 bg-[#ff0055]/30 pointer-events-none z-50 animate-pulse" />
      )}

      {/* Game Over Screen */}
      {showGameOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm z-[100] animate-in fade-in zoom-in-95 duration-300">
          <div className="bg-[#12002b] border-2 border-[#ff0055] p-8 rounded-2xl shadow-[0_0_50px_rgba(255,0,85,0.3)] text-center max-w-sm w-full mx-4">
            <h2 className="text-[#ff0055] text-5xl font-black italic mb-6 tracking-tighter drop-shadow-[0_0_15px_#ff0055]">GAME OVER</h2>
            
            <div className="space-y-4 mb-8">
              <div className="flex flex-col">
                <span className="text-gray-400 text-sm font-bold uppercase tracking-wider">Final Score</span>
                <span className="text-white text-6xl font-black">{score}</span>
              </div>
              
              <div className="flex flex-col">
                <span className="text-gray-400 text-sm font-bold uppercase tracking-wider">Personal Best</span>
                <span className="text-[#00f2ff] text-2xl font-black">{bestScore}</span>
              </div>
            </div>

            <button 
              onClick={restartGame}
              className="group relative w-full py-4 bg-[#ff0055] hover:bg-[#ff1a6a] text-white font-black text-2xl rounded-xl transition-all active:scale-95 shadow-[0_0_20px_rgba(255,0,85,0.5)]"
            >
              <span className="relative z-10">PLAY AGAIN</span>
              <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Info */}
      <div className="absolute bottom-6 left-0 w-full text-center pointer-events-none">
        <p className="text-indigo-900 text-[10px] uppercase tracking-[0.2em] font-bold">ONE MORE RUN • NEON THEME</p>
      </div>

      {/* Info Button */}
      <div className="absolute bottom-6 right-6 pointer-events-auto">
         <button 
           onClick={() => alert("GAME DESIGN: ONE MORE RUN\n\n- Hold to jump higher.\n- Don't touch red spikes.\n- Don't fall into gaps.\n- Speed increases over time.\n- Fail fast, restart faster!")}
           className="w-8 h-8 rounded-full border border-indigo-900 text-indigo-900 flex items-center justify-center hover:text-cyan-400 hover:border-cyan-400 transition-colors"
         >
           ?
         </button>
      </div>
    </div>
  );
};

export default App;
