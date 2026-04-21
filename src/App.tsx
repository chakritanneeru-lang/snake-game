import React, { useState, useEffect, useRef, useCallback } from 'react';

const GRID_SIZE = 20;

const SONGS = [
  { id: 1, title: "DATA_CORRUPTION.WAV", url: "https://actions.google.com/sounds/v1/science_fiction/synth_sweep.ogg" },
  { id: 2, title: "NULL_POINTER.MP3", url: "https://actions.google.com/sounds/v1/science_fiction/dark_ambient.ogg" },
  { id: 3, title: "SYSTEM_FAILURE.OGG", url: "https://actions.google.com/sounds/v1/science_fiction/sweep_up.ogg" },
];

type Point = { x: number; y: number };

const generateFood = (snake: Point[]): Point => {
  let newFood: Point;
  let isOccupied = true;
  while (isOccupied) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    isOccupied = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
  }
  return newFood!;
};

export default function App() {
  // Game State
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [direction, setDirection] = useState<Point>({ x: 0, y: -1 });
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameActive, setIsGameActive] = useState(false);
  const gameAreaRef = useRef<HTMLDivElement>(null);

  // Music Player State
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  useEffect(() => {
    if (score > highScore) setHighScore(score);
  }, [score, highScore]);
  
  // Audio Effect
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("AUDIO_ERROR_0x99", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentSongIndex]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const setAudioData = () => {
      setDuration(audio.duration);
      setProgress(audio.currentTime);
    }

    const setAudioTime = () => setProgress(audio.currentTime);

    audio.addEventListener('loadeddata', setAudioData);
    audio.addEventListener('timeupdate', setAudioTime);

    return () => {
      audio.removeEventListener('loadeddata', setAudioData);
      audio.removeEventListener('timeupdate', setAudioTime);
    }
  }, []);

  const formatTime = (time: number) => {
    if (time && !isNaN(time)) {
      const minutes = Math.floor(time / 60);
      const formatMinutes = minutes < 10 ? `0${minutes}` : `${minutes}`;
      const seconds = Math.floor(time % 60);
      const formatSeconds = seconds < 10 ? `0${seconds}` : `${seconds}`;
      return `${formatMinutes}:${formatSeconds}`;
    }
    return '00:00';
  };

  const handleNextSong = useCallback(() => {
    setCurrentSongIndex((prev) => (prev + 1) % SONGS.length);
  }, []);

  const handlePrevSong = useCallback(() => {
    setCurrentSongIndex((prev) => (prev - 1 + SONGS.length) % SONGS.length);
  }, []);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  // Game Logic
  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setDirection({ x: 0, y: -1 });
    setFood(generateFood([{ x: 10, y: 10 }]));
    setGameOver(false);
    setScore(0);
    setIsGameActive(true);
    if (gameAreaRef.current) gameAreaRef.current.focus();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      
      if (!isGameActive) return;

      setDirection(prev => {
        const newDir = { ...prev };
        switch (e.key) {
          case 'ArrowUp':
          case 'w':
          case 'W':
            if (prev.y !== 1) { newDir.x = 0; newDir.y = -1; }
            break;
          case 'ArrowDown':
          case 's':
          case 'S':
            if (prev.y !== -1) { newDir.x = 0; newDir.y = 1; }
            break;
          case 'ArrowLeft':
          case 'a':
          case 'A':
            if (prev.x !== 1) { newDir.x = -1; newDir.y = 0; }
            break;
          case 'ArrowRight':
          case 'd':
          case 'D':
            if (prev.x !== -1) { newDir.x = 1; newDir.y = 0; }
            break;
        }
        return newDir;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameActive]);

  useEffect(() => {
    if (!isGameActive || gameOver) return;

    const gameLoop = setInterval(() => {
      setSnake(prev => {
        const head = prev[0];
        const newHead = { x: head.x + direction.x, y: head.y + direction.y };

        // Wall collision
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          setGameOver(true);
          setIsGameActive(false);
          return prev;
        }

        // Self collision
        if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          setIsGameActive(false);
          return prev;
        }

        const newSnake = [newHead, ...prev];

        // Apple collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    }, 120);

    return () => clearInterval(gameLoop);
  }, [direction, food, isGameActive, gameOver]);

  return (
    <div className="font-pixel text-[#00ffff] bg-black min-h-screen w-full relative overflow-hidden flex flex-col p-2 md:p-8">
      <div className="static-noise"></div>
      <div className="scanline"></div>
      
      {/* Main Border Container */}
      <div className="border-[6px] border-[#ff00ff] bg-black/90 flex-1 flex flex-col z-10 relative shadow-[0_0_30px_rgba(255,0,255,0.4)_inset]">
        
        {/* Header */}
        <header className="border-b-[6px] border-[#00ffff] p-3 md:p-5 flex flex-col md:flex-row justify-between items-center bg-[#00ffff] text-black">
          <h1 className="text-3xl md:text-5xl font-bold uppercase tracking-widest screen-tear select-none">
            [ WORM.EXE ]
          </h1>
          <div className="flex gap-4 md:gap-8 text-xl md:text-2xl font-bold mt-2 md:mt-0">
            <div>FRAGMENTS: {score.toString().padStart(4, '0')}</div>
            <div>MAX_CORRUPT: {highScore.toString().padStart(4, '0')}</div>
          </div>
        </header>

        <div className="flex-1 flex flex-col md:flex-row">
          
          {/* Left Panel - Playlist */}
          <aside className="w-full md:w-1/4 border-b-[6px] md:border-b-0 md:border-r-[6px] border-[#00ffff] p-4 flex flex-col gap-4">
            <h2 className="text-2xl md:text-3xl text-[#ff00ff] glitch-text mb-2 select-none">++ AUDIO_ARCHIVE ++</h2>
            <div className="flex flex-col gap-3 flex-1 overflow-y-auto">
              {SONGS.map((song, idx) => (
                <button
                  key={song.id}
                  onClick={() => { setCurrentSongIndex(idx); setIsPlaying(true); }}
                  className={`text-left p-3 border-4 border-[#00ffff] transition-none glitch-hover w-full outline-none
                    ${currentSongIndex === idx ? 'bg-[#00ffff] text-black border-[#ff00ff]' : 'bg-black text-[#00ffff]'}`}
                >
                  <div className="text-lg opacity-70">TRK_{idx.toString().padStart(2, '0')}</div>
                  <div className="font-bold text-xl truncate tracking-wider">{song.title}</div>
                </button>
              ))}
            </div>

            <div className="border-4 border-[#ff00ff] p-3 text-lg text-[#ff00ff] text-center screen-tear select-none bg-[#ff00ff]/10 uppercase tracking-widest mt-auto">
              WARNING: AUDITORY PROTOCOLS CORRUPTED.
            </div>
          </aside>

          {/* Center Panel - Game */}
          <main className="w-full md:w-2/4 flex items-center justify-center p-6 relative overflow-hidden bg-[#050505]">
            {/* Visual Glitch Elements */}
            <div className="absolute top-10 left-10 text-7xl text-[#ff00ff] opacity-20 screen-tear pointer-events-none select-none glitch-text">NULL</div>
            <div className="absolute bottom-10 right-10 text-8xl text-[#00ffff] opacity-10 screen-tear pointer-events-none select-none glitch-text" style={{animationDelay: '1.2s'}}>ERR</div>

            <div 
              ref={gameAreaRef}
              tabIndex={0}
              className="w-[320px] h-[320px] sm:w-[440px] sm:h-[440px] border-[6px] border-[#00ffff] relative grid focus:outline-none bg-black cursor-crosshair z-20 shadow-[0_0_20px_rgba(0,255,255,0.3)]"
              style={{ 
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
              }}
            >
              <div className="absolute inset-0 border border-[#ff00ff] opacity-10 pointer-events-none" style={{
                backgroundImage: 'linear-gradient(#00ffff 1px, transparent 1px), linear-gradient(90deg, #00ffff 1px, transparent 1px)',
                backgroundSize: '22px 22px'
              }}></div>

              {snake.map((segment, index) => (
                <div 
                  key={index}
                  className={index === 0 ? "snake-head" : "snake-segment shadow-[0_0_5px_currentColor]"}
                  style={{ gridColumn: segment.x + 1, gridRow: segment.y + 1, zIndex: 30 }}
                ></div>
              ))}
              
              <div 
                className="food-block shadow-[0_0_10px_#ff00ff]"
                style={{ gridColumn: food.x + 1, gridRow: food.y + 1, zIndex: 25 }}
              ></div>
              
              {!isGameActive && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-4 z-40 backdrop-blur-sm">
                  {gameOver ? (
                    <div className="text-center w-full">
                      <h2 className="text-4xl sm:text-5xl text-[#ff00ff] glitch-text mb-8 tracking-widest select-none">FATAL_EXCEPTION</h2>
                      <button 
                        onClick={resetGame}
                        className="w-[80%] max-w-[300px] px-6 py-4 border-[6px] border-[#00ffff] text-[#00ffff] bg-black font-bold uppercase transition-none glitch-hover text-2xl tracking-widest"
                      >
                        {'>'} REBOOT_SEQ
                      </button>
                    </div>
                  ) : (
                    <div className="text-center w-full">
                      <button 
                        onClick={resetGame}
                        className="w-[80%] max-w-[300px] px-6 py-4 border-[6px] border-[#00ffff] text-[#00ffff] bg-black font-bold uppercase transition-none glitch-hover text-2xl tracking-widest"
                      >
                        {'>'} EXECUTE_WORM
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </main>

          {/* Right Panel / Bottom Audio */}
          <aside className="w-full md:w-1/4 border-t-[6px] md:border-t-0 md:border-l-[6px] border-[#00ffff] flex flex-col">
             <div className="p-4 border-b-[6px] border-[#00ffff] flex-1">
               <h2 className="text-2xl md:text-3xl text-[#ff00ff] glitch-text mb-4 select-none">++ TELEMETRY ++</h2>
               
               <div className="space-y-4 uppercase text-lg tracking-widest">
                 <div className="border-2 border-[#00ffff] p-3 break-words">
                   <span className="text-[#ff00ff] block mb-1">KERNEL:</span> 
                   {isGameActive ? 'PANIC_MODE_ACTIVE' : 'IDLE_STATE'}
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                   <div className="border-2 border-[#00ffff] p-3 text-center">
                     <span className="text-[#ff00ff] block mb-1">X_COORD:</span> 
                     {isGameActive ? snake[0].x.toString(16).toUpperCase().padStart(2, '0') : '0x00'}
                   </div>
                   <div className="border-2 border-[#00ffff] p-3 text-center">
                     <span className="text-[#ff00ff] block mb-1">Y_COORD:</span> 
                     {isGameActive ? snake[0].y.toString(16).toUpperCase().padStart(2, '0') : '0x00'}
                   </div>
                 </div>
                 <div className="border-2 border-[#00ffff] p-3">
                   <span className="text-[#ff00ff] block mb-1">SNAKE_LENGTH:</span> 
                   {snake.length.toString().padStart(4, '0')} BYTE
                 </div>
                 <div className="border-2 border-[#00ffff] p-3 flex justify-between items-center bg-[#00ffff]/10">
                   <span className="text-[#00ffff]">LINK_STATUS</span> 
                   <span className="text-[#ff00ff] animate-pulse">ESTABLISHED</span> 
                 </div>
               </div>
             </div>

             {/* Player Controls */}
             <div className="p-5 bg-[#00ffff] text-black">
                <div className="font-bold text-2xl mb-4 tracking-widest select-none">++ AUDIO_CTRL ++</div>
                
                <audio ref={audioRef} src={SONGS[currentSongIndex].url} onEnded={handleNextSong} />

                <div className="flex items-center justify-between text-3xl mb-6">
                  <button onClick={handlePrevSong} className="hover:text-[#ff00ff] transition-colors focus:outline-none">
                    [&#60;&#60;]
                  </button>
                  <button onClick={togglePlay} className="hover:text-[#ff00ff] transition-colors focus:outline-none w-[100px] text-center">
                    {isPlaying ? '[ || ]' : '[ |> ]'}
                  </button>
                  <button onClick={handleNextSong} className="hover:text-[#ff00ff] transition-colors focus:outline-none">
                    [&#62;&#62;]
                  </button>
                </div>

                <div className="flex items-center gap-4 text-xl font-bold border-4 border-black p-2 bg-black text-[#00ffff]">
                  <button onClick={toggleMute} className="hover:text-[#ff00ff] transition-colors focus:outline-none w-[80px] border-r-2 border-[#00ffff]">
                    {isMuted ? 'UNMUTE:' : 'MUTE:'}
                  </button>
                  <div className="flex-1 text-center font-mono tracking-widest">
                    {(isPlaying && !isMuted) ? 'STREAMING' : 'SUSPENDED'}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-lg font-bold mt-4">
                  <span className="w-[60px] text-right">{formatTime(progress)}</span>
                  <div 
                    className="flex-1 h-6 border-4 border-black bg-[#ff00ff] relative cursor-crosshair overflow-hidden"
                    onClick={(e) => {
                      if (audioRef.current && duration) {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const percent = (e.clientX - rect.left) / rect.width;
                        audioRef.current.currentTime = percent * duration;
                      }
                    }}
                  >
                    <div className="h-full bg-black transition-all" style={{ width: `${(progress / (duration || 1)) * 100}%` }}></div>
                  </div>
                  <span className="w-[60px]">{formatTime(duration)}</span>
                </div>

             </div>
          </aside>

        </div>
      </div>
    </div>
  );
}
