import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Star, Bug, Timer, Leaf } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import styles from './Garden.module.css';
import Character from '../../components/Character';
import { useAudio } from '../../hooks/useAudio';
import { triggerConfetti } from '../../utils/confetti';

type SeedType = 'carrot' | 'tomato' | 'corn';
type PlantState = 0 | 1 | 2 | 3;
type ToolType = 'water' | 'harvest' | SeedType;

interface HoleData {
  state: PlantState;
  seedType: SeedType | null;
  hasBug: boolean;
}

export default function Garden() {
  const navigate = useNavigate();
  const { addStar, addScore, level, levelUp } = useGameStore();
  const { playSound, speak } = useAudio();
  
  // Adjusted for kids: 2 harvests at Lv1, up to 6 harvests max. 
  // Initial time is very generous: 120 seconds minus 10s per level (min 60s).
  const targetHarvests = Math.min(1 + level, 6);
  const initialTime = Math.max(120 - (level * 10), 60);
  
  const [holes, setHoles] = useState<HoleData[]>([
    { state: 0, seedType: null, hasBug: false },
    { state: 0, seedType: null, hasBug: false },
    { state: 0, seedType: null, hasBug: false }
  ]);
  
  const [isSuccess, setIsSuccess] = useState(false);
  const [isFailed, setIsFailed] = useState(false);
  const [harvestCount, setHarvestCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(initialTime);
  
  const [kiyaX, setKiyaX] = useState(20);
  const [kiyaMood, setKiyaMood] = useState<'idle' | 'walking' | 'watering' | 'working' | 'cheering'>('idle');
  const [kiyaFlip, setKiyaFlip] = useState(false);
  const [activeTool, setActiveTool] = useState<ToolType | null>(null);
  
  const [floatingScores, setFloatingScores] = useState<{id: number, x: number, y: number, text: string}[]>([]);
  
  const holeRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const isBusy = useRef(false);

  const [showTutorial, setShowTutorial] = useState(level === 1);

  useEffect(() => {
    if (!showTutorial) {
      speak(`Bantu Pak Budi panen ${targetHarvests} sayuran sebelum musim hujan tiba!`);
    }
  }, [speak, targetHarvests, showTutorial]);

  // Timer logic
  useEffect(() => {
    if (isSuccess || isFailed || showTutorial) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setIsFailed(true);
          speak("Waktu habis! Sayurannya keburu layu.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isSuccess, isFailed, showTutorial, speak]);

  // Random bug spawner
  useEffect(() => {
    if (isSuccess || isFailed || showTutorial) return;
    const interval = setInterval(() => {
      setHoles(prev => {
        const next = [...prev];
        const growableIndices = next.map((h, i) => h.state === 2 && !h.hasBug ? i : -1).filter(i => i !== -1);
        
        if (growableIndices.length > 0 && Math.random() > 0.4) {
          const randIdx = growableIndices[Math.floor(Math.random() * growableIndices.length)];
          next[randIdx].hasBug = true;
          playSound('pop'); 
        }
        return next;
      });
    }, Math.max(5000 - (level * 500), 2000)); // Bugs spawn faster on higher levels
    return () => clearInterval(interval);
  }, [playSound, level, isSuccess, isFailed, showTutorial]);

  const showScore = (text: string, refIndex: number) => {
    const rect = holeRefs[refIndex].current?.getBoundingClientRect();
    if (rect) {
      setFloatingScores(prev => [...prev, { id: Date.now(), x: rect.left + rect.width / 2, y: rect.top, text }]);
    }
  };

  const walkToAndInteract = (index: number, action: ToolType | 'killBug') => {
    if (isBusy.current || showTutorial) return;
    const holeRect = holeRefs[index].current?.getBoundingClientRect();
    if (!holeRect) return;

    isBusy.current = true;
    const targetX = holeRect.left + (holeRect.width / 2) - 60;
    
    setKiyaFlip(targetX < kiyaX);
    setKiyaMood('walking');
    setKiyaX(targetX);
    
    setTimeout(() => {
      if (action === 'water') {
        setKiyaMood('watering');
        playSound('splash');
      } else if (action === 'killBug') {
        setKiyaMood('working');
        playSound('pop');
      } else {
        setKiyaMood('working');
        playSound('success');
      }
      
      setTimeout(() => {
        handleInteract(index, action);
        setKiyaMood('idle');
        isBusy.current = false;
        setActiveTool(null);
      }, 800);
      
    }, 1500); 
  };

  const handleHoleClick = (index: number) => {
    if (isSuccess || isFailed || showTutorial) return;
    const hole = holes[index];
    
    if (hole.hasBug) {
      walkToAndInteract(index, 'killBug');
      return;
    }
    if (!activeTool) {
      if (hole.state === 3) walkToAndInteract(index, 'harvest');
      return;
    }
    if (activeTool === 'water') {
      if (hole.state === 1) walkToAndInteract(index, 'water');
    } else if (activeTool === 'harvest') {
      if (hole.state === 3) walkToAndInteract(index, 'harvest');
    } else {
      if (hole.state === 0) walkToAndInteract(index, activeTool);
    }
  };

  const handleInteract = (index: number, action: ToolType | 'killBug') => {
    setHoles(prev => {
      const next = [...prev];
      const hole = next[index];
      
      if (action === 'killBug') {
        hole.hasBug = false;
        addScore(50);
        showScore('+50', index);
      } else if (['carrot', 'tomato', 'corn'].includes(action)) {
        if (hole.state === 0) {
          hole.state = 1;
          hole.seedType = action as SeedType;
        }
      } else if (action === 'water' && hole.state === 1) {
        hole.state = 2;
        setTimeout(() => {
          setHoles(current => {
            const upd = [...current];
            if (upd[index].state === 2 && !upd[index].hasBug) {
              upd[index].state = 3;
              playSound('pop');
            }
            return upd;
          });
        }, 3000);
      } else if (action === 'harvest' && hole.state === 3) {
        hole.state = 0;
        hole.seedType = null;
        
        addScore(100);
        showScore('+100', index);
        
        setHarvestCount(c => {
          const newC = c + 1;
          if (newC >= targetHarvests && !isSuccess) {
            setIsSuccess(true);
          }
          return newC;
        });
      }
      return next;
    });
  };

  useEffect(() => {
    if (isSuccess) {
      addStar(1);
      addScore(1000 + (timeLeft * 20));
      triggerConfetti();
      speak("Hore! Panen sukses besar!");
    }
  }, [isSuccess]);

  const SEED_EMOJIS = { carrot: '🥕', tomato: '🍅', corn: '🌽' };

  return (
    <div className={styles.container}>
      <div className="objectiveBanner">
        Pilih Bibit lalu sentuh Lubang Tanah kosong!
      </div>
      
      {level === 1 && !showTutorial && holes[0].state === 0 && !activeTool && (
        <div className="pointerHandClick" style={{ bottom: '100px', right: '40px' }}>👆</div>
      )}
      {level === 1 && !showTutorial && activeTool === 'carrot' && holes[0].state === 0 && (
        <div className="pointerHandClick" style={{ bottom: '40px', left: '20%' }}>👆</div>
      )}

      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <button className={styles.backBtn} onClick={() => navigate('/')}>
            <ArrowLeft size={24} />
          </button>
          <button className="helpBtn" onClick={() => setShowTutorial(true)}>?</button>
          <h1 className={styles.title}>Kebun Pak Budi (Lv {level})</h1>
        </div>

        <div className={styles.infoBoard}>
          <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#333', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Leaf size={20} /> Panen: {harvestCount} / {targetHarvests}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: timeLeft < 15 ? 'red' : '#333' }}>
            <Timer size={16} /> <b>{timeLeft}s</b>
          </div>
          <div className={styles.timerBar}>
            <div className={styles.timerFill} style={{ width: `${(timeLeft / initialTime) * 100}%`, background: timeLeft < 15 ? 'var(--color-primary)' : 'var(--color-secondary)' }} />
          </div>
        </div>
      </div>

      <div className={styles.toolsPanel}>
        {(['carrot', 'tomato', 'corn'] as SeedType[]).map(seed => (
          <motion.div 
            key={seed}
            className={styles.tool}
            style={{ border: activeTool === seed ? '4px solid var(--color-primary)' : 'none' }}
            onClick={() => setActiveTool(seed)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            {SEED_EMOJIS[seed]}
          </motion.div>
        ))}
        <motion.div 
          className={styles.tool}
          style={{ border: activeTool === 'water' ? '4px solid var(--color-info)' : 'none' }}
          onClick={() => setActiveTool('water')}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          🚿
        </motion.div>
      </div>

      <div className={styles.gameArea}>
        {holes.map((hole, index) => (
          <div key={index} className={styles.hole} ref={holeRefs[index]} onClick={() => handleHoleClick(index)}>
            <AnimatePresence>
              {hole.state === 1 && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className={styles.plant}>
                  🌱
                </motion.div>
              )}
              {hole.state === 2 && (
                <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className={styles.plant}>
                  🌿
                </motion.div>
              )}
              {hole.state === 3 && hole.seedType && (
                <motion.div 
                  initial={{ scale: 0.8, y: 10 }} 
                  animate={{ scale: 1, y: 0 }} 
                  exit={{ scale: 0 }}
                  className={styles.plant}
                  whileHover={{ scale: 1.1 }}
                >
                  {SEED_EMOJIS[hole.seedType]}
                </motion.div>
              )}
              {hole.hasBug && (
                <motion.div 
                  initial={{ x: -20, opacity: 0 }} 
                  animate={{ x: 0, opacity: 1, rotate: [0, 10, -10, 0] }} 
                  transition={{ repeat: Infinity, duration: 0.5 }}
                  style={{ position: 'absolute', top: -30, right: -10, zIndex: 20, color: 'brown' }}
                >
                  <Bug size={40} fill="currentColor" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
      
      <Character 
        mood={isSuccess ? "cheering" : kiyaMood} 
        flipX={kiyaFlip}
        style={{ 
          bottom: '220px',
          left: 0,
          transform: `translateX(${kiyaX}px)`,
          transition: 'transform 1.5s ease-in-out'
        }} 
      />

      <AnimatePresence>
        {floatingScores.map(score => (
          <div key={score.id} className="score-popup" style={{ left: score.x, top: score.y }}>
            {score.text}
          </div>
        ))}
      </AnimatePresence>

      <AnimatePresence>
        {showTutorial && (
          <motion.div className={styles.modalOverlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className={`${styles.modalContent} glass-panel`} initial={{ scale: 0.5 }} animate={{ scale: 1 }}>
              <h2 className={styles.modalTitle}>Cara Berkebun! 🌱</h2>
              <div style={{ fontSize: '1.2rem', textAlign: 'left', lineHeight: '1.6' }}>
                <p>1. Sentuh salah satu <b>Bibit</b> di menu kanan bawah.</p>
                <p>2. Sentuh <b>Lubang Tanah</b> yang kosong untuk menanam.</p>
                <p>3. Jika ada <b>Hama Ulat 🐛</b>, sentuh dengan cepat untuk mengusirnya!</p>
                <p>4. Gunakan Alat <b>Air 🚿</b> pada tunas agar cepat besar.</p>
                <p>5. Sentuh tanaman yang sudah besar untuk memanennya!</p>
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
              <h2 className={styles.modalTitle}>Panen Sukses!</h2>
              <Star size={80} color="var(--color-accent)" fill="var(--color-accent)" />
              <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>+ {1000 + (timeLeft * 20)} Skor!</div>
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
