"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const WIDTH = 480;
const HEIGHT = 640;
const PLAYER_SPEED = 320;
const MAX_BULLETS = 4;

type Screen = "title" | "playing" | "paused" | "gameover";
type Point = { x: number; y: number };
type Bullet = Point & { vy: number; friendly: boolean; width: number; height: number };
type Enemy = Point & { row: number; col: number; width: number; height: number; alive: boolean };
type GameState = {
  score: number; lives: number; stage: number; time: number; lastShot: number; enemyShotClock: number;
  formationDirection: number; formationSpeed: number; formationDrop: number; stageAdvanceAt: number;
  stageBannerUntil: number; respawnUntil: number; player: Point & { width: number; height: number };
  bullets: Bullet[]; enemies: Enemy[];
  particles: Array<Point & { life: number; maxLife: number; color: string; size: number; vx: number; vy: number }>;
  stars: Array<Point & { size: number; speed: number; alpha: number }>;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const intersects = (a: Point & { width: number; height: number }, b: Point & { width: number; height: number }) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

function makeEnemies(stage: number): Enemy[] {
  const enemies: Enemy[] = [];
  for (let row = 0; row < 4; row += 1) for (let col = 0; col < 8; col += 1) {
    enemies.push({ x: 64 + col * 47, y: 70 + row * 45 - Math.min(stage - 1, 8) * 2, row, col, width: 28, height: 22, alive: true });
  }
  return enemies;
}

function makeGame(stage = 1, score = 0, lives = 3): GameState {
  const stars = Array.from({ length: 76 }, (_, index) => ({ x: (index * 83) % WIDTH, y: (index * 137) % HEIGHT, size: index % 7 === 0 ? 2 : 1, speed: 8 + (index % 5) * 4, alpha: 0.25 + (index % 6) * 0.1 }));
  return { score, lives, stage, time: 0, lastShot: -1000, enemyShotClock: 0, formationDirection: 1, formationSpeed: 30 + stage * 8, formationDrop: 0, stageAdvanceAt: 0, stageBannerUntil: 0, respawnUntil: 0, player: { x: WIDTH / 2 - 18, y: HEIGHT - 63, width: 36, height: 25 }, bullets: [], enemies: makeEnemies(stage), particles: [], stars };
}

function addExplosion(game: GameState, x: number, y: number, color: string, count = 10) {
  for (let index = 0; index < count; index += 1) {
    const angle = (Math.PI * 2 * index) / count; const speed = 20 + (index % 4) * 16;
    game.particles.push({ x, y, life: 0.55 + (index % 3) * 0.1, maxLife: 0.55 + (index % 3) * 0.1, color, size: 1 + (index % 3), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
  }
}

function updateGame(game: GameState, dt: number, keys: Set<string>, onGameOver: () => void) {
  game.time += dt;
  for (const star of game.stars) { star.y += star.speed * dt; if (star.y > HEIGHT) star.y = -3; }

  if (game.stageAdvanceAt > 0) {
    if (game.time >= game.stageAdvanceAt) { game.stage += 1; game.enemies = makeEnemies(game.stage); game.formationSpeed = 30 + game.stage * 8; game.formationDirection = 1; game.stageAdvanceAt = 0; game.stageBannerUntil = game.time + 1.25; }
  } else {
    const aliveEnemies = game.enemies.filter((enemy) => enemy.alive);
    if (aliveEnemies.length === 0) game.stageAdvanceAt = game.time + 0.85;
    let left = WIDTH; let right = 0;
    for (const enemy of aliveEnemies) { left = Math.min(left, enemy.x); right = Math.max(right, enemy.x + enemy.width); }
    const nextShift = game.formationDirection * game.formationSpeed * dt;
    if (right + nextShift > WIDTH - 24 || left + nextShift < 24) { game.formationDirection *= -1; game.formationDrop = 12; }
    for (const enemy of game.enemies) if (enemy.alive) { enemy.x += game.formationDirection * game.formationSpeed * dt; enemy.y += game.formationDrop * dt * 5; }
    game.formationDrop = Math.max(0, game.formationDrop - dt * 60);

    const canMove = game.time > game.respawnUntil;
    if (canMove) { if (keys.has("ArrowLeft") || keys.has("a")) game.player.x -= PLAYER_SPEED * dt; if (keys.has("ArrowRight") || keys.has("d")) game.player.x += PLAYER_SPEED * dt; game.player.x = clamp(game.player.x, 16, WIDTH - game.player.width - 16); }
    if (keys.has(" ") && game.time - game.lastShot > 0.22 && game.bullets.filter((bullet) => bullet.friendly).length < MAX_BULLETS) { game.bullets.push({ x: game.player.x + game.player.width / 2 - 1.5, y: game.player.y - 8, vy: -500, friendly: true, width: 3, height: 13 }); game.lastShot = game.time; }

    game.enemyShotClock += dt;
    if (game.enemyShotClock > Math.max(0.42, 1.08 - game.stage * 0.04)) {
      const shooters = aliveEnemies.filter((enemy) => enemy.y < HEIGHT - 130);
      if (shooters.length > 0) { const shooter = shooters[Math.floor((game.time * 7) % shooters.length)]; game.bullets.push({ x: shooter.x + shooter.width / 2 - 2, y: shooter.y + shooter.height, vy: 155 + game.stage * 10, friendly: false, width: 4, height: 10 }); }
      game.enemyShotClock = 0;
    }
  }

  for (const bullet of game.bullets) bullet.y += bullet.vy * dt;
  for (const bullet of game.bullets) if (bullet.friendly) for (const enemy of game.enemies) {
    if (!enemy.alive || !intersects(bullet, enemy)) continue;
    enemy.alive = false; bullet.y = -100; game.score += (4 - enemy.row) * 10 * game.stage;
    addExplosion(game, enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.row === 0 ? "#ff3ea5" : "#53f7ff", 8); break;
  }
  if (game.time > game.respawnUntil) for (const bullet of game.bullets) {
    if (bullet.friendly || !intersects(bullet, game.player)) continue;
    bullet.y = HEIGHT + 20; game.lives -= 1; addExplosion(game, game.player.x + game.player.width / 2, game.player.y + game.player.height / 2, "#ff3ea5", 18);
    if (game.lives <= 0) { onGameOver(); return; }
    game.player.x = WIDTH / 2 - game.player.width / 2; game.respawnUntil = game.time + 1.65; break;
  }
  for (const enemy of game.enemies) if (enemy.alive && enemy.y + enemy.height > game.player.y - 7) { game.lives = 0; onGameOver(); return; }
  game.bullets = game.bullets.filter((bullet) => bullet.y > -30 && bullet.y < HEIGHT + 30);
  for (const particle of game.particles) { particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.vy += 28 * dt; particle.life -= dt; }
  game.particles = game.particles.filter((particle) => particle.life > 0);
}

function drawShip(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  ctx.save(); ctx.translate(x, y); ctx.shadowBlur = 14; ctx.shadowColor = "#53f7ff"; ctx.fillStyle = "#53f7ff";
  ctx.beginPath(); ctx.moveTo(width / 2, 0); ctx.lineTo(width - 3, height); ctx.lineTo(width / 2, height - 6); ctx.lineTo(3, height); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = "#10233d"; ctx.beginPath(); ctx.moveTo(width / 2, 7); ctx.lineTo(width / 2 + 5, height - 7); ctx.lineTo(width / 2 - 5, height - 7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff3ea5"; ctx.fillRect(3, height - 3, 8, 3); ctx.fillRect(width - 11, height - 3, 8, 3); ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy) {
  const color = enemy.row === 0 ? "#ff3ea5" : enemy.row === 1 ? "#ffd166" : "#a989ff";
  ctx.save(); ctx.translate(enemy.x, enemy.y); ctx.shadowBlur = 11; ctx.shadowColor = color; ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(2, 5); ctx.lineTo(9, 5); ctx.lineTo(13, 1); ctx.lineTo(15, 6); ctx.lineTo(20, 6); ctx.lineTo(26, 1); ctx.lineTo(25, 13); ctx.lineTo(20, 11); ctx.lineTo(15, 20); ctx.lineTo(10, 11); ctx.lineTo(5, 13); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = "#17203d"; ctx.fillRect(8, 8, 4, 3); ctx.fillRect(18, 8, 4, 3); ctx.restore();
}

function drawGame(ctx: CanvasRenderingContext2D, game: GameState, screen: Screen) {
  const background = ctx.createLinearGradient(0, 0, 0, HEIGHT); background.addColorStop(0, "#071229"); background.addColorStop(.55, "#0b1630"); background.addColorStop(1, "#050916"); ctx.fillStyle = background; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (const star of game.stars) { ctx.globalAlpha = star.alpha; ctx.fillStyle = star.size > 1 ? "#53f7ff" : "#d9e9ff"; ctx.fillRect(star.x, star.y, star.size, star.size); } ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(83, 247, 255, .09)"; ctx.lineWidth = 1; for (let y = 24; y < HEIGHT; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke(); }
  for (const enemy of game.enemies) if (enemy.alive) drawEnemy(ctx, enemy);
  for (const bullet of game.bullets) { ctx.save(); ctx.shadowBlur = 12; ctx.shadowColor = bullet.friendly ? "#53f7ff" : "#ff3ea5"; ctx.fillStyle = bullet.friendly ? "#e8ffff" : "#ff3ea5"; ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height); ctx.restore(); }
  if (game.time > game.respawnUntil || Math.floor(game.time * 12) % 2 === 0) drawShip(ctx, game.player.x, game.player.y, game.player.width, game.player.height);
  for (const particle of game.particles) { ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife); ctx.fillStyle = particle.color; ctx.fillRect(particle.x, particle.y, particle.size, particle.size); } ctx.globalAlpha = 1;
  if (game.stageBannerUntil > game.time) { ctx.fillStyle = `rgba(83, 247, 255, ${Math.min(1, (game.stageBannerUntil - game.time) * 2)})`; ctx.font = "700 18px monospace"; ctx.textAlign = "center"; ctx.fillText(`WAVE ${String(game.stage).padStart(2, "0")}`, WIDTH / 2, HEIGHT / 2); }
  if (screen === "paused") { ctx.fillStyle = "rgba(5, 9, 22, .72)"; ctx.fillRect(0, 0, WIDTH, HEIGHT); ctx.fillStyle = "#53f7ff"; ctx.font = "700 22px monospace"; ctx.textAlign = "center"; ctx.fillText("PAUSED", WIDTH / 2, HEIGHT / 2); }
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null); const gameRef = useRef<GameState>(makeGame()); const keysRef = useRef<Set<string>>(new Set()); const screenRef = useRef<Screen>("title"); const lastFrameRef = useRef(0);
  const [screen, setScreen] = useState<Screen>("title"); const [hud, setHud] = useState({ score: 0, lives: 3, stage: 1 }); const [highScore, setHighScore] = useState(() => typeof window === "undefined" ? 0 : Number(window.localStorage.getItem("galaga-neon-high-score") ?? 0)); const [finalScore, setFinalScore] = useState(0);
  const changeScreen = useCallback((next: Screen) => { screenRef.current = next; setScreen(next); }, []);
  const startGame = useCallback(() => { gameRef.current = makeGame(); setHud({ score: 0, lives: 3, stage: 1 }); changeScreen("playing"); }, [changeScreen]);
  const gameOver = useCallback(() => { const score = gameRef.current.score; setFinalScore(score); changeScreen("gameover"); setHighScore((current) => { const next = Math.max(current, score); window.localStorage.setItem("galaga-neon-high-score", String(next)); return next; }); }, [changeScreen]);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return undefined; const ctx = canvas.getContext("2d"); if (!ctx) return undefined; let animationFrame = 0;
    const loop = (now: number) => { const elapsed = lastFrameRef.current ? Math.min(.035, (now - lastFrameRef.current) / 1000) : 0; lastFrameRef.current = now; if (screenRef.current === "playing") updateGame(gameRef.current, elapsed, keysRef.current, gameOver); drawGame(ctx, gameRef.current, screenRef.current); if (screenRef.current === "playing" && Math.floor(now / 100) !== Math.floor((now - elapsed * 1000) / 100)) setHud({ score: gameRef.current.score, lives: gameRef.current.lives, stage: gameRef.current.stage }); animationFrame = window.requestAnimationFrame(loop); };
    animationFrame = window.requestAnimationFrame(loop); return () => window.cancelAnimationFrame(animationFrame);
  }, [gameOver]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { const key = event.key.length === 1 ? event.key.toLowerCase() : event.key; if (["ArrowLeft", "ArrowRight", " ", "a", "d", "p", "Enter"].includes(key)) event.preventDefault(); if ((key === "Enter" || key === " ") && (screenRef.current === "title" || screenRef.current === "gameover")) { startGame(); return; } if (key === "p" && (screenRef.current === "playing" || screenRef.current === "paused")) { changeScreen(screenRef.current === "playing" ? "paused" : "playing"); return; } keysRef.current.add(key); };
    const onKeyUp = (event: KeyboardEvent) => { const key = event.key.length === 1 ? event.key.toLowerCase() : event.key; keysRef.current.delete(key); };
    window.addEventListener("keydown", onKeyDown); window.addEventListener("keyup", onKeyUp); return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); };
  }, [changeScreen, startGame]);
  const pressControl = (key: string, active: boolean) => { if (active) keysRef.current.add(key); else keysRef.current.delete(key); };

  return <main className="arcade-shell">
    <div className="arcade-header"><a className="arcade-brand" href="#game" aria-label="Galaga Neon Raiders 홈"><span className="brand-pulse" /><span>GALAGA</span><i>{"//"}</i><strong>NEON RAIDERS</strong></a><div className="status-lamp"><span /> SYSTEM ONLINE</div></div>
    <section className="game-layout" id="game"><div className="game-frame"><div className="game-topline"><span>SECTOR 07</span><span>INSERT COIN <b>◉</b></span></div><div className="canvas-wrap"><canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-label="네온 레이더 우주 전투 게임 화면" />
      {screen === "title" && <div className="screen-card title-card"><p className="screen-kicker">EARTH DEFENSE NETWORK</p><h1><span>NEON</span><br />RAIDERS</h1><p className="screen-subtitle">THE SWARM IS COMING</p><button className="primary-button" onClick={startGame}>START MISSION <span>↗</span></button><p className="tiny-hint">PRESS ENTER OR SPACE</p></div>}
      {screen === "gameover" && <div className="screen-card result-card"><p className="screen-kicker danger">SIGNAL LOST</p><h2>GAME OVER</h2><div className="final-score"><span>SCORE</span><strong>{String(finalScore).padStart(6, "0")}</strong></div><button className="primary-button" onClick={startGame}>RETRY MISSION <span>↗</span></button><p className="tiny-hint">HIGH SCORE {String(highScore).padStart(6, "0")}</p></div>}
    </div><div className="game-bottomline"><span>ARROWS / A-D TO MOVE</span><span>SPACE TO FIRE</span><span>P TO PAUSE</span></div></div>
      <aside className="mission-panel"><div className="panel-label">MISSION CONTROL <span>●</span></div><div className="hud-block"><span>SCORE</span><strong>{String(hud.score).padStart(6, "0")}</strong></div><div className="hud-block"><span>HIGH SCORE</span><strong>{String(highScore).padStart(6, "0")}</strong></div><div className="hud-divider" /><div className="hud-row"><span>WAVE</span><strong>{String(hud.stage).padStart(2, "0")}</strong></div><div className="hud-row"><span>SHIELDS</span><div className="shield-pips" aria-label={`남은 목숨 ${hud.lives}개`}>{[0, 1, 2].map((pip) => <i className={pip < hud.lives ? "active" : ""} key={pip} />)}</div></div><div className="panel-divider" /><div className="instructions"><span>MISSION BRIEF</span><p>적 편대를 모두 격추하고 지구를 지켜라.</p><p className="accent-copy">THE NIGHT SKY BELONGS TO US.</p></div><button className="secondary-button" onClick={() => changeScreen(screen === "playing" ? "paused" : "playing")} disabled={screen === "title" || screen === "gameover"}>{screen === "paused" ? "RESUME" : "PAUSE"}</button></aside>
    </section>
    <div className="touch-controls" aria-label="모바일 게임 조작"><button onPointerDown={() => pressControl("ArrowLeft", true)} onPointerUp={() => pressControl("ArrowLeft", false)} onPointerLeave={() => pressControl("ArrowLeft", false)} aria-label="왼쪽으로 이동">←</button><button className="fire-button" onPointerDown={() => pressControl(" ", true)} onPointerUp={() => pressControl(" ", false)} onPointerLeave={() => pressControl(" ", false)} aria-label="발사">FIRE</button><button onPointerDown={() => pressControl("ArrowRight", true)} onPointerUp={() => pressControl("ArrowRight", false)} onPointerLeave={() => pressControl("ArrowRight", false)} aria-label="오른쪽으로 이동">→</button></div>
    <footer><span>© 1981–2026 NEON DEFENSE NETWORK</span><span>NO SIGNAL. NO MERCY.</span></footer>
  </main>;
}
