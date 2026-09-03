import { useEffect, useRef, useState } from 'react'
import Ring from './Ring.jsx'

const WORK = 25 * 60, BREAK = 5 * 60

export default function Timer({ estimateMin, spentMin, pomodoro, onTick, onDone }) {
  const [running, setRunning] = useState(false)
  const [secs, setSecs] = useState(0)
  const [onBreak, setOnBreak] = useState(false)
  const [breakLeft, setBreakLeft] = useState(BREAK)
  const [sinceBreak, setSinceBreak] = useState(0)
  const ref = useRef(null)

  useEffect(() => {
    if (!running) return
    ref.current = setInterval(() => {
      if (onBreak) setBreakLeft((b) => b - 1)
      else { setSecs((s) => s + 1); setSinceBreak((s) => s + 1) }
    }, 1000)
    return () => clearInterval(ref.current)
  }, [running, onBreak])

  useEffect(() => { if (secs > 0 && secs % 60 === 0) onTick(1) }, [secs])
  useEffect(() => { if (breakLeft <= 0) { setOnBreak(false); setBreakLeft(BREAK); setSinceBreak(0); setRunning(false) } }, [breakLeft])

  const fmt = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
  const usedSecs = spentMin * 60 + secs
  const estSecs = (estimateMin || 0) * 60
  const leftSecs = Math.max(0, estSecs - usedSecs)
  const over = estSecs > 0 && usedSecs > estSecs
  const leftFrac = estSecs ? leftSecs / estSecs : 1
  const breakDue = pomodoro && !onBreak && sinceBreak >= WORK

  if (onBreak) return (
    <div className="timer-row">
      <Ring value={breakLeft / BREAK} colour="var(--pink)" label="Break time left">
        <div className="timer">{fmt(breakLeft)}</div><span className="small muted">break</span>
      </Ring>
      <div className="controls">
        <h3>Stand up, water, look out the window.</h3>
        {running ? <button onClick={() => setRunning(false)}>Pause</button> : <button className="primary" onClick={() => setRunning(true)}>Resume break</button>}
        <button className="quiet" onClick={() => { setOnBreak(false); setBreakLeft(BREAK); setSinceBreak(0) }}>Back to work early</button>
      </div>
    </div>
  )

  return (
    <div>
      <div className="timer-row">
        <Ring value={estSecs ? leftFrac : 1} colour={over ? 'var(--muted)' : 'var(--done)'} label="Time left on this task">
          <div className="timer">{estSecs ? (over ? '+' + fmt(usedSecs - estSecs) : fmt(leftSecs)) : fmt(secs)}</div>
          <span className="small muted">{estSecs ? (over ? 'over the plan, no drama' : `left of ${estimateMin} min`) : 'on this task'}</span>
        </Ring>
        <div className="controls">
          {!running
            ? <button className="primary big" onClick={() => setRunning(true)}>{secs ? 'Keep going' : 'Start'}</button>
            : <button className="big" onClick={() => setRunning(false)}>Pause</button>}
          <button className="big" onClick={() => { setRunning(false); onDone(secs / 60); setSecs(0) }}>Done</button>
        </div>
      </div>
      {breakDue && <div className="break" style={{ marginTop: '0.9rem' }}><strong>25 minutes in.</strong> <button style={{ marginLeft: 8 }} onClick={() => { setOnBreak(true); setRunning(true) }}>Take the break</button></div>}
    </div>
  )
}
