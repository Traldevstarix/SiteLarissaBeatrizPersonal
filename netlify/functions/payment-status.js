// netlify/functions/payment-status.js
// GET /api/payment-status/:id

const { MercadoPagoConfig, Payment } = require('mercadopago')

exports.handler = async (event) => {
  const paymentId = event.path.split('/').pop()
  try {
    const client = new MercadoPagoConfig({ accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN })
    const paymentApi = new Payment(client)
    const payment = await paymentApi.get({ id: paymentId })
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: payment.status })
    }
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error: error.message }) }
  }
}
