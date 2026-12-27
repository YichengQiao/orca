import type { TerminalModes } from '../protocol/terminal-modes'
import { splitAtAlternateScreenEntry } from '../../../shared/terminal/protocol/escape/terminal-alternate-screen-split'

export function splitTerminalSnapshotAnsi(
  snapshotAnsi: string,
  modes: TerminalModes
): { snapshotAnsi: string; scrollbackAnsi: string } {
  const split = modes.alternateScreen ? splitAtAlternateScreenEntry(snapshotAnsi) : null
  // SGR reset leaves OSC 8 active if the pane missed a link close. End it before painting or
  // saving the cursor, even when the alternate frame is skipped. Replay reopens live links.
  const closeLink = snapshotAnsi ? '\x1b]8;;\x1b\\' : ''
  if (!split) {
    return { snapshotAnsi: closeLink + snapshotAnsi, scrollbackAnsi: '' }
  }
  // Keep normal-buffer replay separate; rehydrateSequences owns the alternate-screen transition.
  return { scrollbackAnsi: closeLink + split.normalAnsi, snapshotAnsi: split.alternateAnsi }
}
