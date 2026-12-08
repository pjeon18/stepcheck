import { motion } from 'framer-motion'
import { Icon } from './icons'

export type Mood = 'idle' | 'think' | 'cheer' | 'sleep' | 'point' | 'oops'

const ICON: Record<Mood, string> = { idle: 'check', think: 'bulb', cheer: 'check', sleep: 'lock', point: 'next', oops: 'question' }

/** The StepCheck mark: a green disc with two fainter rings stacked around it. The icon follows the moment. */
export function Mascot({ mood = 'idle', size = 120, still = false }: { mood?: Mood; size?: number; still?: boolean }) {
  size = Math.min(size, 92)
  const d = size * 0.56
  const quiet = mood === 'sleep'
  return (
    <div style={{ width: size, height: size, display: 'grid', placeItems: 'center', flex: 'none' }} aria-hidden>
      <motion.div
        key={mood}
        initial={still ? false : { scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 16 }}
        style={{
          width: d,
          height: d,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          color: '#fff',
          background: quiet ? 'var(--ink-3)' : 'var(--grad-hero)',
          boxShadow: quiet
            ? `0 0 0 ${size * 0.11}px color-mix(in srgb, var(--ink-3) 16%, transparent), 0 0 0 ${size * 0.22}px color-mix(in srgb, var(--ink-3) 8%, transparent)`
            : `0 0 0 ${size * 0.11}px color-mix(in srgb, var(--green) 18%, transparent), 0 0 0 ${size * 0.22}px color-mix(in srgb, var(--green) 9%, transparent)`,
        }}
      >
        <Icon name={ICON[mood]} size={d * 0.56} stroke={3} />
      </motion.div>
    </div>
  )
}
