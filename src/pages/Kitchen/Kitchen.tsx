import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Matter from 'matter-js';
import { ArrowLeft, Star, Utensils, Timer } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import styles from './Kitchen.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import Character from '../../components/Character';
import { useAudio } from '../../hooks/useAudio';
import { triggerConfetti } from '../../utils/confetti';

type IngredientType = 'tomato' | 'egg' | 'meat' | 'carrot';

interface Recipe {
  name: string;
  targets: IngredientType[];
  timeLimit: number;
}

const LEVEL_RECIPES: Recipe[] = [
  { name: "Telur Ceplok", targets: ['egg'], timeLimit: 60 },
  { name: "Nasi Goreng Spesial", targets: ['egg', 'meat'], timeLimit: 80 },
  { name: "Sup Sehat", targets: ['tomato', 'carrot', 'meat'], timeLimit: 100 }
];

const INGREDIENT_COLORS = {
  tomato: '#F44336',
  egg: '#FFF9C4',
  meat: '#795548',
  carrot: '#FF9800'
};

export default function Kitchen() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const renderRef = useRef<Matter.Render | null>(null);
  const runnerRef = useRef<Matter.Runner | null>(null);
  const navigate = useNavigate();
  
  const { addStar, addScore, level, levelUp } = useGameStore();
  const { playSound, speak } = useAudio();
  
  const currentRecipeIdx = Math.min(level - 1, LEVEL_RECIPES.length - 1);
  const RECIPE = LEVEL_RECIPES[currentRecipeIdx];
  
  const [timeLeft, setTimeLeft] = useState(RECIPE.timeLimit);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isFailed, setIsFailed] = useState(false);
  const [collected, setCollected] = useState<IngredientType[]>([]);
  const [floatingScores, setFloatingScores] = useState<{id: number, x: number, y: number, text: string}[]>([]);

  const [showTutorial, setShowTutorial] = useState(level === 1);

  useEffect(() => {
    if (!showTutorial) {
      speak(`Ayo kita buat ${RECIPE.name}! Waktumu ${RECIPE.timeLimit} detik.`);
    }
  }, [speak, RECIPE, showTutorial]);

  // Timer logic (Paused during tutorial)
  useEffect(() => {
    if (isSuccess || isFailed || showTutorial) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setIsFailed(true);
          speak("Yaaah, waktu habis. Ayo coba lagi!");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isSuccess, isFailed, showTutorial, speak]);

  useEffect(() => {
    if (!sceneRef.current || showTutorial) return;

    const engine = Matter.Engine.create();
    const render = Matter.Render.create({
      element: sceneRef.current,
      engine: engine,
      options: {
        width: window.innerWidth,
        height: window.innerHeight,
        wireframes: false,
        background: 'transparent',
      }
    });

    engineRef.current = engine;
    renderRef.current = render;

    const ground = Matter.Bodies.rectangle(window.innerWidth / 2, window.innerHeight + 50, window.innerWidth, 100, { isStatic: true });
    const leftWall = Matter.Bodies.rectangle(-50, window.innerHeight / 2, 100, window.innerHeight, { isStatic: true });
    const rightWall = Matter.Bodies.rectangle(window.innerWidth + 50, window.innerHeight / 2, 100, window.innerHeight, { isStatic: true });

    const panX = window.innerWidth / 2;
    const panY = window.innerHeight - 150;
    
    const panBottom = Matter.Bodies.rectangle(panX, panY, 300, 20, { isStatic: true, render: { visible: false } });
    const panLeft = Matter.Bodies.rectangle(panX - 150, panY - 40, 20, 100, { isStatic: true, render: { visible: false } });
    const panRight = Matter.Bodies.rectangle(panX + 150, panY - 40, 20, 100, { isStatic: true, render: { visible: false } });

    const opt = { restitution: 0.5 };
    const bodies = [
      Matter.Bodies.circle(window.innerWidth * 0.2, 50, 40, { 
        ...opt, 
        render: { sprite: { texture: '/assets/tomato.png', xScale: 0.65, yScale: 0.65 } }, 
        label: 'tomato' 
      }),
      Matter.Bodies.circle(window.innerWidth * 0.4, 50, 35, { 
        ...opt, 
        render: { sprite: { texture: '/assets/egg.png', xScale: 0.6, yScale: 0.6 } }, 
        label: 'egg' 
      }),
      Matter.Bodies.circle(window.innerWidth * 0.6, 50, 40, { 
        ...opt, 
        render: { sprite: { texture: '/assets/meat.png', xScale: 0.65, yScale: 0.65 } }, 
        label: 'meat' 
      }),
      Matter.Bodies.circle(window.innerWidth * 0.8, 50, 35, { 
        ...opt, 
        render: { sprite: { texture: '/assets/carrot.png', xScale: 0.6, yScale: 0.6 } }, 
        label: 'carrot' 
      })
    ];

    Matter.World.add(engine.world, [ground, leftWall, rightWall, panBottom, panLeft, panRight, ...bodies]);

    const mouse = Matter.Mouse.create(render.canvas);
    const mouseConstraint = Matter.MouseConstraint.create(engine, {
      mouse: mouse,
      constraint: { stiffness: 0.2, render: { visible: false } }
    });

    Matter.World.add(engine.world, mouseConstraint);
    render.mouse = mouse;

    Matter.Render.run(render);
    const runner = Matter.Runner.create();
    runnerRef.current = runner;
    Matter.Runner.run(runner, engine);

    let localCollected: string[] = [];

    const checkInterval = setInterval(() => {
      let newlyCollected = false;

      bodies.forEach(b => {
        if (b.position.x > panX - 140 && b.position.x < panX + 140 && b.position.y > panY - 80 && b.position.y < panY + 10) {
          if (!localCollected.includes(b.label)) {
            if (RECIPE.targets.includes(b.label as IngredientType)) {
              localCollected.push(b.label);
              playSound('success');
              addScore(100);
              
              setFloatingScores(prev => [...prev, { id: Date.now(), x: b.position.x, y: b.position.y, text: '+100' }]);
              newlyCollected = true;
            } else {
              Matter.Body.applyForce(b, b.position, { x: (Math.random() - 0.5) * 0.2, y: -0.5 });
              playSound('error');
            }
          }
        }
      });

      if (newlyCollected) {
        setCollected([...localCollected] as IngredientType[]);
        const hasAll = RECIPE.targets.every(t => localCollected.includes(t));
        if (hasAll && !isSuccess) {
          setIsSuccess(true);
        }
      }
    }, 200);

    return () => {
      clearInterval(checkInterval);
      if (renderRef.current) {
        Matter.Render.stop(renderRef.current);
        renderRef.current.canvas.remove();
      }
      if (runnerRef.current) Matter.Runner.stop(runnerRef.current);
      if (engineRef.current) Matter.Engine.clear(engineRef.current);
    };
  }, [playSound, addScore, RECIPE, showTutorial]);

  useEffect(() => {
    if (isSuccess) {
      addStar(1);
      addScore(500 + (timeLeft * 10)); // Time bonus
      triggerConfetti();
      speak("Wah, masakanmu enak sekali! Kamu luar biasa!");
    }
  }, [isSuccess]);

  return (
    <div className={styles.container}>
      <div className="objectiveBanner">
        Tarik bahan yang benar menuju ke wajan Mama!
      </div>
      
      {level === 1 && !showTutorial && (
        <div className="pointerHandDrag" style={{ top: '100px', left: '40%' }}>👆</div>
      )}

      <img 
        src="/assets/pan.png" 
        style={{ 
          position: 'absolute', 
          left: window.innerWidth / 2 - 150, 
          top: window.innerHeight - 200, 
          width: 300, 
          pointerEvents: 'none',
          zIndex: 10
        }} 
        alt="Pan"
      />

      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <button className={styles.backBtn} onClick={() => navigate('/')}>
            <ArrowLeft size={24} />
          </button>
          <button className="helpBtn" onClick={() => setShowTutorial(true)}>?</button>
          <h1 className={styles.title}>Dapur Mama Kiya (Lv {level})</h1>
        </div>

        <div className={styles.recipeBoard}>
          <h2 className={styles.recipeTitle}><Utensils size={20} /> {RECIPE.name}</h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            {RECIPE.targets.map((t, i) => {
              const isDone = collected.includes(t);
              return (
                <div key={i} style={{
                  width: 30, height: 30, borderRadius: '50%',
                  background: INGREDIENT_COLORS[t],
                  opacity: isDone ? 1 : 0.3,
                  border: isDone ? '3px solid var(--color-success)' : '2px dashed #ccc',
                  transition: 'all 0.3s'
                }} />
              )
            })}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: timeLeft < 10 ? 'red' : '#333' }}>
            <Timer size={16} /> <b>{timeLeft}s</b>
          </div>
          <div className={styles.timerBar}>
            <div className={styles.timerFill} style={{ width: `${(timeLeft / RECIPE.timeLimit) * 100}%`, background: timeLeft < 10 ? 'var(--color-primary)' : 'var(--color-secondary)' }} />
          </div>
        </div>
      </div>

      <Character 
        mood={isSuccess ? "cheering" : "holdingPan"} 
        style={{ left: 'calc(50% - 60px)', bottom: '120px', zIndex: 5 }} 
      />

      <div className={styles.canvasContainer} ref={sceneRef} style={{ zIndex: 10, position: 'relative' }}>
        <AnimatePresence>
          {floatingScores.map(score => (
            <div key={score.id} className="score-popup" style={{ left: score.x, top: score.y }}>
              {score.text}
            </div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {showTutorial && (
          <motion.div className={styles.modalOverlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className={`${styles.modalContent} glass-panel`} initial={{ scale: 0.5 }} animate={{ scale: 1 }}>
              <h2 className={styles.modalTitle}>Cara Memasak! 🍳</h2>
              <div style={{ fontSize: '1.2rem', textAlign: 'left', lineHeight: '1.6' }}>
                <p>1. Lihat <b>Papan Resep</b> di pojok kanan atas.</p>
                <p>2. Sentuh dan <b>Tarik (Drag)</b> bahan yang benar ke arah wajan.</p>
                <p>3. <b>Jangan</b> masukkan bahan yang salah, nanti wajan akan memantulkannya!</p>
                <p>4. Selesaikan masakan sebelum <b>waktu habis</b>.</p>
              </div>
              <button className="glass-btn" onClick={() => setShowTutorial(false)}>
                Mengerti!
              </button>
            </motion.div>
          </motion.div>
        )}

        {isSuccess && (
          <motion.div className={styles.modalOverlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div className={`${styles.modalContent} glass-panel`} initial={{ scale: 0.5 }} animate={{ scale: 1 }}>
              <h2 className={styles.modalTitle}>Sempurna!</h2>
              <Star size={80} color="var(--color-accent)" fill="var(--color-accent)" />
              <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>+ {500 + (timeLeft * 10)} Skor!</div>
              <button className="glass-btn" onClick={() => { levelUp(); navigate('/'); }}>
                Lanjut Level {level + 1}
              </button>
            </motion.div>
          </motion.div>
        )}
        
        {isFailed && (
          <motion.div className={styles.modalOverlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div className={`${styles.modalContent} glass-panel`} initial={{ scale: 0.5 }} animate={{ scale: 1 }}>
              <h2 className={styles.modalTitle}>Waktu Habis!</h2>
              <button className="glass-btn" onClick={() => window.location.reload()}>
                Coba Lagi
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
