import './globals.css'

export const metadata = {
  title: 'Peluquería Fabiola - Sistema de Gestión',
  description: 'Sistema integral para la gestión de la Peluquería Fabiola',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="bg-gray-50 text-gray-900">
        {children}
      </body>
    </html>
  )
}