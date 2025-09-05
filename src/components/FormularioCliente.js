import React, { useState, useEffect } from 'react'
import { User, Scissors, Package, Plus, Minus, Clock, DollarSign } from 'lucide-react'

const FormularioCliente = () => {
  const [formCliente, setFormCliente] = useState({
    nombre: '',
    telefono: '',
    observaciones: ''
  })
  const [servicios, setServicios] = useState([])
  const [productos, setProductos] = useState([])
  const [serviciosSeleccionados, setServiciosSeleccionados] = useState([])
  const [productosSeleccionados, setProductosSeleccionados] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingData, setLoadingData] = useState(true)

  useEffect(() => {
    cargarServiciosYProductos()
  }, [])

  const cargarServiciosYProductos = async () => {
    try {
      setLoadingData(true)

      const responseServicios = await fetch('/api/servicios')
      const dataServicios = await responseServicios.json()
      
      if (dataServicios.success) {
        setServicios(dataServicios.servicios)
      }

      const responseProductos = await fetch('/api/productos')
      const dataProductos = await responseProductos.json()
      
      if (dataProductos.success) {
        setProductos(dataProductos.productos)
      }

    } catch (error) {
      console.error('Error al cargar datos:', error)
      alert('Error al cargar servicios y productos')
    } finally {
      setLoadingData(false)
    }
  }

  const esHorarioLaboral = () => {
    const ahora = new Date()
    const hora = ahora.getHours()
    const minutos = ahora.getMinutes()
    return hora >= 9 && (hora < 19 || (hora === 19 && minutos <= 30))
  }

  const agregarServicio = (servicio) => {
    if (serviciosSeleccionados.find(s => s._id === servicio._id)) {
      alert('Este servicio ya está seleccionado')
      return
    }
    
    setServiciosSeleccionados([...serviciosSeleccionados, {
      ...servicio,
      precioFinal: servicio.precio || servicio.precioBase
    }])
  }

  const removerServicio = (servicioId) => {
    setServiciosSeleccionados(
      serviciosSeleccionados.filter(s => s._id !== servicioId)
    )
  }

  const agregarProducto = (producto) => {
    if (producto.stock <= 0) {
      alert('Este producto no tiene stock disponible')
      return
    }

    const existente = productosSeleccionados.find(p => p._id === producto._id)
    if (existente) {
      if (existente.cantidad >= producto.stock) {
        alert('No hay suficiente stock disponible')
        return
      }
      setProductosSeleccionados(prev => prev.map(p => 
        p._id === producto._id 
          ? { ...p, cantidad: p.cantidad + 1 }
          : p
      ))
    } else {
      setProductosSeleccionados([...productosSeleccionados, { 
        ...producto, 
        cantidad: 1 
      }])
    }
  }

  const removerProducto = (productoId) => {
    setProductosSeleccionados(
      productosSeleccionados.filter(p => p._id !== productoId)
    )
  }

  const cambiarCantidadProducto = (productoId, nuevaCantidad) => {
    if (nuevaCantidad <= 0) {
      removerProducto(productoId)
      return
    }

    const producto = productos.find(p => p._id === productoId)
    if (nuevaCantidad > producto.stock) {
      alert('No hay suficiente stock disponible')
      return
    }

    setProductosSeleccionados(prev => prev.map(p => 
      p._id === productoId 
        ? { ...p, cantidad: nuevaCantidad }
        : p
    ))
  }

  const calcularTotal = () => {
    let total = 0
    
    serviciosSeleccionados.forEach(servicio => {
      total += servicio.precioFinal || servicio.precio || servicio.precioBase || 0
    })
    
    productosSeleccionados.forEach(producto => {
      total += (producto.precio || 0) * (producto.cantidad || 0)
    })
    
    return total
  }

  const calcularDuracionEstimada = () => {
    return serviciosSeleccionados.reduce((total, servicio) => 
      total + (servicio.duracion || 30), 0
    )
  }

  const agregarClienteALaCola = async () => {
    if (!formCliente.nombre.trim()) {
      alert('Por favor ingrese el nombre del cliente')
      return
    }

    if (!formCliente.telefono.trim()) {
      alert('Por favor ingrese el teléfono del cliente')
      return
    }

    if (serviciosSeleccionados.length === 0) {
      const confirmar = window.confirm('No ha seleccionado ningún servicio. ¿Desea continuar?')
      if (!confirmar) return
    }

    if (!esHorarioLaboral()) {
      alert('No se pueden agregar clientes fuera del horario laboral (9:00 - 19:30)')
      return
    }

    try {
      setLoading(true)

      const clienteData = {
        nombre: formCliente.nombre.trim(),
        telefono: formCliente.telefono.trim(),
        observaciones: formCliente.observaciones.trim(),
        servicios: serviciosSeleccionados,
        productos: productosSeleccionados
      }

      const response = await fetch('/api/clientes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(clienteData)
      })

      const data = await response.json()

      if (data.success) {
        setFormCliente({ nombre: '', telefono: '', observaciones: '' })
        setServiciosSeleccionados([])
        setProductosSeleccionados([])
        
        alert('Cliente agregado a la cola exitosamente')
      } else {
        alert(data.error || 'Error al agregar cliente')
      }

    } catch (error) {
      console.error('Error al agregar cliente:', error)
      alert('Error de conexión')
    } finally {
      setLoading(false)
    }
  }

  if (loadingData) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  const total = calcularTotal()
  const duracionEstimada = calcularDuracionEstimada()

  return (
    <div className="bg-white p-6 rounded-lg shadow max-w-6xl mx-auto">
      <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
        <User className="h-6 w-6" />
        Registrar Nuevo Cliente
      </h3>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="space-y-4">
            <h4 className="font-semibold text-lg flex items-center gap-2">
              <User className="h-5 w-5" />
              Datos del Cliente
            </h4>
            <div>
              <label className="block text-sm font-medium mb-2">Nombre *</label>
              <input
                type="text"
                value={formCliente.nombre}
                onChange={(e) => setFormCliente({ ...formCliente, nombre: e.target.value })}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Nombre completo del cliente"
                maxLength={100}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Teléfono *</label>
              <input
                type="tel"
                value={formCliente.telefono}
                onChange={(e) => setFormCliente({ ...formCliente, telefono: e.target.value })}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Número de teléfono"
                maxLength={15}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Observaciones</label>
              <textarea
                value={formCliente.observaciones}
                onChange={(e) => setFormCliente({ ...formCliente, observaciones: e.target.value })}
                className="w-full p-3 border rounded-lg h-24 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Observaciones especiales, alergias, preferencias..."
                maxLength={500}
              />
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold text-lg flex items-center gap-2">
              <Scissors className="h-5 w-5" />
              Servicios Disponibles
            </h4>
            <div className="grid gap-3 max-h-64 overflow-y-auto">
              {servicios.map(servicio => (
                <div 
                  key={servicio._id}
                  onClick={() => agregarServicio(servicio)}
                  className={`p-3 border rounded-lg cursor-pointer transition-all hover:bg-gray-50 ${
                    serviciosSeleccionados.find(s => s._id === servicio._id) 
                      ? 'bg-blue-100 border-blue-300 ring-2 ring-blue-200' 
                      : 'hover:border-gray-400'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <span className="font-medium">{servicio.nombre}</span>
                      <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {servicio.duracion} min
                        </span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          servicio.tipo === 'fijo' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {servicio.tipo === 'fijo' ? 'Precio Fijo' : 'Precio Variable'}
                        </span>
                      </div>
                    </div>
                    <span className="text-green-600 font-bold">
                      ${(servicio.precio || servicio.precioBase)?.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold text-lg flex items-center gap-2">
              <Package className="h-5 w-5" />
              Productos Disponibles
            </h4>
            <div className="grid gap-3 max-h-64 overflow-y-auto">
              {productos.map(producto => (
                <div 
                  key={producto._id}
                  onClick={() => agregarProducto(producto)}
                  className={`p-3 border rounded-lg cursor-pointer transition-all hover:bg-gray-50 ${
                    producto.stock <= 0 
                      ? 'opacity-50 cursor-not-allowed bg-gray-100' 
                      : 'hover:border-gray-400'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <span className="font-medium">{producto.nombre}</span>
                      <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                        <span>Stock: {producto.stock}</span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          producto.stock <= producto.stockMinimo 
                            ? 'bg-red-100 text-red-700' 
                            : 'bg-green-100 text-green-700'
                        }`}>
                          {producto.estadoStock}
                        </span>
                      </div>
                    </div>
                    <span className="text-green-600 font-bold">
                      ${producto.precio?.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold text-lg mb-4">Resumen del Servicio</h4>

            {serviciosSeleccionados.length > 0 && (
              <div className="mb-4">
                <h5 className="font-medium text-gray-700 mb-2">Servicios:</h5>
                <div className="space-y-2">
                  {serviciosSeleccionados.map(servicio => (
                    <div key={servicio._id} className="flex justify-between items-center bg-white p-2 rounded">
                      <div className="flex-1">
                        <span className="font-medium">{servicio.nombre}</span>
                        <div className="text-xs text-gray-500">
                          {servicio.duracion} min - {servicio.tipo}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          ${(servicio.precioFinal || servicio.precio || servicio.precioBase)?.toLocaleString()}
                        </span>
                        <button 
                          onClick={() => removerServicio(servicio._id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {productosSeleccionados.length > 0 && (
              <div className="mb-4">
                <h5 className="font-medium text-gray-700 mb-2">Productos:</h5>
                <div className="space-y-2">
                  {productosSeleccionados.map(producto => (
                    <div key={producto._id} className="flex justify-between items-center bg-white p-2 rounded">
                      <div className="flex-1">
                        <span className="font-medium">{producto.nombre}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => cambiarCantidadProducto(producto._id, producto.cantidad - 1)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="mx-2 min-w-8 text-center">{producto.cantidad}</span>
                        <button 
                          onClick={() => cambiarCantidadProducto(producto._id, producto.cantidad + 1)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                        <span className="font-medium ml-2">
                          ${(producto.precio * producto.cantidad).toLocaleString()}
                        </span>
                        <button 
                          onClick={() => removerProducto(producto._id)}
                          className="text-red-500 hover:text-red-700 ml-2"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Duración estimada:
                </span>
                <span className="font-medium">{duracionEstimada} minutos</span>
              </div>
              <div className="flex justify-between items-center text-lg">
                <span className="flex items-center gap-1 font-semibold">
                  <DollarSign className="h-5 w-5" />
                  Total:
                </span>
                <span className="font-bold text-green-600">
                  ${total.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className={`p-4 rounded-lg ${esHorarioLaboral() ? 'bg-green-50' : 'bg-red-50'}`}>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              <span className="font-medium">
                Estado: {esHorarioLaboral() ? 'ABIERTO' : 'CERRADO'}
              </span>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Horario de atención: 9:00 AM - 7:30 PM
            </p>
            {!esHorarioLaboral() && (
              <p className="text-sm text-red-600 mt-1">
                No se pueden registrar clientes fuera del horario laboral
              </p>
            )}
          </div>

          <button 
            onClick={agregarClienteALaCola}
            disabled={loading || !esHorarioLaboral() || !formCliente.nombre.trim() || !formCliente.telefono.trim()}
            className={`w-full py-3 rounded-lg font-semibold transition-all ${
              loading || !esHorarioLaboral() || !formCliente.nombre.trim() || !formCliente.telefono.trim()
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                : 'bg-blue-500 text-white hover:bg-blue-600 shadow-md hover:shadow-lg'
            }`}
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Registrando...
              </div>
            ) : esHorarioLaboral() ? (
              'Agregar a la Cola'
            ) : (
              'Fuera de Horario'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default FormularioCliente