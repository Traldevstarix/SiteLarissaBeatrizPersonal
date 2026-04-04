// netlify/functions/create-pix.js
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' }
  }

  try {
    const { packageId, userId, amount } = JSON.parse(event.body || '{}')

    if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
      // Modo demo - retorna PIX fake para testar
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({
          payment_id: 'demo_' + Date.now(),
          status: 'pending',
          qr_code: `00020126580014BR.GOV.BCB.PIX0136demo-pix-larissabeatriz-${packageId}5204000053039865406${parseFloat(amount).toFixed(2)}5802BR5915LARISSA BEATRIZ6009SAO PAULO62140510demo12346304ABCD`,
          demo: true
        })
      }
    }

    // Mercado Pago real
    const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`,
        'X-Idempotency-Key': `${userId}-${packageId}-${Date.now()}`
      },
      body: JSON.stringify({
        transaction_amount: parseFloat(amount),
        description: `LB Personal - Pacote ${packageId}`,
        payment_method_id: 'pix',
        payer: { email: `user_${userId}@lbpersonal.com` },
        notification_url: `${process.env.URL}/.netlify/functions/payment-webhook`,
        metadata: { package_id: packageId, user_id: userId }
      })
    })

    const data = await mpRes.json()

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({
        payment_id: data.id,
        status: data.status,
        qr_code: data.point_of_interaction?.transaction_data?.qr_code,
        qr_code_base64: data.point_of_interaction?.transaction_data?.qr_code_base64,
      })
    }
  } catch (error) {
    console.error('PIX error:', error)
    return {
      statusCode: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: error.message })
    }
  }
}
