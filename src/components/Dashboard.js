import React, { useState, useEffect } from 'react'
import { Scissors, User, Clock, AlertCircle } from 'lucide-react'

const Dashboard = () => {
  const [sillas, setSillas] = useState([])
  const [colaEspera, setColaEspera] = useState([])
  const [loading, setLoading] = useState(true)
  const [horaActual, setHoraActual] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setHoraActual(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    cargarDatos()
    const interval = setInterval(cargarDatos, 30000) /* Actualizar cada 30 segundos */
    return () => clearInterval(interval)
  }, [])

  const cargarDatos = async () => {
    try {
      setLoading(true)

      const responseSillas = await fetch('/api/sillas')
      const dataSillas = await responseSillas.json()
      
      if (dataSillas.success) {
        setSillas(dataSillas.sillas)
      }

      const responseClientes = await fetch('/api/clientes')
      const dataClientes = await responseClientes.json()
      
      if (dataClientes.success) {
        setColaEspera(dataClientes.clientes)
      }

    } catch (error) {
      console.error('Error al cargar datos:', error)
    } finally {
      setLoading(false)
    }
  }

  const esHorarioLaboral = () => {
    const hora = horaActual.getHours()
    const minutos = horaActual.getMinutes()
    return hora >= 9 && (hora < 19 || (hora === 19 && minutos <= 30))
  }

  const asignarSilla = async (numeroSilla, cliente) => {
    if (!esHorarioLaboral()) {
      alert('No se pueden hacer asignaciones fuera del horario laboral')
      return
    }

    try {
      const response = await fetch('/api/sillas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          numeroSilla: numeroSilla,
          clienteId: cliente._id
        })
      })

      const data = await response.json()

      if (data.success) {
        await cargarDatos()
        alert(`Cliente asignado exitosamente. Peluquero: ${data.peluquero}`)
      } else {
        alert(data.error || 'Error al asignar silla')
      }
    } catch (error) {
      console.error('Error al asignar silla:', error)
      alert('Error de conexión')
    }
  }

  const liberarSilla = async (numeroSilla) => {
    const confirmar = window.confirm('¿Está seguro de finalizar el servicio en esta silla?')
    if (!confirmar) return

    try {
      const response = await fetch('/api/sillas', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          numeroSilla: numeroSilla,
          metodoPago: 'efectivo'
        })
      })

      const data = await response.json()

      if (data.success) {
        await cargarDatos()
        alert('Servicio finalizado exitosamente')
      } else {
        alert(data.error || 'Error al finalizar servicio')
      }
    } catch (error) {
      console.error('Error al finalizar servicio:', error)
      alert('Error de conexión')
    }
  }

  const formatearTiempo = (fecha) => {
    if (!fecha) return ''
    const ahora = new Date()
    const inicio = new Date(fecha)
    const diferencia = ahora - inicio
    const minutos = Math.floor(diferencia / 60000)
    
    if (minutos < 60) {
      return `${minutos} min`
    } else {
      const horas = Math.floor(minutos / 60)
      const mins = minutos % 60
      return `${horas}h ${mins}m`
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  const sillasOcupadas = sillas.filter(s => s.ocupada).length

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-100 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-blue-800 flex items-center gap-2">
            <Scissors className="h-5 w-5" />
            Sillas Ocupadas
          </h3>
          <p className="text-2xl font-bold text-blue-600">
            {sillasOcupadas}/8
          </p>
          <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(sillasOcupadas / 8) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-yellow-100 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-yellow-800 flex items-center gap-2">
            <User className="h-5 w-5" />
            En Espera
          </h3>
          <p className="text-2xl font-bold text-yellow-600">{colaEspera.length}</p>
          {colaEspera.length > 5 && (
            <div className="flex items-center gap-1 text-orange-600 text-sm mt-1">
              <AlertCircle className="h-4 w-4" />
              Cola larga
            </div>
          )}
        </div>

        <div className="bg-green-100 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-green-800 flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Estado
          </h3>
          <p className={`text-sm font-medium ${esHorarioLaboral() ? 'text-green-600' : 'text-red-600'}`}>
            {esHorarioLaboral() ? 'ABIERTO' : 'CERRADO'}
          </p>
          <p className="text-xs text-gray-600 mt-1">
            Horario: 9:00 - 19:30
          </p>
        </div>

        <div className="bg-purple-100 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-purple-800">Hora Actual</h3>
          <p className="text-lg font-bold text-purple-600">
            {horaActual.toLocaleTimeString()}
          </p>
          <p className="text-xs text-gray-600">
            {horaActual.toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Scissors className="h-5 w-5" />
            Estado de Sillas
          </h3>
          <div className="grid grid-cols-4 gap-4">
            {sillas.map(silla => (
              <div
                key={silla.numero}
                className={`p-4 rounded-lg border-2 transition-all duration-300 ${
                  silla.ocupada 
                    ? 'bg-red-50 border-red-300 shadow-md' 
                    : 'bg-green-50 border-green-300 hover:bg-green-100'
                }`}
              >
                <div className="text-center">
                  <div className="text-lg font-bold mb-2">Silla {silla.numero}</div>
                  {silla.ocupada ? (
                    <div className="space-y-2 text-sm">
                      <div className="font-semibold text-gray-800">
                        {silla.cliente?.nombre}
                      </div>
                      <div className="text-gray-600">
                        {silla.peluquero?.nombre}
                      </div>
                      <div className="text-green-600 font-bold">
                        ${silla.total?.toLocaleString()}
                      </div>
                      <div className="text-blue-600 text-xs">
                        {formatearTiempo(silla.horaInicio)}
                      </div>
                      <button 
                        onClick={() => liberarSilla(silla.numero)}
                        className="w-full bg-red-500 text-white px-3 py-1 rounded text-xs hover:bg-red-600 transition-colors"
                      >
                        Finalizar
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="text-gray-500 text-sm">Disponible</div>
                      {colaEspera.length > 0 ? (
                        <button 
                          onClick={() => asignarSilla(silla.numero, colaEspera[0])}
                          className="w-full bg-green-500 text-white px-3 py-1 rounded text-xs hover:bg-green-600 transition-colors"
                          disabled={!esHorarioLaboral()}
                        >
                          Asignar
                        </button>
                      ) : (
                        <div className="text-gray-400 text-xs">Sin clientes</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <User className="h-5 w-5" />
            Cola de Espera ({colaEspera.length})
          </h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {colaEspera.map((cliente, index) => (
              <div 
                key={cliente._id} 
                className="border rounded-lg p-3 hover:bg-gray-50 transition-colors"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800">
                      #{index + 1} - {cliente.nombre}
                    </div>
                    <div className="text-sm text-gray-600">{cliente.telefono}</div>
                    <div className="text-sm text-green-600 font-bold">
                      Total estimado: ${cliente.estimadoTotal?.toLocaleString()}
                    </div>
                    {cliente.observaciones && (
                      <div className="text-xs text-gray-500 mt-1">
                        {cliente.observaciones}
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 text-right">
                    <div>{new Date(cliente.horaLlegada).toLocaleTimeString()}</div>
                    <div className="text-blue-600 font-medium">
                      Esperando: {formatearTiempo(cliente.horaLlegada)}
                    </div>
                  </div>
                </div>
                {cliente.servicios && cliente.servicios.length > 0 && (
                  <div className="text-xs text-gray-600 mt-2 pt-2 border-t">
                    <strong>Servicios:</strong> {cliente.servicios.map(s => s.nombre).join(', ')}
                  </div>
                )}
                {cliente.productos && cliente.productos.length > 0 && (
                  <div className="text-xs text-gray-600 mt-1">
                    <strong>Productos:</strong> {cliente.productos.map(p => `${p.nombre} (${p.cantidad})`).join(', ')}
                  </div>
                )}
              </div>
            ))}
            {colaEspera.length === 0 && (
              <div className="text-center text-gray-500 py-12">
                <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg">No hay clientes en espera</p>
                <p className="text-sm">Los clientes aparecerán aquí cuando se registren</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {!esHorarioLaboral() && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            <strong>Fuera de horario:</strong> No se pueden registrar clientes ni hacer asignaciones fuera del horario laboral (9:00 - 19:30)
          </div>
        </div>
      )}

      {colaEspera.length > 10 && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            <strong>Cola larga:</strong> Hay {colaEspera.length} clientes en espera. Considere optimizar los tiempos de servicio.
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard