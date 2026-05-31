import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, Trophy, Award } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import styles from './Map.module.css';
import Character from '../../components/Character';
import { useAudio } from '../../hooks/useAudio';
import { useEffect, useState } from 'react';

export default function Map() {
  const { stars, score, level } = useGameStore();
  const { speak } = useAudio();
  const [characterMood, setCharacterMood] = useState<'idle' | 'happy'>('idle');

  useEffect(() => {
    // Initial welcome voice line
    const timer = setTimeout(() => {
      speak(`Halo! Selamat datang di Kampung Kiya. Ayo kita bermain!`);
    }, 1000);
    return () => clearTimeout(timer);
  }, [speak]);

  const handleCharacterClick = () => {
    setCharacterMood('happy');
    const lines = [
      "Hihihi, kamu menggelitikku!",
      "Ayo kita ke Dapur Mama!",
      "Taman Pak Budi butuh bantuanmu!"
    ];
    speak(lines[Math.floor(Math.random() * lines.length)]);
    
    setTimeout(() => {
      setCharacterMood('idle');
    }, 2000);
  };

  return (
    <div className={styles.container}>
      {/* Sky Background Elements */}
      <div className={styles.sky}>
        <motion.div 
          className={styles.sun}
          animate={{ rotate: 360, scale: [1, 1.05, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        />
        
        {/* Clouds */}
        <motion.div 
          className={styles.cloud} style={{ top: '20%', width: 120, height: 40 }}
          initial={{ x: -200 }}
          animate={{ x: window.innerWidth + 200 }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        />
        <motion.div 
          className={styles.cloud} style={{ top: '40%', width: 160, height: 50, opacity: 0.8, scale: 0.8 }}
          initial={{ x: window.innerWidth + 200 }}
          animate={{ x: -200 }}
          transition={{ duration: 55, repeat: Infinity, ease: "linear" }}
        />
      </div>

      {/* Ground */}
      <div className={styles.ground} />

      {/* HUD (Glassmorphism) */}
      <div className={styles.hud}>
        <div className={`${styles.hudCard} glass-panel`}>
          <Star size={32} color="var(--color-accent)" fill="var(--color-accent)" className="animate-float" />
          <span>{stars}</span>
        </div>
        
        <div className={`${styles.hudCard} glass-panel`}>
          <Award size={32} color="var(--color-primary)" />
          <span>Level {level}</span>
        </div>

        <div className={`${styles.hudCard} glass-panel`}>
          <Trophy size={32} color="var(--color-warning)" />
          <span>{score} Pts</span>
        </div>
      </div>

      <motion.h1 
        className={styles.title}
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", bounce: 0.5 }}
      >
        Kampung Kiya
      </motion.h1>

      <div className={styles.buildings}>
        <Link to="/kitchen" style={{ textDecoration: 'none' }}>
          <motion.div 
            className={`${styles.buildingCard} glass-panel`}
            whileHover={{ scale: 1.05, y: -15 }}
            whileTap={{ scale: 0.95 }}
            onHoverStart={() => speak('Dapur Mama Kiya')}
          >
            <span className={styles.buildingIcon}>🍳</span>
            <span className={styles.buildingTitle}>Dapur Mama</span>
          </motion.div>
        </Link>

        <Link to="/garden" style={{ textDecoration: 'none' }}>
          <motion.div 
            className={`${styles.buildingCard} glass-panel`}
            whileHover={{ scale: 1.05, y: -15 }}
            whileTap={{ scale: 0.95 }}
            onHoverStart={() => speak('Kebun Pak Budi')}
          >
            <span className={styles.buildingIcon}>🌱</span>
            <span className={styles.buildingTitle}>Kebun Pak Budi</span>
          </motion.div>
        </Link>
      </div>

      {/* Interactive Character */}
      <div onClick={handleCharacterClick} style={{ cursor: 'pointer' }}>
        <Character 
          mood={characterMood} 
          style={{ bottom: '50px', left: '10%' }} 
          scale={1.2} 
        />
      </div>
    </div>
  );
}
