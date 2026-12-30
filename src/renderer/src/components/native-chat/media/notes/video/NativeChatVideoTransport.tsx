import { useRef } from 'react'
import { Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { formatNativeChatNoteTime } from '../native-chat-media-notes'
import { nativeChatSameVideoFrame } from './native-chat-video-frames'
import { nativeChatVideoDragTarget, nativeChatVideoTickLeft } from './native-chat-video-seek'
import type { useNativeChatVideoNotes } from './use-native-chat-video-notes'

/** Play/Pause, the time, a position slider with a tick at each noted frame, and speed. `canMove`
 *  refuses playing or seeking while a frame is captured or the notes are being added. A seek that
 *  comes within a tick of a noted frame lands on it. */
export function NativeChatVideoTransport({
  video
}: {
  video: Pick<
    ReturnType<typeof useNativeChatVideoNotes>,
    'player' | 'noteTimes' | 'canMove' | 'seekByKey'
  >
}): React.JSX.Element {
  const t = useTranslate()
  const slider = useRef<HTMLInputElement | null>(null)
  // `noteTimes`: one time per noted frame.
  const { player, noteTimes, canMove } = video
  const { time, duration, playing, speed, hasLength, seeksWhole } = player
  const playLabel = playing
    ? t('components.native-chat.notes.pause', 'Pause')
    : t('components.native-chat.notes.play', 'Play')
  // Always to the tenth, so the label keeps its width as the video plays and pauses.
  const shownTime = formatNativeChatNoteTime(time, 1)
  const shownLength = duration > 0 ? formatNativeChatNoteTime(duration, 0) : null
  const onNotedFrame = !playing && noteTimes.some((at) => nativeChatSameVideoFrame(at, time))
  const position = shownLength
    ? t('components.native-chat.notes.seekValue', '{{time}} of {{duration}}', {
        time: shownTime,
        duration: shownLength
      })
    : shownTime
  /** A drag lands on a noted frame near it; a key moves exactly as far as it says. */
  const dragTo = (to: number): void => {
    if (!canMove()) {
      return
    }
    const track = slider.current?.getBoundingClientRect().width ?? 0
    player.seek(nativeChatVideoDragTarget(to, noteTimes, duration, track))
  }
  return (
    <div className="pointer-events-auto flex w-[min(32rem,100%)] items-center gap-1.5 rounded-xl border border-media-surface-border bg-media-surface px-1.5 py-1 text-media-paper-foreground shadow-floating backdrop-blur-md">
      <Button
        type="button"
        variant="media-dock-ghost"
        size="icon-toolbar"
        aria-label={playLabel}
        title={playLabel}
        onClick={() => canMove() && player.togglePlay()}
      >
        {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
      </Button>
      <span className="shrink-0 text-xs text-media-paper-foreground/85 tabular-nums">
        {shownTime}
        {shownLength ? ` / ${shownLength}` : ''}
      </span>
      <span className="relative flex min-w-0 flex-1 items-center">
        <input
          ref={slider}
          type="range"
          aria-label={t('components.native-chat.notes.seek', 'Position')}
          aria-valuetext={
            onNotedFrame
              ? t('components.native-chat.notes.seekValueNoted', '{{position}}, noted frame', {
                  position
                })
              : position
          }
          min={0}
          max={duration || 0}
          step={0.001}
          value={Math.min(time, duration || 0)}
          disabled={!hasLength || !seeksWhole}
          onChange={(event) => dragTo(Number(event.currentTarget.value))}
          onKeyDown={(event) => {
            if (event.key === ' ') {
              // Handled here: the viewer's own Space sees it handled and doesn't toggle again.
              event.preventDefault()
              if (canMove()) {
                player.togglePlay()
              }
              return
            }
            if (video.seekByKey(event)) {
              // The native step (a millisecond) moves too little to see.
              event.preventDefault()
            }
          }}
          className="h-4 min-w-0 flex-1 accent-media-note"
        />
        {duration > 0
          ? noteTimes.map((at) => (
              <span
                key={at}
                aria-hidden
                className="pointer-events-none absolute top-0 h-1 w-0.5 -translate-x-1/2 rounded-full bg-media-note"
                style={{ left: nativeChatVideoTickLeft(at, duration) }}
              />
            ))
          : null}
      </span>
      <Button
        type="button"
        variant="media-dock-ghost"
        size="toolbar"
        aria-label={t('components.native-chat.notes.speed', 'Playback speed {{speed}}×', {
          speed
        })}
        onClick={player.cycleSpeed}
      >
        <span className="tabular-nums">{speed}×</span>
      </Button>
    </div>
  )
}
