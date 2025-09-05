import { NextResponse } from 'next/server'
import { ObjectId } from 'mongodb'
import clientPromise from '../../../lib/mongodb'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')
    
    let productos = await db
      .collection('productos')
      .find({ activo: true })
      .sort({ nombre: 1 })
      .toArray()

    if (productos.length === 0) {
      const productosIniciales = [
        { 
          nombre: 'Shampoo Premium', 
          precio: 8000, 
          stock: 25, 
          stockMinimo: 5, 
          categoria: 'Cuidado Capilar',
          activo: true,
          fechaCreacion: new Date() 
        },
        { 
          nombre: 'Acondicionador', 
          precio: 6000, 
          stock: 20, 
          stockMinimo: 5, 
          categoria: 'Cuidado Capilar',
          activo: true,
          fechaCreacion: new Date() 
        },
        { 
          nombre: 'Gel Fijador', 
          precio: 4500, 
          stock: 15, 
          stockMinimo: 3, 
          categoria: 'Estilizado',
          activo: true,
          fechaCreacion: new Date() 
        },
        { 
          nombre: 'Tinte Castaño', 
          precio: 12000, 
          stock: 12, 
          stockMinimo: 2, 
          categoria: 'Coloración',
          activo: true,
          fechaCreacion: new Date() 
        },
        { 
          nombre: 'Mascarilla Hidratante', 
          precio: 9500, 
          stock: 18, 
          stockMinimo: 4, 
          categoria: 'Tratamientos',
          activo: true,
          fechaCreacion: new Date() 
        }
      ]

      await db.collection('productos').insertMany(productosIniciales)
      productos = productosIniciales
    }

    productos = productos.map(producto => ({
      ...producto,
      stockBajo: producto.stock <= producto.stockMinimo,
      estadoStock: producto.stock <= producto.stockMinimo 
        ? 'Crítico' 
        : producto.stock <= producto.stockMinimo * 2 
          ? 'Bajo' 
          : 'Normal'
    }))

    return NextResponse.json({
      success: true,
      productos: productos,
      alertas: productos.filter(p => p.stockBajo).length
    })
  } catch (error) {
    console.error('Error al obtener productos:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

export async function POST(request) {
  try {
    const data = await request.json()
    
    if (!data.nombre || data.nombre.trim() === '') {
      return NextResponse.json(
        { success: false, error: 'El nombre del producto es requerido' },
        { status: 400 }
      )
    }

    if (!data.precio || data.precio <= 0) {
      return NextResponse.json(
        { success: false, error: 'El precio debe ser mayor a 0' },
        { status: 400 }
      )
    }

    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')
    
    const nuevoProducto = {
      nombre: data.nombre.trim(),
      precio: data.precio,
      stock: data.stock || 0,
      stockMinimo: data.stockMinimo || 5,
      categoria: data.categoria || 'General',
      activo: true,
      fechaCreacion: new Date(),
      fechaActualizacion: new Date()
    }

    const resultado = await db.collection('productos').insertOne(nuevoProducto)
    
    if (resultado.insertedId) {
      return NextResponse.json({
        success: true,
        producto: { ...nuevoProducto, _id: resultado.insertedId },
        message: 'Producto creado exitosamente'
      })
    } else {
      throw new Error('No se pudo crear el producto')
    }

  } catch (error) {
    console.error('Error al crear producto:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

export async function PUT(request) {
  try {
    const { productoId, nuevoStock, operacion } = await request.json()
    
    if (!productoId) {
      return NextResponse.json(
        { success: false, error: 'ID del producto es requerido' },
        { status: 400 }
      )
    }

    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')

    let updateOperation = {}
    
    if (operacion === 'ajustar' && nuevoStock !== undefined) {
      updateOperation = {
        $set: { 
          stock: nuevoStock,
          fechaActualizacion: new Date()
        }
      }
    } else if (operacion === 'incrementar' && nuevoStock) {
      updateOperation = {
        $inc: { stock: nuevoStock },
        $set: { fechaActualizacion: new Date() }
      }
    } else if (operacion === 'decrementar' && nuevoStock) {
      updateOperation = {
        $inc: { stock: -nuevoStock },
        $set: { fechaActualizacion: new Date() }
      }
    } else {
      return NextResponse.json(
        { success: false, error: 'Operación no válida' },
        { status: 400 }
      )
    }

    const resultado = await db.collection('productos').updateOne(
      { _id: new ObjectId(productoId) },
      updateOperation
    )

    if (resultado.modifiedCount > 0) {
      const productoActualizado = await db.collection('productos').findOne({
        _id: new ObjectId(productoId)
      })

      return NextResponse.json({
        success: true,
        producto: productoActualizado,
        message: 'Stock actualizado exitosamente'
      })
    } else {
      return NextResponse.json(
        { success: false, error: 'No se encontró el producto o no se realizaron cambios' },
        { status: 404 }
      )
    }

  } catch (error) {
    console.error('Error al actualizar producto:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno del servidor' },
      { status: 500 }
    )
  }
}