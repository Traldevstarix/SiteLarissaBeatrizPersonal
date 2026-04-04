// netlify/functions/create-pix.js
// POST /api/create-pix
// Body: { packageId, userId, amount }

const { MercadoPagoConfig, Payment } = require('mercadopago')

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' }
  }

  try {
    const { packageId, userId, amount } = JSON.parse(event.body)

    const client = new MercadoPagoConfig({
      accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN
    })

    const payment = new Payment(client)
    const result = await payment.create({
      body: {
        transaction_amount: parseFloat(amount),
        description: `LB Personal - Pacote ${packageId}`,
        payment_method_id: 'pix',
        payer: {
          email: `user_${userId}@lbpersonal.com`,
        },
        notification_url: `${process.env.URL}/.netlify/functions/payment-webhook`,
        metadata: { package_id: packageId, user_id: userId }
      }
    })

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payment_id: result.id,
        status: result.status,
        qr_code: result.point_of_interaction?.transaction_data?.qr_code,
        qr_code_base64: result.point_of_interaction?.transaction_data?.qr_code_base64,
      })
    }
  } catch (error) {
    console.error('PIX error:', error)
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    }
  }
}
