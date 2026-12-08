import type { FC } from 'react'
import { Coach } from './Coach'
import { Essay, EssayResult } from './Essay'
import { Districts, Landing, SignIn } from './Landing'
import { Safety } from './Safety'
import { Setup } from './Setup'

export { useEntry } from './shared'

export const entryScreens: Record<string, FC<{ params: Record<string, any> }>> = {
  landing: Landing,
  districts: Districts,
  signin: SignIn,
  safety: Safety,
  setup: Setup,
  coach: Coach,
  essay: Essay,
  essayResult: EssayResult,
}
