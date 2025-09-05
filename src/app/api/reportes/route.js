import { NextResponse } from 'next/server'
import clientPromise from '../../../lib/mongodb'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const fecha = searchParams.get('fecha') || new Date().toISOString().split('T')[0]
    
    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')

    const inicioDelDia = new Date(fecha)
    inicioDelDia.setHours(0, 0, 0, 0)
    
    const finDelDia = new Date(fecha)
    finDelDia.setHours(23, 59, 59, 999)

    const ventasDelDia = await db.collection('ventas').find({
      fecha: {
        $gte: inicioDelDia,
        $lte: finDelDia
      }
    }).sort({ fecha: -1 }).toArray()

    const totalVentas = ventasDelDia.reduce((sum, venta) => sum + venta.total, 0)
    const totalComisionPeluqueria = ventasDelDia.reduce((sum, venta) => sum + venta.comisionPeluqueria, 0)
    const totalComisionPeluqueros = ventasDelDia.reduce((sum, venta) => sum + venta.comisionPeluquero, 0)

    const reportePorSilla = {}
    for (let i = 1; i <= 8; i++) {
      const ventasSilla = ventasDelDia.filter(v => v.silla === i)
      reportePorSilla[i] = {
        numeroSilla: i,
        cantidadServicios: ventasSilla.length,
        totalVentas: ventasSilla.reduce((sum, v) => sum + v.total, 0),
        comisionPeluqueria: ventasSilla.reduce((sum, v) => sum + v.comisionPeluqueria, 0),
        peluqueros: [...new Set(ventasSilla.map(v => v.peluquero?.nombre).filter(n => n))],
        servicios: ventasSilla.flatMap(v => v.servicios || [])
      }
    }

    const reportePorPeluquero = {}
    ventasDelDia.forEach(venta => {
      const peluquero = venta.peluquero?.nombre
      if (peluquero) {
        if (!reportePorPeluquero[peluquero]) {
          reportePorPeluquero[peluquero] = {
            nombre: peluquero,
            cantidadServicios: 0,
            totalVentas: 0,
            comision: 0,
            servicios: []
          }
        }
        reportePorPeluquero[peluquero].cantidadServicios += 1
        reportePorPeluquero[peluquero].totalVentas += venta.total
        reportePorPeluquero[peluquero].comision += venta.comisionPeluquero
        reportePorPeluquero[peluquero].servicios.push(...(venta.servicios || []))
      }
    })

    const serviciosPopulares = {}
    ventasDelDia.forEach(venta => {
      (venta.servicios || []).forEach(servicio => {
        const nombre = servicio.nombre
        if (!serviciosPopulares[nombre]) {
          serviciosPopulares[nombre] = {
            nombre: nombre,
            cantidad: 0,
            ingresos: 0
          }
        }
        serviciosPopulares[nombre].cantidad += 1
        serviciosPopulares[nombre].ingresos += servicio.precio || servicio.precioBase || 0
      })
    })

    const productosVendidos = {}
    ventasDelDia.forEach(venta => {
      (venta.productos || []).forEach(producto => {
        const nombre = producto.nombre
        if (!productosVendidos[nombre]) {
          productosVendidos[nombre] = {
            nombre: nombre,
            cantidad: 0,
            ingresos: 0
          }
        }
        productosVendidos[nombre].cantidad += producto.cantidad || 1
        productosVendidos[nombre].ingresos += (producto.precio || 0) * (producto.cantidad || 1)
      })
    })

    return NextResponse.json({
      success: true,
      fecha: fecha,
      resumen: {
        totalVentas: totalVentas,
        totalComisionPeluqueria: totalComisionPeluqueria,
        totalComisionPeluqueros: totalComisionPeluqueros,
        cantidadServicios: ventasDelDia.length,
        promedioVentaPorServicio: ventasDelDia.length > 0 ? totalVentas / ventasDelDia.length : 0
      },
      reportePorSilla: Object.values(reportePorSilla),
      reportePorPeluquero: Object.values(reportePorPeluquero),
      serviciosPopulares: Object.values(serviciosPopulares).sort((a, b) => b.cantidad - a.cantidad),
      productosVendidos: Object.values(productosVendidos).sort((a, b) => b.cantidad - a.cantidad),
      ventasDetalladas: ventasDelDia
    })

  } catch (error) {
    console.error('Error al generar reporte:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

export async function POST(request) {
  try {
    const { fechaInicio, fechaFin, tipo } = await request.json()
    
    if (!fechaInicio || !fechaFin) {
      return NextResponse.json(
        { success: false, error: 'Las fechas de inicio y fin son requeridas' },
        { status: 400 }
      )
    }

    const client = await clientPromise
    const db = client.db('peluqueria_fabiola')
    
    const inicio = new Date(fechaInicio)
    inicio.setHours(0, 0, 0, 0)
    
    const fin = new Date(fechaFin)
    fin.setHours(23, 59, 59, 999)

    const ventas = await db.collection('ventas').find({
      fecha: {
        $gte: inicio,
        $lte: fin
      }
    }).sort({ fecha: -1 }).toArray()

    let resultado = {}

    switch (tipo) {
      case 'mensual':
        resultado = await generarReporteMensual(ventas, inicio, fin)
        break
      case 'peluqueros':
        resultado = await generarReportePeluqueros(ventas)
        break
      case 'servicios':
        resultado = await generarReporteServicios(ventas)
        break
      case 'productos':
        resultado = await generarReporteProductos(ventas)
        break
      default:
        resultado = await generarReporteGeneral(ventas)
    }

    return NextResponse.json({
      success: true,
      tipo: tipo,
      periodo: {
        inicio: fechaInicio,
        fin: fechaFin
      },
      ...resultado
    })

  } catch (error) {
    console.error('Error al generar reporte personalizado:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

async function generarReporteMensual(ventas, inicio, fin) {
  const reportePorDia = {}
  
  ventas.forEach(venta => {
    const dia = venta.fecha.toISOString().split('T')[0]
    if (!reportePorDia[dia]) {
      reportePorDia[dia] = {
        fecha: dia,
        cantidadVentas: 0,
        totalIngresos: 0,
        comisionPeluqueria: 0
      }
    }
    reportePorDia[dia].cantidadVentas += 1
    reportePorDia[dia].totalIngresos += venta.total
    reportePorDia[dia].comisionPeluqueria += venta.comisionPeluqueria
  })

  return {
    ventasPorDia: Object.values(reportePorDia).sort((a, b) => new Date(a.fecha) - new Date(b.fecha)),
    totalGeneral: ventas.reduce((sum, v) => sum + v.total, 0),
    promedioIngresosDiarios: Object.keys(reportePorDia).length > 0 
      ? ventas.reduce((sum, v) => sum + v.total, 0) / Object.keys(reportePorDia).length 
      : 0
  }
}

async function generarReportePeluqueros(ventas) {
  const reportePorPeluquero = {}
  
  ventas.forEach(venta => {
    const peluquero = venta.peluquero?.nombre
    if (peluquero) {
      if (!reportePorPeluquero[peluquero]) {
        reportePorPeluquero[peluquero] = {
          nombre: peluquero,
          cantidadServicios: 0,
          totalVentas: 0,
          comision: 0,
          promedioVentaPorServicio: 0
        }
      }
      reportePorPeluquero[peluquero].cantidadServicios += 1
      reportePorPeluquero[peluquero].totalVentas += venta.total
      reportePorPeluquero[peluquero].comision += venta.comisionPeluquero
    }
  })

  Object.values(reportePorPeluquero).forEach(reporte => {
    reporte.promedioVentaPorServicio = reporte.cantidadServicios > 0 
      ? reporte.totalVentas / reporte.cantidadServicios 
      : 0
  })

  return {
    reportePorPeluquero: Object.values(reportePorPeluquero).sort((a, b) => b.totalVentas - a.totalVentas)
  }
}

async function generarReporteServicios(ventas) {
  const servicios = {}
  
  ventas.forEach(venta => {
    (venta.servicios || []).forEach(servicio => {
      const nombre = servicio.nombre
      if (!servicios[nombre]) {
        servicios[nombre] = {
          nombre: nombre,
          cantidad: 0,
          ingresoTotal: 0,
          precioPromedio: 0
        }
      }
      servicios[nombre].cantidad += 1
      servicios[nombre].ingresoTotal += servicio.precio || servicio.precioBase || 0
    })
  })

  Object.values(servicios).forEach(servicio => {
    servicio.precioPromedio = servicio.cantidad > 0 
      ? servicio.ingresoTotal / servicio.cantidad 
      : 0
  })

  return {
    servicios: Object.values(servicios).sort((a, b) => b.ingresoTotal - a.ingresoTotal)
  }
}

async function generarReporteProductos(ventas) {
  const productos = {}
  
  ventas.forEach(venta => {
    (venta.productos || []).forEach(producto => {
      const nombre = producto.nombre
      if (!productos[nombre]) {
        productos[nombre] = {
          nombre: nombre,
          cantidadVendida: 0,
          ingresoTotal: 0
        }
      }
      productos[nombre].cantidadVendida += producto.cantidad || 1
      productos[nombre].ingresoTotal += (producto.precio || 0) * (producto.cantidad || 1)
    })
  })

  return {
    productos: Object.values(productos).sort((a, b) => b.cantidadVendida - a.cantidadVendida)
  }
}

async function generarReporteGeneral(ventas) {
  return {
    totalVentas: ventas.length,
    ingresoTotal: ventas.reduce((sum, v) => sum + v.total, 0),
    comisionTotalPeluqueria: ventas.reduce((sum, v) => sum + v.comisionPeluqueria, 0),
    promedioVentaPorServicio: ventas.length > 0 
      ? ventas.reduce((sum, v) => sum + v.total, 0) / ventas.length 
      : 0
  }
}