import { NextResponse } from 'next/server'
import clientPromise from '../../../lib/mongodb'
import { validarServicio } from '../../../lib/models'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')
    
    let servicios = await db
      .collection('servicios')
      .find({ activo: true })
      .sort({ nombre: 1 })
      .toArray()

    if (servicios.length === 0) {
      const serviciosIniciales = [
        { 
          nombre: 'Corte Caballero', 
          tipo: 'fijo', 
          precio: 15000, 
          duracion: 30, 
          activo: true,
          fechaCreacion: new Date() 
        },
        { 
          nombre: 'Corte Dama', 
          tipo: 'variable', 
          precioBase: 20000, 
          duracion: 45, 
          activo: true,
          fechaCreacion: new Date() 
        },
        { 
          nombre: 'Tinte', 
          tipo: 'variable', 
          precioBase: 35000, 
          duracion: 90, 
          activo: true,
          fechaCreacion: new Date() 
        },
        { 
          nombre: 'Peinado', 
          tipo: 'variable', 
          precioBase: 25000, 
          duracion: 60, 
          activo: true,
          fechaCreacion: new Date() 
        },
        { 
          nombre: 'Tratamiento', 
          tipo: 'variable', 
          precioBase: 30000, 
          duracion: 75, 
          activo: true,
          fechaCreacion: new Date() 
        }
      ]

      await db.collection('servicios').insertMany(serviciosIniciales)
      servicios = serviciosIniciales
    }

    return NextResponse.json({
      success: true,
      servicios: servicios
    })
  } catch (error) {
    console.error('Error al obtener servicios:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

export async function POST(request) {
  try {
    const data = await request.json()

    validarServicio(data)

    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')
    
    const nuevoServicio = {
      nombre: data.nombre.trim(),
      tipo: data.tipo,
      precio: data.tipo === 'fijo' ? data.precio : null,
      precioBase: data.tipo === 'variable' ? data.precioBase : null,
      duracion: data.duracion || 30,
      activo: true,
      fechaCreacion: new Date()
    }

    const resultado = await db.collection('servicios').insertOne(nuevoServicio)
    
    if (resultado.insertedId) {
      return NextResponse.json({
        success: true,
        servicio: { ...nuevoServicio, _id: resultado.insertedId },
        message: 'Servicio creado exitosamente'
      })
    } else {
      throw new Error('No se pudo crear el servicio')
    }

  } catch (error) {
    console.error('Error al crear servicio:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno del servidor' },
      { status: 500 }
    )
  }
}