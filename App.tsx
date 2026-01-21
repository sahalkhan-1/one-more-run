
import React, { useState, useEffect, useCallback, useRef } from 'react';
import GameCanvas, { GameCanvasHandle } from './components/GameCanvas';

/**
 * Main Application Component
 * Manages game-wide state, score persistence, and the UI overlay layer.
 */
const App: React.FC = () => {
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [showFlash, setShowFlash] = useState(false);
  const [showGameOver, setShowGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const gameRef = useRef<GameCanvasHandle>(null);

  // Load high score on mount
  useEffect(() => {
    const saved = localStorage.getItem('onemorerun_v1_best');
    if (saved) setBestScore(parseInt(saved, 10));
  }, []);

  const handleGameOver = useCallback((finalScore: number) => {
    setShowFlash(true);
    setTimeout(() => setShowFlash(false), 150);
    
    if (finalScore > bestScore) {
      setBestScore(finalScore);
      localStorage.setItem('onemorerun_v1_best', finalScore.toString());
    }
    
    setShowGameOver(true);
    setGameStarted(false);
  }, [bestScore]);

  const handleGameStarted = useCallback(() => {
    setGameStarted(true);
    setShowGameOver(false);
  }, []);

  const startGame = () => {
    if (gameRef.current) {
      gameRef.current.start();
    }
  };

  const restartGame = () => {
    setShowGameOver(false);
    setScore(0);
    if (gameRef.current) {
      gameRef.current.reset();
    }
  };

  return (
    <div className="relative w-full h-full bg-[#0c001f] overflow-hidden font-sans select-none">
      {/* Game Engine Rendering Layer */}
      <GameCanvas 
        ref={gameRef}
        onGameOver={handleGameOver} 
        onScoreUpdate={setScore}
        onGameStarted={handleGameStarted}
        bestScore={bestScore}
      />

      {/* Start Screen Overlay */}
      {!gameStarted && !showGameOver && (
        <div 
          className="absolute inset-0 flex flex-col items-center justify-center z-[100] cursor-pointer animate-in fade-in duration-700"
          onClick={startGame}
        >
          <div className="flex flex-col items-center scale-110 md:scale-150">
            <img 
              src="./logo.png" 
              alt="Cube Dash Logo" 
              className="w-48 h-48 md:w-64 md:h-64 mb-12 drop-shadow-[0_0_35px_rgba(0,242,255,0.4)] animate-float"
              onError={(e) => {
                // Fallback to a styled div if image fails to load
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="text-center">
               <p className="text-[#00f2ff] text-xl font-bold uppercase tracking-[0.3em] mb-4 drop-shadow-[0_0_10px_#00f2ff]">Ready to run?</p>
               <h1 className="text-white text-5xl md:text-6xl font-black italic tracking-tighter animate-pulse drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
                 TAP TO START
               </h1>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Gameplay HUD */}
      {gameStarted && !showGameOver && (
        <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none animate-in fade-in duration-500">
          <div className="flex flex-col">
            <span className="text-gray-400 text-[10px] font-bold uppercase tracking-[0.2em] opacity-60">Session Score</span>
            <span className="text-white text-4xl font-black italic drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
              {score}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-gray-400 text-[10px] font-bold uppercase tracking-[0.2em] opacity-60">Record</span>
            <span className="text-[#00f2ff] text-2xl font-black drop-shadow-[0_0_10px_rgba(0,242,255,0.4)]">
              {bestScore}
            </span>
          </div>
        </div>
      )}

      {/* Death Screen Shake & Flash Overlay */}
      {showFlash && (
        <div className="absolute inset-0 bg-[#ff0055]/40 pointer-events-none z-50 animate-pulse" />
      )}

      {/* Game Over Modal UI */}
      {showGameOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md z-[100] animate-in fade-in zoom-in-95 duration-300 px-4">
          <div className="bg-[#12002b] border-t-4 border-[#ff0055] p-8 rounded-2xl shadow-[0_30px_60px_-12px_rgba(0,0,0,0.5),0_0_40px_rgba(255,0,85,0.2)] text-center max-w-sm w-full">
            <div className="mb-4 flex flex-col items-center">
              <img 
                src="./logo.png" 
                alt="Cube Dash Logo" 
                className="w-24 h-24 mb-4 drop-shadow-[0_0_20px_rgba(255,0,85,0.3)] animate-float"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
              <span className="inline-block px-3 py-1 bg-[#ff0055]/10 text-[#ff0055] text-[10px] font-bold rounded-full mb-2 uppercase tracking-widest">Run Ended</span>
              <h2 className="text-[#ff0055] text-5xl font-black italic tracking-tighter drop-shadow-[0_0_20px_#ff0055]">GAME OVER</h2>
            </div>
            
            <div className="grid grid-cols-1 gap-6 my-6">
              <div className="flex flex-col">
                <span className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">Total Score</span>
                <span className="text-white text-7xl font-black leading-none">{score}</span>
              </div>
              
              <div className="h-px bg-white/5 w-1/2 mx-auto" />

              <div className="flex flex-col">
                <span className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">High Score</span>
                <span className="text-[#00f2ff] text-2xl font-black">{bestScore}</span>
              </div>
            </div>

            <button 
              onClick={restartGame}
              className="group relative w-full py-5 bg-[#ff0055] hover:bg-[#ff1a6a] text-white font-black text-2xl rounded-2xl transition-all active:scale-95 shadow-[0_10px_30px_rgba(255,0,85,0.4)] overflow-hidden"
            >
              <span className="relative z-10">PLAY AGAIN</span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            </button>
          </div>
        </div>
      )}

      {/* Footer Branding */}
      <div className="absolute bottom-8 left-0 w-full text-center pointer-events-none">
        <p className="text-indigo-900/40 text-[9px] uppercase tracking-[0.4em] font-black">CUBE DASH! • V1.0.0 • NEON HORIZON</p>
      </div>
    </div>
  );
};

export default App;
