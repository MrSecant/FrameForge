import { useState, useEffect, useRef } from 'react'
import { getJob } from '../utils/api'

export function useJobPolling(jobId, intervalMs = 2500) {
  const [job, setJob] = useState(null)
  const [error, setError] = useState(null)
  const timerRef = useRef(null)

  useEffect(() => {
    if (!jobId) return
    let active = true

    const poll = async () => {
      try {
        const { data } = await getJob(jobId)
        if (!active) return
        setJob(data)
        if (data.status === 'completed' || data.status === 'failed') {
          clearInterval(timerRef.current)
        }
      } catch (e) {
        if (!active) return
        setError(e.message)
      }
    }

    poll()
    timerRef.current = setInterval(poll, intervalMs)

    return () => {
      active = false
      clearInterval(timerRef.current)
    }
  }, [jobId, intervalMs])

  return { job, error }
}
