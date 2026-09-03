import { useEffect, useRef, useState } from 'react'
import Ring from './Ring.jsx'

const WORK = 25 * 60, BREAK = 5 * 60

export default function Timer({ estimateMin, spentMin, pomodoro, onTick, onDone, render }) {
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

  const ring = onBreak
    ? <Ring value={breakLeft / BREAK} size={150} stroke={12} colour="var(--pink)" label="Break time left"><div className="timer">{fmt(breakLeft)}</div><span className="small muted">break</span></Ring>
    : <Ring value={estSecs ? leftFrac : 1} size={150} stroke={12} colour={over ? '#B9A6B3' : 'var(--pink)'} label="Time left on this task">
        <div className="timer">{estSecs ? (over ? '+' + fmt(usedSecs - estSecs) : fmt(leftSecs)) : fmt(secs)}</div>
        <span className="small muted">{estSecs ? (over ? 'over, no drama' : `of ${estimateMin} min`) : 'on this'}</span>
      </Ring>
  const controls = onBreak
    ? <>{running ? <button onClick={() => setRunning(false)}>Pause</button> : <button className="pink" onClick={() => setRunning(true)}>Resume</button>}
        <button className="quiet" onClick={() => { setOnBreak(false); setBreakLeft(BREAK); setSinceBreak(0) }}>Back early</button></>
    : <>{!running
          ? <button className="pink big" onClick={() => setRunning(true)}>{secs ? 'Keep going' : 'Start'}</button>
          : <button className="big" onClick={() => setRunning(false)}>Pause</button>}
        <button className="big" onClick={() => { setRunning(false); onDone(secs / 60); setSecs(0) }}>Done</button></>
  const breakBox = onBreak
    ? <div className="break"><strong>Break.</strong> Stand up, water, look out the window.</div>
    : breakDue ? <div className="break"><strong>25 minutes in.</strong> <button style={{ marginLeft: 8 }} onClick={() => { setOnBreak(true); setRunning(true) }}>Take the break</button></div> : null

  if (render) return render({ ring, controls, breakBox })
  return <div className="timer-row">{ring}<div className="controls">{controls}</div>{breakBox}</div>
}
