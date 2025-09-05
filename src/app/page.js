'use client'

import { useState, useEffect } from 'react'
import Dashboard from '../components/Dashboard'

export default function Home() {
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const formatTime = (date) => {
    return date.toLocaleTimeString('es-CL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'America/Santiago'
    })
  }

  const formatDate = (date) => {
    return date.toLocaleDateString('es-CL', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'America/Santiago'
    })
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-5">
            Peluquería Fabiola
          </h1>

          <div className="bg-white rounded-lg shadow-md p-4 inline-block">
            <div className="text-2xl font-mono font-bold text-gray-800">
              {formatTime(currentTime)}
            </div>
            <div className="text-sm text-gray-600 capitalize">
              {formatDate(currentTime)}
            </div>
          </div>
        </header>

        <div className="bg-white rounded-lg shadow-md p-6 mb-8 max-w-md mx-auto">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">
            Horarios de Atención
          </h2>
          <div className="space-y-2 text-center">
            <p className="text-gray-700">
              <span className="font-medium">Lunes a Sábado:</span> 9:00 AM - 7:30 PM
            </p>
            <p className="text-gray-700">
              <span className="font-medium">Domingo:</span> Cerrado
            </p>
          </div>
        </div>

        <Dashboard />

        <footer className="mt-12 text-center text-gray-600">
          <p>&copy; 2025 Peluquería Fabiola</p>
        </footer>
      </div>
    </main>
  )
}