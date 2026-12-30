import { useCallback, useEffect, useRef, useState } from 'react'
import { websocketUrl } from '../api/client'

export function useSocket({ token, onEvent }) {
  const [connected, setConnected] = useState(false)
  const [events, setEvents] = useState([])
  const socketRef = useRef(null)
  const retryRef = useRef(0)
  const timerRef = useRef(null)
  const closedByUs = useRef(false)
  const handlerRef = useRef(onEvent)
  handlerRef.current = onEvent

  const connect = useCallback(() => {
    if (!token) return
    try {
      const socket = new WebSocket(websocketUrl(token))
      socketRef.current = socket

      socket.onopen = () => {
        retryRef.current = 0
        setConnected(true)
      }

      socket.onmessage = (message) => {
        let payload
        try {
          payload = JSON.parse(message.data)
        } catch {
          return
        }
        if (payload.type === 'pong') return
        if (payload.type !== 'connected') {
          setEvents((current) => [payload, ...current].slice(0, 50))
        }
        handlerRef.current?.(payload)
      }

      socket.onclose = () => {
        setConnected(false)
        if (closedByUs.current) return
        retryRef.current = Math.min(retryRef.current + 1, 6)
        const delay = Math.min(1000 * 2 ** retryRef.current, 20000)
        timerRef.current = window.setTimeout(connect, delay)
      }

      socket.onerror = () => socket.close()
    } catch {
      retryRef.current = Math.min(retryRef.current + 1, 6)
      timerRef.current = window.setTimeout(connect, 3000)
    }
  }, [token])

  useEffect(() => {
    closedByUs.current = false
    connect()
    const heartbeat = window.setInterval(() => {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send('ping')
      }
    }, 25000)
    return () => {
      closedByUs.current = true
      window.clearInterval(heartbeat)
      window.clearTimeout(timerRef.current)
      socketRef.current?.close()
    }
  }, [connect])

  return { connected, events, clearEvents: () => setEvents([]) }
}
