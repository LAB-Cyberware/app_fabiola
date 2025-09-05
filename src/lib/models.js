export const ClienteSchema = {
  nombre: String,
  telefono: String,
  observaciones: String,
  horaLlegada: Date,
  estado: String,
  servicios: [
    {
      id: Number,
      nombre: String,
      tipo: String,
      precio: Number,
      duracion: Number
    }
  ],
  productos: [
    {
      id: Number,
      nombre: String,
      precio: Number,
      cantidad: Number
    }
  ],
  estimadoTotal: Number,
  fechaCreacion: Date
}

export const SillaSchema = {
  numero: Number,
  ocupada: Boolean,
  cliente: {
    id: String,
    nombre: String,
    telefono: String
  },
  peluquero: {
    id: String,
    nombre: String
  },
  servicios: Array,
  productos: Array,
  horaInicio: Date,
  horaFin: Date,
  total: Number,
  estado: String
}

export const PeluqueroSchema = {
  nombre: String,
  telefono: String,
  email: String,
  cumplimiento: Number, 
  activo: Boolean,
  horariosDisponibles: [
    {
      dia: String,
      horaInicio: String,
      horaFin: String
    }
  ],
  ventasDelDia: Number,
  comisionDelDia: Number,
  fechaCreacion: Date
}

export const ServicioSchema = {
  nombre: String,
  tipo: String,
  precio: Number,
  precioBase: Number,
  duracion: Number,
  activo: Boolean,
  fechaCreacion: Date
}

export const ProductoSchema = {
  nombre: String,
  precio: Number,
  stock: Number,
  stockMinimo: Number,
  categoria: String,
  activo: Boolean,
  fechaCreacion: Date,
  fechaActualizacion: Date
}

export const VentaSchema = {
  silla: Number,
  peluquero: {
    id: String,
    nombre: String
  },
  cliente: {
    id: String,
    nombre: String,
    telefono: String
  },
  servicios: Array,
  productos: Array,
  subtotal: Number,
  comisionPeluqueria: Number,
  comisionPeluquero: Number,
  total: Number,
  metodoPago: String,
  fecha: Date,
  hora: Date
}

export const ConfiguracionSchema = {
  nombre: String,
  valor: Number,
  tipo: String,
  descripcion: String,
  fechaActualizacion: Date
}

export const validarCliente = (cliente) => {
  if (!cliente.nombre || cliente.nombre.trim() === '') {
    throw new Error('El nombre del cliente es requerido')
  }
  if (!cliente.telefono || cliente.telefono.trim() === '') {
    throw new Error('El teléfono del cliente es requerido')
  }
  return true
}

export const validarServicio = (servicio) => {
  if (!servicio.nombre || servicio.nombre.trim() === '') {
    throw new Error('El nombre del servicio es requerido')
  }
  if (servicio.tipo === 'fijo' && !servicio.precio) {
    throw new Error('El precio es requerido para servicios fijos')
  }
  if (servicio.tipo === 'variable' && !servicio.precioBase) {
    throw new Error('El precio base es requerido para servicios variables')
  }
  return true
}

export const calcularTotal = (servicios = [], productos = []) => {
  let total = 0
  
  servicios.forEach(servicio => {
    if (servicio.tipo === 'fijo') {
      total += servicio.precio || 0
    } else {
      total += servicio.precioFinal || servicio.precioBase || 0
    }
  })
  
  productos.forEach(producto => {
    total += (producto.precio || 0) * (producto.cantidad || 0)
  })
  
  return total
}