import { Hint, Ladder } from './Hints'
import { Home } from './Home'
import { Accessibility, Assigned, Coins, Review, Submitted, Transcript, Twin } from './More'
import { Work } from './Work'

export const studentScreens: Record<string, React.FC<{ params: Record<string, any> }>> = {
  home: Home,
  work: Work,
  ladder: Ladder,
  hint: Hint,
  coins: Coins,
  twin: Twin,
  assigned: Assigned,
  review: Review,
  submitted: Submitted,
  a11y: Accessibility,
  transcript: Transcript,
}
