import { motion } from 'framer-motion';

interface CharacterProps {
  mood?: 'idle' | 'happy' | 'cheering' | 'walking' | 'holdingPan' | 'watering' | 'working';
  style?: React.CSSProperties;
  scale?: number;
  flipX?: boolean;
}

export default function Character({ mood = 'idle', style, scale = 1, flipX = false }: CharacterProps) {
  const isHappy = mood === 'happy' || mood === 'cheering';
  const isWalking = mood === 'walking' || mood === 'idle'; // idle characters pace around slightly
  
  return (
    <motion.div
      style={{
        position: 'absolute',
        width: '120px',
        height: '150px',
        zIndex: 50,
        pointerEvents: 'none',
        ...style
      }}
      initial={{ opacity: 0 }}
      animate={{ 
        opacity: 1,
        y: mood === 'cheering' ? [0, -30, 0] : 0,
        scaleX: flipX ? -scale : scale,
        scaleY: scale,
      }}
      transition={{ 
        type: 'spring', 
        bounce: 0.4,
        y: { repeat: mood === 'cheering' ? Infinity : 0, duration: 0.5 }
      }}
    >
      <motion.svg 
        viewBox="0 0 200 250" 
        width="100%" 
        height="100%"
        animate={
          isWalking ? { y: [0, -5, 0] } : 
          mood === 'working' ? { y: [0, 5, 0] } : {}
        }
        transition={{ 
          repeat: Infinity, 
          duration: mood === 'working' ? 0.3 : 0.5, 
          ease: "easeInOut" 
        }}
      >
        {/* Left Leg */}
        <motion.rect 
          x="75" y="210" width="16" height="30" fill="#FFCDB2" rx="8"
          style={{ originX: '12px', originY: '0px' }}
          animate={isWalking ? { rotate: [20, -20, 20] } : {}}
          transition={{ repeat: Infinity, duration: 0.8, ease: "easeInOut" }}
        />
        {/* Right Leg */}
        <motion.rect 
          x="105" y="210" width="16" height="30" fill="#FFCDB2" rx="8"
          style={{ originX: '12px', originY: '0px' }}
          animate={isWalking ? { rotate: [-20, 20, -20] } : {}}
          transition={{ repeat: Infinity, duration: 0.8, ease: "easeInOut" }}
        />

        {/* Head */}
        <circle cx="100" cy="80" r="50" fill="#FFCDB2" />
        {/* Hair */}
        <path d="M 50 80 Q 100 20 150 80 Q 180 120 160 160 Q 100 80 40 160 Q 20 120 50 80 Z" fill="#6D4C41" />
        
        {/* Eyes */}
        <motion.ellipse cx="80" cy="80" rx="6" ry="6" fill="#3E2723" 
          animate={isHappy ? { ry: [6, 1, 6] } : { ry: [6, 6, 1, 6, 6] }}
          transition={{ repeat: Infinity, duration: isHappy ? 1.5 : 3, times: isHappy ? [0, 0.5, 1] : [0, 0.9, 0.95, 0.98, 1] }}
        />
        <motion.ellipse cx="120" cy="80" rx="6" ry="6" fill="#3E2723" 
          animate={isHappy ? { ry: [6, 1, 6] } : { ry: [6, 6, 1, 6, 6] }}
          transition={{ repeat: Infinity, duration: isHappy ? 1.5 : 3, times: isHappy ? [0, 0.5, 1] : [0, 0.9, 0.95, 0.98, 1] }}
        />
        
        {/* Blush */}
        <circle cx="65" cy="95" r="8" fill="#FFB4A2" opacity="0.6" />
        <circle cx="135" cy="95" r="8" fill="#FFB4A2" opacity="0.6" />

        {/* Mouth */}
        <motion.path 
          d={isHappy ? "M 85 105 Q 100 125 115 105" : "M 90 105 Q 100 110 110 105"} 
          stroke="#D84315" strokeWidth="4" fill="transparent" strokeLinecap="round"
        />
        
        {/* Body */}
        <path d="M 70 130 L 130 130 L 140 220 L 60 220 Z" fill="#FF5A5F" rx="10" />
        
        {/* Left Arm */}
        <motion.path 
          d="M 65 140 Q 40 160 50 190" 
          stroke="#FFCDB2" strokeWidth="16" strokeLinecap="round" fill="none"
          animate={
            mood === 'cheering' ? { d: "M 65 140 Q 40 100 30 80" } : 
            mood === 'holdingPan' ? { d: "M 65 140 Q 40 160 80 180" } :
            mood === 'watering' ? { d: "M 65 140 Q 40 160 100 170" } :
            isWalking ? { d: ["M 65 140 Q 40 160 50 190", "M 65 140 Q 40 160 60 170", "M 65 140 Q 40 160 50 190"] } : {}
          }
          transition={{ repeat: Infinity, duration: 0.8, ease: "easeInOut" }}
        />
        
        {/* Right Arm */}
        <motion.path 
          d="M 135 140 Q 160 160 150 190" 
          stroke="#FFCDB2" strokeWidth="16" strokeLinecap="round" fill="none"
          animate={
            mood === 'cheering' ? { d: "M 135 140 Q 160 100 170 80" } : 
            mood === 'holdingPan' ? { d: "M 135 140 Q 160 160 120 180" } :
            mood === 'watering' ? { d: "M 135 140 Q 160 160 130 170" } :
            mood === 'working' ? { d: ["M 135 140 Q 160 160 150 190", "M 135 140 Q 160 160 140 210", "M 135 140 Q 160 160 150 190"] } : 
            isWalking ? { d: ["M 135 140 Q 160 160 150 190", "M 135 140 Q 160 160 140 170", "M 135 140 Q 160 160 150 190"] } : {}
          }
          transition={{ repeat: Infinity, duration: mood === 'working' ? 0.3 : 0.8, ease: "easeInOut" }}
        />
      </motion.svg>
    </motion.div>
  );
}
