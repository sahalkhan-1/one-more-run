
import React, { useEffect, useRef, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { GAME_CONSTANTS } from '../constants';
import { Player, Obstacle, Particle, BackgroundStreak, CityBuilding } from '../types';
import { audioService } from '../services/audioService';

interface GameCanvasProps {
  onGameOver: (score: number) => void;
  onScoreUpdate: (score: number) => void;
  bestScore: number;
}

export interface GameCanvasHandle {
  reset: () => void;
}

const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(({ onGameOver, onScoreUpdate, bestScore }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'IDLE' | 'PLAYING' | 'DYING' | 'GAME_OVER'>('IDLE');
  
  const playerRef = useRef<Player>({
    x: GAME_CONSTANTS.PLAYER_X,
    y: 0,
    width: 30,
    height: 30,
    vy: 0,
    isJumping: false,
    color: GAME_CONSTANTS.COLORS.PLAYER,
    glowColor: GAME_CONSTANTS.COLORS.PLAYER_GLOW,
    alive: true,
    faceState: 'NORMAL'
  });

  const obstaclesRef = useRef<Obstacle[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const streaksRef = useRef<BackgroundStreak[]>([]);
  const cityRef = useRef<CityBuilding[]>([]);
  const scoreRef = useRef(0);
  const speedRef = useRef(GAME_CONSTANTS.INITIAL_SPEED);
  const lastSpawnRef = useRef(0);
  const frameIdRef = useRef<number>(0);
  const isPressingRef = useRef(false);
  const screenShakeRef = useRef(0);
  const lastBoostLevelRef = useRef(0);
  
  const hasTriggeredPerfectThisJumpRef = useRef(false);
  const perfectTextFlashRef = useRef<{x: number, y: number, life: number} | null>(null);
  const speedUpTextFlashRef = useRef<{x: number, y: number, life: number} | null>(null);

  const blinkTimerRef = useRef(0);
  const isBlinkingRef = useRef(false);
  const bgTimeRef = useRef(0);

  const initBackground = (canvas: HTMLCanvasElement) => {
    const streaks: BackgroundStreak[] = [];
    for (let i = 0; i < 35; i++) streaks.push(createStreak(canvas, true));
    streaksRef.current = streaks;

    const buildings: CityBuilding[] = [];
    for (let i = 0; i < 15; i++) buildings.push(createBuilding(canvas, true));
    cityRef.current = buildings;
  };

  const createStreak = (canvas: HTMLCanvasElement, randomizeX = false): BackgroundStreak => ({
    x: randomizeX ? Math.random() * canvas.width : canvas.width + 100,
    y: Math.random() * (canvas.height * 0.7),
    width: 50 + Math.random() * 200,
    height: 1 + Math.random() * 3,
    speedMultiplier: 0.5 + Math.random() * 2.0,
    color: Math.random() > 0.5 ? GAME_CONSTANTS.COLORS.STREAK_PINK : GAME_CONSTANTS.COLORS.STREAK_BLUE,
    opacity: 0.05 + Math.random() * 0.2
  });

  const createBuilding = (canvas: HTMLCanvasElement, randomizeX = false): CityBuilding => {
    const width = 60 + Math.random() * 120;
    return {
      x: randomizeX ? Math.random() * canvas.width : canvas.width + width,
      y: canvas.height * 0.4 + Math.random() * (canvas.height * 0.2),
      width,
      height: 150 + Math.random() * 300,
      color: GAME_CONSTANTS.COLORS.CITY_SILHOUETTE,
      parallax: 0.05 + Math.random() * 0.1
    };
  };

  const resetGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    playerRef.current = {
      x: GAME_CONSTANTS.PLAYER_X,
      y: canvas.height / 2,
      width: 30,
      height: 30,
      vy: 0,
      isJumping: false,
      color: GAME_CONSTANTS.COLORS.PLAYER,
      glowColor: GAME_CONSTANTS.COLORS.PLAYER_GLOW,
      alive: true,
      faceState: 'NORMAL'
    };
    obstaclesRef.current = [{
      x: 0,
      y: canvas.height / 2 + 30,
      width: canvas.width * 2,
      height: GAME_CONSTANTS.PLATFORM_HEIGHT,
      type: 'platform',
      color: GAME_CONSTANTS.COLORS.PLATFORM
    }];
    particlesRef.current = [];
    scoreRef.current = 0;
    speedRef.current = GAME_CONSTANTS.INITIAL_SPEED;
    lastSpawnRef.current = performance.now();
    screenShakeRef.current = 0;
    lastBoostLevelRef.current = 0;
    hasTriggeredPerfectThisJumpRef.current = false;
    perfectTextFlashRef.current = null;
    speedUpTextFlashRef.current = null;
    onScoreUpdate(0);
    setGameState('PLAYING');
  }, [onScoreUpdate]);

  useImperativeHandle(ref, () => ({
    reset: resetGame
  }));

  const handleInputStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (gameState === 'DYING' || gameState === 'GAME_OVER') return;
    
    audioService.init();
    
    if (gameState === 'IDLE') {
      resetGame();
    } else if (gameState === 'PLAYING') {
      isPressingRef.current = true;
      if (!playerRef.current.isJumping) {
        playerRef.current.vy = GAME_CONSTANTS.JUMP_FORCE;
        playerRef.current.isJumping = true;
        hasTriggeredPerfectThisJumpRef.current = false;
        audioService.playJump();
      }
    }
  };

  const handleInputEnd = () => {
    if (gameState !== 'PLAYING') {
        isPressingRef.current = false;
        return;
    }
    const player = playerRef.current;
    if (player.isJumping && isPressingRef.current && !hasTriggeredPerfectThisJumpRef.current) {
        if (Math.abs(player.vy) < 1.8) {
            hasTriggeredPerfectThisJumpRef.current = true;
            audioService.playPerfectJump();
            createParticles(player.x + player.width / 2, player.y + player.height / 2, 15, '#ffffff');
            perfectTextFlashRef.current = { x: player.x + player.width / 2, y: player.y - 20, life: 1.0 };
            scoreRef.current += 10; 
            onScoreUpdate(Math.floor(scoreRef.current));
        }
    }
    isPressingRef.current = false;
  };

  const createParticles = (x: number, y: number, count: number, color: string) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x, y,
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12,
        life: 1.0,
        color
      });
    }
  };

  const spawnObstacle = (canvas: HTMLCanvasElement) => {
    const rand = Math.random();
    let type: 'platform' | 'spike' | 'moving-platform' | 'sawblade' = 'platform';
    if (rand < 0.15) type = 'sawblade';
    else if (rand < 0.3) type = 'moving-platform';
    else if (rand < 0.55) type = 'spike';

    const lastObs = obstaclesRef.current[obstaclesRef.current.length - 1];
    const x = Math.max(canvas.width + 100, lastObs ? lastObs.x + lastObs.width + GAME_CONSTANTS.MIN_GAP : canvas.width);
    const y = canvas.height * 0.55 + (Math.random() - 0.5) * (canvas.height * 0.2);

    if (type === 'platform') {
      obstaclesRef.current.push({ x, y, width: 250 + Math.random() * 250, height: GAME_CONSTANTS.PLATFORM_HEIGHT, type: 'platform', color: GAME_CONSTANTS.COLORS.PLATFORM });
    } else if (type === 'moving-platform') {
      obstaclesRef.current.push({ x, y, width: 200 + Math.random() * 150, height: GAME_CONSTANTS.PLATFORM_HEIGHT, type: 'moving-platform', color: GAME_CONSTANTS.COLORS.MOVING_PLATFORM, originY: y, phase: Math.random() * Math.PI * 2, amplitude: 50 + Math.random() * 50 });
    } else if (type === 'sawblade') {
      obstaclesRef.current.push({ x, y: y - 20, width: GAME_CONSTANTS.SAW_SIZE, height: GAME_CONSTANTS.SAW_SIZE, type: 'sawblade', color: GAME_CONSTANTS.COLORS.SAW, rotation: 0 });
      obstaclesRef.current.push({ x: x + 150, y: y + 50, width: 250, height: GAME_CONSTANTS.PLATFORM_HEIGHT, type: 'platform', color: GAME_CONSTANTS.COLORS.PLATFORM });
    } else {
       obstaclesRef.current.push({ x, y: y - 5, width: GAME_CONSTANTS.SPIKE_SIZE, height: GAME_CONSTANTS.SPIKE_SIZE, type: 'spike', color: GAME_CONSTANTS.COLORS.SPIKE });
       obstaclesRef.current.push({ x: x + 80, y: y + 20, width: 200, height: GAME_CONSTANTS.PLATFORM_HEIGHT, type: 'platform', color: GAME_CONSTANTS.COLORS.PLATFORM });
    }
  };

  const update = (time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Background still updates in Dying but freezes in Game Over
    if (gameState !== 'GAME_OVER') {
        bgTimeRef.current = time;
        streaksRef.current.forEach(streak => {
          streak.x -= (speedRef.current * 1.5) * streak.speedMultiplier;
          if (streak.x + streak.width < -100) Object.assign(streak, createStreak(canvas));
        });
        cityRef.current.forEach(b => {
          b.x -= speedRef.current * b.parallax;
          if (b.x + b.width < -100) Object.assign(b, createBuilding(canvas));
        });
    }

    if (gameState !== 'PLAYING') {
        // Just update particles even when dead
        particlesRef.current.forEach(p => {
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.02;
        });
        particlesRef.current = particlesRef.current.filter(p => p.life > 0);
        return;
    };

    const player = playerRef.current;
    blinkTimerRef.current -= 1;
    if (blinkTimerRef.current <= 0) {
      isBlinkingRef.current = !isBlinkingRef.current;
      blinkTimerRef.current = isBlinkingRef.current ? 5 : 100 + Math.random() * 200;
    }

    if (isPressingRef.current && player.vy < 0) player.vy += GAME_CONSTANTS.HOLD_BONUS; 
    player.vy += GAME_CONSTANTS.GRAVITY;
    player.y += player.vy;

    const previousScore = Math.floor(scoreRef.current);
    scoreRef.current += speedRef.current / 150; 
    const currentScore = Math.floor(scoreRef.current);
    
    if (currentScore !== previousScore) {
      onScoreUpdate(currentScore);
      const currentBoostLevel = Math.floor(currentScore / 10);
      if (currentBoostLevel > lastBoostLevelRef.current) {
        speedRef.current = Math.min(speedRef.current * 1.05, GAME_CONSTANTS.MAX_SPEED);
        lastBoostLevelRef.current = currentBoostLevel;
        speedUpTextFlashRef.current = { x: player.x + player.width / 2, y: player.y - 40, life: 1.0 };
      }
    }

    if (perfectTextFlashRef.current) {
        perfectTextFlashRef.current.y -= 1;
        perfectTextFlashRef.current.life -= 0.02;
        if (perfectTextFlashRef.current.life <= 0) perfectTextFlashRef.current = null;
    }
    if (speedUpTextFlashRef.current) {
        speedUpTextFlashRef.current.y -= 1.5;
        speedUpTextFlashRef.current.life -= 0.015;
        if (speedUpTextFlashRef.current.life <= 0) speedUpTextFlashRef.current = null;
    }

    let isNearDanger = false;
    obstaclesRef.current.forEach(obs => {
      obs.x -= speedRef.current;
      if (obs.x - (player.x + player.width) > 0 && obs.x - (player.x + player.width) < 250 && Math.abs((obs.y + obs.height/2) - (player.y + player.height/2)) < 150) isNearDanger = true;
      if (obs.type === 'moving-platform') obs.y = obs.originY! + Math.sin(time * 0.003 + obs.phase!) * obs.amplitude!;
      if (obs.type === 'sawblade') obs.rotation! += 0.2 + (speedRef.current * 0.02);
    });

    player.faceState = isNearDanger ? 'DANGER' : 'NORMAL';
    obstaclesRef.current = obstaclesRef.current.filter(obs => obs.x + obs.width > -500);

    if (time - lastSpawnRef.current > GAME_CONSTANTS.SPAWN_INTERVAL) {
      spawnObstacle(canvas);
      lastSpawnRef.current = time;
    }

    // Collision
    obstaclesRef.current.forEach(obs => {
      if (obs.type === 'sawblade') {
        const dist = Math.sqrt((obs.x + obs.width/2 - (player.x + player.width/2))**2 + (obs.y + obs.height/2 - (player.y + player.height/2))**2);
        if (dist < (obs.width / 2 + player.width / 2.5)) player.alive = false;
      } else if (player.x < obs.x + obs.width && player.x + player.width > obs.x && player.y < obs.y + obs.height && player.y + player.height > obs.y) {
        if (obs.type === 'spike') player.alive = false;
        else if (player.vy > 0 && player.y + player.height - player.vy <= obs.y + 12) { player.y = obs.y - player.height; player.vy = 0; player.isJumping = false; }
        else if (player.x + player.width - speedRef.current <= obs.x + 8) player.alive = false;
      }
    });

    if (player.y > canvas.height + 50 || player.y < -300) player.alive = false;

    if (!player.alive) {
      player.faceState = 'DEAD';
      setGameState('DYING');
      createParticles(player.x + player.width / 2, player.y + player.height / 2, 20, GAME_CONSTANTS.COLORS.PLAYER);
      audioService.playDeath();
      screenShakeRef.current = 15; 
      setTimeout(() => {
        onGameOver(Math.floor(scoreRef.current));
        setGameState('GAME_OVER'); // Transitions to frozen state, NO auto-restart
      }, 500); 
    }
  };

  const drawBackground = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    ctx.fillStyle = GAME_CONSTANTS.COLORS.BACKGROUND;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const sunX = canvas.width * 0.8, sunY = canvas.height * 0.35, sunRadius = 180;
    const sunGradient = ctx.createLinearGradient(sunX, sunY - sunRadius, sunX, sunY + sunRadius);
    sunGradient.addColorStop(0, GAME_CONSTANTS.COLORS.SUN_TOP);
    sunGradient.addColorStop(1, GAME_CONSTANTS.COLORS.SUN_BOTTOM);

    ctx.save();
    ctx.shadowBlur = 40; ctx.shadowColor = GAME_CONSTANTS.COLORS.SUN_TOP;
    ctx.beginPath(); ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fillStyle = sunGradient; ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for(let i = 0; i < 15; i++) {
        const lineY = sunY - sunRadius + (i * 25);
        if (lineY > sunY - sunRadius && lineY < sunY + sunRadius) ctx.fillRect(sunX - sunRadius, lineY, sunRadius * 2, 4 + i * 0.5);
    }
    ctx.restore();

    cityRef.current.forEach(b => {
        ctx.fillStyle = b.color; ctx.fillRect(b.x, canvas.height - b.height, b.width, b.height);
    });

    const gridY = canvas.height * 0.65;
    ctx.strokeStyle = GAME_CONSTANTS.COLORS.GRID; ctx.lineWidth = 2;
    ctx.beginPath();
    const lineSpacing = 30;
    const gridOffset = (bgTimeRef.current * (speedRef.current * 0.1)) % lineSpacing;
    for(let i = 0; i < 15; i++) {
        const y = gridY + (i * i * 3) - gridOffset;
        if (y > gridY) { ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); }
    }
    const vpX = canvas.width / 2;
    for(let i = -15; i <= 15; i++) { ctx.moveTo(vpX + i * 40, gridY); ctx.lineTo(vpX + i * 300, canvas.height); }
    ctx.stroke();

    streaksRef.current.forEach(streak => {
      ctx.save(); ctx.globalAlpha = streak.opacity; ctx.fillStyle = streak.color; ctx.shadowBlur = 15; ctx.shadowColor = streak.color;
      ctx.beginPath();
      ctx.roundRect(streak.x, streak.y, streak.width * (1 + (speedRef.current / GAME_CONSTANTS.MAX_SPEED) * 2), streak.height, streak.height / 2);
      ctx.fill(); ctx.restore();
    });
  };

  const drawFace = (ctx: CanvasRenderingContext2D, p: Player) => {
    ctx.save(); ctx.fillStyle = '#000'; ctx.strokeStyle = '#000'; ctx.lineCap = 'round';
    const ex1 = p.x + p.width - 14, ex2 = p.x + p.width - 6, ey = p.y + 10, mx = p.x + p.width - 12, my = p.y + 22;
    if (p.faceState === 'DEAD') {
        ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(ex1-2, ey-2); ctx.lineTo(ex1+2, ey+2); ctx.moveTo(ex1+2, ey-2); ctx.lineTo(ex1-2, ey+2);
        ctx.moveTo(ex2-2, ey-2); ctx.lineTo(ex2+2, ey+2); ctx.moveTo(ex2+2, ey-2); ctx.lineTo(ex2-2, ey+2);
        ctx.stroke(); ctx.beginPath(); ctx.moveTo(mx, my+2); ctx.lineTo(mx+4, my); ctx.lineTo(mx+8, my+2); ctx.stroke();
    } else if (p.faceState === 'DANGER') {
        ctx.fillRect(ex1-1, ey-4, 3, 9); ctx.fillRect(ex2-1, ey-4, 3, 9); ctx.fillRect(mx+2, my-1, 4, 4);
    } else {
        if (isBlinkingRef.current) { ctx.fillRect(ex1-2, ey, 4, 1.5); ctx.fillRect(ex2-2, ey, 4, 1.5); }
        else { ctx.fillRect(ex1-1, ey-1, 3, 3); ctx.fillRect(ex2-1, ey-1, 3, 3); }
        ctx.fillRect(mx+1, my, 6, 2);
    }
    ctx.restore();
  };

  const draw = () => {
    const canvas = canvasRef.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground(ctx, canvas);
    ctx.save();
    if (screenShakeRef.current > 0) {
      ctx.translate((Math.random()-0.5)*screenShakeRef.current, (Math.random()-0.5)*screenShakeRef.current);
      screenShakeRef.current *= 0.9;
    }

    obstaclesRef.current.forEach(obs => {
      ctx.fillStyle = obs.color; ctx.shadowBlur = 20; ctx.shadowColor = obs.color;
      if (obs.type === 'platform' || obs.type === 'moving-platform') ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      else if (obs.type === 'sawblade') {
        ctx.save(); ctx.translate(obs.x + obs.width/2, obs.y + obs.height/2); ctx.rotate(obs.rotation || 0);
        ctx.beginPath();
        for (let i = 0; i < 20; i++) {
            const r = i % 2 === 0 ? obs.width/2 : obs.width/2.8;
            ctx.lineTo(Math.cos(i/10*Math.PI)*r, Math.sin(i/10*Math.PI)*r);
        }
        ctx.closePath(); ctx.fill(); ctx.restore();
      } else {
        ctx.beginPath(); ctx.moveTo(obs.x, obs.y+obs.height); ctx.lineTo(obs.x+obs.width/2, obs.y); ctx.lineTo(obs.x+obs.width, obs.y+obs.height); ctx.closePath(); ctx.fill();
      }
    });

    if (playerRef.current.alive && gameState !== 'IDLE') {
      const p = playerRef.current;
      ctx.fillStyle = p.color; ctx.shadowBlur = 25 + (speedRef.current - 4.5)*1.5; ctx.shadowColor = p.glowColor;
      ctx.fillRect(p.x, p.y, p.width, p.height);
      drawFace(ctx, p);
    }

    particlesRef.current.forEach((p) => { ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 4, 4); });
    if (perfectTextFlashRef.current) { ctx.save(); ctx.globalAlpha = perfectTextFlashRef.current.life; ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PERFECT!', perfectTextFlashRef.current.x, perfectTextFlashRef.current.y); ctx.restore(); }
    if (speedUpTextFlashRef.current) { ctx.save(); ctx.globalAlpha = speedUpTextFlashRef.current.life; ctx.fillStyle = GAME_CONSTANTS.COLORS.STREAK_PINK; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SPEED UP! >>', speedUpTextFlashRef.current.x, speedUpTextFlashRef.current.y); ctx.restore(); }
    ctx.restore();

    if (gameState === 'IDLE') {
      ctx.fillStyle = GAME_CONSTANTS.COLORS.TEXT; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center'; ctx.shadowBlur = 15; ctx.shadowColor = '#0ff';
      ctx.fillText('READY TO RUN?', canvas.width/2, canvas.height/2-20);
      ctx.font = 'bold 36px sans-serif'; ctx.fillText('TAP TO START', canvas.width/2, canvas.height/2+30);
    }
  };

  const gameLoop = (time: number) => {
    update(time);
    draw();
    frameIdRef.current = requestAnimationFrame(gameLoop);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; initBackground(canvas); };
    resize();
    window.addEventListener('resize', resize);
    frameIdRef.current = requestAnimationFrame(gameLoop);
    return () => { cancelAnimationFrame(frameIdRef.current); window.removeEventListener('resize', resize); };
  }, [gameState]);

  return (
    <canvas
      ref={canvasRef}
      onMouseDown={handleInputStart}
      onMouseUp={handleInputEnd}
      onTouchStart={handleInputStart}
      onTouchEnd={handleInputEnd}
      className={`block w-full h-full ${gameState === 'GAME_OVER' ? 'cursor-default' : 'cursor-pointer'}`}
    />
  );
});

export default GameCanvas;
