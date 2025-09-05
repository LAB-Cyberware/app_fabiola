import { NextResponse } from 'next/server'
import { ObjectId } from 'mongodb'
import clientPromise from '../../../lib/mongodb'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')
    
    let sillas = await db
      .collection('sillas')
      .find({})
      .sort({ numero: 1 })
      .toArray()

    if (sillas.length === 0) {
      const sillasIniciales = Array.from({ length: 8 }, (_, i) => ({
        numero: i + 1,
        ocupada: false,
        cliente: null,
        peluquero: null,
        servicios: [],
        productos: [],
        horaInicio: null,
        horaFin: null,
        total: 0,
        estado: 'libre',
        fechaCreacion: new Date()
      }))

      await db.collection('sillas').insertMany(sillasIniciales)
      sillas = sillasIniciales
    }

    return NextResponse.json({
      success: true,
      sillas: sillas
    })
  } catch (error) {
    console.error('Error al obtener sillas:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

export async function POST(request) {
  try {
    const { numeroSilla, clienteId } = await request.json()
    
    if (!numeroSilla || !clienteId) {
      return NextResponse.json(
        { success: false, error: 'Número de silla y ID del cliente son requeridos' },
        { status: 400 }
      )
    }

    const ahora = new Date()
    const hora = ahora.getHours()
    const minutos = ahora.getMinutes()
    const esHorarioLaboral = hora >= 9 && (hora < 19 || (hora === 19 && minutos <= 30))
    
    if (!esHorarioLaboral) {
      return NextResponse.json(
        { success: false, error: 'No se pueden hacer asignaciones fuera del horario laboral' },
        { status: 400 }
      )
    }

    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')

    const silla = await db.collection('sillas').findOne({ numero: numeroSilla })
    if (!silla) {
      return NextResponse.json(
        { success: false, error: 'Silla no encontrada' },
        { status: 404 }
      )
    }

    if (silla.ocupada) {
      return NextResponse.json(
        { success: false, error: 'La silla ya está ocupada' },
        { status: 400 }
      )
    }

    const cliente = await db.collection('clientes').findOne({ _id: new ObjectId(clienteId) })
    if (!cliente) {
      return NextResponse.json(
        { success: false, error: 'Cliente no encontrado' },
        { status: 404 }
      )
    }

    const peluqueros = await db
      .collection('peluqueros')
      .find({ activo: true })
      .sort({ cumplimiento: -1 })
      .toArray()

    const sillasOcupadas = await db
      .collection('sillas')
      .find({ ocupada: true })
      .toArray()

    const peluquerosOcupados = sillasOcupadas
      .map(s => s.peluquero?.id)
      .filter(id => id)

    const peluqueroDisponible = peluqueros.find(p => 
      !peluquerosOcupados.includes(p._id.toString())
    )

    if (!peluqueroDisponible) {
      return NextResponse.json(
        { success: false, error: 'No hay peluqueros disponibles' },
        { status: 400 }
      )
    }

    const resultadoSilla = await db.collection('sillas').updateOne(
      { numero: numeroSilla },
      {
        $set: {
          ocupada: true,
          cliente: {
            id: cliente._id.toString(),
            nombre: cliente.nombre,
            telefono: cliente.telefono
          },
          peluquero: {
            id: peluqueroDisponible._id.toString(),
            nombre: peluqueroDisponible.nombre
          },
          servicios: cliente.servicios,
          productos: cliente.productos,
          total: cliente.estimadoTotal,
          horaInicio: new Date(),
          estado: 'ocupada',
          fechaActualizacion: new Date()
        }
      }
    )

    await db.collection('clientes').updateOne(
      { _id: new ObjectId(clienteId) },
      {
        $set: {
          estado: 'atendiendo',
          sillaAsignada: numeroSilla,
          peluqueroAsignado: peluqueroDisponible._id.toString(),
          horaAsignacion: new Date()
        }
      }
    )

    if (resultadoSilla.modifiedCount > 0) {
      return NextResponse.json({
        success: true,
        message: 'Cliente asignado a la silla exitosamente',
        peluquero: peluqueroDisponible.nombre
      })
    } else {
      throw new Error('No se pudo asignar la silla')
    }

  } catch (error) {
    console.error('Error al asignar silla:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

export async function PUT(request) {
  try {
    const { numeroSilla, metodoPago = 'efectivo' } = await request.json()
    
    if (!numeroSilla) {
      return NextResponse.json(
        { success: false, error: 'Número de silla es requerido' },
        { status: 400 }
      )
    }

    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')

    const silla = await db.collection('sillas').findOne({ numero: numeroSilla })
    if (!silla || !silla.ocupada) {
      return NextResponse.json(
        { success: false, error: 'La silla no está ocupada' },
        { status: 400 }
      )
    }

    let configComision = await db.collection('configuracion').findOne({ nombre: 'porcentajeComision' })
    const porcentajeComision = configComision?.valor || 15 // Default 15%

    const nuevaVenta = {
      silla: numeroSilla,
      peluquero: silla.peluquero,
      cliente: silla.cliente,
      servicios: silla.servicios,
      productos: silla.productos,
      subtotal: silla.total,
      comisionPeluqueria: silla.total * (porcentajeComision / 100),
      comisionPeluquero: silla.total * ((100 - porcentajeComision) / 100),
      total: silla.total,
      metodoPago: metodoPago,
      fecha: new Date(),
      hora: new Date(),
      duracionServicio: new Date() - silla.horaInicio
    }

    await db.collection('ventas').insertOne(nuevaVenta)

    if (silla.productos && silla.productos.length > 0) {
      for (const producto of silla.productos) {
        await db.collection('productos').updateOne(
          { _id: new ObjectId(producto.id) },
          { 
            $inc: { stock: -producto.cantidad },
            $set: { fechaActualizacion: new Date() }
          }
        )
      }
    }

    await db.collection('clientes').updateOne(
      { _id: new ObjectId(silla.cliente.id) },
      {
        $set: {
          estado: 'finalizado',
          horaFinalizacion: new Date(),
          montoFinal: silla.total
        }
      }
    )

    await db.collection('sillas').updateOne(
      { numero: numeroSilla },
      {
        $set: {
          ocupada: false,
          cliente: null,
          peluquero: null,
          servicios: [],
          productos: [],
          horaInicio: null,
          horaFin: new Date(),
          total: 0,
          estado: 'libre',
          fechaActualizacion: new Date()
        }
      }
    )

    return NextResponse.json({
      success: true,
      message: 'Servicio finalizado exitosamente',
      venta: nuevaVenta
    })

  } catch (error) {
    console.error('Error al liberar silla:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno del servidor' },
      { status: 500 }
    )
  }
}