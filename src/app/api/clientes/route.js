import { NextResponse } from 'next/server'
import clientPromise from '../../../lib/mongodb'
import { validarCliente, calcularTotal } from '../../../lib/models'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')
    
    const clientesEnEspera = await db
      .collection('clientes')
      .find({ estado: 'esperando' })
      .sort({ horaLlegada: 1 })
      .toArray()

    return NextResponse.json({
      success: true,
      clientes: clientesEnEspera
    })
  } catch (error) {
    console.error('Error al obtener clientes:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

export async function POST(request) {
  try {
    const data = await request.json()

    const ahora = new Date()
    const hora = ahora.getHours()
    const minutos = ahora.getMinutes()
    const esHorarioLaboral = hora >= 9 && (hora < 19 || (hora === 19 && minutos <= 30))
    
    if (!esHorarioLaboral) {
      return NextResponse.json(
        { success: false, error: 'Fuera del horario laboral (9:00 - 19:30)' },
        { status: 400 }
      )
    }

    validarCliente(data)

    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')

    const nuevoCliente = {
      nombre: data.nombre.trim(),
      telefono: data.telefono.trim(),
      observaciones: data.observaciones || '',
      servicios: data.servicios || [],
      productos: data.productos || [],
      estimadoTotal: calcularTotal(data.servicios, data.productos),
      estado: 'esperando',
      horaLlegada: new Date(),
      fechaCreacion: new Date()
    }

    const resultado = await db.collection('clientes').insertOne(nuevoCliente)
    
    if (resultado.insertedId) {
      return NextResponse.json({
        success: true,
        cliente: { ...nuevoCliente, _id: resultado.insertedId },
        message: 'Cliente agregado a la cola exitosamente'
      })
    } else {
      throw new Error('No se pudo insertar el cliente')
    }

  } catch (error) {
    console.error('Error al crear cliente:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

export async function PUT(request) {
  try {
    const { clienteId, nuevoEstado, sillaAsignada } = await request.json()
    
    if (!clienteId || !nuevoEstado) {
      return NextResponse.json(
        { success: false, error: 'ID del cliente y nuevo estado son requeridos' },
        { status: 400 }
      )
    }

    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')
    
    const updateData = {
      estado: nuevoEstado,
      fechaActualizacion: new Date()
    }
    
    if (sillaAsignada) {
      updateData.sillaAsignada = sillaAsignada
      updateData.horaAsignacion = new Date()
    }

    const resultado = await db.collection('clientes').updateOne(
      { _id: new ObjectId(clienteId) },
      { $set: updateData }
    )

    if (resultado.modifiedCount > 0) {
      return NextResponse.json({
        success: true,
        message: 'Cliente actualizado exitosamente'
      })
    } else {
      return NextResponse.json(
        { success: false, error: 'No se encontró el cliente o no se realizaron cambios' },
        { status: 404 }
      )
    }

  } catch (error) {
    console.error('Error al actualizar cliente:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}